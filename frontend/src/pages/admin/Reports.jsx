import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, CircleAlert, Users, RotateCcw, RefreshCw, FileText, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { DataTable, Pagination } from '../../components/common/Table';
import MetricCard from '../../components/common/MetricCard';
import ExportButtons from '../../components/common/ExportButtons';
import { LineChart, fullInr } from '../../components/common/Charts';

const inr = (v) => `₹${Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const d = (v) => (v ? new Date(`${v}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const monthLabel = (key, style = 'short') => new Date(`${key}-01T00:00:00`).toLocaleDateString('en-IN', { month: style, year: 'numeric' });
const STATUS = { paid: 'badge-success', pending: 'badge-warn', overdue: 'badge-danger' };
const SOURCE = { gym: ['badge-info', 'Gym fee'], online: ['badge-violet', 'Online'] };

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const PLANS = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'];
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 8 }, (_, i) => THIS_YEAR - i);

const EMPTY = { from: '', to: '', month: '', year: '', plan: '', trainer_id: '', source: '' };

// "Group by" tabs: '' lists every record; the others total per member / month / year / plan
const GROUPS = [['', 'All records'], ['member', 'Member wise'], ['month', 'Month wise'], ['year', 'Year wise'], ['plan', 'Plan wise']];

const invoicePath = (r) => (r.source === 'online' ? `/admin/bookings/${r.ref_id}/invoice` : `/admin/fees/${r.ref_id}/invoice`);

const RECORD_COLUMNS = [
  {
    key: 'ref_no', label: 'Ref #',
    render: (v, row) => (
      <div>
        <p className="font-mono text-xs font-bold text-slate-700">{v}</p>
        <span className={`${SOURCE[row.source][0]} normal-case mt-1`}>{SOURCE[row.source][1]}</span>
      </div>
    ),
  },
  { key: 'source', label: 'Source', exportValue: (v) => SOURCE[v]?.[1] || v, hidden: true },
  {
    key: 'member_name', label: 'Member',
    render: (v, row) => (
      <div className="flex items-center gap-3">
        <div className="avatar w-9 h-9 text-xs">{v?.[0]?.toUpperCase() || '?'}</div>
        <div>
          <p className="text-slate-900 font-semibold">{v || 'Deleted member'}</p>
          {row.member_phone && <p className="text-slate-500 text-xs">{row.member_phone}</p>}
        </div>
      </div>
    ),
  },
  { key: 'member_phone', label: 'Phone', hidden: true },
  { key: 'trainer_name', label: 'Trainer', render: (v, row) => v || <span className="text-slate-400">{row.source === 'online' ? '—' : 'Unassigned'}</span> },
  { key: 'plan', label: 'Plan', render: (v) => (v ? <span className="badge-info normal-case">{v}</span> : '—') },
  { key: 'amount', label: 'Amount', align: 'right', render: (v) => <span className="font-bold text-slate-900">{inr(v)}</span> },
  { key: 'paid_date', label: 'Paid On', render: d },
  { key: 'due_date', label: 'Due Date', render: d },
  { key: 'payment_mode', label: 'Mode', render: (v) => (v ? <span className="badge-neutral normal-case">{v}</span> : '—') },
  { key: 'status', label: 'Status', render: (v) => <span className={STATUS[v] || 'badge-warn'}>{v || 'pending'}</span> },
  {
    key: '__invoice', label: 'Invoice', align: 'right', sticky: true,
    render: (_, row) => (
      <Link to={invoicePath(row)} target="_blank" rel="noreferrer" title="Invoice" aria-label="Invoice" className="icon-btn-edit inline-flex">
        <FileText className="w-4 h-4" />
      </Link>
    ),
  },
];

