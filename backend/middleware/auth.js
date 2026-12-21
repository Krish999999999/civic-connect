import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { queryOne } from '../config/db.js';

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.user_id,
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    const token = header.slice(7).trim();
    const payload = jwt.verify(token, env.jwtSecret);

    const user = await queryOne(
      `SELECT user_id, full_name, email, phone, role, is_active, created_at
       FROM users WHERE user_id = ?`,
      [payload.sub]
    );

    if (!user || !user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Account not found or has been deactivated.',
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    if (header.startsWith('Bearer ')) {
      const token = header.slice(7).trim();
      const payload = jwt.verify(token, env.jwtSecret);
      const user = await queryOne(
        `SELECT user_id, full_name, email, phone, role, is_active, created_at
         FROM users WHERE user_id = ?`,
        [payload.sub]
      );
      if (user && user.is_active) {
        req.user = user;
      }
    }
  } catch {
    // Ignore invalid optional tokens
  }
  next();
}
