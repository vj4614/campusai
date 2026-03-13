import axios, { AxiosInstance } from 'axios';
import * as SecureStore from 'expo-secure-store';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8000'; // 10.0.2.2 = localhost on Android emulator

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Inject auth token on every request
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = await SecureStore.getItemAsync('refresh_token');
        if (!refresh) throw new Error('No refresh token');
        const { data } = await axios.post(`${BASE_URL}/api/auth/refresh`, null, {
          params: { refresh_token: refresh },
        });
        await SecureStore.setItemAsync('access_token', data.access_token);
        await SecureStore.setItemAsync('refresh_token', data.refresh_token);
        original.headers.Authorization = `Bearer ${data.access_token}`;
        return api(original);
      } catch {
        // Refresh failed → force logout
        await SecureStore.deleteItemAsync('access_token');
        await SecureStore.deleteItemAsync('refresh_token');
      }
    }
    return Promise.reject(error);
  }
);

// ─── API methods ─────────────────────────────────────────────

export const authApi = {
  register: (email: string, password: string, full_name: string, college?: string) =>
    api.post('/api/auth/register', { email, password, full_name, college }),
  login: (email: string, password: string) =>
    api.post('/api/auth/login', { email, password }),
  logout: () => api.post('/api/auth/logout'),
};

export const profileApi = {
  me: () => api.get('/api/profile/me'),
  update: (data: any) => api.patch('/api/profile/me', data),
  stats: () => api.get('/api/profile/stats'),
  savePushToken: (token: string) => api.patch('/api/profile/me', { expo_push_token: token }),
};

export const subjectsApi = {
  list: (semester?: number) => api.get('/api/subjects/', { params: { semester } }),
  create: (data: any) => api.post('/api/subjects/', data),
  update: (id: string, data: any) => api.put(`/api/subjects/${id}`, data),
  delete: (id: string) => api.delete(`/api/subjects/${id}`),
  parseTimetable: (formData: FormData) =>
    api.post('/api/subjects/parse-timetable', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  bulkCreate: (subjects: any[]) => api.post('/api/subjects/bulk-create', subjects),
};

export const filesApi = {
  upload: (formData: FormData) =>
    api.post('/api/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 60000, // 60s for large files
    }),
  list: (params?: any) => api.get('/api/files/', { params }),
  recent: () => api.get('/api/files/recent'),
  search: (q: string, params?: any) => api.get('/api/files/search', { params: { q, ...params } }),
  downloadUrl: (fileId: string) => api.get(`/api/files/${fileId}/download-url`),
  assign: (fileId: string, subjectCode: string) =>
    api.patch(`/api/files/${fileId}/assign`, null, { params: { subject_code: subjectCode } }),
  delete: (fileId: string) => api.delete(`/api/files/${fileId}`),
};

export const deadlinesApi = {
  list: (params?: any) => api.get('/api/deadlines/', { params }),
  create: (data: any) => api.post('/api/deadlines/', data),
  update: (id: string, data: any) => api.patch(`/api/deadlines/${id}`, data),
  delete: (id: string) => api.delete(`/api/deadlines/${id}`),
};
