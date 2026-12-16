import { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Badge, Button, Card, Empty, ErrorBox, Loading, Row, Screen, Segmented, Sub } from '../../components/ui';
import RequireMember from '../../components/RequireMember';
import { customerApi, errorMessage } from '../../lib/api';
import { fmtDate, fmtDay, inr, METHOD_LABEL } from '../../lib/format';
import { C } from '../../lib/theme';
import { PressableScale } from '../../components/motion';

const FILTERS = [['', 'All'], ['paid', 'Paid'], ['pending', 'Pending'], ['failed', 'Failed']];

function MyBookings() {
  const [status, setStatus] = useState('');
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(() => {
    setError(null);
    return customerApi.get('/customer/bookings', { params: status ? { status } : {} })
      .then(({ data }) => setRows(data.data || []))
      .catch((err) => setError(errorMessage(err, 'Could not load your bookings')));
  }, [status]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} refreshing={refreshing}>
      <Segmented value={status} onChange={(s) => { setRows(null); setStatus(s); }} options={FILTERS} />
      {error ? <ErrorBox message={error} onRetry={load} /> : !rows ? <Loading /> : !rows.length ? (
        <Card><Empty icon="calendar" title="No bookings found" text="Your class bookings and memberships appear here.">
          <Button title="Book a class" onPress={() => router.navigate('/book')} />
        </Empty></Card>
      ) : rows.map((b) => (
        <PressableScale key={b.booking_no} onPress={() => router.push(`/account/booking/${b.booking_no}`)}>
          <Card>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '900', color: C.text }}>{b.booking_no}</Text>
                <Sub numberOfLines={2}>{b.items_summary || '—'}</Sub>
              </View>
              <Badge status={b.status} />
            </Row>
            <Row style={{ justifyContent: 'space-between', marginTop: 10 }}>
              <Sub>
                {fmtDate(b.created_at)}
                {b.payment_method ? ` · ${METHOD_LABEL[b.payment_method] || b.payment_method}` : ''}
                {b.next_session ? ` · Next: ${fmtDay(String(b.next_session).slice(0, 10))}` : ''}
              </Sub>
              <Text style={{ fontWeight: '900', fontSize: 16, color: C.text }}>{inr(b.total)}</Text>
            </Row>
          </Card>
        </PressableScale>
      ))}
    </Screen>
  );
}

export default function Page() { return <RequireMember><MyBookings /></RequireMember>; }
