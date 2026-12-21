import { query, queryOne, execute, insertReturning } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';

export async function listBusinesses({ search, category, location, owner_id, status, page = 1, limit = 12, includeAll = false }) {
  const conditions = [];
  const params = [];

  if (!includeAll && !owner_id) {
    conditions.push(`b.status = 'Active'`);
  } else if (status && status !== 'all') {
    conditions.push(`b.status = ?`);
    params.push(status);
  }

  if (owner_id) {
    conditions.push(`b.owner_id = ?`);
    params.push(Number(owner_id));
  }

  if (category && category !== 'all') {
    conditions.push(`LOWER(b.category) = LOWER(?)`);
    params.push(category);
  }

  if (location && location.trim()) {
    conditions.push(`LOWER(b.address) LIKE ?`);
    params.push(`%${location.trim().toLowerCase()}%`);
  }

  if (search && search.trim()) {
    const pattern = `%${search.trim().toLowerCase()}%`;
    conditions.push(`(LOWER(b.business_name) LIKE ? OR LOWER(b.description) LIKE ? OR LOWER(b.category) LIKE ? OR LOWER(b.address) LIKE ?)`);
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(limit) || 12));
  const offset = (pageNum - 1) * pageSize;

  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM businesses b ${whereClause}`, params);
  const total = Number(countRow?.total || 0);

  const items = await query(
    `SELECT b.*, u.full_name AS owner_name,
            (SELECT COUNT(*) FROM products p WHERE p.business_id = b.business_id) AS product_count
     FROM businesses b
     JOIN users u ON u.user_id = b.owner_id
     ${whereClause}
     ORDER BY b.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  return {
    items: items.map((b) => ({
      ...b,
      latitude: b.latitude != null ? Number(b.latitude) : null,
      longitude: b.longitude != null ? Number(b.longitude) : null,
      product_count: Number(b.product_count || 0),
    })),
    pagination: {
      page: pageNum,
      limit: pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    },
  };
}

export async function getBusinessById(businessId, incrementView = false) {
  if (incrementView) {
    await execute(`UPDATE businesses SET views_count = views_count + 1 WHERE business_id = ?`, [businessId]);
  }

  const business = await queryOne(
    `SELECT b.*, u.full_name AS owner_name, u.email AS owner_email
     FROM businesses b
     JOIN users u ON u.user_id = b.owner_id
     WHERE b.business_id = ?`,
    [businessId]
  );
  if (!business) {
    throw new AppError('Business not found.', 404);
  }

  const products = await query(
    `SELECT * FROM products WHERE business_id = ? ORDER BY created_at DESC`,
    [businessId]
  );

  return {
    ...business,
    latitude: business.latitude != null ? Number(business.latitude) : null,
    longitude: business.longitude != null ? Number(business.longitude) : null,
    products: products.map((p) => ({ ...p, price: Number(p.price) })),
  };
}

export async function createBusiness({ payload, file, owner }) {
  const existing = await queryOne(`SELECT business_id FROM businesses WHERE owner_id = ?`, [owner.user_id]);
  if (existing && owner.role !== 'admin') {
    throw new AppError('You already have a registered business profile. Update it instead.', 409);
  }

  const nowIso = new Date().toISOString();
  const imageUrl = file ? `/uploads/businesses/${file.filename}` : null;

  const businessId = await insertReturning(
    `INSERT INTO businesses (
      owner_id, business_name, category, description, address, latitude, longitude,
      phone, email, operating_hours, image_url, status, views_count, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active', 0, ?, ?)`,
    [
      owner.user_id,
      payload.business_name,
      payload.category,
      payload.description || '',
      payload.address,
      payload.latitude ?? null,
      payload.longitude ?? null,
      payload.phone || null,
      payload.email || null,
      payload.operating_hours || null,
      imageUrl,
      nowIso,
      nowIso,
    ],
    'business_id'
  );

  return getBusinessById(businessId, false);
}

