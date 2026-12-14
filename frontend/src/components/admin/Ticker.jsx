import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Cake, Hourglass, CalendarX2, Megaphone } from 'lucide-react';
import api from '../../services/api';

const REFRESH_MS = 5 * 60 * 1000;

const when = (n) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`);
const ago = (n) => (n === 1 ? 'Ended yesterday' : `Ended ${n} days ago`);

// Each kind of notice has its own colour, icon and link
const KINDS = {
  birthday:  { icon: Cake,       label: 'Birthday',       chip: 'bg-pink-50 border-pink-200 text-pink-700',    tag: 'bg-gradient-to-r from-pink-500 to-rose-500',   to: '/admin/birthdays' },
  expiring:  { icon: Hourglass,  label: 'Plan expiring',  chip: 'bg-amber-50 border-amber-200 text-amber-800',  tag: 'bg-gradient-to-r from-amber-500 to-orange-500', to: '/admin/plan-completed' },
  completed: { icon: CalendarX2, label: 'Plan completed', chip: 'bg-rose-50 border-rose-200 text-rose-700',    tag: 'bg-gradient-to-r from-rose-500 to-red-600',     to: '/admin/plan-completed' },
};

const toItems = (t) => [
  ...t.birthdays.map((b) => ({ kind: 'birthday', key: `b${b.id}`, name: b.name, detail: `turning ${b.turning}`, time: when(b.days_away), urgent: b.days_away === 0 })),
  ...t.expiring.map((p) => ({ kind: 'expiring', key: `e${p.id}`, name: p.name, detail: `${p.plan || 'Plan'} plan`, time: p.days_left === 0 ? 'Ends today' : `Ends ${when(p.days_left).toLowerCase()}`, urgent: p.days_left === 0 })),
  ...t.completed.map((p) => ({ kind: 'completed', key: `c${p.id}`, name: p.name, detail: `${p.plan || 'Plan'} plan`, time: ago(p.days_ago) })),
];

function Item({ item }) {
  const k = KINDS[item.kind];
  const Icon = k.icon;
  return (
    <Link to={k.to} className={`inline-flex items-center gap-2 rounded-full border pl-1 pr-3 py-1 text-sm whitespace-nowrap hover:shadow-md transition-shadow ${k.chip}`}>
      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white ${k.tag}`}>
        <Icon className="w-3.5 h-3.5" /> {k.label}
      </span>
      <span className="font-bold text-slate-900">{item.name}</span>
      <span className="text-slate-500">· {item.detail}</span>
      <span className={`font-semibold ${item.urgent ? 'ticker-urgent' : ''}`}>· {item.time}</span>
    </Link>
  );
}

// Scrolling notice bar under the top bar (always shown): birthdays and plan expiries within 2 days.
// Pauses on hover; with reduced motion it becomes a static, scrollable row.
export default function Ticker() {
  const [data, setData] = useState(null);

  useEffect(() => {
    let alive = true;
    const load = () => api.get('/dashboard/ticker').then(({ data: d }) => alive && setData(d)).catch(() => {});
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => { alive = false; clearInterval(t); };
  }, []);

  if (!data) return null;
  const items = toItems(data);
  const counts = { birthday: data.birthdays.length, expiring: data.expiring.length, completed: data.completed.length };
  // ~6s per notice keeps the reading speed steady however many there are
  const duration = `${Math.max(20, items.length * 6)}s`;

  return (
    <div className="relative z-[5] flex items-stretch border-b border-slate-200 bg-white/80 backdrop-blur" role="region" aria-label="Birthdays and plan expiries">
      <div className="flex items-center gap-2 px-3 sm:px-4 text-white brand-gradient flex-shrink-0">
        <Megaphone className="w-4 h-4 ticker-shake" />
        <span className="hidden sm:inline text-xs font-bold uppercase tracking-wider">Alerts</span>
        <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-semibold bg-white/20 rounded-full px-2 py-0.5" title="Birthdays · plans expiring · plans completed">
          {counts.birthday} · {counts.expiring} · {counts.completed}
        </span>
      </div>

      <div className="ticker-viewport relative flex-1 min-w-0 overflow-hidden py-2">
        {items.length === 0 ? (
          <p className="px-4 text-sm text-slate-500 whitespace-nowrap">No birthdays or plan expiries within {data.days} days.</p>
        ) : (
          <div className="ticker-track flex w-max" style={{ '--ticker-duration': duration }}>
            {/* Two identical copies make the loop seamless */}
            {[0, 1].map((copy) => (
              <div key={copy} className="flex items-center gap-3 pr-3" aria-hidden={copy === 1 || undefined}>
                {items.map((it) => <Item key={`${copy}-${it.key}`} item={it} />)}
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
