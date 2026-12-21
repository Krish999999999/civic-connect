import { query } from '../config/db.js';

function monthKey(isoString) {
  if (!isoString) return 'Unknown';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return 'Unknown';
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

function monthLabel(key) {
  const [y, m] = key.split('-');
  const d = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
  return d.toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });
}

export async function getFilteredComplaintDataset(filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.date_from) {
    conditions.push('c.submitted_at >= ?');
    params.push(filters.date_from);
  }
  if (filters.date_to) {
    const endIso = filters.date_to.length === 10 ? `${filters.date_to}T23:59:59Z` : filters.date_to;
    conditions.push('c.submitted_at <= ?');
    params.push(endIso);
  }
  if (filters.category_id && filters.category_id !== 'all') {
    conditions.push('c.category_id = ?');
    params.push(Number(filters.category_id));
  }
  if (filters.department_id && filters.department_id !== 'all') {
    conditions.push(
      `EXISTS (
        SELECT 1 FROM complaint_assignments ca2
        WHERE ca2.complaint_id = c.complaint_id AND ca2.department_id = ?
      )`
    );
    params.push(Number(filters.department_id));
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const rows = await query(
    `SELECT c.complaint_id, c.tracking_id, c.title, c.priority, c.status,
            c.address, c.latitude, c.longitude, c.submitted_at, c.resolved_at, c.sla_deadline,
            cat.category_id, cat.category_name,
            u.full_name AS citizen_name,
            (
              SELECT d.department_name
              FROM complaint_assignments ca
              JOIN departments d ON d.department_id = ca.department_id
              WHERE ca.complaint_id = c.complaint_id
              ORDER BY ca.assigned_at DESC
              LIMIT 1
            ) AS department_name,
            (
              SELECT ca.department_id
              FROM complaint_assignments ca
              WHERE ca.complaint_id = c.complaint_id
              ORDER BY ca.assigned_at DESC
              LIMIT 1
            ) AS department_id,
            f.rating AS feedback_rating
     FROM complaints c
     JOIN categories cat ON cat.category_id = c.category_id
     JOIN users u ON u.user_id = c.user_id
     LEFT JOIN feedback f ON f.complaint_id = c.complaint_id
     ${whereClause}
     ORDER BY c.submitted_at DESC`,
    params
  );

  return rows;
}