const groupColumns = (group) => {
  const first = {
    member: { label: 'Member', render: (v, row) => <div><p className="text-slate-900 font-semibold">{v}</p>{row.sub && <p className="text-slate-500 text-xs">{row.sub}</p>}</div> },
    month: { label: 'Month', render: (v) => <span className="font-semibold text-slate-900">{monthLabel(v, 'long')}</span>, exportValue: (v) => monthLabel(v, 'long') },
    year: { label: 'Year', render: (v) => <span className="font-semibold text-slate-900">{v}</span>, exportType: 'text' },
    plan: { label: 'Plan', render: (v) => <span className="badge-info normal-case">{v}</span> },
  }[group];
  return [
    { key: 'label', ...first },
    ...(group === 'member' ? [{ key: 'sub', label: 'Phone', hidden: true }] : []),
    { key: 'records', label: 'Payments', align: 'center', exportType: 'number' },
    ...(group === 'member' ? [] : [{ key: 'members', label: 'Members', align: 'center', exportType: 'number' }]),
    { key: 'collected', label: 'Collected', align: 'right', render: (v) => <span className="font-bold text-emerald-700">{inr(v)}</span> },
    { key: 'outstanding', label: 'Outstanding', align: 'right', render: (v) => <span className={Number(v) ? 'font-semibold text-rose-600' : 'text-slate-400'}>{inr(v)}</span> },
    {
      key: 'total', label: 'Total', align: 'right', exportType: 'money',
      exportValue: (_, row) => Number(row.collected) + Number(row.outstanding),
      render: (_, row) => <span className="font-bold text-slate-900">{inr(Number(row.collected) + Number(row.outstanding))}</span>,
    },
  ];
};

function Filter({ label, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">{label}</span>
      {children}
    </label>
  );
}

// Collected vs outstanding per month or year, oldest → newest (drawn with the animated line chart)
function TrendChart({ group, rows }) {
  if (rows.length < 2) return null;
  const ordered = [...rows].reverse();
  const labels = ordered.map((r) => (group === 'month' ? monthLabel(r.label) : String(r.label)));
  return (
    <div className="mb-6 rounded-2xl border border-slate-200 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <p className="font-bold text-slate-900">{group === 'month' ? 'Monthly' : 'Yearly'} trend</p>
        <div className="flex gap-4 text-xs font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-1 rounded-full bg-emerald-500" />Collected</span>
          <span className="inline-flex items-center gap-1.5"><span className="w-3 h-1 rounded-full bg-rose-500" />Outstanding</span>
        </div>
      </div>
      <LineChart
        height={240}
        labels={labels}
        titles={ordered.map((r) => (group === 'month' ? monthLabel(r.label, 'long') : String(r.label)))}
        series={[
          { name: 'Collected', color: '#10b981', values: ordered.map((r) => Number(r.collected)) },
          { name: 'Outstanding', color: '#f43f5e', values: ordered.map((r) => Number(r.outstanding)) },
        ]}
        format={fullInr}
      />
    </div>
  );
}

