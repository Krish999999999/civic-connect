import bcrypt from 'bcryptjs';
import { query, queryOne, execute, insertReturning } from '../config/db.js';
import { signToken } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

export async function register(req, res, next) {
  try {
    const { full_name, email, password, phone, role } = req.validatedBody;
    const normalizedEmail = email.toLowerCase();

    const existing = await queryOne(`SELECT user_id FROM users WHERE LOWER(email) = ?`, [normalizedEmail]);
    if (existing) {
      throw new AppError('An account with this email address already exists.', 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const createdAt = new Date().toISOString();
    const safeRole = role === 'business_owner' ? 'business_owner' : 'citizen';

    const userId = await insertReturning(
      `INSERT INTO users (full_name, email, password_hash, phone, role, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, 1, ?)`,
      [full_name, normalizedEmail, passwordHash, phone || null, safeRole, createdAt],
      'user_id'
    );

    const user = await queryOne(
      `SELECT user_id, full_name, email, phone, role, is_active, created_at FROM users WHERE user_id = ?`,
      [userId]
    );
    const token = signToken(user);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      data: { token, user },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.validatedBody;
    const normalizedEmail = email.toLowerCase();

    const user = await queryOne(
      `SELECT user_id, full_name, email, password_hash, phone, role, is_active, created_at
       FROM users WHERE LOWER(email) = ?`,
      [normalizedEmail]
    );

    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }
    if (!user.is_active) {
      throw new AppError('This account has been suspended. Please contact the administrator.', 403);
    }

    const matches = await bcrypt.compare(password, user.password_hash);
    if (!matches) {
      throw new AppError('Invalid email or password.', 401);
    }

    const { password_hash: _removed, ...safeUser } = user;
    const token = signToken(safeUser);

    res.json({
      success: true,
      message: 'Login successful.',
      data: { token, user: safeUser },
    });
  } catch (err) {
    next(err);
  }
}

export async function getProfile(req, res, next) {
  try {
    const user = req.user;
    let stats = {};

    if (user.role === 'citizen') {
      const counts = await queryOne(
        `SELECT COUNT(*) AS total,
                SUM(CASE WHEN status IN ('Resolved', 'Closed') THEN 1 ELSE 0 END) AS resolved,
                SUM(CASE WHEN status IN ('Submitted', 'Under Review', 'Assigned', 'In Progress') THEN 1 ELSE 0 END) AS open_count
         FROM complaints WHERE user_id = ?`,
        [user.user_id]
      );
      stats = {
        totalComplaints: Number(counts?.total || 0),
        resolvedComplaints: Number(counts?.resolved || 0),
        openComplaints: Number(counts?.open_count || 0),
      };
    } else if (user.role === 'business_owner') {
      const biz = await queryOne(
        `SELECT business_id, business_name, status, views_count FROM businesses WHERE owner_id = ?`,
        [user.user_id]
      );
      stats = { hasBusiness: Boolean(biz), business: biz || null };
    } else if (user.role === 'admin') {
      const c = await queryOne(`SELECT COUNT(*) AS total FROM complaints`);
      const u = await queryOne(`SELECT COUNT(*) AS total FROM users`);
      stats = { totalComplaints: Number(c?.total || 0), totalUsers: Number(u?.total || 0) };
    }

    res.json({
      success: true,
      data: { user, stats },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const { full_name, phone } = req.validatedBody;
    await execute(`UPDATE users SET full_name = ?, phone = ? WHERE user_id = ?`, [
      full_name,
      phone || null,
      req.user.user_id,
    ]);
    const updated = await queryOne(
      `SELECT user_id, full_name, email, phone, role, is_active, created_at FROM users WHERE user_id = ?`,
      [req.user.user_id]
    );
    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user: updated },
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { current_password, new_password } = req.validatedBody;
    const row = await queryOne(`SELECT password_hash FROM users WHERE user_id = ?`, [req.user.user_id]);
    const matches = await bcrypt.compare(current_password, row.password_hash);
    if (!matches) {
      throw new AppError('Current password is incorrect.', 400);
    }
    const newHash = await bcrypt.hash(new_password, 10);
    await execute(`UPDATE users SET password_hash = ? WHERE user_id = ?`, [newHash, req.user.user_id]);
    res.json({
      success: true,
      message: 'Password changed successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getPublicStats(_req, res, next) {
  try {
    const [cRow, bRow, dRow] = await Promise.all([
      queryOne(`
        SELECT COUNT(*) AS total,
               SUM(CASE WHEN status IN ('Resolved', 'Closed') THEN 1 ELSE 0 END) AS resolved
        FROM complaints
      `),
      queryOne(`SELECT COUNT(*) AS total FROM businesses WHERE status = 'Active'`),
      queryOne(`SELECT COUNT(*) AS total FROM departments`),
    ]);

    const total = Number(cRow?.total || 0);
    const resolved = Number(cRow?.resolved || 0);
    const avgRow = await query(`SELECT AVG(rating) AS avg_rating FROM feedback`);

    res.json({
      success: true,
      data: {
        totalComplaints: total,
        resolvedComplaints: resolved,
        resolutionRate: total ? Number(((resolved / total) * 100).toFixed(1)) : 0,
        activeBusinesses: Number(bRow?.total || 0),
        departments: Number(dRow?.total || 0),
        satisfactionRating: avgRow[0]?.avg_rating ? Number(Number(avgRow[0].avg_rating).toFixed(1)) : 4.6,
      },
    });
  } catch (err) {
    next(err);
  }
}
