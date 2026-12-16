import { useCallback, useEffect, useState } from 'react';
import { Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Badge, Button, Card, ErrorBox, H2, InfoRow, Loading, Screen } from '../../../components/ui';
import { OrderSummary } from '../../../components/site';
import RequireMember from '../../../components/RequireMember';
import { customerApi, errorMessage } from '../../../lib/api';
import { fmtDateTime, inr, METHOD_LABEL } from '../../../lib/format';
import { bookingInvoiceHtml, sharePdf } from '../../../lib/pdf';
import { useToast } from '../../../context/ToastContext';
import { C } from '../../../lib/theme';

function BookingDetail() {
  const { no } = useLocalSearchParams();
  const toast = useToast();
  const [b, setB] = useState(null);
  const [error, setError] = useState(null);
  const [sharing, setSharing] = useState(false);

  const load = useCallback(() => customerApi.get(`/customer/bookings/${no}`)
    .then(({ data }) => setB(data))
    .catch((err) => setError(errorMessage(err, 'Could not load this booking'))), [no]);

  useEffect(() => { load(); }, [load]);

  const share = async () => {
    setSharing(true);
    try { await sharePdf(bookingInvoiceHtml(b), `Invoice INV-${b.booking_no}`); } catch (err) { toast.error(errorMessage(err, 'Could not create the PDF')); } finally { setSharing(false); }
  };

  if (error) return <Screen><ErrorBox message={error} onRetry={load} /></Screen>;
  if (!b) return <Loading page />;
  const unpaid = b.status === 'pending' || b.status === 'failed';

  return (
    <Screen onRefresh={load}>
      <Card accent>
        <H2>Booking {b.booking_no}</H2>
        <Text style={{ fontSize: 26, fontWeight: '900', color: C.text, marginTop: 4 }}>{inr(b.total)}</Text>
        <InfoRow label="Status" value={<Badge status={b.status} />} />
        <InfoRow label="Booked on" value={fmtDateTime(b.created_at)} />
        {b.paid_at ? <InfoRow label="Paid on" value={fmtDateTime(b.paid_at)} /> : null}
        {b.payment_method ? <InfoRow label="Paid via" value={`${METHOD_LABEL[b.payment_method] || b.payment_method} · ${b.gateway === 'dummy' ? 'GymPay (demo)' : 'Razorpay'}`} /> : null}
        {b.payment_id ? <InfoRow label="Payment ID" value={b.payment_id} /> : null}
        {b.failure_reason ? <InfoRow label="Failure reason" value={b.failure_reason} valueStyle={{ color: C.rose }} /> : null}
        <InfoRow label="Name" value={b.customer_name} />
        <InfoRow label="Mobile" value={b.customer_phone} />
        {b.notes ? <InfoRow label="Notes" value={b.notes} /> : null}
        {b.status === 'paid' && <Button title="Share tax invoice (PDF)" icon="document-text-outline" loading={sharing} onPress={share} style={{ marginTop: 14 }} />}
        {unpaid && b.public_id && <Button title="Complete payment" icon="card-outline" onPress={() => router.push(`/payment/${b.public_id}`)} style={{ marginTop: 14 }} />}
      </Card>
      <OrderSummary items={b.items || []} totals={b} title="Items" />
    </Screen>
  );
}

export default function Page() { return <RequireMember><BookingDetail /></RequireMember>; }
