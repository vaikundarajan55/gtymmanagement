import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Bell, ChevronDown, Check, Palette, Lock, LogOut, CalendarDays, Clock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toggleSidebar, setSidebarTheme } from '../../store/slices/uiSlice';
import { logout } from '../../store/slices/authSlice';
import { disconnectSocket } from '../../services/socket';
import { THEMES } from './sidebarThemes';

const initials = (name = 'Admin') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

// Live date and time, ticking every second
function DateTime() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const date = now.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
  const time = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
  return (
    <div className="hidden md:flex items-center gap-3 rounded-xl border border-slate-200 bg-gradient-to-r from-slate-50 to-white px-3.5 py-2 shadow-sm"
      title={now.toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'medium' })}>
      <span className="hidden xl:inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700">
        <CalendarDays className="w-4 h-4 text-indigo-500" /> {date}
      </span>
      <span className="hidden xl:block w-px h-5 bg-slate-200" />
      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 tabular-nums">
        <Clock className="w-4 h-4 text-cyan-500" /> {time.toUpperCase()}
      </span>
    </div>
  );
}

export default function Topbar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const { notifications, sidebarTheme } = useSelector((s) => s.ui);
  const [open, setOpen] = useState(null); // 'notif' | 'theme' | 'user' | null — one dropdown at a time
  const barRef = useRef(null);
  const unread = notifications.length;
  const theme = THEMES[sidebarTheme] || THEMES.blue;

  const toggle = (name) => setOpen((o) => (o === name ? null : name));

  // Close any dropdown on an outside click or Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!barRef.current?.contains(e.target)) setOpen(null); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const handleLogout = () => {
    setOpen(null);
    disconnectSocket();
    dispatch(logout());
    navigate('/admin/login');
  };

  return (
    <header className="h-20 bg-white/90 backdrop-blur border-b border-slate-200 flex items-center justify-between px-4 md:px-6 sticky top-0 z-10">
      <span className="absolute inset-x-0 bottom-0 h-0.5 brand-gradient opacity-80" aria-hidden="true" />
      <div className="flex items-center gap-4 min-w-0">
        <button
          onClick={() => dispatch(toggleSidebar())}
          className="p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors"
          aria-label="Toggle menu"
        >
          <Menu className="w-5 h-5 text-slate-600" />
        </button>
        <div className="hidden sm:block min-w-0">
          <p className="font-bold text-slate-900 font-[Space_Grotesk] text-lg leading-tight truncate">Gym Management System</p>
          <p className="text-xs text-slate-500 truncate">GymPro Fitness Centre · Admin panel</p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3" ref={barRef}>
        <DateTime />

        {/* Menu colour */}
        <div className="relative">
          <button
            onClick={() => toggle('theme')}
            aria-haspopup="true" aria-expanded={open === 'theme'} aria-label={`Menu colour: ${theme.label}`} title="Menu colour"
            className={`w-11 h-11 inline-flex items-center justify-center rounded-xl border bg-white transition-colors shadow-sm
              ${open === 'theme' ? 'ac-open' : 'border-slate-200 ac-hover-border'}`}
          >
            <span className={`relative w-7 h-7 rounded-full bg-gradient-to-br ${theme.swatch} flex items-center justify-center ${sidebarTheme === 'white' ? 'border border-slate-300' : ''}`}>
              <Palette className={`w-4 h-4 transition-transform duration-500 ${open === 'theme' ? 'rotate-[200deg]' : ''} ${sidebarTheme === 'white' ? 'text-slate-600' : 'text-white'}`} />
            </span>
          </button>
          {open === 'theme' && (
            <div role="dialog" aria-label="Menu colour" className="tb-menu fixed left-3 right-3 top-[5.25rem] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72 rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-900/10 overflow-hidden z-50">
              <div className="px-4 py-3 bg-gradient-to-r from-indigo-50 via-sky-50 to-emerald-50 border-b border-slate-100">
                <p className="flex items-center gap-2 font-bold text-slate-900"><Palette className="w-4 h-4 text-indigo-500" /> Menu colour</p>
                <p className="text-xs text-slate-500">Choose the left menu's colour</p>
              </div>
              <div className="p-4 grid grid-cols-5 gap-2" role="radiogroup" aria-label="Menu colour">
                {Object.entries(THEMES).map(([key, t], i) => {
                  const on = sidebarTheme === key;
                  return (
                    <button key={key} type="button" role="radio" aria-checked={on} onClick={() => dispatch(setSidebarTheme(key))}
                      className="tb-swatch-in group flex flex-col items-center gap-1.5" style={{ animationDelay: `${60 + i * 50}ms` }}>
                      <span className={`sb-swatch w-10 h-10 rounded-full bg-gradient-to-br ${t.swatch} flex items-center justify-center
                        ${key === 'white' ? 'border border-slate-300' : ''}
                        ${on ? 'scale-110 ring-2 ring-offset-2 ac-ring' : 'group-hover:scale-110'}`}>
                        {on && <Check className={`sb-check w-4 h-4 ${key === 'white' ? 'text-slate-700' : 'text-white'}`} strokeWidth={3} />}
                      </span>
                      <span className={`text-[11px] ${on ? 'font-bold ac-text' : 'font-medium text-slate-500 group-hover:text-slate-800'}`}>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => toggle('notif')}
            className="w-11 h-11 inline-flex items-center justify-center rounded-xl border border-cyan-200 bg-cyan-50/60 hover:bg-cyan-50 relative transition-colors shadow-sm shadow-cyan-500/10"
            aria-label="Notifications" aria-expanded={open === 'notif'}
          >
            <Bell className="w-5 h-5 text-cyan-700" />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-500 rounded-full text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">
                {unread > 9 ? '9+' : unread}
              </span>
            )}
          </button>
          {open === 'notif' && (
            <div className="tb-menu fixed left-3 right-3 top-[5.25rem] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80 glass rounded-2xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-slate-100 font-bold text-sm text-slate-900">Notifications</div>
              <div className="max-h-72 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="text-slate-400 text-sm text-center py-8">All caught up!</p>
                ) : (
                  notifications.slice(0, 10).map((n) => (
                    <div key={n.id} className="px-4 py-3 border-b border-slate-100 hover:bg-slate-50 transition-colors">
                      <p className="text-sm text-slate-700">{n.message}</p>
                      <p className="text-xs text-slate-400 mt-1">{new Date(n.id).toLocaleTimeString()}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User: change password + logout */}
        <div className="relative">
          <button
            onClick={() => toggle('user')}
            aria-haspopup="menu" aria-expanded={open === 'user'}
            className={`flex items-center gap-2 sm:gap-3 rounded-full border bg-white pl-1.5 sm:pl-4 pr-1.5 py-1.5 shadow-sm transition-colors
              ${open === 'user' ? 'ac-open' : 'border-slate-200 ac-hover-border'}`}
          >
            <span className="text-sm font-semibold text-slate-800 hidden sm:block">{user?.name || 'Admin'}</span>
            <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 order-last sm:order-none ${open === 'user' ? 'rotate-180' : ''}`} />
            <div className="avatar w-9 h-9 text-sm">{initials(user?.name)}</div>
          </button>

          {open === 'user' && (
            <div role="menu" className="tb-menu fixed left-3 right-3 top-[5.25rem] sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-64 rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-900/10 overflow-hidden z-50">
              <div className="flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-indigo-50 via-sky-50 to-emerald-50 border-b border-slate-100">
                <div className="avatar w-10 h-10 text-sm flex-shrink-0">{initials(user?.name)}</div>
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{user?.name || 'Admin'}</p>
                  {user?.email && <p className="text-xs text-slate-500 truncate">{user.email}</p>}
                </div>
              </div>
              <div className="p-2 space-y-0.5">
                <Link to="/admin/change-password" role="menuitem" onClick={() => setOpen(null)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-800 transition-colors">
                  <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-100 to-sky-50 flex items-center justify-center">
                    <Lock className="w-[18px] h-[18px] text-indigo-600" />
                  </span>
                  Change password
                </Link>
                <button type="button" role="menuitem" onClick={handleLogout}
                  className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors">
                  <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-100 to-orange-50 flex items-center justify-center">
                    <LogOut className="w-[18px] h-[18px]" />
                  </span>
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
