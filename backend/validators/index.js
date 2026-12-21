import { z } from 'zod';

export const COMPLAINT_STATUSES = [
  'Submitted',
  'Under Review',
  'Assigned',
  'In Progress',
  'Resolved',
  'Closed',
  'Rejected',
];

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const BUSINESS_STATUSES = ['Active', 'Pending', 'Suspended'];

export const PRODUCT_AVAILABILITY = [
  'In Stock',
  'Out of Stock',
  'Available',
  'Unavailable',
  'On Order',
];

export const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email address is required').max(160),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  role: z.enum(['citizen', 'business_owner']).optional().default('citizen'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email address is required'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
});

export const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: z.string().min(6, 'New password must be at least 6 characters').max(100),
});

export const createComplaintSchema = z.object({
  title: z.string().trim().min(4, 'Title must be at least 4 characters').max(200),
  description: z.string().trim().min(10, 'Please provide at least 10 characters describing the issue').max(4000),
  category_id: z.coerce.number().int().positive('Please select a valid category'),
  priority: z.enum(COMPLAINT_PRIORITIES).optional().default('Medium'),
  address: z.string().trim().min(4, 'Location/address is required').max(255),
  latitude: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().min(-90).max(90).nullable().optional()
  ),
  longitude: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().min(-180).max(180).nullable().optional()
  ),
});

export const updateComplaintStatusSchema = z.object({
  status: z.enum(COMPLAINT_STATUSES),
  remarks: z.string().trim().max(1000).optional().or(z.literal('')),
  rejection_reason: z.string().trim().max(1000).optional().or(z.literal('')),
  priority: z.enum(COMPLAINT_PRIORITIES).optional(),
  sla_deadline: z.string().trim().optional().or(z.literal('')),
});

export const assignComplaintSchema = z.object({
  department_id: z.coerce.number().int().positive('Valid department is required'),
  assigned_to: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().int().positive().nullable().optional()
  ),
  priority: z.enum(COMPLAINT_PRIORITIES).optional(),
  sla_deadline: z.string().trim().optional().or(z.literal('')),
  remarks: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const feedbackSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5').max(5),
  comments: z.string().trim().max(1000).optional().or(z.literal('')),
});

export const businessSchema = z.object({
  business_name: z.string().trim().min(2, 'Business name is required').max(160),
  category: z.string().trim().min(2, 'Category is required').max(80),
  description: z.string().trim().max(3000).optional().or(z.literal('')),
  address: z.string().trim().min(4, 'Address is required').max(255),
  latitude: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().min(-90).max(90).nullable().optional()
  ),
  longitude: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
    z.number().min(-180).max(180).nullable().optional()
  ),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  email: z.string().trim().email('Valid email required').optional().or(z.literal('')),
  operating_hours: z.string().trim().max(160).optional().or(z.literal('')),
});

export const productSchema = z.object({
  product_name: z.string().trim().min(2, 'Product/service name is required').max(160),
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  price: z.coerce.number().min(0, 'Price cannot be negative').max(1000000),
  availability: z.enum(PRODUCT_AVAILABILITY).optional().default('In Stock'),
});

export const departmentSchema = z.object({
  department_name: z.string().trim().min(2, 'Department name is required').max(120),
  description: z.string().trim().max(1000).optional().or(z.literal('')),
  contact_email: z.string().trim().email('Valid email required').optional().or(z.literal('')),
});

export const adminUpdateUserSchema = z.object({
  role: z.enum(['citizen', 'admin', 'business_owner']).optional(),
  is_active: z.boolean().optional(),
});

export const adminUpdateBusinessStatusSchema = z.object({
  status: z.enum(BUSINESS_STATUSES),
});
