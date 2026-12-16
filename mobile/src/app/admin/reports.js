import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Avatar, Badge, Button, Card, DateField, Empty, Grid, H2, IconButton, MetricCard, Row, Screen, Segmented, Select, Sheet, Sub } from '../../components/ui';
import { StackedBars } from '../../components/Charts';
import { api, errorMessage } from '../../lib/api';
import { bookingInvoiceHtml, feeInvoiceHtml, sharePdf, tableHtml } from '../../lib/pdf';
import { fmtDate, inr } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { C } from '../../lib/theme';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const PLANS = ['Monthly', 'Quarterly', 'Half-Yearly', 'Yearly'];
const THIS_YEAR = new Date().getFullYear();
const YEARS = Array.from({ length: 8 }, (_, i) => String(THIS_YEAR - i));
const EMPTY = { from: '', to: '', month: '', year: '', plan: '', trainer_id: '', source: '' };
const GROUPS = [['', 'All records'], ['member', 'Member wise'], ['month', 'Month wise'], ['year', 'Year wise'], ['plan', 'Plan wise']];
const SOURCE = { gym: ['info', 'Gym fee'], online: ['violet', 'Online'] };
const PAGE = 20;
const monthLabel = (key, style = 'short') => new Date(`${key}-01T00:00:00`).toLocaleDateString('en-IN', { month: style, year: 'numeric' });
const groupLabel = (group, v) => (group === 'month' ? monthLabel(v, 'long') : String(v));

