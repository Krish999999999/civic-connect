import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('civicconnect_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthRoute =
      error.config?.url?.includes('/auth/login') || error.config?.url?.includes('/auth/register');
    if (error.response?.status === 401 && !isAuthRoute) {
      localStorage.removeItem('civicconnect_token');
      localStorage.removeItem('civicconnect_user');
      if (window.location.pathname !== '/login') {
        window.dispatchEvent(new CustomEvent('civicconnect:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  return err?.response?.data?.message || err?.message || fallback;
}

export function resolveAssetUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return path;
}

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  profile: () => api.get('/auth/profile'),
  updateProfile: (payload) => api.put('/auth/profile', payload),
  changePassword: (payload) => api.patch('/auth/password', payload),
  publicStats: () => api.get('/auth/public-stats'),
};

export const metaApi = {
  categories: () => api.get('/meta/categories'),
  departments: () => api.get('/meta/departments'),
  businessCategories: () => api.get('/meta/business-categories'),
};

export const complaintApi = {
  list: (params) => api.get('/complaints', { params }),
  get: (id) => api.get(`/complaints/${id}`),
  create: (formData) =>
    api.post('/complaints', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateStatus: (id, payload) => api.patch(`/complaints/${id}/status`, payload),
  assign: (id, payload) => api.patch(`/complaints/${id}/assign`, payload),
  feedback: (id, payload) => api.post(`/complaints/${id}/feedback`, payload),
  remove: (id) => api.delete(`/complaints/${id}`),
};

export const adminApi = {
  dashboard: (params) => api.get('/admin/dashboard', { params }),
  analytics: (params) => api.get('/admin/analytics', { params }),
  exportCsv: (params) =>
    api.get('/admin/reports', {
      params: { ...params, format: 'csv' },
      responseType: 'blob',
    }),
  users: (params) => api.get('/admin/users', { params }),
  updateUser: (id, payload) => api.patch(`/admin/users/${id}`, payload),
  departments: () => api.get('/admin/departments'),
  createDepartment: (payload) => api.post('/admin/departments', payload),
  updateDepartment: (id, payload) => api.put(`/admin/departments/${id}`, payload),
  deleteDepartment: (id) => api.delete(`/admin/departments/${id}`),
  updateBusinessStatus: (id, status) => api.patch(`/admin/businesses/${id}/status`, { status }),
};

export const businessApi = {
  list: (params) => api.get('/businesses', { params }),
  get: (id, params) => api.get(`/businesses/${id}`, { params }),
  create: (formData) =>
    api.post('/businesses', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  update: (id, formData) =>
    api.put(`/businesses/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  remove: (id) => api.delete(`/businesses/${id}`),
  addProduct: (businessId, payload) => api.post(`/businesses/${businessId}/products`, payload),
  updateProduct: (productId, payload) => api.put(`/products/${productId}`, payload),
  deleteProduct: (productId) => api.delete(`/products/${productId}`),
};
