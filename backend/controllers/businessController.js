import {
  listBusinesses,
  getBusinessById,
  createBusiness,
  updateBusiness,
  deleteBusiness,
  addProduct,
  updateProduct,
  deleteProduct,
} from '../services/businessService.js';

export async function list(req, res, next) {
  try {
    const isAdminAll = req.user?.role === 'admin' && req.query.includeAll === 'true';
    const isMine = req.query.mine === 'true' && req.user;
    const result = await listBusinesses({
      search: req.query.search,
      category: req.query.category,
      location: req.query.location,
      status: req.query.status,
      owner_id: isMine ? req.user.user_id : undefined,
      includeAll: isAdminAll,
      page: req.query.page,
      limit: req.query.limit,
    });
    res.json({ success: true, data: result.items, pagination: result.pagination });
  } catch (err) {
    next(err);
  }
}

export async function getById(req, res, next) {
  try {
    const shouldIncrement = req.query.trackView !== 'false';
    const business = await getBusinessById(Number(req.params.id), shouldIncrement);
    res.json({ success: true, data: business });
  } catch (err) {
    next(err);
  }
}

export async function create(req, res, next) {
  try {
    const business = await createBusiness({
      payload: req.validatedBody,
      file: req.file || null,
      owner: req.user,
    });
    res.status(201).json({
      success: true,
      message: 'Business profile registered successfully.',
      data: business,
    });
  } catch (err) {
    next(err);
  }
}

export async function update(req, res, next) {
  try {
    const business = await updateBusiness({
      businessId: Number(req.params.id),
      payload: req.validatedBody,
      file: req.file || null,
      user: req.user,
    });
    res.json({
      success: true,
      message: 'Business profile updated successfully.',
      data: business,
    });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const result = await deleteBusiness({
      businessId: Number(req.params.id),
      user: req.user,
    });
    res.json({
      success: true,
      message: 'Business deleted successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req, res, next) {
  try {
    const product = await addProduct({
      businessId: Number(req.params.id),
      payload: req.validatedBody,
      user: req.user,
    });
    res.status(201).json({
      success: true,
      message: 'Product/service added successfully.',
      data: product,
    });
  } catch (err) {
    next(err);
  }
}

export async function editProduct(req, res, next) {
  try {
    const product = await updateProduct({
      productId: Number(req.params.id),
      payload: req.validatedBody,
      user: req.user,
    });
    res.json({
      success: true,
      message: 'Product/service updated successfully.',
      data: product,
    });
  } catch (err) {
    next(err);
  }
}

export async function removeProduct(req, res, next) {
  try {
    const result = await deleteProduct({
      productId: Number(req.params.id),
      user: req.user,
    });
    res.json({
      success: true,
      message: 'Product/service deleted successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
