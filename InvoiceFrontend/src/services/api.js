import axios from 'axios';

// Backend API URL, can be changed based where we run it
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5103'; // Backend API URL

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add session ID to requests if available
api.interceptors.request.use(
  (config) => {
    const sessionId = localStorage.getItem('sessionId');
    if (sessionId) {
      config.headers['X-Session-Id'] = sessionId;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
      console.error('Canmot connect to backend API.', API_BASE_URL);
      console.error('Start the backend.');
    } else if (error.response) {
      console.error('API Error:', error.response.status, error.response.data);
    } else {
      console.error('API Error:', error.message);
    }
    return Promise.reject(error);
  }
);

// Customers API
export const customersAPI = {
  getAll: () => api.get('/customers'),
  getById: (id) => api.get(`/customers/${id}`),
  create: (customer) => api.post('/customers', customer),
  update: (id, customer) => api.put(`/customers/${id}`, customer),
  delete: (id) => api.delete(`/customers/${id}`),
};

// Invoices API
export const invoicesAPI = {
  getAll: () => api.get('/invoices'),
  getById: (id) => api.get(`/invoices/${id}`),
  create: (invoice) => api.post('/invoices', invoice),
  update: (id, invoice) => api.put(`/invoices/${id}`, invoice),
  delete: (id) => api.delete(`/invoices/${id}`),
  calculate: (invoice) => api.post('/invoices/calculate', invoice),
};

// Settings API
export const settingsAPI = {
  get: () => api.get('/settings'),
  update: (settings) => api.put('/settings', settings),
};

// Dashboard API
export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
};

// Invoice actions
export const invoiceActionsAPI = {
  duplicate: (id) => api.post(`/invoices/${id}/duplicate`),
};

// Products API
export const productsAPI = {
  getAll: () => api.get('/products'),
  getById: (id) => api.get(`/products/${id}`),
  create: (product) => api.post('/products', product),
  update: (id, product) => api.put(`/products/${id}`, product),
  delete: (id) => api.delete(`/products/${id}`),
};

// Expenses API
export const expensesAPI = {
  getAll: () => api.get('/expenses'),
  getById: (id) => api.get(`/expenses/${id}`),
  create: (expense) => api.post('/expenses', expense),
  update: (id, expense) => api.put(`/expenses/${id}`, expense),
  delete: (id) => api.delete(`/expenses/${id}`),
  getByDateRange: (startDate, endDate) => api.get(`/expenses?startDate=${startDate}&endDate=${endDate}`),
};

// Reports API
export const reportsAPI = {
  getSummary: (startDate, endDate) => api.get(`/reports/summary?startDate=${startDate}&endDate=${endDate}`),
  getRevenue: (startDate, endDate) => api.get(`/reports/revenue?startDate=${startDate}&endDate=${endDate}`),
  getExpenses: (startDate, endDate) => api.get(`/reports/expenses?startDate=${startDate}&endDate=${endDate}`),
  getProfitLoss: (startDate, endDate) => api.get(`/reports/profit-loss?startDate=${startDate}&endDate=${endDate}`),
};

// Auth API
export const authAPI = {
  login: (username, password) => api.post('/auth/login', { username, password }),
  logout: () => api.post('/auth/logout'),
  getCurrentUser: () => api.get('/auth/me'),
};

// Users API (Admin only)
export const usersAPI = {
  getAll: () => api.get('/users'),
  getById: (id) => api.get(`/users/${id}`),
  create: (user) => api.post('/users', user),
  update: (id, user) => api.put(`/users/${id}`, user),
  delete: (id) => api.delete(`/users/${id}`),
};

// Staff Profiles API
export const staffProfilesAPI = {
  getAll: () => api.get('/staff-profiles'),
  getById: (id) => api.get(`/staff-profiles/${id}`),
  create: (profile) => api.post('/staff-profiles', profile),
  update: (id, profile) => api.put(`/staff-profiles/${id}`, profile),
  delete: (id) => api.delete(`/staff-profiles/${id}`),
  getSummary: () => api.get('/staff-profiles/summary'),
};

export default api;

