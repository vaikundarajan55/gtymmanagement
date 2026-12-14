import { NavLink, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  LayoutDashboard, Users, Dumbbell, CreditCard, ShoppingBag,
  PartyPopper, MessageSquare, CircleHelp, Lock, LogOut, X, Zap,
  CalendarCheck, CalendarDays, CalendarX2, Building2, GalleryHorizontal, FileText
} from 'lucide-react';
import { logout } from '../../store/slices/authSlice';
import { toggleSidebar } from '../../store/slices/uiSlice';
import { disconnectSocket } from '../../services/socket';
import { THEMES } from './sidebarThemes';

// Each link has a light colour tone: icon colour, its pastel tile, and the active pill/bar gradients.
// Full class strings so Tailwind keeps them.
const TONES = {
  blue:    { iconDark: 'text-blue-300', icon: 'text-blue-600',    tile: 'from-blue-100 to-sky-50',        pill: 'from-blue-100/90 via-sky-50 to-white/40',        bar: 'from-blue-500 to-sky-400' },
  orange:  { iconDark: 'text-orange-300', icon: 'text-orange-500',  tile: 'from-orange-100 to-amber-50',    pill: 'from-orange-100/90 via-amber-50 to-white/40',    bar: 'from-orange-500 to-amber-400' },
  cyan:    { iconDark: 'text-cyan-300', icon: 'text-cyan-600',    tile: 'from-cyan-100 to-teal-50',       pill: 'from-cyan-100/90 via-teal-50 to-white/40',       bar: 'from-cyan-500 to-teal-400' },
  emerald: { iconDark: 'text-emerald-300', icon: 'text-emerald-600', tile: 'from-emerald-100 to-green-50',   pill: 'from-emerald-100/90 via-green-50 to-white/40',   bar: 'from-emerald-500 to-green-400' },
  pink:    { iconDark: 'text-pink-300', icon: 'text-pink-500',    tile: 'from-pink-100 to-rose-50',       pill: 'from-pink-100/90 via-rose-50 to-white/40',       bar: 'from-pink-500 to-rose-400' },
  rose:    { iconDark: 'text-rose-300', icon: 'text-rose-500',    tile: 'from-rose-100 to-orange-50',     pill: 'from-rose-100/90 via-orange-50 to-white/40',     bar: 'from-rose-500 to-orange-400' },
  amber:   { iconDark: 'text-amber-300', icon: 'text-amber-600',   tile: 'from-amber-100 to-yellow-50',    pill: 'from-amber-100/90 via-yellow-50 to-white/40',    bar: 'from-amber-500 to-yellow-400' },
  violet:  { iconDark: 'text-violet-300', icon: 'text-violet-600',  tile: 'from-violet-100 to-purple-50',   pill: 'from-violet-100/90 via-purple-50 to-white/40',   bar: 'from-violet-500 to-purple-400' },
  teal:    { iconDark: 'text-teal-300', icon: 'text-teal-600',    tile: 'from-teal-100 to-emerald-50',    pill: 'from-teal-100/90 via-emerald-50 to-white/40',    bar: 'from-teal-500 to-emerald-400' },
  indigo:  { iconDark: 'text-indigo-300', icon: 'text-indigo-600',  tile: 'from-indigo-100 to-blue-50',     pill: 'from-indigo-100/90 via-blue-50 to-white/40',     bar: 'from-indigo-500 to-blue-400' },
  fuchsia: { iconDark: 'text-fuchsia-300', icon: 'text-fuchsia-600', tile: 'from-fuchsia-100 to-pink-50',    pill: 'from-fuchsia-100/90 via-pink-50 to-white/40',    bar: 'from-fuchsia-500 to-pink-400' },
  sky:     { iconDark: 'text-sky-300', icon: 'text-sky-600',     tile: 'from-sky-100 to-cyan-50',        pill: 'from-sky-100/90 via-cyan-50 to-white/40',        bar: 'from-sky-500 to-cyan-400' },
  purple:  { iconDark: 'text-purple-300', icon: 'text-purple-600',  tile: 'from-purple-100 to-fuchsia-50',  pill: 'from-purple-100/90 via-fuchsia-50 to-white/40',  bar: 'from-purple-500 to-fuchsia-400' },
  slate:   { iconDark: 'text-slate-200', icon: 'text-slate-600',   tile: 'from-slate-200 to-slate-50',     pill: 'from-slate-200/90 via-slate-50 to-white/40',     bar: 'from-slate-500 to-slate-400' },
};

