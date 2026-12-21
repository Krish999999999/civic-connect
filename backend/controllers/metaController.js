import { query } from '../config/db.js';

export async function getCategories(_req, res, next) {
  try {
    const categories = await query(`SELECT * FROM categories ORDER BY category_id ASC`);
    res.json({ success: true, data: categories });
  } catch (err) {
    next(err);
  }
}

export async function getDepartments(_req, res, next) {
  try {
    const departments = await query(`SELECT * FROM departments ORDER BY department_name ASC`);
    res.json({ success: true, data: departments });
  } catch (err) {
    next(err);
  }
}

export async function getBusinessCategories(_req, res, next) {
  try {
    const rows = await query(`SELECT DISTINCT category FROM businesses ORDER BY category ASC`);
    res.json({ success: true, data: rows.map((r) => r.category) });
  } catch (err) {
    next(err);
  }
}
