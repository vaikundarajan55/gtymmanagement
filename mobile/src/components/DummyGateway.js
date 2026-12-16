import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { C, HERO } from '../lib/theme';
import { inr } from '../lib/format';
import { Button, GradientIcon, Input, Notice, Row, Segmented, Select } from './ui';
import { Appear, PressableScale } from './motion';

// Demo-only payment gateway ("GymPay"), same flow as the website:
// choose a method → enter details → simulated bank/UPI approval. Card numbers never leave
// the phone; only a masked label such as "Visa •••• 1111" is reported to the server.

const METHODS = [
  { id: 'upi', label: 'UPI', hint: 'Google Pay, PhonePe, Paytm, BHIM', icon: 'phone-portrait-outline', tone: 'emerald' },
  { id: 'card', label: 'Credit / Debit Card', hint: 'Visa, Mastercard, RuPay, Amex', icon: 'card-outline', tone: 'blue' },
  { id: 'netbanking', label: 'Net Banking', hint: 'All major Indian banks', icon: 'business-outline', tone: 'violet' },
  { id: 'wallet', label: 'Wallets', hint: 'Paytm, PhonePe, Amazon Pay', icon: 'wallet-outline', tone: 'orange' },
];
const BANKS = ['State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank', 'Canara Bank', 'Bank of Baroda', 'Indian Bank'];
const WALLETS = ['Paytm', 'PhonePe', 'Amazon Pay', 'MobiKwik', 'Freecharge', 'JioMoney'];
const DEMO_OTP = '123456';

const digits = (v) => v.replace(/\D/g, '');
const luhn = (num) => {
  let sum = 0;
  for (let i = 0; i < num.length; i++) {
    let d = +num[num.length - 1 - i];
    if (i % 2) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
  }
  return num.length >= 12 && sum % 10 === 0;
};
const cardBrand = (num) => {
  if (/^4/.test(num)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(num)) return 'Mastercard';
  if (/^3[47]/.test(num)) return 'Amex';
  if (/^(60|65|81|82|508)/.test(num)) return 'RuPay';
  return 'Card';
};
const expiryOk = (v) => {
  const m = /^(\d{2})\/(\d{2})$/.exec(v);
  if (!m || +m[1] < 1 || +m[1] > 12) return false;
  return new Date(2000 + +m[2], +m[1], 1) > new Date();
};

