import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { router, Stack } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Avatar, Badge, Card, GradientIcon, Grid, H1, H2, MetricCard, Row, Screen, Sub } from '../../components/ui';
import { HBars, StackedBars } from '../../components/Charts';
import { useAuth } from '../../context/AuthContext';
import { useAdminLive } from '../../context/AdminLiveContext';
import { api } from '../../lib/api';
import { fmtDate, inr } from '../../lib/format';
import { C } from '../../lib/theme';
import { Appear, PressableScale } from '../../components/motion';

const MODULES = [
  { href: '/admin/users', label: 'Members', icon: 'people', tone: 'blue' },
  { href: '/admin/trainers', label: 'Trainers', icon: 'barbell', tone: 'emerald' },
  { href: '/admin/fees', label: 'Fees', icon: 'wallet', tone: 'violet' },
  { href: '/admin/bookings', label: 'Bookings', icon: 'calendar-number', tone: 'cyan' },
  { href: '/admin/classes', label: 'Class Master', icon: 'calendar', tone: 'sky' },
  { href: '/admin/plan-completed', label: 'Plan Completed', icon: 'hourglass', tone: 'rose' },
  { href: '/admin/enquiries', label: 'Enquiries', icon: 'help-buoy', tone: 'amber' },
  { href: '/admin/contacts', label: 'Contacts', icon: 'chatbox-ellipses', tone: 'cyan' },
  { href: '/admin/orders', label: 'Orders', icon: 'bag-handle', tone: 'orange' },
  { href: '/admin/birthdays', label: 'Birthdays', icon: 'gift', tone: 'fuchsia' },
  { href: '/admin/banners', label: 'Banners', icon: 'images', tone: 'fuchsia' },
  { href: '/admin/reports', label: 'Reports', icon: 'stats-chart', tone: 'emerald' },
  { href: '/admin/gym-details', label: 'Gym Details', icon: 'business', tone: 'orange' },
  { href: '/admin/change-password', label: 'Password', icon: 'key', tone: 'blue' },
];

const DAY_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#0ea5e9', '#2563eb'];
const monthDate = (key) => new Date(`${key}-01T00:00:00`);

