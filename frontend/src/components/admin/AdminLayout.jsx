import { useEffect } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Ticker from './Ticker';
import { initSocket } from '../../services/socket';
import { accentVars } from './sidebarThemes';

export default function AdminLayout() {
  const { token } = useSelector((s) => s.auth);
  const { sidebarOpen, sidebarTheme } = useSelector((s) => s.ui);

  useEffect(() => {
    if (token) initSocket();
  }, [token]);

  if (!token) return <Navigate to="/admin/login" replace />;

  return (
    // The menu colour themes the whole panel through CSS variables (see "Admin theme" in index.css)
    <div data-admin-theme={sidebarTheme} style={accentVars(sidebarTheme)} className="admin-shell flex h-screen h-[100dvh] overflow-hidden">
      <Sidebar />
      <div className={`flex-1 flex flex-col overflow-hidden transition-all duration-300
        ${sidebarOpen ? 'lg:ml-64' : 'lg:ml-[72px]'}`}>
        <Topbar />
        <Ticker />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 xl:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
