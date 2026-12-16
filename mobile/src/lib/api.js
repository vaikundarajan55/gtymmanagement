import axios from 'axios';
import { API_URL } from './config';

// Three clients, as on the website:
//   publicApi   – no login (catalog, gym details, banners, contact/enquiry forms, payment status)
//   api         – admin panel (admin token)
//   customerApi – member account (customer token)
// Keeping admin and customer separate means the two logins never overwrite each other.
export const publicApi = axios.create({ baseURL: API_URL, timeout: 15000 });
export const api = axios.create({ baseURL: API_URL, timeout: 15000 });
export const customerApi = axios.create({ baseURL: API_URL, timeout: 15000 });

const session = {
  admin: { token: null, onExpired: () => {} },
  customer: { token: null, onExpired: () => {} },
};

export const setAdminSession = (token, onExpired) => {
  session.admin.token = token;
  if (onExpired) session.admin.onExpired = onExpired;
};
export const setCustomerSession = (token, onExpired) => {
  session.customer.token = token;
  if (onExpired) session.customer.onExpired = onExpired;
};

const attach = (client, who, isAuthCall) => {
  client.interceptors.request.use((config) => {
    const { token } = session[who];
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });
  client.interceptors.response.use(
    (res) => res,
    (err) => {
      // Expired/invalid session: sign out (but never for the login call itself)
      if (err.response?.status === 401 && session[who].token && !isAuthCall(err.config?.url || '')) session[who].onExpired();
      return Promise.reject(err);
    },
  );
};

attach(api, 'admin', (url) => url.includes('/auth/login'));
attach(customerApi, 'customer', (url) => /\/customer\/(login|register|forgot-password|reset-password)$/.test(url));

export const errorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === 'ECONNABORTED' || err?.message === 'Network Error') return `Cannot reach the server at ${API_URL}`;
  return fallback;
};