export default function Reports() {
  const [filters, setFilters] = useState(EMPTY);
  const [search, setSearch] = useState('');      // typed member name
  const [member, setMember] = useState('');      // debounced value sent to the API
  const [group, setGroup] = useState('');
  const [trainers, setTrainers] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [result, setResult] = useState({ data: [], pagination: null, summary: null });
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tick, setTick] = useState(0); // bumped by the Refresh button

  useEffect(() => {
    api.get('/options').then(({ data }) => setTrainers(data.trainers || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { setMember(search.trim()); setPage(1); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const rangeInvalid = Boolean(filters.from && filters.to && filters.from > filters.to);
  const params = Object.fromEntries(Object.entries({ ...filters, search: member, group }).filter(([, v]) => v !== ''));
  const paramsKey = JSON.stringify(params); // effects re-run when any filter changes

  useEffect(() => {
    if (rangeInvalid) return;
    let cancelled = false;
    setLoading(true);
    api.get('/reports/fees', { params: { ...params, page, limit } })
      .then(({ data }) => { if (!cancelled) setResult(data); })
      .catch((err) => { if (!cancelled) toast.error(err.response?.data?.message || 'Could not load report'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [paramsKey, page, limit, tick]);

  // The trend chart needs every month/year, not just the current table page
  useEffect(() => {
    if (rangeInvalid || (group !== 'month' && group !== 'year')) { setTrend([]); return; }
    let cancelled = false;
    api.get('/reports/fees', { params: { ...params, page: 1, limit: 'all' } })
      .then(({ data }) => { if (!cancelled) setTrend(data.data || []); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [paramsKey, tick]);

  const set = (key) => (e) => { setFilters((f) => ({ ...f, [key]: e.target.value })); setPage(1); };
  const changeLimit = (l) => { setLimit(l); setPage(1); };
  const changeGroup = (g) => { setGroup(g); setPage(1); };
  const reset = () => { setFilters(EMPTY); setSearch(''); setMember(''); setPage(1); };

  const active = Object.values(filters).some(Boolean) || Boolean(member);
  const { data, pagination, summary } = result;
  const shownGroup = result.group || '';
  const columns = shownGroup ? groupColumns(shownGroup) : RECORD_COLUMNS;
  const tableColumns = columns.filter((c) => !c.hidden);
  const serialStart = pagination && pagination.limit !== 'all' ? (pagination.page - 1) * pagination.limit : 0;
  const total = summary ? summary.collected + summary.outstanding : 0;
  const share = (n) => (total ? Math.round((n / total) * 100) : 0);

  // Plain-text description of the filters, printed on the PDF / Excel file
  const describe = () => {
    const parts = [];
    if (filters.from || filters.to) parts.push(`${filters.from ? d(filters.from) : 'start'} to ${filters.to ? d(filters.to) : 'today'}`);
    if (filters.month) parts.push(MONTHS[filters.month - 1]);
    if (filters.year) parts.push(filters.year);
    if (filters.plan) parts.push(`${filters.plan} plan`);
    if (filters.trainer_id) parts.push(filters.trainer_id === 'none' ? 'No trainer' : `Trainer: ${trainers.find((t) => String(t.id) === filters.trainer_id)?.name || filters.trainer_id}`);
    if (filters.source) parts.push(SOURCE[filters.source][1]);
    if (member) parts.push(`Member: "${member}"`);
    return parts.length ? parts.join(' · ') : 'All records';
  };
  const exportRows = async () => {
    const { data: res } = await api.get('/reports/fees', { params: { ...params, page: 1, limit: 'all' } });
    return res.data || [];
  };
  const groupName = GROUPS.find(([k]) => k === shownGroup)?.[1];

  return (
    <div className="space-y-6 animate-fade-in">
      <section className="card">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Report</h1>
          <p className="text-slate-500 text-sm mt-1">
            Plan collections from gym fee records and membership plans bought online. Paid fees are dated by their payment date, unpaid fees by their due date
          </p>
        </div>

        <div className="grid gap-3 sm:gap-5 mt-6 grid-cols-2 md:grid-cols-3 [&>*:nth-child(3)]:col-span-2 md:[&>*:nth-child(3)]:col-span-1">
          <MetricCard label="Collected" icon={Wallet} color="emerald"
            sub={summary ? `Gym ${inr(summary.gym_collected)} · Online ${inr(summary.online_collected)}` : 'Paid Plans'}
            value={summary ? inr(summary.collected) : '—'} percent={share(summary?.collected)} />
          <MetricCard label="Outstanding" sub="Pending & Overdue Fees" icon={CircleAlert} color="rose"
            value={summary ? inr(summary.outstanding) : '—'} percent={share(summary?.outstanding)} />
          <MetricCard label="Members" sub={summary ? `${summary.records} Plan Payments` : 'Plan Payments'} icon={Users} color="blue"
            value={summary ? summary.members : '—'} percent={100} />
        </div>
      </section>

      <section className="card card-accent">
        <div className="flex items-start justify-between mb-5 flex-wrap gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Plan report</h2>
            <p className="text-slate-500 text-sm mt-1">Filter by member, date range, month, year, plan, trainer or source. Filters combine</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {active && (
              <button onClick={reset} className="btn-secondary">
                <RotateCcw className="w-4 h-4" /> Reset
              </button>
            )}
            <ExportButtons
              title={`Plan Report${groupName && shownGroup ? ` – ${groupName}` : ''}`}
              filename={`plan-report${shownGroup ? `-${shownGroup}` : ''}`}
              columns={columns.filter((c) => !c.key.startsWith('__'))}
              getRows={exportRows}
              meta={() => ({
                subtitle: describe(),
                totals: summary ? [
                  ['Collected', inr(summary.collected)], ['Outstanding', inr(summary.outstanding)],
                  ['Gym fees', inr(summary.gym_collected)], ['Online', inr(summary.online_collected)],
                  ['Members', String(summary.members)], ['Payments', String(summary.records)],
                ] : [],
              })}
            />
            <button onClick={() => setTick((t) => t + 1)} title="Refresh" aria-label="Refresh"
              className="w-11 h-11 flex-shrink-0 inline-flex items-center justify-center rounded-xl border border-slate-200 text-slate-500 hover:text-cyan-600 hover:border-cyan-400 transition-colors">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid gap-4 grid-cols-2 lg:grid-cols-4 mb-4">
          <Filter label="Member name / phone" className="col-span-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search a member or customer..." className="input-field pl-10" />
            </div>
          </Filter>
          <Filter label="From date">
            <input type="date" value={filters.from} max={filters.to || undefined} onChange={set('from')} className="input-field" />
          </Filter>
          <Filter label="To date">
            <input type="date" value={filters.to} min={filters.from || undefined} onChange={set('to')} className="input-field" />
          </Filter>
          <Filter label="Month">
            <select value={filters.month} onChange={set('month')} className="input-field">
              <option value="">All months</option>
              {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
          </Filter>
          <Filter label="Year">
            <select value={filters.year} onChange={set('year')} className="input-field">
              <option value="">All years</option>
              {YEARS.map((y) => <option key={y} value={y}>{y}</option>)}
            </select>
          </Filter>
          <Filter label="Plan">
            <select value={filters.plan} onChange={set('plan')} className="input-field">
              <option value="">All plans</option>
              {PLANS.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </Filter>
          <Filter label="Trainer">
            <select value={filters.trainer_id} onChange={set('trainer_id')} className="input-field">
              <option value="">All trainers</option>
              {trainers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              <option value="none">Unassigned</option>
            </select>
          </Filter>
          <Filter label="Source" className="col-span-2 lg:col-span-1">
            <select value={filters.source} onChange={set('source')} className="input-field">
              <option value="">Gym fees + online</option>
              <option value="gym">Gym fees only</option>
              <option value="online">Online plan bookings only</option>
            </select>
          </Filter>
        </div>

        <div className="mb-5 flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 w-fit max-w-full overflow-x-auto" role="tablist" aria-label="Group report">
          {GROUPS.map(([k, l]) => (
            <button key={k || 'all'} role="tab" aria-selected={group === k} onClick={() => changeGroup(k)}
              className={`rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-all ${group === k ? 'bg-white text-blue-700 shadow' : 'text-slate-500 hover:text-slate-800'}`}>
              {l}
            </button>
          ))}
        </div>

        {rangeInvalid && <p className="mb-4 text-sm font-medium text-rose-600">From date must be on or before To date.</p>}

        {(shownGroup === 'month' || shownGroup === 'year') && <TrendChart key={`${shownGroup}-${paramsKey}`} group={shownGroup} rows={trend} />}

        <DataTable columns={tableColumns} data={data} loading={loading} serialStart={serialStart}
          emptyMessage={active ? 'No plan payments match these filters' : 'No plan payments yet'} />
        <Pagination pagination={pagination} onPageChange={setPage} limit={limit} onLimitChange={changeLimit} />
      </section>
    </div>
  );
}
