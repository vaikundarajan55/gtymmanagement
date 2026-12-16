import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { router } from 'expo-router';
import { api, customerApi, setAdminSession, setCustomerSession } from '../lib/api';
import { secure, KEYS } from '../lib/storage';

// Two independent sessions, like the website: the admin panel and the member account.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [admin, setAdmin] = useState({ token: null, user: null });
  const [member, setMember] = useState({ token: null, customer: null });

  const logoutAdmin = useCallback(async (expired) => {
    setAdminSession(null);
    setAdmin({ token: null, user: null });
    await Promise.all([secure.remove(KEYS.adminToken), secure.remove(KEYS.adminUser)]);
    if (expired) router.replace({ pathname: '/admin/login', params: { expired: '1' } });
  }, []);

  const logoutMember = useCallback(async (expired) => {
    setCustomerSession(null);
    setMember({ token: null, customer: null });
    await Promise.all([secure.remove(KEYS.customerToken), secure.remove(KEYS.customer)]);
    if (expired) router.push({ pathname: '/auth/login', params: { expired: '1' } });
  }, []);

  // Restore saved sessions on launch
  useEffect(() => {
    (async () => {
      const [aToken, aUser, cToken, cust] = await Promise.all([
        secure.get(KEYS.adminToken), secure.getJSON(KEYS.adminUser),
        secure.get(KEYS.customerToken), secure.getJSON(KEYS.customer),
      ]);
      setAdminSession(aToken, () => logoutAdmin(true));
      setCustomerSession(cToken, () => logoutMember(true));
      setAdmin({ token: aToken, user: aUser });
      setMember({ token: cToken, customer: cust });
      setReady(true);
    })();
  }, []);

  const loginAdmin = useCallback(async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    setAdminSession(data.token, () => logoutAdmin(true));
    await Promise.all([secure.set(KEYS.adminToken, data.token), secure.set(KEYS.adminUser, JSON.stringify(data.user))]);
    setAdmin({ token: data.token, user: data.user });
    return data;
  }, []);

  // Used by login and register: both return { token, customer }
  const startMemberSession = useCallback(async ({ token, customer }) => {
    setCustomerSession(token, () => logoutMember(true));
    await Promise.all([secure.set(KEYS.customerToken, token), secure.set(KEYS.customer, JSON.stringify(customer))]);
    setMember({ token, customer });
  }, []);

  const loginMember = useCallback(async (email, password) => {
    const { data } = await customerApi.post('/customer/login', { email, password });
    await startMemberSession(data);
    return data;
  }, []);

  const registerMember = useCallback(async (form) => {
    const { data } = await customerApi.post('/customer/register', form);
    await startMemberSession(data);
    return data;
  }, []);

  const updateCustomer = useCallback(async (customer) => {
    setMember((m) => ({ ...m, customer }));
    await secure.set(KEYS.customer, JSON.stringify(customer));
  }, []);

  const value = useMemo(() => ({
    ready, admin, member,
    loginAdmin, logoutAdmin: () => logoutAdmin(false),
    loginMember, registerMember, logoutMember: () => logoutMember(false), updateCustomer,
  }), [ready, admin, member]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