export default function Dashboard() {
  const { admin, logoutAdmin } = useAuth();
  const { connected, presence, notifications } = useAdminLive();
  const [d, setD] = useState({});
  const [charts, setCharts] = useState(null);
  const [ticker, setTicker] = useState(null);
  const [recent, setRecent] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => Promise.all([
    api.get('/dashboard').then(({ data }) => setD(data)).catch(() => {}),
    api.get('/dashboard/charts').then(({ data }) => setCharts(data)).catch(() => setCharts({ daily: [], monthly: [] })),
    api.get('/dashboard/ticker').then(({ data }) => setTicker(data)).catch(() => {}),
    api.get('/users', { params: { page: 1, limit: 5 } }).then(({ data }) => setRecent(data.data || [])).catch(() => {}),
  ]), []);

  // Live socket events (paid booking, enquiry...) refresh the numbers
  useEffect(() => { load(); }, [load, notifications.length]);

  const logout = () => Alert.alert('Sign out?', 'You will need to sign in again to manage the gym.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Sign out', style: 'destructive', onPress: logoutAdmin },
  ]);

  const months = (charts?.monthly || []).map((m) => ({ ...m, total: m.fees + m.online }));
  const curr = months.at(-1)?.total || 0;
  const prev = months.at(-2)?.total || 0;
  const change = prev ? Math.round(((curr - prev) / prev) * 100) : null;

  return (
    <>
      <Stack.Screen options={{
        headerLeft: () => (
          <Pressable onPress={() => (router.canDismiss() ? router.dismissAll() : router.replace('/'))} hitSlop={8} accessibilityLabel="Exit admin">
            <Ionicons name="close" size={24} color={C.primary} />
          </Pressable>
        ),
        headerRight: () => (
          <Row gap={16}>
            <Pressable onPress={() => router.push('/admin/notifications')} hitSlop={8} accessibilityLabel="Notifications">
              <Ionicons name="notifications-outline" size={23} color={C.text} />
              {notifications.length > 0 && <View style={{ position: 'absolute', top: -4, right: -6, backgroundColor: C.rose, borderRadius: 9, minWidth: 18, paddingHorizontal: 4, alignItems: 'center' }}><Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{notifications.length}</Text></View>}
            </Pressable>
            <Pressable onPress={logout} hitSlop={8} accessibilityLabel="Sign out"><Ionicons name="log-out-outline" size={23} color={C.rose} /></Pressable>
          </Row>
        ),
      }} />
      <Screen onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} refreshing={refreshing}>
        <Card accent>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <H1>Hello, {admin.user?.name || 'Admin'}</H1>
              <Sub>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</Sub>
            </View>
            <Badge label={connected ? 'Live' : 'Offline'} tone={connected ? 'success' : 'neutral'} />
          </Row>
          {presence && <Sub style={{ marginTop: 8 }}>{presence.admins} admin{presence.admins === 1 ? '' : 's'} online · {presence.visitors} visitor{presence.visitors === 1 ? '' : 's'} on the website / app</Sub>}
        </Card>

        <Grid>
          <MetricCard label="Members" value={d.totalUsers} sub="Active Members" icon="people" color="blue" />
          <MetricCard label="Trainers" value={d.totalTrainers} sub="Active Trainers" icon="barbell" color="emerald" />
          <MetricCard label="Revenue" value={d.revenue == null ? '—' : inr(d.revenue)} sub="Fees Paid This Month" icon="wallet" color="violet" />
          <MetricCard label="Fees Due" value={d.feesDue} sub="Pending / Overdue" icon="alert-circle" color="rose" />
          <MetricCard label="Orders" value={d.totalOrders} sub="This Month" icon="bag-handle" color="amber" />
          <MetricCard label="Birthdays" value={d.birthdaysToday} sub="Today" icon="gift" color="cyan" />
          <MetricCard label="Enquiries" value={d.newEnquiries} sub="Last 7 Days" icon="trending-up" color="emerald" />
        </Grid>

        <Card>
          <H2 style={{ marginBottom: 12 }}>Quick access</H2>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {MODULES.map((m, i) => (
              <Appear key={m.href} from="zoom" index={i} style={{ width: '25%' }}>
                <PressableScale onPress={() => router.push(m.href)} scaleTo={0.9} accessibilityRole="button" style={{ alignItems: 'center', paddingVertical: 10, gap: 6 }}>
                  <GradientIcon icon={m.icon} tone={m.tone} size={46} />
                  <Text style={{ fontSize: 11, fontWeight: '700', color: C.text, textAlign: 'center' }} numberOfLines={2}>{m.label}</Text>
                </PressableScale>
              </Appear>
            ))}
          </View>
        </Card>

        <Card accent>
          <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <H2>Monthly collections</H2>
              <Sub>Gym fees and online bookings, last 12 months</Sub>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontWeight: '900', fontSize: 18, color: C.text }}>{inr(curr)}</Text>
              {change != null && <Text style={{ fontSize: 12, fontWeight: '700', color: change >= 0 ? C.emerald : C.rose }}>{change >= 0 ? '▲' : '▼'} {Math.abs(change)}% vs last month</Text>}
            </View>
          </Row>
          {!charts ? <Sub>Loading…</Sub> : (
            <StackedBars
              labels={months.map((m) => monthDate(m.month).toLocaleDateString('en-IN', { month: 'short' }))}
              titles={months.map((m) => monthDate(m.month).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }))}
              series={[{ name: 'Gym fees', color: C.blue, values: months.map((m) => m.fees) }, { name: 'Online bookings', color: '#10b981', values: months.map((m) => m.online) }]}
            />
          )}
        </Card>

        <Card accent>
          <H2>Day-wise collections</H2>
          <Sub style={{ marginBottom: 12 }}>Last 7 days, fees + online bookings</Sub>
          <HBars emptyText="No payments this week" data={(charts?.daily || []).map((x, i) => ({
            label: x.date === charts.today ? 'Today' : new Date(`${x.date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
            value: x.fees + x.online, color: DAY_COLORS[i], sub: x.payments ? `${x.payments} paid` : undefined,
          }))} />
        </Card>

        {ticker && (ticker.birthdays?.length > 0 || ticker.expiring?.length > 0 || ticker.completed?.length > 0) && (
          <Card>
            <H2 style={{ marginBottom: 8 }}>Coming up</H2>
            {ticker.birthdays?.map((b, i) => (
              <Row key={`b${i}`} gap={10} style={{ paddingVertical: 6 }}>
                <Ionicons name="gift" size={18} color="#db2777" />
                <Text style={{ flex: 1, color: C.text }}>{b.name} turns {b.turning} {b.days_away === 0 ? 'today 🎂' : `in ${b.days_away} day${b.days_away === 1 ? '' : 's'}`}</Text>
              </Row>
            ))}
            {ticker.expiring?.map((p, i) => (
              <PressableScale key={`e${i}`} onPress={() => router.push('/admin/plan-completed?tab=expiring')}>
                <Row gap={10} style={{ paddingVertical: 6 }}>
                  <Ionicons name="hourglass" size={18} color={C.amber} />
                  <Text style={{ flex: 1, color: C.text }}>{p.name}'s {p.plan} plan ends {p.days_left === 0 ? 'today' : `in ${p.days_left} day${p.days_left === 1 ? '' : 's'}`}</Text>
                </Row>
              </PressableScale>
            ))}
            {ticker.completed?.map((p, i) => (
              <PressableScale key={`c${i}`} onPress={() => router.push('/admin/plan-completed')}>
                <Row gap={10} style={{ paddingVertical: 6 }}>
                  <Ionicons name="alert-circle" size={18} color={C.rose} />
                  <Text style={{ flex: 1, color: C.text }}>{p.name}'s {p.plan} plan ended {p.days_ago} day{p.days_ago === 1 ? '' : 's'} ago</Text>
                </Row>
              </PressableScale>
            ))}
          </Card>
        )}

        <Card>
          <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <H2>Recent members</H2>
            <Text style={{ color: C.primary, fontWeight: '700' }} onPress={() => router.push('/admin/users')}>View all →</Text>
          </Row>
          {recent.length === 0 ? <Sub>No members yet</Sub> : recent.map((m) => (
            <Row key={m.id} gap={10} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }}>
              <Avatar name={m.name} size={36} tone="violet" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: C.text }}>{m.name}</Text>
                <Sub>{m.plan} · {m.trainer_name || 'Unassigned'} · {fmtDate(m.join_date)}</Sub>
              </View>
              <Badge status={m.status} label={m.status} />
            </Row>
          ))}
        </Card>
      </Screen>
    </>
  );
}
