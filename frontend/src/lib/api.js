import axios from 'axios';

export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

const normalizeApiBaseUrl = (url) => {
  const fallbackUrl = 'http://localhost:8000/api';
  const trimmedUrl = (url || fallbackUrl).trim().replace(/\/+$/, '');

  return trimmedUrl.endsWith('/api') ? trimmedUrl : `${trimmedUrl}/api`;
};

export const API_BASE_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);
const bypassAuth = import.meta.env.VITE_BYPASS_HOME_AUTH === 'true';

const api = axios.create({
  baseURL: API_BASE_URL,
  ...(DEMO_MODE && { adapter: async (config) => (await import('./demo/adapter.js')).demoAdapter(config) }),
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    config.headers = config.headers || {};
    config.headers['Accept'] = 'application/json';

    const token = localStorage.getItem(DEMO_MODE ? 'demo-token' : 'token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth errors and Laravel response envelopes
api.interceptors.response.use(
  (response) => {
    // Seamless adapter for Laravel standardized envelopes { success: true, data: { ... } }
    if (
      response.data &&
      typeof response.data === 'object' &&
      response.data.data &&
      typeof response.data.data === 'object' &&
      !Array.isArray(response.data.data)
    ) {
      Object.keys(response.data.data).forEach((key) => {
        if (response.data[key] === undefined) {
          response.data[key] = response.data.data[key];
        }
      });
    }
    return response;
  },
  (error) => {
    if (!DEMO_MODE && error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');

      if (!bypassAuth) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  signup: (payload) => api.post('/auth/signup', payload),
  verify: () => api.get('/auth/verify'),
};

// Students API
export const studentsAPI = {
  getAll: (params) => api.get('/students', { params }),
  getByCnic: (cnic) => api.get(`/students/${cnic}`),
  create: (data) => api.post('/students', data),
  update: (id, data) => api.put(`/students/${id}`, data),
  delete: (id) => api.delete(`/students/${id}`),
  getStats: () => api.get('/students/stats/overview'),
  toggleStatus: (id) => api.put(`/enrollments/${id}/toggle-status`),
};

// Courses API
export const coursesAPI = {
  getAll: (params) => api.get('/courses', { params }),
  getById: (id) => api.get(`/courses/${id}`),
  create: (data) => api.post('/courses', data),
  update: (id, data) => api.put(`/courses/${id}`, data),
  delete: (id) => api.delete(`/courses/${id}`),
};

// Enrollments API
export const enrollmentsAPI = {
  getAll: (params) => api.get('/enrollments', { params }),
  getById: (id) => api.get(`/enrollments/${id}`),
  create: (data) => api.post('/enrollments', data),
  update: (id, data) => api.put(`/enrollments/${id}`, data),
  enroll: (id, data) => api.put(`/enrollments/${id}/enroll`, data),
  delete: (id) => api.delete(`/enrollments/${id}`),
  getStats: () => api.get('/enrollments/stats/overview'),
  toggleStatus: (id) => api.put(`/enrollments/${id}/toggle-status`),
};

// Fees API
export const feesAPI = {
  getAll: (params) => api.get('/fees', { params }),
  getByEnrollment: (enrollmentId) => api.get(`/fees/enrollment/${enrollmentId}`),
  create: (data) => api.post('/fees', data),
  update: (id, data) => api.put(`/fees/${id}`, data),
  delete: (id) => api.delete(`/fees/${id}`),
};

// Results API
export const resultsAPI = {
  getAll: (params) => api.get('/results', { params }),
  create: (data) => api.post('/results', data),
  update: (id, data) => api.put(`/results/${id}`, data),
  delete: (id) => api.delete(`/results/${id}`),
};

// Certificates API
export const certificatesAPI = {
  getAll: (params) => api.get('/certificates', { params }),
  getGenerated: (params) => api.get('/certificates/generated', { params }),
  generate: (data) => api.post('/certificates/generate', data),
  getDownloadUrl: (certificateNumber) => {
    const cleanNumber = String(certificateNumber || '').trim();
    const fileName = cleanNumber.endsWith('.pdf') ? cleanNumber : `${cleanNumber}.pdf`;
    return `${API_BASE_URL}/certificates/download/${fileName}`;
  },
  downloadBlob: async (certificateNumber) => {
    const cleanNumber = String(certificateNumber || '').trim();
    const fileName = cleanNumber.endsWith('.pdf') ? cleanNumber : `${cleanNumber}.pdf`;
    const response = await api.get(`/certificates/download/${fileName}`, { responseType: 'blob' });
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    return true;
  },
};

// Verification API (public - no auth required)
export const verificationAPI = {
  verifyStudent: (enrollmentNumber) =>
    DEMO_MODE ? api.get(`/verify/${enrollmentNumber}`) : axios.get(`${API_BASE_URL}/verify/${enrollmentNumber}`),
};

// Fee Receipts API
export const receiptsAPI = {
  getAll: (params) => api.get('/receipts', { params }),
  getById: (id) => api.get(`/receipts/${id}`),
  generate: (data) => api.post('/receipts/generate', data),
  getByEnrollment: (enrollmentId) => api.get(`/receipts/enrollment/${enrollmentId}`),
  getPdfUrl: (id) => `${API_BASE_URL}/receipts/${id}/pdf`,
  downloadBlob: async (id, receiptNumber = 'receipt') => {
    const response = await api.get(`/receipts/${id}/pdf`, { responseType: 'blob' });
    const blob = new Blob([response.data], { type: 'application/pdf' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${receiptNumber.endsWith('.pdf') ? receiptNumber : `${receiptNumber}.pdf`}`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
    return true;
  },
};

// Standalone function exports matching requirements
export const getReceipts = (params) => receiptsAPI.getAll(params);
export const getReceipt = (id) => receiptsAPI.getById(id);
export const generateReceipt = (data) => receiptsAPI.generate(data);
export const downloadReceiptPdf = (id, receiptNumber) => receiptsAPI.downloadBlob(id, receiptNumber);
export const getEnrollmentReceipts = (enrollmentId) => receiptsAPI.getByEnrollment(enrollmentId);


// Email Test API
export const emailAPI = {
  // TEMP DISABLED FOR DEVELOPMENT: keep the API surface but avoid sending email requests.
  sendTest: () => Promise.reject(new Error('Email API is temporarily disabled for development')),
};

// Dashboard API
export const dashboardAPI = {
  getStats: () => api.get('/dashboard/stats'),
};

export default api;
