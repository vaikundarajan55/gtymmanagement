import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { api, errorMessage } from '../lib/api';
import { fmtDateTime, fmtDay, inr, METHOD_LABEL } from '../lib/format';
import { bookingInvoiceHtml, sharePdf } from '../lib/pdf';
import { useToast } from '../context/ToastContext';
import { C } from '../lib/theme';
import { Badge, Button, InfoRow, Row, Sheet } from '../components/ui';

// Admin: full booking with its items; paid bookings can share a tax invoice PDF
export default function BookingDetailSheet({ row: b, onClose }) {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [sharing, setSharing] = useState(false);

  useEffect(() => {
    api.get(`/bookings/${b.id}/items`).then(({ data }) => setItems(data.data || [])).catch(() => setItems([]));
  }, [b.id]);

  const invoice = async () => {
    setSharing(true);
    try {
      const { data } = await api.get(`/bookings/${b.id}/invoice`);
      await sharePdf(bookingInvoiceHtml(data), `Invoice INV-${b.booking_no}`);
    } catch (err) { toast.error(errorMessage(err, 'Could not create the invoice')); } finally { setSharing(false); }
  };

  return (
    <Sheet visible onClose={onClose} title={`Booking ${b.booking_no}`} full>
      <ScrollView style={{ flexGrow: 0 }}>
        <Text style={{ fontSize: 24, fontWeight: '900', color: C.text }}>{inr(b.total)} <Text style={{ fontSize: 13, color: C.sub, fontWeight: '500' }}>incl. GST</Text></Text>
        <InfoRow label="Customer" value={b.customer_name} />
        <InfoRow label="Email" value={b.customer_email} />
        <InfoRow label="Mobile" value={b.customer_phone} />
        <InfoRow label="Status" value={<Badge status={b.status} />} />
        <InfoRow label="Gateway" value={b.gateway === 'dummy' ? 'GymPay (demo)' : 'Razorpay'} />
        <InfoRow label="Payment method" value={METHOD_LABEL[b.payment_method] || b.payment_method || '—'} />
        <InfoRow label="Payment ID" value={b.razorpay_payment_id || '—'} />
        <InfoRow label="Booked on" value={fmtDateTime(b.created_at)} />
        <InfoRow label="Paid on" value={fmtDateTime(b.paid_at)} />
        {b.failure_reason ? <InfoRow label="Failure reason" value={b.failure_reason} valueStyle={{ color: C.rose }} /> : null}
        {b.notes ? <InfoRow label="Notes" value={b.notes} /> : null}

        <Text style={{ fontWeight: '800', fontSize: 16, color: C.text, marginTop: 16, marginBottom: 6 }}>Items</Text>
        {!items ? <ActivityIndicator color={C.primary} style={{ marginVertical: 16 }} /> : items.map((it, i) => (
          <Row key={i} style={{ justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f1f5f9', alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '700', color: C.text }}>{it.title}</Text>
              <Text style={{ color: C.sub, fontSize: 12 }}>
                {it.item_type === 'plan' ? 'Membership' : `${fmtDay(it.session_date)} · ${it.time_slot}`} · {it.qty} × {inr(it.unit_price)}
              </Text>
            </View>
            <Text style={{ fontWeight: '800', color: C.text }}>{inr(it.amount)}</Text>
          </Row>
        ))}
        <View style={{ marginTop: 10, gap: 4 }}>
          <Row style={{ justifyContent: 'space-between' }}><Text style={{ color: C.sub }}>Subtotal</Text><Text style={{ fontWeight: '700' }}>{inr(b.subtotal)}</Text></Row>
          <Row style={{ justifyContent: 'space-between' }}><Text style={{ color: C.sub }}>GST</Text><Text style={{ fontWeight: '700' }}>{inr(b.tax)}</Text></Row>
          <Row style={{ justifyContent: 'space-between' }}><Text style={{ fontWeight: '800' }}>Total</Text><Text style={{ fontWeight: '900', fontSize: 16 }}>{inr(b.total)}</Text></Row>
        </View>
        {b.status === 'paid' && <Button title="Share invoice (PDF)" icon="document-text-outline" loading={sharing} onPress={invoice} style={{ marginTop: 14 }} />}
      </ScrollView>
    </Sheet>
  );
}
