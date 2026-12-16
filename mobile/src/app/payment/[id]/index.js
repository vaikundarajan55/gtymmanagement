import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Badge, Button, Card, ErrorBox, GradientIcon, H2, Loading, Row, Screen, Sub } from '../../../components/ui';
import { OrderSummary, Steps } from '../../../components/site';
import DummyGateway from '../../../components/DummyGateway';
import RazorpayCheckout from '../../../components/RazorpayCheckout';
import { publicApi, errorMessage } from '../../../lib/api';
import { useGym } from '../../../lib/siteData';
import { useToast } from '../../../context/ToastContext';
import { inr } from '../../../lib/format';
import { WEB_URL } from '../../../lib/config';
import { local } from '../../../lib/storage';

// A paid-but-unverified Razorpay response is kept on the device until the server confirms it
const pendingKey = (id) => `gym_rzp_pending_${id}`;
import { C } from '../../../lib/theme';
import { PressableScale } from '../../../components/motion';

// `method` is the preferred tab in Razorpay Checkout; every method stays available inside it
const METHODS = [
  { id: 'upi', label: 'UPI', hint: 'GPay, PhonePe, Paytm, BHIM', icon: 'phone-portrait-outline', tone: 'emerald' },
  { id: 'card', label: 'Cards', hint: 'Visa, Mastercard, RuPay, Amex', icon: 'card-outline', tone: 'blue' },
  { id: 'netbanking', label: 'Net Banking', hint: 'All major Indian banks', icon: 'business-outline', tone: 'violet' },
  { id: 'wallet', label: 'Wallets', hint: 'Paytm, PhonePe, Amazon Pay', icon: 'wallet-outline', tone: 'orange' },
  { id: 'emi', label: 'EMI', hint: 'Card & cardless EMI', icon: 'calendar-outline', tone: 'cyan' },
  { id: 'paylater', label: 'Pay Later', hint: 'Simpl, LazyPay & more', icon: 'time-outline', tone: 'rose' },
];

// Razorpay test-mode credentials (https://razorpay.com/docs/payments/payments/test-card-details/)
const TEST_DATA = [
  ['UPI (success)', 'success@razorpay'],
  ['UPI (failure)', 'failure@razorpay'],
  ['Card number', '4111 1111 1111 1111'],
  ['Expiry / CVV', 'Any future date / any 3 digits'],
  ['OTP (if asked)', 'Any 4–6 digits, then Success'],
  ['Net banking / Wallet', 'Pick any, then Success or Failure'],
];

