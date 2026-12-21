import crypto from 'node:crypto';
import { query, queryOne, execute, insertReturning } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';

const PRIORITY_SLA_MULTIPLIER = {
  Critical: 0.35,
  High: 0.65,
  Medium: 1.0,
  Low: 1.5,
};

export function generateTrackingId() {
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CC-${year}-${rand}`;
}

export function computeSlaDeadline(baseHours, priority = 'Medium', fromDate = new Date()) {
  const multiplier = PRIORITY_SLA_MULTIPLIER[priority] ?? 1.0;
  const hours = Math.max(4, Math.round(baseHours * multiplier));
  return new Date(fromDate.getTime() + hours * 3600 * 1000).toISOString();
}

export function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function findPotentialDuplicate({ category_id, title, latitude, longitude }) {
  const openComplaints = await query(
    `SELECT complaint_id, tracking_id, title, address, latitude, longitude, status, submitted_at
     FROM complaints
     WHERE category_id = ?
       AND status IN ('Submitted', 'Under Review', 'Assigned', 'In Progress')
     ORDER BY submitted_at DESC
     LIMIT 100`,
    [category_id]
  );

  const normalizedTitle = title.toLowerCase().trim();
  const words = new Set(normalizedTitle.split(/\s+/).filter((w) => w.length > 3));

  for (const row of openComplaints) {
    // Geospatial duplicate check within 150 meters
    if (
      latitude != null &&
      longitude != null &&
      row.latitude != null &&
      row.longitude != null
    ) {
      const distKm = haversineDistanceKm(
        Number(latitude),
        Number(longitude),
        Number(row.latitude),
        Number(row.longitude)
      );
      if (distKm <= 0.15) {
        return {
          ...row,
          reason: `An open complaint in this category exists ${Math.round(distKm * 1000)}m away.`,
        };
      }
    }

    // Lexical overlap check
    if (words.size >= 2) {
      const otherWords = row.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
      const overlap = otherWords.filter((w) => words.has(w)).length;
      if (overlap >= Math.max(2, Math.floor(words.size * 0.7))) {
        return {
          ...row,
          reason: 'A similar open complaint already exists in this category.',
        };
      }
    }
  }
  return null;
}

export async function hydrateComplaints(rows) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.complaint_id);
  const placeholders = ids.map(() => '?').join(',');

  const [images, assignments, feedbacks] = await Promise.all([
    query(
      `SELECT image_id, complaint_id, image_url, uploaded_at
       FROM complaint_images WHERE complaint_id IN (${placeholders})
       ORDER BY uploaded_at ASC`,
      ids
    ),
    query(
      `SELECT ca.assignment_id, ca.complaint_id, ca.department_id, ca.assigned_to, ca.assigned_at,
              d.department_name, u.full_name AS assigned_to_name
       FROM complaint_assignments ca
       JOIN departments d ON d.department_id = ca.department_id
       LEFT JOIN users u ON u.user_id = ca.assigned_to
       WHERE ca.complaint_id IN (${placeholders})
       ORDER BY ca.assigned_at DESC`,
      ids
    ),
    query(
      `SELECT feedback_id, complaint_id, user_id, rating, comments, created_at
       FROM feedback WHERE complaint_id IN (${placeholders})`,
      ids
    ),
  ]);

  const imgMap = new Map();
  for (const img of images) {
    if (!imgMap.has(img.complaint_id)) imgMap.set(img.complaint_id, []);
    imgMap.get(img.complaint_id).push(img);
  }

  const assignMap = new Map();
  for (const a of assignments) {
    if (!assignMap.has(a.complaint_id)) assignMap.set(a.complaint_id, a);
  }

  const fbMap = new Map();
  for (const f of feedbacks) fbMap.set(f.complaint_id, f);

  const now = Date.now();
  return rows.map((r) => {
    const deadlineMs = new Date(r.sla_deadline).getTime();
    const resolvedMs = r.resolved_at ? new Date(r.resolved_at).getTime() : null;
    const isResolved = r.status === 'Resolved' || r.status === 'Closed';
    let sla_status = 'On Track';
    if (r.status === 'Rejected') {
      sla_status = 'N/A';
    } else if (isResolved && resolvedMs) {
      sla_status = resolvedMs <= deadlineMs ? 'Met' : 'Breached';
    } else if (now > deadlineMs) {
      sla_status = 'Overdue';
    } else if (deadlineMs - now <= 12 * 3600 * 1000) {
      sla_status = 'At Risk';
    }

    return {
      ...r,
      latitude: r.latitude != null ? Number(r.latitude) : null,
      longitude: r.longitude != null ? Number(r.longitude) : null,
      images: imgMap.get(r.complaint_id) || [],
      assignment: assignMap.get(r.complaint_id) || null,
      feedback: fbMap.get(r.complaint_id) || null,
      sla_status,
    };
  });
}

export async function listComplaints({
  user,
  scope,
  status,
  category_id,
  priority,
  department_id,
  search,
  date_from,
  date_to,
  sort = 'newest',
  page = 1,
  limit = 12,
}) {
  const conditions = [];
  const params = [];

  if (scope === 'mine' || (user && user.role !== 'admin' && scope !== 'public')) {
    conditions.push('c.user_id = ?');
    params.push(user.user_id);
  }

  if (status && status !== 'all') {
    conditions.push('c.status = ?');
    params.push(status);
  }

  if (category_id && category_id !== 'all') {
    conditions.push('c.category_id = ?');
    params.push(Number(category_id));
  }

  if (priority && priority !== 'all') {
    conditions.push('c.priority = ?');
    params.push(priority);
  }

  if (department_id && department_id !== 'all') {
    conditions.push(
      `EXISTS (
        SELECT 1 FROM complaint_assignments ca2
        WHERE ca2.complaint_id = c.complaint_id
          AND ca2.department_id = ?
      )`
    );
    params.push(Number(department_id));
  }

  if (search && search.trim()) {
    const pattern = `%${search.trim().toLowerCase()}%`;
    conditions.push(
      `(LOWER(c.title) LIKE ? OR LOWER(c.description) LIKE ? OR LOWER(c.address) LIKE ? OR LOWER(c.tracking_id) LIKE ? OR LOWER(u.full_name) LIKE ?)`
    );
    params.push(pattern, pattern, pattern, pattern, pattern);
  }

  if (date_from) {
    conditions.push('c.submitted_at >= ?');
    params.push(date_from);
  }

  if (date_to) {
    const endIso = date_to.length === 10 ? `${date_to}T23:59:59Z` : date_to;
    conditions.push('c.submitted_at <= ?');
    params.push(endIso);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const orderMap = {
    newest: 'c.submitted_at DESC',
    oldest: 'c.submitted_at ASC',
    priority: `CASE c.priority WHEN 'Critical' THEN 1 WHEN 'High' THEN 2 WHEN 'Medium' THEN 3 ELSE 4 END ASC, c.submitted_at DESC`,
    sla: 'c.sla_deadline ASC',
    updated: 'c.updated_at DESC',
  };
  const orderBy = orderMap[sort] || orderMap.newest;

  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(200, Math.max(1, Number(limit) || 12));
  const offset = (pageNum - 1) * pageSize;

  const countRow = await queryOne(
    `SELECT COUNT(*) AS total
     FROM complaints c
     JOIN users u ON u.user_id = c.user_id
     ${whereClause}`,
    params
  );
  const total = Number(countRow?.total || 0);

  const rows = await query(
    `SELECT c.*, cat.category_name, cat.sla_hours,
            u.full_name AS citizen_name, u.email AS citizen_email, u.phone AS citizen_phone
     FROM complaints c
     JOIN categories cat ON cat.category_id = c.category_id
     JOIN users u ON u.user_id = c.user_id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  const items = await hydrateComplaints(rows);
  return {
    items,
    pagination: {
      page: pageNum,
      limit: pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function getComplaintDetail(idOrTracking, requestUser) {
  const isNumeric = /^\d+$/.test(String(idOrTracking));
  const row = await queryOne(
    `SELECT c.*, cat.category_name, cat.sla_hours,
            u.full_name AS citizen_name, u.email AS citizen_email, u.phone AS citizen_phone
     FROM complaints c
     JOIN categories cat ON cat.category_id = c.category_id
     JOIN users u ON u.user_id = c.user_id
     WHERE ${isNumeric ? 'c.complaint_id = ?' : 'UPPER(c.tracking_id) = UPPER(?)'}`,
    [isNumeric ? Number(idOrTracking) : String(idOrTracking)]
  );

  if (!row) {
    throw new AppError('Complaint not found.', 404);
  }

  if (requestUser && requestUser.role !== 'admin' && row.user_id !== requestUser.user_id) {
    throw new AppError('You do not have permission to view this complaint.', 403);
  }

  const [hydrated] = await hydrateComplaints([row]);
  const history = await query(
    `SELECT h.history_id, h.complaint_id, h.previous_status, h.new_status, h.remarks, h.updated_at,
            u.full_name AS updated_by_name, u.role AS updated_by_role
     FROM complaint_status_history h
     LEFT JOIN users u ON u.user_id = h.updated_by
     WHERE h.complaint_id = ?
     ORDER BY h.updated_at ASC, h.history_id ASC`,
    [row.complaint_id]
  );

  return {
    ...hydrated,
    history,
  };
}

export async function createComplaint({ payload, files = [], user }) {
  const category = await queryOne(
    `SELECT category_id, category_name, sla_hours FROM categories WHERE category_id = ?`,
    [payload.category_id]
  );
  if (!category) {
    throw new AppError('Selected category does not exist.', 400);
  }

  const duplicateWarning = await findPotentialDuplicate({
    category_id: category.category_id,
    title: payload.title,
    latitude: payload.latitude,
    longitude: payload.longitude,
  });

  const now = new Date();
  const submittedAt = now.toISOString();
  const slaDeadline = computeSlaDeadline(category.sla_hours, payload.priority, now);
  const trackingId = generateTrackingId();

  const complaintId = await insertReturning(
    `INSERT INTO complaints (
      tracking_id, user_id, title, description, category_id, priority, status,
      latitude, longitude, address, submitted_at, sla_deadline, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'Submitted', ?, ?, ?, ?, ?, ?)`,
    [
      trackingId,
      user.user_id,
      payload.title,
      payload.description,
      category.category_id,
      payload.priority,
      payload.latitude ?? null,
      payload.longitude ?? null,
      payload.address,
      submittedAt,
      slaDeadline,
      submittedAt,
    ],
    'complaint_id'
  );

  // Store uploaded image paths
  for (const file of files) {
    const imageUrl = `/uploads/complaints/${file.filename}`;
    await execute(
      `INSERT INTO complaint_images (complaint_id, image_url, uploaded_at) VALUES (?, ?, ?)`,
      [complaintId, imageUrl, submittedAt]
    );
  }

  // Initial status history entry
  await execute(
    `INSERT INTO complaint_status_history (
      complaint_id, previous_status, new_status, remarks, updated_by, updated_at
    ) VALUES (?, NULL, 'Submitted', ?, ?, ?)`,
    [
      complaintId,
      'Complaint submitted by citizen and logged into CivicConnect.',
      user.user_id,
      submittedAt,
    ]
  );

  const detail = await getComplaintDetail(complaintId, user);
  return { complaint: detail, duplicateWarning };
}

export async function updateComplaintStatus({ complaintId, payload, adminUser }) {
  const existing = await queryOne(`SELECT * FROM complaints WHERE complaint_id = ?`, [complaintId]);
  if (!existing) {
    throw new AppError('Complaint not found.', 404);
  }

  if (payload.status === 'Rejected' && !payload.rejection_reason?.trim()) {
    throw new AppError('Please provide a reason when rejecting a complaint.', 400);
  }

  const nowIso = new Date().toISOString();
  const nextPriority = payload.priority || existing.priority;
  const nextSla = payload.sla_deadline?.trim()
    ? new Date(payload.sla_deadline).toISOString()
    : existing.sla_deadline;

  const isResolved = payload.status === 'Resolved' || payload.status === 'Closed';
  const resolvedAt = isResolved ? existing.resolved_at || nowIso : existing.resolved_at;
  const rejectionReason =
    payload.status === 'Rejected' ? payload.rejection_reason.trim() : existing.rejection_reason;

  await execute(
    `UPDATE complaints
     SET status = ?, priority = ?, sla_deadline = ?, resolved_at = ?, rejection_reason = ?, updated_at = ?
     WHERE complaint_id = ?`,
    [payload.status, nextPriority, nextSla, resolvedAt, rejectionReason, nowIso, complaintId]
  );

  const defaultRemark =
    payload.status === 'Rejected'
      ? `Complaint rejected: ${payload.rejection_reason.trim()}`
      : `Status updated from ${existing.status} to ${payload.status}.`;

  await execute(
    `INSERT INTO complaint_status_history (
      complaint_id, previous_status, new_status, remarks, updated_by, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?)`,
    [
      complaintId,
      existing.status,
      payload.status,
      payload.remarks?.trim() || defaultRemark,
      adminUser.user_id,
      nowIso,
    ]
  );

  return getComplaintDetail(complaintId, adminUser);
}

export async function assignComplaint({ complaintId, payload, adminUser }) {
  const existing = await queryOne(`SELECT * FROM complaints WHERE complaint_id = ?`, [complaintId]);
  if (!existing) {
    throw new AppError('Complaint not found.', 404);
  }

  const dept = await queryOne(`SELECT * FROM departments WHERE department_id = ?`, [
    payload.department_id,
  ]);
  if (!dept) {
    throw new AppError('Department not found.', 404);
  }

  const nowIso = new Date().toISOString();

  await execute(
    `INSERT INTO complaint_assignments (complaint_id, department_id, assigned_to, assigned_at)
     VALUES (?, ?, ?, ?)`,
    [complaintId, dept.department_id, payload.assigned_to || adminUser.user_id, nowIso]
  );

  const nextStatus =
    existing.status === 'Submitted' || existing.status === 'Under Review'
      ? 'Assigned'
      : existing.status;
  const nextPriority = payload.priority || existing.priority;
  const nextSla = payload.sla_deadline?.trim()
    ? new Date(payload.sla_deadline).toISOString()
    : existing.sla_deadline;

  await execute(
    `UPDATE complaints
     SET status = ?, priority = ?, sla_deadline = ?, updated_at = ?
     WHERE complaint_id = ?`,
    [nextStatus, nextPriority, nextSla, nowIso, complaintId]
  );

  const remarks =
    payload.remarks?.trim() || `Assigned to ${dept.department_name} department for resolution.`;

  await execute(
    `INSERT INTO complaint_status_history (
      complaint_id, previous_status, new_status, remarks, updated_by, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?)`,
    [complaintId, existing.status, nextStatus, remarks, adminUser.user_id, nowIso]
  );

  return getComplaintDetail(complaintId, adminUser);
}

export async function submitFeedback({ complaintId, payload, user }) {
  const complaint = await queryOne(`SELECT * FROM complaints WHERE complaint_id = ?`, [complaintId]);
  if (!complaint) {
    throw new AppError('Complaint not found.', 404);
  }
  if (complaint.user_id !== user.user_id && user.role !== 'admin') {
    throw new AppError('Only the reporting citizen can submit feedback.', 403);
  }
  if (!['Resolved', 'Closed'].includes(complaint.status)) {
    throw new AppError('Feedback can only be submitted after a complaint is resolved.', 400);
  }

  const existing = await queryOne(`SELECT feedback_id FROM feedback WHERE complaint_id = ?`, [
    complaintId,
  ]);
  if (existing) {
    throw new AppError('Feedback has already been submitted for this complaint.', 409);
  }

  const nowIso = new Date().toISOString();
  await execute(
    `INSERT INTO feedback (complaint_id, user_id, rating, comments, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [complaintId, user.user_id, payload.rating, payload.comments?.trim() || null, nowIso]
  );

  return getComplaintDetail(complaintId, user);
}

export async function deleteComplaint({ complaintId, user }) {
  const existing = await queryOne(`SELECT * FROM complaints WHERE complaint_id = ?`, [complaintId]);
  if (!existing) {
    throw new AppError('Complaint not found.', 404);
  }
  if (user.role !== 'admin' && existing.user_id !== user.user_id) {
    throw new AppError('You do not have permission to delete this complaint.', 403);
  }
  if (user.role !== 'admin' && !['Submitted', 'Under Review'].includes(existing.status)) {
    throw new AppError('Citizens can only withdraw complaints before they are assigned.', 400);
  }
  await execute(`DELETE FROM complaints WHERE complaint_id = ?`, [complaintId]);
  return { deleted: true, complaint_id: complaintId };
}
