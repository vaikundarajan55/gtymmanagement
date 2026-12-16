import { useCallback, useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { Avatar, Badge, Button, Card, Empty, Grid, H2, IconButton, Loading, MetricCard, Row, Screen, Sub } from '../../components/ui';
import { api, errorMessage } from '../../lib/api';
import { sharePdf, tableHtml } from '../../lib/pdf';
import { useGym } from '../../lib/siteData';
import { waNumber } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { C } from '../../lib/theme';

export default function Birthdays() {
  const gym = useGym();
  const toast = useToast();
  const [list, setList] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => api.get('/users/birthdays').then(({ data }) => setList(data.data || [])).catch((err) => { setList([]); toast.error(errorMessage(err)); }), []);
  useEffect(() => { load(); }, [load]);

  const today = new Date();
  const monthName = today.toLocaleDateString('en-IN', { month: 'long' });
  const isToday = (dob) => { const d = new Date(dob); return d.getMonth() === today.getMonth() && d.getDate() === today.getDate(); };
  const bday = (dob) => new Date(dob).toLocaleDateString('en-IN', { day: 'numeric', month: 'long' });
  const age = (dob) => today.getFullYear() - new Date(dob).getFullYear();

  const rows = list || [];
  const todays = rows.filter((u) => isToday(u.dob));
  const others = rows.filter((u) => !isToday(u.dob));
  const upcoming = others.filter((u) => new Date(u.dob).getDate() > today.getDate());

  const wish = (u) => Linking.openURL(`https://wa.me/${waNumber(u.phone)}?text=${encodeURIComponent(`Happy birthday ${u.name}! 🎂 Wishing you a strong and healthy year ahead from all of us at ${gym.name}.`)}`);

  const exportPdf = () => sharePdf(tableHtml(`Birthdays – ${today.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}`, 'Active members', [
    { label: 'Member', value: (u) => u.name }, { label: 'Phone', value: (u) => u.phone }, { label: 'Plan', value: (u) => u.plan || 'Monthly' },
    { label: 'Birthday', value: (u) => bday(u.dob) }, { label: 'Turning', value: (u) => `${age(u.dob)} yrs` },
    { label: 'Status', value: (u) => (isToday(u.dob) ? 'Today' : new Date(u.dob).getDate() > today.getDate() ? 'Upcoming' : 'Passed') },
  ], rows), 'Birthdays').catch((err) => toast.error(errorMessage(err, 'Export failed')));

  if (!list) return <Loading page />;

  return (
    <Screen onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} refreshing={refreshing}>
      <Sub>Active members celebrating in {monthName}. Edit dates of birth on the Members page.</Sub>
      <Grid>
        <MetricCard label="Today" value={todays.length} sub="Birthdays Today" icon="gift" color="rose" />
        <MetricCard label="Upcoming" value={upcoming.length} sub="Later This Month" icon="calendar" color="amber" percent={rows.length ? (upcoming.length / rows.length) * 100 : 0} />
        <MetricCard label="This Month" value={rows.length} sub="Total Birthdays" icon="sparkles" color="blue" />
      </Grid>

      {todays.length > 0 && (
        <Card accent style={{ backgroundColor: '#fff1f2' }}>
          <H2 style={{ marginBottom: 8 }}>Today's birthdays 🎂</H2>
          {todays.map((u) => (
            <Row key={u.id} gap={12} style={{ paddingVertical: 8 }}>
              <Avatar name={u.name} size={44} tone="fuchsia" />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '800', color: C.text }}>{u.name}</Text>
                <Sub>{u.phone} · {u.plan} member · turns {age(u.dob)}</Sub>
              </View>
              <IconButton icon="logo-whatsapp" tone="emerald" label={`Wish ${u.name}`} onPress={() => wish(u)} />
            </Row>
          ))}
        </Card>
      )}

      <Card>
        <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <H2>Birthdays this month</H2>
          <Button title="PDF" small variant="secondary" icon="download-outline" onPress={exportPdf} />
        </Row>
        {others.length === 0 ? <Empty icon="gift" title="No other birthdays this month" /> : others.map((u) => (
          <Row key={u.id} gap={12} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }}>
            <Avatar name={u.name} size={38} tone="fuchsia" />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: C.text }}>{u.name}</Text>
              <Sub>{bday(u.dob)} · turning {age(u.dob)} · {u.phone}</Sub>
            </View>
            {new Date(u.dob).getDate() > today.getDate() ? <Badge label="Upcoming" tone="warn" /> : <Badge label="Passed" tone="neutral" />}
          </Row>
        ))}
      </Card>
    </Screen>
  );
}