export default function Payment() {
  const { id } = useLocalSearchParams();
  const gym = useGym();
  const toast = useToast();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState(null);
  const [method, setMethod] = useState('upi');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const goStatus = () => router.replace(`/payment/${id}/status`);

  const load = useCallback(() => {
    setError(null);
    return publicApi.get(`/bookings/public/${id}`)
      .then(({ data }) => { if (data.status === 'paid') goStatus(); else setBooking(data); return data; })
      .catch((err) => setError(errorMessage(err, 'Could not load this booking')));
  }, [id]);

  useEffect(() => {
    (async () => {
      // Retry a verification that was interrupted (app closed right after paying)
      const saved = await local.getJSON(pendingKey(id), null);
      if (saved?.razorpay_payment_id) {
        setVerifying(true);
        await publicApi.post('/bookings/verify', { public_id: id, ...saved }).catch(() => {});
        await local.remove(pendingKey(id));
        setVerifying(false);
      }
      load();
    })();
  }, [load]);

  // ── Demo gateway ────────────────────────────────────────────────────────
  const dummyPay = async ({ method: m, outcome, detail }) => {
    try {
      await publicApi.post('/bookings/dummy-pay', { public_id: id, method: m, outcome, detail });
      goStatus();
    } catch (err) {
      toast.error(errorMessage(err, 'Payment could not be completed'));
      throw err;
    }
  };

  // ── Razorpay ────────────────────────────────────────────────────────────
  const pay = () => {
    if (!booking.razorpay_key_id || !booking.razorpay_order_id) return toast.error('Online payment is not available right now');
    setCheckoutOpen(true);
  };

  // The server checks the signature and the captured amount before marking the booking paid
  const onSuccess = async (resp) => {
    setCheckoutOpen(false);
    setVerifying(true);
    await local.setJSON(pendingKey(id), resp);
    try {
      await publicApi.post('/bookings/verify', { public_id: id, ...resp });
      await local.remove(pendingKey(id));
    } catch (err) {
      // Keep the saved response only if the server could not be reached; a definite rejection is final
      if (err.response) await local.remove(pendingKey(id));
      toast.error(errorMessage(err, 'We could not verify the payment'));
    }
    goStatus();
  };

  const onFailure = async (e) => {
    setCheckoutOpen(false);
    setVerifying(true);
    await publicApi.post('/bookings/failed', {
      public_id: id,
      reason: e.description || e.reason || 'Payment failed',
      razorpay_payment_id: e.payment_id,
    }).catch(() => {});
    goStatus();
  };

  const onDismiss = () => { setCheckoutOpen(false); toast.info('Payment cancelled. You can try again any time.'); };

  // nonFatal: e.g. a UPI app that isn't installed — keep the checkout open
  const onError = (message, nonFatal) => {
    if (!nonFatal) setCheckoutOpen(false);
    toast.error(message || 'Payment could not start');
  };

  // Fallback: the website's payment page in the browser
  const payInBrowser = async () => {
    await WebBrowser.openBrowserAsync(`${WEB_URL}/payment/${id}`, { dismissButtonStyle: 'done' });
    const latest = await load();
    if (latest && latest.status === 'failed') goStatus();
  };

  if (error) return <Screen><ErrorBox message={error} onRetry={load} /><Button title="Back to booking" variant="secondary" onPress={() => router.navigate('/book')} /></Screen>;
  if (!booking) return <Loading page />;

  const testMode = String(booking.razorpay_key_id || '').startsWith('rzp_test_');
  const checkoutOptions = {
    key: booking.razorpay_key_id,
    order_id: booking.razorpay_order_id,
    amount: Math.round(Number(booking.total) * 100),
    currency: 'INR',
    name: gym.name,
    description: `Booking ${booking.booking_no}`,
    prefill: {
      name: booking.customer_name, email: booking.customer_email, contact: booking.customer_phone,
      ...(method !== 'paylater' ? { method } : {}),
    },
    notes: { booking_no: booking.booking_no },
    theme: { color: C.primary },
    retry: { enabled: true, max_count: 3 },
  };

  return (
    <Screen onRefresh={load}>
      <Steps current={3} />
      <View>
        <H2>Booking {booking.booking_no}</H2>
        <Sub>{booking.customer_name} · {inr(booking.total)}</Sub>
        {booking.status === 'failed' && <Badge tone="danger" label={`Last attempt failed${booking.failure_reason ? `: ${booking.failure_reason}` : ''}`} style={{ marginTop: 8 }} />}
      </View>

      {booking.gateway === 'dummy' ? (
        <DummyGateway booking={booking} gymName={gym.name} onPay={dummyPay} />
      ) : (
        <>
          <Card accent>
            <H2>Choose a payment method</H2>
            <Sub style={{ marginTop: 4, marginBottom: 12 }}>All methods are processed securely by Razorpay. You can still switch methods in the next step.</Sub>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {METHODS.map((m) => {
                const on = method === m.id;
                return (
                  <PressableScale key={m.id} onPress={() => setMethod(m.id)} accessibilityState={{ selected: on }}
                    active={on} tint={{ border: [C.border, C.cyan], bg: ['#ffffff', C.soft] }} style={styles.method}>
                    <GradientIcon icon={m.icon} tone={m.tone} size={38} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: '800', color: C.text }}>{m.label}</Text>
                      <Text style={{ fontSize: 11, color: C.sub }} numberOfLines={1}>{m.hint}</Text>
                    </View>
                    {on && <Ionicons name="checkmark-circle" size={18} color={C.primary} style={{ position: 'absolute', top: 6, right: 6 }} />}
                  </PressableScale>
                );
              })}
            </View>
            <Button title={`Pay ${inr(booking.total)} securely`} icon="lock-closed" onPress={pay} style={{ marginTop: 16 }} />
            <Row gap={14} style={{ justifyContent: 'center', marginTop: 12, flexWrap: 'wrap' }}>
              <Row gap={4}><Ionicons name="shield-checkmark" size={14} color={C.emerald} /><Text style={styles.small}>PCI-DSS compliant</Text></Row>
              <Row gap={4}><Ionicons name="lock-closed" size={14} color={C.emerald} /><Text style={styles.small}>256-bit encryption</Text></Row>
              <Text style={styles.small}>Powered by <Text style={{ fontWeight: '800', color: C.text }}>Razorpay</Text></Text>
            </Row>
            <Text style={[styles.small, { textAlign: 'center', marginTop: 12 }]}>
              Trouble paying? <Text style={{ color: C.primary, fontWeight: '700' }} onPress={payInBrowser}>Pay in browser</Text>
            </Text>
          </Card>

          {testMode && (
            <View style={styles.test}>
              <Row gap={8}><Ionicons name="flask" size={18} color="#b45309" /><Text style={{ fontWeight: '800', color: '#78350f' }}>Test mode: no real money is charged</Text></Row>
              <Text style={{ color: '#92400e', fontSize: 13, marginTop: 4, marginBottom: 8 }}>Use these Razorpay test details in the payment window (long-press to copy):</Text>
              {TEST_DATA.map(([k, v]) => (
                <View key={k} style={styles.testRow}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#b45309', textTransform: 'uppercase' }}>{k}</Text>
                  <Text selectable style={{ fontFamily: 'monospace', color: C.text }}>{v}</Text>
                </View>
              ))}
            </View>
          )}
        </>
      )}

      <OrderSummary items={booking.items || []} totals={booking} title="Booking summary" />

      {booking.gateway !== 'dummy' && (
        <RazorpayCheckout visible={checkoutOpen} options={checkoutOptions} onSuccess={onSuccess} onFailure={onFailure} onDismiss={onDismiss} onError={onError} />
      )}

      <Modal visible={verifying} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', alignItems: 'center', justifyContent: 'center' }}>
          <Card style={{ alignItems: 'center', gap: 12, paddingHorizontal: 28 }}>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={{ fontWeight: '800', color: C.text }}>Confirming your payment…</Text>
            <Sub>Please don't close the app</Sub>
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = {
  method: { width: '48%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 16, borderWidth: 2, borderColor: C.border, backgroundColor: '#fff' },
  small: { fontSize: 12, color: C.sub },
  test: { borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', borderColor: '#fcd34d', backgroundColor: '#fffbeb', padding: 14 },
  testRow: { backgroundColor: 'rgba(255,255,255,0.85)', borderWidth: 1, borderColor: '#fde68a', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, marginTop: 6 },
};