export async function getAdminAnalytics(filters = {}) {
  const [rows, businesses, users, categories, departments] = await Promise.all([
    getFilteredComplaintDataset(filters),
    query(`SELECT business_id, status, category, views_count FROM businesses`),
    query(`SELECT user_id, role, is_active FROM users`),
    query(`SELECT category_id, category_name FROM categories ORDER BY category_id ASC`),
    query(`SELECT department_id, department_name FROM departments ORDER BY department_id ASC`),
  ]);

  const nowMs = Date.now();
  const totalComplaints = rows.length;
  let pendingComplaints = 0;
  let inProgressComplaints = 0;
  let resolvedComplaints = 0;
  let rejectedComplaints = 0;
  let slaEligible = 0;
  let slaMet = 0;
  let overdueOpen = 0;
  let totalResolutionHours = 0;
  let resolutionCount = 0;
  let feedbackSum = 0;
  let feedbackCount = 0;

  const byCategoryMap = new Map();
  categories.forEach((c) => byCategoryMap.set(c.category_name, { name: c.category_name, count: 0, resolved: 0, pending: 0 }));

  const byDepartmentMap = new Map();
  departments.forEach((d) =>
    byDepartmentMap.set(d.department_name, {
      name: d.department_name,
      total: 0,
      resolved: 0,
      pending: 0,
      slaMet: 0,
      slaTotal: 0,
    })
  );

  const byPriorityMap = new Map([
    ['Critical', 0],
    ['High', 0],
    ['Medium', 0],
    ['Low', 0],
  ]);

  const byStatusMap = new Map([
    ['Submitted', 0],
    ['Under Review', 0],
    ['Assigned', 0],
    ['In Progress', 0],
    ['Resolved', 0],
    ['Closed', 0],
    ['Rejected', 0],
  ]);

  const monthlyMap = new Map();

  for (const r of rows) {
    const isResolved = r.status === 'Resolved' || r.status === 'Closed';
    const isPending = r.status === 'Submitted' || r.status === 'Under Review' || r.status === 'Assigned';
    const isInProgress = r.status === 'In Progress';
    const isRejected = r.status === 'Rejected';

    if (isResolved) resolvedComplaints += 1;
    if (isPending) pendingComplaints += 1;
    if (isInProgress) inProgressComplaints += 1;
    if (isRejected) rejectedComplaints += 1;

    byStatusMap.set(r.status, (byStatusMap.get(r.status) || 0) + 1);
    byPriorityMap.set(r.priority, (byPriorityMap.get(r.priority) || 0) + 1);

    const deadlineMs = new Date(r.sla_deadline).getTime();
    const submittedMs = new Date(r.submitted_at).getTime();
    const resolvedMs = r.resolved_at ? new Date(r.resolved_at).getTime() : null;

    let metSla = false;
    if (!isRejected) {
      if (isResolved && resolvedMs) {
        slaEligible += 1;
        metSla = resolvedMs <= deadlineMs;
        if (metSla) slaMet += 1;
        totalResolutionHours += Math.max(0, (resolvedMs - submittedMs) / 3600000);
        resolutionCount += 1;
      } else if (nowMs > deadlineMs) {
        slaEligible += 1;
        overdueOpen += 1;
      }
    }

    if (r.feedback_rating != null) {
      feedbackSum += Number(r.feedback_rating);
      feedbackCount += 1;
    }

    // Category aggregation
    const catEntry = byCategoryMap.get(r.category_name) || {
      name: r.category_name,
      count: 0,
      resolved: 0,
      pending: 0,
    };
    catEntry.count += 1;
    if (isResolved) catEntry.resolved += 1;
    else if (!isRejected) catEntry.pending += 1;
    byCategoryMap.set(r.category_name, catEntry);

    // Department aggregation
    const deptKey = r.department_name || 'Unassigned';
    const deptEntry = byDepartmentMap.get(deptKey) || {
      name: deptKey,
      total: 0,
      resolved: 0,
      pending: 0,
      slaMet: 0,
      slaTotal: 0,
    };
    deptEntry.total += 1;
    if (isResolved) deptEntry.resolved += 1;
    else if (!isRejected) deptEntry.pending += 1;
    if (!isRejected && (isResolved || nowMs > deadlineMs)) {
      deptEntry.slaTotal += 1;
      if (metSla) deptEntry.slaMet += 1;
    }
    byDepartmentMap.set(deptKey, deptEntry);

    // Monthly trend aggregation
    const mKey = monthKey(r.submitted_at);
    const mEntry = monthlyMap.get(mKey) || {
      key: mKey,
      month: monthLabel(mKey),
      submitted: 0,
      resolved: 0,
      pending: 0,
    };
    mEntry.submitted += 1;
    if (isResolved) mEntry.resolved += 1;
    else if (!isRejected) mEntry.pending += 1;
    monthlyMap.set(mKey, mEntry);
  }

  const actionableTotal = Math.max(1, totalComplaints - rejectedComplaints);
  const resolutionRate = totalComplaints
    ? Number(((resolvedComplaints / actionableTotal) * 100).toFixed(1))
    : 0;
  const slaComplianceRate = slaEligible
    ? Number(((slaMet / slaEligible) * 100).toFixed(1))
    : 100;
  const avgResolutionHours = resolutionCount
    ? Number((totalResolutionHours / resolutionCount).toFixed(1))
    : 0;
  const avgFeedbackRating = feedbackCount
    ? Number((feedbackSum / feedbackCount).toFixed(2))
    : 0;

  const monthlyTrends = Array.from(monthlyMap.values()).sort((a, b) => a.key.localeCompare(b.key));
  const byCategory = Array.from(byCategoryMap.values()).filter((c) => c.count > 0 || totalComplaints === 0);
  const byDepartment = Array.from(byDepartmentMap.values())
    .filter((d) => d.total > 0 || d.name !== 'Unassigned')
    .map((d) => ({
      ...d,
      resolutionRate: d.total ? Number(((d.resolved / d.total) * 100).toFixed(1)) : 0,
      slaRate: d.slaTotal ? Number(((d.slaMet / d.slaTotal) * 100).toFixed(1)) : 100,
    }));

  const byPriority = Array.from(byPriorityMap.entries()).map(([name, value]) => ({ name, value }));
  const byStatus = Array.from(byStatusMap.entries()).map(([name, value]) => ({ name, value }));

  const mapPoints = rows
    .filter((r) => r.latitude != null && r.longitude != null)
    .map((r) => ({
      complaint_id: r.complaint_id,
      tracking_id: r.tracking_id,
      title: r.title,
      category_name: r.category_name,
      priority: r.priority,
      status: r.status,
      address: r.address,
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      submitted_at: r.submitted_at,
    }));

  return {
    kpis: {
      totalComplaints,
      pendingComplaints,
      inProgressComplaints,
      resolvedComplaints,
      rejectedComplaints,
      overdueOpen,
      resolutionRate,
      slaComplianceRate,
      slaMet,
      slaBreached: slaEligible - slaMet,
      avgResolutionHours,
      avgFeedbackRating,
      feedbackCount,
      totalUsers: users.length,
      totalCitizens: users.filter((u) => u.role === 'citizen').length,
      totalBusinesses: businesses.length,
      activeBusinesses: businesses.filter((b) => b.status === 'Active').length,
    },
    charts: {
      byCategory,
      monthlyTrends,
      byDepartment,
      byPriority,
      byStatus,
      slaBreakdown: [
        { name: 'SLA Met', value: slaMet },
        { name: 'SLA Breached / Overdue', value: Math.max(0, slaEligible - slaMet) },
        { name: 'Active Within SLA', value: Math.max(0, pendingComplaints + inProgressComplaints - overdueOpen) },
      ],
    },
    mapPoints,
    recentComplaints: rows.slice(0, 8),
  };
}

export function buildComplaintsCsv(rows) {
  const escape = (val) => {
    const str = val == null ? '' : String(val);
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'Tracking ID',
    'Title',
    'Category',
    'Priority',
    'Status',
    'Department',
    'Citizen Name',
    'Address',
    'Latitude',
    'Longitude',
    'Submitted At',
    'Resolved At',
    'SLA Deadline',
    'Feedback Rating',
  ];

  const lines = [headers.join(',')];
  for (const r of rows) {
    lines.push(
      [
        r.tracking_id,
        r.title,
        r.category_name,
        r.priority,
        r.status,
        r.department_name || 'Unassigned',
        r.citizen_name,
        r.address,
        r.latitude ?? '',
        r.longitude ?? '',
        r.submitted_at,
        r.resolved_at || '',
        r.sla_deadline,
        r.feedback_rating ?? '',
      ]
        .map(escape)
        .join(',')
    );
  }
  return lines.join('\n');
}