export default function DummyGateway({ booking, gymName, onPay }) {
  const [step, setStep] = useState('select'); // select → details → processing → authorize → submitting
  const [method, setMethod] = useState(null);
  const [upi, setUpi] = useState({ mode: 'id', id: '' });
  const [card, setCard] = useState({ number: '', expiry: '', cvv: '', name: booking.customer_name || '' });
  const [bank, setBank] = useState('');
  const [wallet, setWallet] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');

  const num = digits(card.number);
  const detail = method === 'card' ? `${cardBrand(num)} •••• ${num.slice(-4)}`
    : method === 'upi' ? (upi.mode === 'qr' ? 'UPI QR' : `UPI ${upi.id}`)
      : method === 'netbanking' ? bank : method === 'wallet' ? `${wallet} Wallet` : '';

  useEffect(() => {
    if (step !== 'processing') return undefined;
    const t = setTimeout(() => setStep('authorize'), 1600);
    return () => clearTimeout(t);
  }, [step]);

  const validate = () => {
    if (method === 'upi' && upi.mode === 'id' && !/^[\w.-]{2,}@[a-z]{2,}$/i.test(upi.id.trim())) return 'Enter a valid UPI ID, e.g. name@okaxis';
    if (method === 'card') {
      if (!luhn(num)) return 'Enter a valid card number (try 4111 1111 1111 1111)';
      if (!expiryOk(card.expiry)) return 'Enter a future expiry date as MM/YY';
      if (!/^\d{3,4}$/.test(card.cvv)) return 'Enter the 3 or 4 digit CVV';
      if (card.name.trim().length < 2) return 'Enter the name on the card';
    }
    if (method === 'netbanking' && !bank) return 'Choose your bank';
    if (method === 'wallet' && !wallet) return 'Choose a wallet';
    return '';
  };

  const proceed = () => {
    const msg = validate();
    setError(msg);
    if (!msg) setStep('processing');
  };

  const finish = async (outcome) => {
    if (outcome === 'success' && method === 'card' && otp !== DEMO_OTP) return setError(`Incorrect OTP. The demo OTP is ${DEMO_OTP}.`);
    setError('');
    setStep('submitting');
    try {
      await onPay({ method, outcome, detail });
    } catch {
      setStep('authorize');
    }
  };

  const back = () => {
    if (step === 'authorize') { setStep('details'); setOtp(''); return; }
    setStep('select'); setMethod(null); setError(''); setOtp('');
  };

  const fmtCard = (v) => digits(v).slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
  const fmtExpiry = (v) => { const d = digits(v).slice(0, 4); return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; };

  return (
    <View style={styles.box}>
      <LinearGradient colors={HERO} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.head}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row gap={10}>
            {step !== 'select' && step !== 'processing' && step !== 'submitting' && (
              <Pressable onPress={back} hitSlop={8} accessibilityLabel="Back"><Ionicons name="arrow-back" size={22} color="#fff" /></Pressable>
            )}
            <View>
              <Text style={{ color: '#fff', fontWeight: '900', fontSize: 18 }}>GymPay</Text>
              <Text style={{ color: C.onBrand, fontSize: 12 }}>{gymName}</Text>
            </View>
          </Row>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: C.onBrand, fontSize: 11 }}>Amount</Text>
            <Text style={{ color: '#fff', fontWeight: '900', fontSize: 20 }}>{inr(booking.total)}</Text>
          </View>
        </Row>
        <Row gap={6} style={styles.demo}><Ionicons name="flask" size={12} color="#78350f" /><Text style={{ fontSize: 11, fontWeight: '800', color: '#78350f' }}>DEMO GATEWAY · no real money moves</Text></Row>
      </LinearGradient>

      <View style={{ padding: 16 }}>
        {step === 'select' && (
          <View style={{ gap: 10 }}>
            <Text style={styles.h3}>Choose a payment method</Text>
            {METHODS.map((m, i) => (
              <Appear key={m.id} index={i}>
              <PressableScale onPress={() => { setMethod(m.id); setStep('details'); setError(''); }} accessibilityRole="button" style={styles.method}>
                <GradientIcon icon={m.icon} tone={m.tone} size={42} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: C.text }}>{m.label}</Text>
                  <Text style={{ color: C.sub, fontSize: 12 }}>{m.hint}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={C.faint} />
              </PressableScale>
              </Appear>
            ))}
          </View>
        )}

        {step === 'details' && (
          <View>
            <Text style={[styles.h3, { marginBottom: 12 }]}>{METHODS.find((m) => m.id === method)?.label}</Text>
            {method === 'upi' && (
              <>
                <Segmented value={upi.mode} onChange={(mode) => setUpi({ ...upi, mode })} options={[['id', 'UPI ID'], ['qr', 'Scan QR']]} />
                <View style={{ marginTop: 14 }}>
                  {upi.mode === 'id'
                    ? <Input label="UPI ID" value={upi.id} onChangeText={(id) => setUpi({ ...upi, id })} placeholder="yourname@okaxis" autoCapitalize="none" keyboardType="email-address" hint="Any ID works in the demo, e.g. test@okaxis" />
                    : <Notice tone="info" icon="qr-code-outline">In the demo, tap "Continue" to simulate scanning the QR code with your UPI app.</Notice>}
                </View>
              </>
            )}
            {method === 'card' && (
              <>
                <Input label="Card number" value={card.number} onChangeText={(v) => setCard({ ...card, number: fmtCard(v) })} placeholder="4111 1111 1111 1111" keyboardType="number-pad" />
                <Row gap={12} style={{ alignItems: 'flex-start' }}>
                  <View style={{ flex: 1 }}><Input label="Expiry" value={card.expiry} onChangeText={(v) => setCard({ ...card, expiry: fmtExpiry(v) })} placeholder="MM/YY" keyboardType="number-pad" /></View>
                  <View style={{ flex: 1 }}><Input label="CVV" value={card.cvv} onChangeText={(v) => setCard({ ...card, cvv: digits(v).slice(0, 4) })} placeholder="123" keyboardType="number-pad" secureTextEntry /></View>
                </Row>
                <Input label="Name on card" value={card.name} onChangeText={(name) => setCard({ ...card, name })} />
              </>
            )}
            {method === 'netbanking' && <Select label="Bank" required value={bank} onChange={setBank} options={BANKS} placeholder="Choose your bank" />}
            {method === 'wallet' && <Select label="Wallet" required value={wallet} onChange={setWallet} options={WALLETS} placeholder="Choose a wallet" />}
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button title={`Continue · ${inr(booking.total)}`} icon="lock-closed" onPress={proceed} style={{ marginTop: 6 }} />
          </View>
        )}

        {(step === 'processing' || step === 'submitting') && (
          <View style={{ alignItems: 'center', paddingVertical: 36, gap: 12 }}>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={{ fontWeight: '700', color: C.text }}>{step === 'processing' ? 'Contacting your bank…' : 'Confirming payment…'}</Text>
          </View>
        )}

        {step === 'authorize' && (
          <View style={{ gap: 12 }}>
            <View style={{ alignItems: 'center', gap: 6 }}>
              <GradientIcon icon={method === 'card' ? 'keypad-outline' : 'shield-checkmark-outline'} size={56} />
              <Text style={styles.h3}>{method === 'card' ? 'Enter OTP' : method === 'upi' ? 'Approve in your UPI app' : `Authorise on ${detail}`}</Text>
              <Text style={{ color: C.sub, textAlign: 'center' }}>Paying {inr(booking.total)} to {gymName} with {detail}</Text>
            </View>
            {method === 'card' && <Input label="One-time password" value={otp} onChangeText={(v) => setOtp(digits(v).slice(0, 6))} keyboardType="number-pad" placeholder="••••••" hint={`Demo OTP: ${DEMO_OTP}`} />}
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <Button title={method === 'card' ? 'Verify & pay' : 'Approve payment'} variant="success" icon="checkmark-circle" onPress={() => finish('success')} />
            <Button title="Decline" variant="dangerOutline" icon="close-circle-outline" onPress={() => finish('failure')} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: '#fff', borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: C.border },
  head: { padding: 16 },
  demo: { marginTop: 12, backgroundColor: '#fde68a', alignSelf: 'flex-start', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  h3: { fontSize: 16, fontWeight: '800', color: C.text },
  method: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1.5, borderColor: C.border },
  error: { color: C.rose, fontWeight: '600', marginBottom: 10 },
});
