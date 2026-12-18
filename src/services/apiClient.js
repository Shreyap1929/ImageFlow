import axios from 'axios';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
export const IS_DEMO_MODE = !API_BASE_URL;

export const apiClient = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 6000,
  headers: {
    Accept: 'application/json',
  },
});

export default apiClient;