export async function updateBusiness({ businessId, payload, file, user }) {
  const existing = await queryOne(`SELECT * FROM businesses WHERE business_id = ?`, [businessId]);
  if (!existing) {
    throw new AppError('Business not found.', 404);
  }
  if (user.role !== 'admin' && existing.owner_id !== user.user_id) {
    throw new AppError('You do not have permission to edit this business.', 403);
  }

  const nowIso = new Date().toISOString();
  const imageUrl = file ? `/uploads/businesses/${file.filename}` : existing.image_url;

  await execute(
    `UPDATE businesses
     SET business_name = ?, category = ?, description = ?, address = ?,
         latitude = ?, longitude = ?, phone = ?, email = ?, operating_hours = ?,
         image_url = ?, updated_at = ?
     WHERE business_id = ?`,
    [
      payload.business_name,
      payload.category,
      payload.description ?? existing.description,
      payload.address,
      payload.latitude ?? existing.latitude,
      payload.longitude ?? existing.longitude,
      payload.phone ?? existing.phone,
      payload.email ?? existing.email,
      payload.operating_hours ?? existing.operating_hours,
      imageUrl,
      nowIso,
      businessId,
    ]
  );

  return getBusinessById(businessId, false);
}

export async function deleteBusiness({ businessId, user }) {
  const existing = await queryOne(`SELECT * FROM businesses WHERE business_id = ?`, [businessId]);
  if (!existing) {
    throw new AppError('Business not found.', 404);
  }
  if (user.role !== 'admin' && existing.owner_id !== user.user_id) {
    throw new AppError('You do not have permission to delete this business.', 403);
  }
  await execute(`DELETE FROM businesses WHERE business_id = ?`, [businessId]);
  return { deleted: true, business_id: businessId };
}

export async function addProduct({ businessId, payload, user }) {
  const business = await queryOne(`SELECT * FROM businesses WHERE business_id = ?`, [businessId]);
  if (!business) {
    throw new AppError('Business not found.', 404);
  }
  if (user.role !== 'admin' && business.owner_id !== user.user_id) {
    throw new AppError('You do not have permission to add products to this business.', 403);
  }

  const nowIso = new Date().toISOString();
  const productId = await insertReturning(
    `INSERT INTO products (business_id, product_name, description, price, availability, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      businessId,
      payload.product_name,
      payload.description || '',
      payload.price,
      payload.availability || 'In Stock',
      nowIso,
    ],
    'product_id'
  );

  const product = await queryOne(`SELECT * FROM products WHERE product_id = ?`, [productId]);
  return { ...product, price: Number(product.price) };
}

export async function updateProduct({ productId, payload, user }) {
  const product = await queryOne(
    `SELECT p.*, b.owner_id
     FROM products p
     JOIN businesses b ON b.business_id = p.business_id
     WHERE p.product_id = ?`,
    [productId]
  );
  if (!product) {
    throw new AppError('Product not found.', 404);
  }
  if (user.role !== 'admin' && product.owner_id !== user.user_id) {
    throw new AppError('You do not have permission to edit this product.', 403);
  }

  await execute(
    `UPDATE products
     SET product_name = ?, description = ?, price = ?, availability = ?
     WHERE product_id = ?`,
    [
      payload.product_name,
      payload.description ?? product.description,
      payload.price,
      payload.availability || product.availability,
      productId,
    ]
  );

  const updated = await queryOne(`SELECT * FROM products WHERE product_id = ?`, [productId]);
  return { ...updated, price: Number(updated.price) };
}

export async function deleteProduct({ productId, user }) {
  const product = await queryOne(
    `SELECT p.*, b.owner_id
     FROM products p
     JOIN businesses b ON b.business_id = p.business_id
     WHERE p.product_id = ?`,
    [productId]
  );
  if (!product) {
    throw new AppError('Product not found.', 404);
  }
  if (user.role !== 'admin' && product.owner_id !== user.user_id) {
    throw new AppError('You do not have permission to delete this product.', 403);
  }

  await execute(`DELETE FROM products WHERE product_id = ?`, [productId]);
  return { deleted: true, product_id: productId };
}