// Plan collections from gym fee records and memberships bought online, with filters and grouping
export default function Reports() {
  const toast = useToast();
  const [filters, setFilters] = useState(EMPTY);
  const [draft, setDraft] = useState(EMPTY);
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState('');
  const [member, setMember] = useState('');
  const [group, setGroup] = useState('');
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [trainers, setTrainers] = useState([]);
  const [trend, setTrend] = useState([]);
  const [tick, setTick] = useState(0);

  useEffect(() => { api.get('/options').then(({ data }) => setTrainers(data.trainers || [])).catch(() => {}); }, []);
  useEffect(() => { const t = setTimeout(() => setMember(search.trim()), 400); return () => clearTimeout(t); }, [search]);

  const params = useMemo(() => Object.fromEntries(Object.entries({ ...filters, search: member, group }).filter(([, v]) => v !== '')), [filters, member, group]);
  const key = JSON.stringify(params);

  const load = async (p = 1) => {
    setLoading(true);
    try {
      const { data } = await api.get('/reports/fees', { params: { ...params, page: p, limit: PAGE } });
      setRows((prev) => (p === 1 ? data.data || [] : [...prev, ...(data.data || [])]));
      setSummary(data.summary);
      setPagination(data.pagination);
      setPage(p);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not load the report'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(1); }, [key, tick]);
  // Month / year groups get a trend chart over every group, not just the loaded page
  useEffect(() => {
    if (group !== 'month' && group !== 'year') { setTrend([]); return; }
    api.get('/reports/fees', { params: { ...params, page: 1, limit: 'all' } }).then(({ data }) => setTrend(data.data || [])).catch(() => setTrend([]));
  }, [key, tick]);

  const activeCount = Object.values(filters).filter(Boolean).length;
  const total = summary ? summary.collected + summary.outstanding : 0;
  const share = (v) => (total ? (v / total) * 100 : 0);

  const invoice = async (r) => {
    try {
      if (r.source === 'online') {
        const { data } = await api.get(`/bookings/${r.ref_id}/invoice`);
        await sharePdf(bookingInvoiceHtml(data), `Invoice ${r.ref_no}`);
      } else {
        const { data } = await api.get(`/fees/${r.ref_id}/invoice`);
        await sharePdf(feeInvoiceHtml(data), `Invoice ${data.invoice_no}`);
      }
    } catch (err) { toast.error(errorMessage(err, 'Could not create the invoice')); }
  };

  const exportPdf = async () => {
    try {
      const { data } = await api.get('/reports/fees', { params: { ...params, page: 1, limit: 'all' } });
      const cols = group ? [
        { label: GROUPS.find(([g]) => g === group)[1].replace(' wise', ''), value: (r) => groupLabel(group, r.label) },
        { label: 'Payments', value: (r) => r.records },
        { label: 'Collected', value: (r) => inr(r.collected) }, { label: 'Outstanding', value: (r) => inr(r.outstanding) },
        { label: 'Total', value: (r) => inr(Number(r.collected) + Number(r.outstanding)) },
      ] : [
        { label: 'Ref #', value: (r) => r.ref_no }, { label: 'Source', value: (r) => SOURCE[r.source]?.[1] || r.source },
        { label: 'Member', value: (r) => r.member_name || '' }, { label: 'Plan', value: (r) => r.plan || '' }, { label: 'Amount', value: (r) => inr(r.amount) },
        { label: 'Paid On', value: (r) => fmtDate(r.paid_date) }, { label: 'Due', value: (r) => fmtDate(r.due_date) }, { label: 'Status', value: (r) => r.status },
      ];
      const sub = summary ? `Collected ${inr(summary.collected)} · Outstanding ${inr(summary.outstanding)}` : '';
      await sharePdf(tableHtml('Plan collections report', sub, cols, data.data || []), 'Report');
    } catch (err) { toast.error(errorMessage(err, 'Export failed')); }
  };

  const ordered = [...trend].sort((a, b) => String(a.label).localeCompare(String(b.label)));
  const hasMore = pagination?.totalPages && page < pagination.totalPages;

  return (
    <Screen onRefresh={() => setTick((t) => t + 1)}>
      <Grid>
        <MetricCard label="Collected" icon="wallet" color="emerald" value={summary ? inr(summary.collected) : '—'} percent={share(summary?.collected)}
          sub={summary ? `Gym ${inr(summary.gym_collected)} · Online ${inr(summary.online_collected)}` : 'Paid plans'} />
        <MetricCard label="Outstanding" icon="alert-circle" color="rose" value={summary ? inr(summary.outstanding) : '—'} percent={share(summary?.outstanding)} sub="Pending & overdue fees" />
        <MetricCard label="Members" icon="people" color="blue" value={summary ? String(summary.members) : '—'} sub={summary ? `${summary.records} plan payments` : 'Plan payments'} />
      </Grid>

      <Row gap={8}>
        <View style={styles.search}>
          <Ionicons name="search" size={18} color={C.faint} />
          <TextInput value={search} onChangeText={setSearch} placeholder="Member name / phone…" placeholderTextColor={C.faint} style={{ flex: 1, paddingVertical: 11, paddingHorizontal: 8, fontSize: 15, color: C.text }} />
        </View>
        <IconButton icon="options-outline" tone={activeCount ? 'violet' : 'blue'} size={46} label="Filters" onPress={() => { setDraft(filters); setShowFilters(true); }} />
        <IconButton icon="download-outline" tone="emerald" size={46} label="Export PDF" onPress={exportPdf} />
      </Row>
      {activeCount > 0 && (
        <Row style={{ justifyContent: 'space-between' }}>
          <Sub>{activeCount} filter{activeCount > 1 ? 's' : ''} applied</Sub>
          <Text style={{ color: C.rose, fontWeight: '700' }} onPress={() => setFilters(EMPTY)}>Reset</Text>
        </Row>
      )}

      <Segmented scroll value={group} onChange={(g) => { setRows([]); setGroup(g); }} options={GROUPS} />

      {(group === 'month' || group === 'year') && ordered.length > 0 && (
        <Card accent>
          <H2 style={{ marginBottom: 8 }}>{group === 'month' ? 'Monthly' : 'Yearly'} trend</H2>
          <StackedBars
            labels={ordered.map((r) => (group === 'month' ? new Date(`${r.label}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short' }) : String(r.label)))}
            titles={ordered.map((r) => groupLabel(group, r.label))}
            series={[{ name: 'Collected', color: '#10b981', values: ordered.map((r) => Number(r.collected)) }, { name: 'Outstanding', color: '#f43f5e', values: ordered.map((r) => Number(r.outstanding)) }]}
          />
        </Card>
      )}

      {pagination && <Sub>{pagination.total} {group ? 'groups' : 'records'}</Sub>}

      {rows.length === 0 && !loading ? <Card><Empty icon="stats-chart" title="No records match" text="Try changing the filters." /></Card> : rows.map((r, i) => (group ? (
        <Card key={`${r.label}-${i}`}>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: C.text, fontSize: 15 }}>{groupLabel(group, r.label)}</Text>
              <Sub>{r.sub ? `${r.sub} · ` : ''}{r.records} payment{Number(r.records) === 1 ? '' : 's'}{r.members != null && group !== 'member' ? ` · ${r.members} members` : ''}</Sub>
            </View>
            <Text style={{ fontWeight: '900', color: C.text }}>{inr(Number(r.collected) + Number(r.outstanding))}</Text>
          </Row>
          <Row gap={14} style={{ marginTop: 8 }}>
            <Text style={{ color: C.emerald, fontWeight: '700' }}>Collected {inr(r.collected)}</Text>
            <Text style={{ color: Number(r.outstanding) ? C.rose : C.faint, fontWeight: '700' }}>Due {inr(r.outstanding)}</Text>
          </Row>
        </Card>
      ) : (
        <Card key={`${r.source}-${r.ref_id}-${i}`}>
          <Row gap={12} style={{ alignItems: 'flex-start' }}>
            <Avatar name={r.member_name || '?'} size={40} />
            <View style={{ flex: 1 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <Text style={{ fontWeight: '800', color: C.text, flex: 1 }} numberOfLines={1}>{r.member_name || 'Deleted member'}</Text>
                <Text style={{ fontWeight: '900', color: C.text }}>{inr(r.amount)}</Text>
              </Row>
              <Sub>{r.ref_no}{r.member_phone ? ` · ${r.member_phone}` : ''}</Sub>
              <Row gap={6} style={{ flexWrap: 'wrap', marginTop: 6 }}>
                <Badge label={SOURCE[r.source]?.[1] || r.source} tone={SOURCE[r.source]?.[0]} />
                {r.plan ? <Badge label={r.plan} tone="info" /> : null}
                <Badge status={r.status || 'pending'} label={r.status || 'pending'} />
                {r.payment_mode ? <Badge label={r.payment_mode} tone="neutral" /> : null}
              </Row>
              <Sub style={{ marginTop: 6 }}>Paid {fmtDate(r.paid_date)} · Due {fmtDate(r.due_date)}{r.trainer_name ? ` · ${r.trainer_name}` : ''}</Sub>
            </View>
          </Row>
          <Row style={{ justifyContent: 'flex-end', marginTop: 8 }}>
            <Button title="Invoice" small variant="secondary" icon="document-text-outline" onPress={() => invoice(r)} />
          </Row>
        </Card>
      )))}
      {loading ? <ActivityIndicator color={C.primary} style={{ marginVertical: 16 }} /> : hasMore ? <Button title="Load more" variant="secondary" onPress={() => load(page + 1)} /> : null}

      <Sheet visible={showFilters} onClose={() => setShowFilters(false)} title="Filter report" full>
        <View>
          <Row gap={10}>
            <View style={{ flex: 1 }}><DateField label="From date" value={draft.from} onChange={(v) => setDraft({ ...draft, from: v })} /></View>
            <View style={{ flex: 1 }}><DateField label="To date" value={draft.to} onChange={(v) => setDraft({ ...draft, to: v })} /></View>
          </Row>
          <Row gap={10}>
            <View style={{ flex: 1 }}><Select label="Month" value={draft.month} onChange={(v) => setDraft({ ...draft, month: v })} options={MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))} placeholder="Any month" /></View>
            <View style={{ flex: 1 }}><Select label="Year" value={draft.year} onChange={(v) => setDraft({ ...draft, year: v })} options={YEARS} placeholder="Any year" /></View>
          </Row>
          <Select label="Plan" value={draft.plan} onChange={(v) => setDraft({ ...draft, plan: v })} options={PLANS} placeholder="All plans" />
          <Select label="Trainer" value={draft.trainer_id} onChange={(v) => setDraft({ ...draft, trainer_id: v })} placeholder="All trainers"
            options={[{ value: 'none', label: 'Unassigned' }, ...trainers.map((t) => ({ value: String(t.id), label: t.name }))]} />
          <Select label="Source" value={draft.source} onChange={(v) => setDraft({ ...draft, source: v })} placeholder="Gym fees & online"
            options={[{ value: 'gym', label: 'Gym fees' }, { value: 'online', label: 'Online bookings' }]} />
          <Row gap={10} style={{ marginTop: 6 }}>
            <Button title="Clear" variant="secondary" style={{ flex: 1 }} onPress={() => setDraft(EMPTY)} />
            <Button title="Apply" icon="checkmark" style={{ flex: 1 }} onPress={() => { setFilters(draft); setShowFilters(false); }} />
          </Row>
        </View>
      </Sheet>
    </Screen>
  );
}

const styles = {
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1.5, borderColor: C.border, paddingHorizontal: 12 },
};
