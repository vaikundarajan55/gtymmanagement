import { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Avatar, Badge, Button, Card, Empty, Grid, H2, MenuItem, MetricCard, Row, Screen, Sub } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { customerApi } from '../../lib/api';
import { fmtDate, fmtDay, inr } from '../../lib/format';
import { C } from '../../lib/theme';
import { PressableScale } from '../../components/motion';

export default function Account() {
  const { member, logoutMember } = useAuth();
  const [dash, setDash] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    if (!member.token) return Promise.resolve();
    return customerApi.get('/customer/dashboard').then(({ data }) => setDash(data)).catch(() => {});
  }, [member.token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!member.token) {
    return (
      <Screen>
        <Card>
          <Empty icon="person" title="Your GymPro account" text="Log in to see your bookings, download invoices and check out faster.">
            <Button title="Log in" icon="log-in-outline" onPress={() => router.push('/auth/login')} />
            <Button title="Create account" variant="secondary" onPress={() => router.push('/auth/register')} />
          </Empty>
        </Card>
        <Card>
          <MenuItem icon="shield-checkmark" tone="violet" title="Staff / Admin panel" subtitle="Manage the gym" onPress={() => router.push('/admin')} />
        </Card>
      </Screen>
    );
  }

  const c = member.customer || {};
  const logout = () => Alert.alert('Log out?', 'You can log back in any time.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Log out', style: 'destructive', onPress: () => { logoutMember(); setDash(null); } },
  ]);

  return (
    <Screen onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} refreshing={refreshing}>
      <Card accent>
        <Row gap={12}>
          <Avatar name={c.name} size={52} tone="cyan" />
          <View style={{ flex: 1 }}>
            <H2>{c.name}</H2>
            <Sub>{c.email}</Sub>
          </View>
        </Row>
      </Card>

      <Grid>
        <MetricCard label="Bookings" value={dash?.bookings ?? '—'} sub={dash ? `${dash.paid} paid · ${dash.unpaid} unpaid` : 'All time'} icon="calendar" color="blue" />
        <MetricCard label="Spent" value={dash ? inr(dash.spent) : '—'} sub="Paid bookings" icon="wallet" color="emerald" />
        <MetricCard label="Upcoming" value={dash?.upcomingSessions ?? '—'} sub="Seats booked ahead" icon="time" color="amber" />
      </Grid>

      <Card>
        <H2 style={{ marginBottom: 8 }}>Upcoming sessions</H2>
        {!dash?.upcoming?.length ? <Sub>No upcoming class sessions. <Text style={{ color: C.primary, fontWeight: '700' }} onPress={() => router.navigate('/book')}>Book one →</Text></Sub>
          : dash.upcoming.map((u, i) => (
            <PressableScale key={`${u.booking_no}-${i}`} onPress={() => router.push(`/account/booking/${u.booking_no}`)} style={styles.line}>
              <View style={styles.dateBox}>
                <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>{new Date(`${u.session_date}T00:00:00`).getDate()}</Text>
                <Text style={{ color: C.onBrand, fontSize: 10, fontWeight: '700' }}>{new Date(`${u.session_date}T00:00:00`).toLocaleDateString('en-IN', { month: 'short' }).toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: C.text }}>{u.title}</Text>
                <Sub>{fmtDay(u.session_date)} · {u.time_slot} · {u.qty} {u.qty > 1 ? 'people' : 'person'}</Sub>
              </View>
            </PressableScale>
          ))}
      </Card>

      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <H2>Recent bookings</H2>
          <Button title="View all" variant="ghost" small onPress={() => router.push('/account/bookings')} />
        </Row>
        {!dash?.recent?.length ? <Sub>No bookings yet.</Sub> : dash.recent.map((b) => (
          <PressableScale key={b.booking_no} onPress={() => router.push(`/account/booking/${b.booking_no}`)} style={styles.line}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: C.text }}>{b.booking_no}</Text>
              <Sub>{fmtDate(b.created_at)}</Sub>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <Text style={{ fontWeight: '800', color: C.text }}>{inr(b.total)}</Text>
              <Badge status={b.status} />
            </View>
          </PressableScale>
        ))}
      </Card>

      <Card>
        <MenuItem icon="list" tone="blue" title="My bookings" subtitle="Details, receipts and invoices" onPress={() => router.push('/account/bookings')} />
        <MenuItem icon="person" tone="cyan" title="Profile" subtitle="Name, phone, address" onPress={() => router.push('/account/profile')} />
        <MenuItem icon="key" tone="amber" title="Change password" onPress={() => router.push('/account/password')} />
        <MenuItem icon="log-out" tone="rose" title="Log out" onPress={logout} right={null} />
      </Card>
    </Screen>
  );
}

const styles = {
  line: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  dateBox: { width: 46, height: 46, borderRadius: 12, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
};
