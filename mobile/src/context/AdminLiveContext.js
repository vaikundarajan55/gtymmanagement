import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { connectAdminSocket, disconnectAdminSocket } from '../lib/socket';

// Live admin feed over Socket.io: connection state, presence counts and event notifications.
const AdminLiveContext = createContext({ connected: false, presence: null, notifications: [], clear: () => {} });

export function AdminLiveProvider({ children }) {
  const { admin } = useAuth();
  const toast = useToast();
  const [connected, setConnected] = useState(false);
  const [presence, setPresence] = useState(null);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    if (!admin.token) { disconnectAdminSocket(); setConnected(false); return undefined; }
    connectAdminSocket(admin.token, {
      onStatus: setConnected,
      onPresence: setPresence,
      onEvent: (n) => {
        setNotifications((list) => [{ ...n, id: `${Date.now()}-${Math.random()}`, at: new Date().toISOString() }, ...list].slice(0, 50));
        toast.info(n.message);
      },
    });
    return disconnectAdminSocket;
  }, [admin.token]);

  const value = useMemo(() => ({ connected, presence, notifications, clear: () => setNotifications([]) }), [connected, presence, notifications]);
  return <AdminLiveContext.Provider value={value}>{children}</AdminLiveContext.Provider>;
}

export const useAdminLive = () => useContext(AdminLiveContext);
