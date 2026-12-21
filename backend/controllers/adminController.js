import { query, queryOne, execute, insertReturning } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  getAdminAnalytics,
  getFilteredComplaintDataset,
  buildComplaintsCsv,
} from '../services/analyticsService.js';

export async function dashboard(req, res, next) {
  try {
    const data = await getAdminAnalytics(req.query);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function analytics(req, res, next) {
  try {
    const data = await getAdminAnalytics(req.query);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
}

export async function reports(req, res, next) {
  try {
    const rows = await getFilteredComplaintDataset(req.query);
    if (req.query.format === 'csv') {
      const csv = buildComplaintsCsv(rows);
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="civicconnect-report-${new Date().toISOString().slice(0, 10)}.csv"`
      );
      return res.send(csv);
    }

    res.json({
      success: true,
      data: rows,
      meta: { total: rows.length, generatedAt: new Date().toISOString() },
    });
  } catch (err) {
    next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const { role, search } = req.query;
    const conditions = [];
    const params = [];

    if (role && role !== 'all') {
      conditions.push('u.role = ?');
      params.push(role);
    }
    if (search && search.trim()) {
      const p = `%${search.trim().toLowerCase()}%`;
      conditions.push('(LOWER(u.full_name) LIKE ? OR LOWER(u.email) LIKE ?)');
      params.push(p, p);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const users = await query(
      `SELECT u.user_id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at,
              (SELECT COUNT(*) FROM complaints c WHERE c.user_id = u.user_id) AS complaint_count,
              (SELECT COUNT(*) FROM businesses b WHERE b.owner_id = u.user_id) AS business_count
       FROM users u
       ${where}
       ORDER BY u.created_at DESC`,
      params
    );
    res.json({
      success: true,
      data: users.map((u) => ({
        ...u,
        is_active: Boolean(u.is_active),
        complaint_count: Number(u.complaint_count || 0),
        business_count: Number(u.business_count || 0),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req, res, next) {
  try {
    const userId = Number(req.params.id);
    const existing = await queryOne(`SELECT * FROM users WHERE user_id = ?`, [userId]);
    if (!existing) throw new AppError('User not found.', 404);

    if (userId === req.user.user_id && req.validatedBody.is_active === false) {
      throw new AppError('You cannot deactivate your own administrator account.', 400);
    }

    const nextRole = req.validatedBody.role ?? existing.role;
    const nextActive =
      req.validatedBody.is_active === undefined
        ? existing.is_active
        : req.validatedBody.is_active
          ? 1
          : 0;

    await execute(`UPDATE users SET role = ?, is_active = ? WHERE user_id = ?`, [
      nextRole,
      nextActive,
      userId,
    ]);

    const updated = await queryOne(
      `SELECT user_id, full_name, email, phone, role, is_active, created_at FROM users WHERE user_id = ?`,
      [userId]
    );
    res.json({
      success: true,
      message: 'User updated successfully.',
      data: { ...updated, is_active: Boolean(updated.is_active) },
    });
  } catch (err) {
    next(err);
  }
}

export async function listDepartments(_req, res, next) {
  try {
    const departments = await query(
      `SELECT d.*,
              (SELECT COUNT(DISTINCT ca.complaint_id)
               FROM complaint_assignments ca
               WHERE ca.department_id = d.department_id) AS assigned_count,
              (SELECT COUNT(DISTINCT ca.complaint_id)
               FROM complaint_assignments ca
               JOIN complaints c ON c.complaint_id = ca.complaint_id
               WHERE ca.department_id = d.department_id
                 AND c.status IN ('Resolved', 'Closed')) AS resolved_count
       FROM departments d
       ORDER BY d.department_name ASC`
    );
    res.json({
      success: true,
      data: departments.map((d) => ({
        ...d,
        assigned_count: Number(d.assigned_count || 0),
        resolved_count: Number(d.resolved_count || 0),
      })),
    });
  } catch (err) {
    next(err);
  }
}

export async function createDepartment(req, res, next) {
  try {
    const { department_name, description, contact_email } = req.validatedBody;
    const existing = await queryOne(
      `SELECT department_id FROM departments WHERE LOWER(department_name) = LOWER(?)`,
      [department_name]
    );
    if (existing) {
      throw new AppError('A department with this name already exists.', 409);
    }
    const id = await insertReturning(
      `INSERT INTO departments (department_name, description, contact_email, created_at)
       VALUES (?, ?, ?, ?)`,
      [department_name, description || '', contact_email || null, new Date().toISOString()],
      'department_id'
    );
    const dept = await queryOne(`SELECT * FROM departments WHERE department_id = ?`, [id]);
    res.status(201).json({
      success: true,
      message: 'Department created successfully.',
      data: dept,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateDepartment(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne(`SELECT * FROM departments WHERE department_id = ?`, [id]);
    if (!existing) throw new AppError('Department not found.', 404);

    const { department_name, description, contact_email } = req.validatedBody;
    await execute(
      `UPDATE departments SET department_name = ?, description = ?, contact_email = ? WHERE department_id = ?`,
      [department_name, description ?? existing.description, contact_email ?? existing.contact_email, id]
    );
    const dept = await queryOne(`SELECT * FROM departments WHERE department_id = ?`, [id]);
    res.json({
      success: true,
      message: 'Department updated successfully.',
      data: dept,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteDepartment(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne(`SELECT * FROM departments WHERE department_id = ?`, [id]);
    if (!existing) throw new AppError('Department not found.', 404);

    const assigned = await queryOne(
      `SELECT COUNT(*) AS count FROM complaint_assignments WHERE department_id = ?`,
      [id]
    );
    if (Number(assigned?.count || 0) > 0) {
      throw new AppError(
        'Cannot delete a department that has historical complaint assignments.',
        409
      );
    }

    await execute(`DELETE FROM departments WHERE department_id = ?`, [id]);
    res.json({ success: true, message: 'Department deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

export async function updateBusinessStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const existing = await queryOne(`SELECT * FROM businesses WHERE business_id = ?`, [id]);
    if (!existing) throw new AppError('Business not found.', 404);

    await execute(`UPDATE businesses SET status = ?, updated_at = ? WHERE business_id = ?`, [
      req.validatedBody.status,
      new Date().toISOString(),
      id,
    ]);
    const updated = await queryOne(`SELECT * FROM businesses WHERE business_id = ?`, [id]);
    res.json({
      success: true,
      message: `Business status set to ${req.validatedBody.status}.`,
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}