// Class sets for light vs dark panels
const LOOK = {
  light: {
    border: 'border-white/70', overlay: 'bg-white/35', footer: 'bg-white/30', section: 'text-indigo-400/90',
    divider: 'via-indigo-200', name: 'bg-gradient-to-r from-indigo-600 via-sky-600 to-emerald-600 bg-clip-text text-transparent',
    status: 'text-slate-500', close: 'hover:bg-white/70 text-slate-500',
    link: 'text-slate-600 hover:text-slate-900 hover:bg-white/60',
    active: (t) => `bg-gradient-to-r ${t.pill} text-slate-900 shadow-[0_6px_18px_-8px_rgba(79,70,229,0.35)] ring-1 ring-white`,
    tile: (t) => `bg-gradient-to-br ${t.tile}`, icon: (t) => t.icon,
    logout: 'text-rose-600 hover:bg-rose-50/80',
    scroll: 'sb-scroll',
  },
  dark: {
    border: 'border-white/10', overlay: 'bg-black/10', footer: 'bg-black/15', section: 'text-white/45',
    divider: 'via-white/20', name: 'text-white',
    status: 'text-white/60', close: 'hover:bg-white/10 text-white/70',
    link: 'text-white/75 hover:text-white hover:bg-white/10',
    active: () => 'bg-white/15 text-white shadow-[0_8px_20px_-10px_rgba(0,0,0,0.6)] ring-1 ring-white/20 backdrop-blur-sm',
    tile: () => 'bg-white/10', icon: (t) => t.iconDark,
    logout: 'text-rose-200 hover:bg-white/10 hover:text-rose-100',
    scroll: 'sb-scroll sb-scroll-dark',
  },
};

const NAV = [
  { section: 'Overview' },
  { to: '/admin/dashboard', icon: LayoutDashboard, label: 'Dashboard', tone: 'blue' },
  { section: 'Management' },
  { to: '/admin/trainers', icon: Dumbbell, label: 'Trainers', tone: 'orange' },
  { to: '/admin/users', icon: Users, label: 'Members', tone: 'cyan' },
  { to: '/admin/fees', icon: CreditCard, label: 'Fees', tone: 'emerald' },
  { to: '/admin/orders', icon: ShoppingBag, label: 'Orders', tone: 'pink' },
  { to: '/admin/birthdays', icon: PartyPopper, label: 'Birthdays', tone: 'rose' },
  { to: '/admin/plan-completed', icon: CalendarX2, label: 'Plan Completed', tone: 'amber' },
  { section: 'Reports' },
  { to: '/admin/reports', icon: FileText, label: 'Admin Report', tone: 'violet' },
  { section: 'Online Booking' },
  { to: '/admin/bookings', icon: CalendarCheck, label: 'Bookings', tone: 'teal' },
  { to: '/admin/classes', icon: CalendarDays, label: 'Class Master', tone: 'indigo' },
  { section: 'Website' },
  { to: '/admin/banners', icon: GalleryHorizontal, label: 'Banners', tone: 'fuchsia' },
  { section: 'Inbox' },
  { to: '/admin/contacts', icon: MessageSquare, label: 'Contacts', tone: 'sky' },
  { to: '/admin/enquiries', icon: CircleHelp, label: 'Enquiries', tone: 'purple' },
  { section: 'Settings' },
  { to: '/admin/gym-details', icon: Building2, label: 'Gym Details', tone: 'slate' },
  { to: '/admin/change-password', icon: Lock, label: 'Change Password', tone: 'slate' },
];

