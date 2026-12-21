import {
  listComplaints,
  getComplaintDetail,
  createComplaint,
  updateComplaintStatus,
  assignComplaint,
  submitFeedback,
  deleteComplaint,
} from '../services/complaintService.js';

export async function create(req, res, next) {
  try {
    const { complaint, duplicateWarning } = await createComplaint({
      payload: req.validatedBody,
      files: req.files || [],
      user: req.user,
    });
    res.status(201).json({
      success: true,
      message: `Complaint submitted successfully. Tracking ID: ${complaint.tracking_id}`,
      data: complaint,
      warning: duplicateWarning || null,
    });
  } catch (err) {
    next(err);
  }
}

export async function list(req, res, next) {
  try {
    const result = await listComplaints({
      user: req.user,
      scope: req.query.scope,
      status: req.query.status,
      category_id: req.query.category_id,
      priority: req.query.priority,
      department_id: req.query.department_id,
      search: req.query.search,
      date_from: req.query.date_from,
      date_to: req.query.date_to,
      sort: req.query.sort,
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
    const complaint = await getComplaintDetail(req.params.id, req.user);
    res.json({ success: true, data: complaint });
  } catch (err) {
    next(err);
  }
}

export async function updateStatus(req, res, next) {
  try {
    const complaint = await updateComplaintStatus({
      complaintId: Number(req.params.id),
      payload: req.validatedBody,
      adminUser: req.user,
    });
    res.json({
      success: true,
      message: `Complaint status updated to ${complaint.status}.`,
      data: complaint,
    });
  } catch (err) {
    next(err);
  }
}

export async function assign(req, res, next) {
  try {
    const complaint = await assignComplaint({
      complaintId: Number(req.params.id),
      payload: req.validatedBody,
      adminUser: req.user,
    });
    res.json({
      success: true,
      message: 'Complaint assigned successfully.',
      data: complaint,
    });
  } catch (err) {
    next(err);
  }
}

export async function addFeedback(req, res, next) {
  try {
    const complaint = await submitFeedback({
      complaintId: Number(req.params.id),
      payload: req.validatedBody,
      user: req.user,
    });
    res.status(201).json({
      success: true,
      message: 'Thank you for your feedback!',
      data: complaint,
    });
  } catch (err) {
    next(err);
  }
}

export async function remove(req, res, next) {
  try {
    const result = await deleteComplaint({
      complaintId: Number(req.params.id),
      user: req.user,
    });
    res.json({
      success: true,
      message: 'Complaint deleted successfully.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
