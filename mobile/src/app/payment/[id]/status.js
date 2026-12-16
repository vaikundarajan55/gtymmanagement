import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Badge, Button, Card, ErrorBox, GradientIcon, H1, InfoRow, Loading, Row, Screen, Sub } from '../../../components/ui';
import { OrderSummary, Steps } from '../../../components/site';
import { customerApi, publicApi, errorMessage } from '../../../lib/api';
import { useGym } from '../../../lib/siteData';
import { useCart } from '../../../context/CartContext';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { fmtDate, fmtDateTime, inr, METHOD_LABEL } from '../../../lib/format';
import { bookingInvoiceHtml, sharePdf } from '../../../lib/pdf';
import { C } from '../../../lib/theme';
import { Animated, Glow, ShiftingGradient, enterZoom } from '../../../components/motion';
import Celebration from '../../../components/Celebration';
import { planValidity } from '../../../data/site';

// Shows the server's view of the booking, so it never lies about payment
export default function PaymentStatus() {
  const { id } = useLocalSearchParams();
  const gym = useGym();
  const { clearCart } = useCart();
  const { member } = useAuth();
  const toast = useToast();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState(null);
  const [sharing, setSharing] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const celebrated = useRef(false);

  const load = useCallback(() => publicApi.get(`/bookings/public/${id}`)
    .then(({ data }) => {
      setBooking(data);
      if (data.status === 'paid') {
        clearCart();
        // crackers once per visit, not on every pull-to-refresh
        if (!celebrated.current) { celebrated.current = true; setCelebrate(true); }
      }
    })
    .catch((err) => setError(errorMessage(err, 'Could not load this booking'))), [id]);

  useEffect(() => { load(); }, [load]);

  // Members get the full invoice (with billing address); guests get it from the payment page data
  const shareInvoice = async () => {
    setSharing(true);
    try {
      let data = { ...booking, gym };
      if (member.token) {
        try { data = (await customerApi.get(`/customer/bookings/${booking.booking_no}`)).data; } catch { /* not this member's booking: use public data */ }
      }
      await sharePdf(bookingInvoiceHtml(data), `Invoice INV-${booking.booking_no}`);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not create the invoice'));
    } finally {
      setSharing(false);
    }
  };

  const endCelebration = useCallback(() => setCelebrate(false), []);

  if (error) return <Screen><ErrorBox message={error} onRetry={load} /></Screen>;
  if (!booking) return <Loading page />;

  const paid = booking.status === 'paid';
  const plans = (booking.items || []).filter((it) => it.item_type === 'plan')
    .map((it) => planValidity(it.plan || it.title, booking.paid_at)).filter(Boolean);
  const failed = booking.status === 'failed';
  const hero = paid
    ? { icon: 'checkmark-circle', tone: 'emerald', title: 'Payment successful!', text: `Your booking is confirmed. Booking number ${booking.booking_no}.` }
    : failed
      ? { icon: 'close-circle', tone: 'rose', title: 'Payment failed', text: booking.failure_reason || 'The payment did not go through. No money was taken; you can try again.' }
      : { icon: 'time', tone: 'amber', title: 'Payment not completed', text: 'This booking is waiting for payment.' };

  return (
    <View style={{ flex: 1 }}>
    <Screen onRefresh={load}>
      <Steps current={paid ? 5 : 3} />
      <Card accent style={{ alignItems: 'center', paddingVertical: 24 }}>
        <Animated.View entering={enterZoom(2)}>
          {paid
            ? <Glow size={76} color={C.emerald}><GradientIcon icon={hero.icon} tone={hero.tone} size={76} radius={38} /></Glow>
            : <GradientIcon icon={hero.icon} tone={hero.tone} size={76} radius={38} />}
        </Animated.View>
        <H1 style={{ marginTop: 14, textAlign: 'center' }}>{hero.title}</H1>
        <Sub style={{ textAlign: 'center', marginTop: 6 }}>{hero.text}</Sub>
        <View style={{ width: '100%', gap: 10, marginTop: 18 }}>
          {paid ? (
            <>
              <Button title={plans.length ? 'Download membership invoice' : 'Download invoice (PDF)'} icon="document-text-outline" loading={sharing} onPress={shareInvoice} />
              {member.token && <Button title="My bookings" icon="list" variant="secondary" onPress={() => router.replace('/account/bookings')} />}
              <Button title="Book another class" icon="calendar" onPress={() => router.dismissTo('/book')} />
            </>
          ) : (
            <>
              <Button title={failed ? 'Try again' : 'Complete payment'} icon="refresh" onPress={() => router.replace(`/payment/${id}`)} />
              <Button title="Back to cart" variant="secondary" onPress={() => router.dismissTo('/cart')} />
            </>
          )}
        </View>
      </Card>

      {paid && plans.map((v) => (
        <ShiftingGradient key={v.plan} style={{ borderRadius: 22, padding: 18 }}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={{ color: C.onBrand, fontWeight: '800', fontSize: 12, letterSpacing: 1 }}>MEMBERSHIP ACTIVE</Text>
            <Ionicons name="ribbon" size={22} color="#fff" />
          </Row>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 24, marginTop: 6 }}>{v.plan} plan</Text>
          <Text style={{ color: C.onBrand, marginTop: 2 }}>{booking.customer_name}</Text>
          <Row gap={20} style={{ marginTop: 14 }}>
            <View><Text style={{ color: C.onBrand, fontSize: 11, fontWeight: '700' }}>VALID FROM</Text><Text style={{ color: '#fff', fontWeight: '800' }}>{fmtDate(v.start)}</Text></View>
            <View><Text style={{ color: C.onBrand, fontSize: 11, fontWeight: '700' }}>VALID TILL</Text><Text style={{ color: '#fff', fontWeight: '800' }}>{fmtDate(v.end)}</Text></View>
            <View><Text style={{ color: C.onBrand, fontSize: 11, fontWeight: '700' }}>DURATION</Text><Text style={{ color: '#fff', fontWeight: '800' }}>{v.months} mo</Text></View>
          </Row>
          <Text style={{ color: C.onBrand, fontSize: 12, marginTop: 12 }}>Show the invoice at the front desk to collect your membership card.</Text>
        </ShiftingGradient>
      ))}

      <Card>
        <Text style={{ fontSize: 18, fontWeight: '800', color: C.text, marginBottom: 6 }}>{paid ? 'Receipt' : 'Booking details'}</Text>
        <InfoRow label="Booking number" value={booking.booking_no} />
        <InfoRow label="Status" value={<Badge status={booking.status} />} />
        <InfoRow label="Amount" value={inr(booking.total)} />
        {paid && <InfoRow label="Payment ID" value={booking.razorpay_payment_id} />}
        {paid && <InfoRow label="Paid via" value={METHOD_LABEL[booking.payment_method] || booking.payment_method || '—'} />}
        {paid && <InfoRow label="Paid on" value={fmtDateTime(booking.paid_at)} />}
        <InfoRow label="Name" value={booking.customer_name} />
        <InfoRow label="Email" value={booking.customer_email} />
        <InfoRow label="Mobile" value={booking.customer_phone} />
        {paid && (
          <View style={{ marginTop: 12, backgroundColor: C.bg, borderRadius: 14, padding: 12 }}>
            <Text style={{ fontWeight: '800', color: C.text }}>{gym.name}</Text>
            <Sub>{gym.address}</Sub>
            <Text style={{ color: C.primary, marginTop: 4 }} onPress={() => Linking.openURL(gym.phoneHref)}>{gym.phone}</Text>
          </View>
        )}
      </Card>

      <OrderSummary items={booking.items || []} totals={booking} title="Items" />
    </Screen>
    {celebrate && <Celebration onDone={endCelebration} />}
    </View>
  );
}