export default function Sidebar() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { sidebarOpen } = useSelector((s) => s.ui);
  const { connected } = useSelector((s) => s.socket);
  const { sidebarTheme } = useSelector((s) => s.ui); // chosen in the top bar's account menu
  const theme = THEMES[sidebarTheme] || THEMES.blue;
  const look = theme.dark ? LOOK.dark : LOOK.light;

  const handleLogout = () => {
    disconnectSocket();
    dispatch(logout());
    navigate('/admin/login');
  };

  let order = 0; // entrance stagger position

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-[2px] z-20 lg:hidden animate-fade-in" onClick={() => dispatch(toggleSidebar())} />
      )}

      <aside
        style={{ '--g1': theme.glows[0], '--g2': theme.glows[1], '--g3': theme.glows[2] }}
        className={`fixed top-0 left-0 h-full z-30 flex flex-col overflow-hidden
        bg-gradient-to-b ${theme.bg} border-r ${look.border} ${theme.dark ? 'sb-dark' : ''}
        shadow-[6px_0_30px_rgba(15,23,42,0.18)] transition-all duration-300 ease-in-out
        ${sidebarOpen ? 'w-64' : 'w-0 lg:w-[72px]'}`}>

        {/* Soft drifting colour glows behind everything */}
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="sb-glow sb-glow-a" />
          <div className="sb-glow sb-glow-b" />
          <div className="sb-glow sb-glow-c" />
          <div className={`absolute inset-0 ${look.overlay}`} />
        </div>

        {/* Logo */}
        <div className={`relative flex items-center gap-3 px-4 h-20 border-b ${look.border}`}>
          <div className="sb-logo relative w-10 h-10 bg-gradient-to-br from-sky-400 via-indigo-400 to-emerald-400 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg shadow-indigo-300/50 overflow-hidden">
            <Zap className="relative z-10 w-5 h-5 text-white" />
          </div>
          {sidebarOpen && (
            <div className="flex-1 min-w-0 sb-item">
              <p className={`font-bold truncate font-[Space_Grotesk] text-lg leading-tight ${look.name}`}>GymPro</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="relative flex w-2 h-2">
                  {connected && <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-60" />}
                  <span className={`relative w-2 h-2 rounded-full ${connected ? 'bg-emerald-500' : 'bg-rose-400'}`} />
                </span>
                <span className={`text-xs ${look.status}`}>{connected ? 'Live' : 'Offline'}</span>
              </div>
            </div>
          )}
          {sidebarOpen && (
            <button onClick={() => dispatch(toggleSidebar())} className={`lg:hidden p-1.5 rounded-lg ${look.close}`} aria-label="Close menu">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Nav */}
        <nav className={`relative flex-1 py-3 px-3 space-y-1 overflow-y-auto overflow-x-hidden ${look.scroll}`}>
          {NAV.map((item) => item.section ? (
            sidebarOpen
              ? <p key={item.section} className={`sb-item px-3 pt-3 pb-1 text-[11px] font-bold uppercase tracking-[0.15em] ${look.section} first:pt-0`} style={{ animationDelay: `${order++ * 35}ms` }}>{item.section}</p>
              : <div key={item.section} className={`my-2 mx-2 h-px bg-gradient-to-r from-transparent ${look.divider} to-transparent first:hidden`} />
          ) : (
            <NavLink
              key={item.to}
              to={item.to}
              title={sidebarOpen ? undefined : item.label}
              style={{ animationDelay: `${order++ * 35}ms` }}
              className={({ isActive }) =>
                `sb-item sb-link group relative flex items-center gap-3 px-2 py-1.5 rounded-xl transition-all duration-200
                ${isActive ? `${look.active(TONES[item.tone])} font-semibold` : `${look.link} hover:translate-x-0.5`}`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span className={`sb-bar absolute left-0 top-2 bottom-2 w-1 rounded-full bg-gradient-to-b ${TONES[item.tone].bar}`} />}
                  <span className={`sb-icon w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${look.tile(TONES[item.tone])}
                    ${isActive ? `shadow-md ring-1 ${theme.dark ? 'ring-white/25' : 'ring-white'}` : 'opacity-90 group-hover:opacity-100 group-hover:shadow-sm'}`}>
                    <item.icon className={`w-[18px] h-[18px] ${look.icon(TONES[item.tone])}`} />
                  </span>
                  {sidebarOpen && <span className="text-sm truncate">{item.label}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer */}
        <div className={`relative p-2 border-t ${look.border} space-y-0.5 ${look.footer}`}>
          <button
            onClick={handleLogout}
            className={`group flex items-center gap-3 w-full px-2 py-1.5 rounded-xl transition-all ${look.logout}`}
          >
            <span className={`sb-icon w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${theme.dark ? 'bg-white/10' : 'bg-gradient-to-br from-rose-100 to-orange-50'}`}>
              <LogOut className="w-[18px] h-[18px]" />
            </span>
            {sidebarOpen && <span className="text-sm font-medium">Logout</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
