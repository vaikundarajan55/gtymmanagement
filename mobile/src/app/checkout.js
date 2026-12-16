import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { Redirect, router } from 'expo-router';
import { Button, Card, Checkbox, H2, Input, Row, Screen } from '../components/ui';
import { OrderSummary, PaymentsOffNotice, Steps } from '../components/site';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useCatalog } from '../lib/siteData';
import { customerApi, errorMessage } from '../lib/api';
import { C } from '../lib/theme';

export default function Checkout() {
  const { items } = useCart();
  const { member, ready } = useAuth();
  const { gstRate, paymentsEnabled, loading } = useCatalog();
  const toast = useToast();
  const c = member.customer;
  const [form, setForm] = useState({ name: c?.name || '', email: c?.email || '', phone: c?.phone || '', notes: '' });
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  useEffect(() => { if (c) setForm((f) => ({ ...f, name: f.name || c.name, email: f.email || c.email, phone: f.phone || c.phone || '' })); }, [c?.id]);

  if (!ready) return null;
  if (!member.token) return <Redirect href={{ pathname: '/auth/login', params: { next: '/checkout' } }} />;
  if (!items.length) return <Redirect href="/cart" />;

  const submit = async () => {
    if (form.name.trim().length < 2) return toast.error('Please enter your name');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return toast.error('Please enter a valid email');
    if (!/^\+?[\d\s-]{10,18}$/.test(form.phone.trim())) return toast.error('Please enter a valid mobile number');
    if (!agree) return toast.error('Please accept the booking terms');
    setSubmitting(true);
    try {
      const { data } = await customerApi.post('/bookings', {
        customer: { ...form, phone: form.phone.replace(/[\s-]/g, '') },
        items: items.map((i) => (i.type === 'plan'
          ? { type: 'plan', plan: i.plan }
          : { type: 'class', class_id: i.classId, date: i.date, time: i.time, qty: i.qty })),
      });
      router.replace(`/payment/${data.public_id}`);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not create your booking. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <Steps current={2} />
      <Text style={{ color: C.sub }}>Booking as <Text style={{ fontWeight: '800', color: C.text }}>{c?.email}</Text>. It will appear under My Account → My Bookings.</Text>
      <Card accent>
        <H2 style={{ marginBottom: 14 }}>Contact details</H2>
        <Input label="Full name" required value={form.name} onChangeText={set('name')} placeholder="Your full name" autoComplete="name" />
        <Input label="Email" required value={form.email} onChangeText={set('email')} placeholder="you@email.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <Input label="Mobile number" required value={form.phone} onChangeText={set('phone')} placeholder="98765 43210" keyboardType="phone-pad" autoComplete="tel" />
        <Input label="Notes for the trainer" value={form.notes} onChangeText={set('notes')} multiline maxLength={500} placeholder="Injuries, fitness level or anything we should know (optional)" />
        <Checkbox checked={agree} onChange={setAgree}>
          I agree to the booking terms: sessions can be rescheduled up to 12 hours before start time; arrive 10 minutes early with a towel and water bottle.
        </Checkbox>
      </Card>

      <OrderSummary items={items} gstRate={gstRate}>
        <Button title={submitting ? 'Creating booking…' : 'Continue to payment'} icon="lock-closed" loading={submitting}
          disabled={!loading && !paymentsEnabled} onPress={submit} style={{ marginTop: 16 }} />
        <Row gap={6} style={{ justifyContent: 'center', marginTop: 10 }}>
          <Text style={{ fontSize: 12, color: C.sub }}>Final prices are confirmed on the next step</Text>
        </Row>
      </OrderSummary>
      {!loading && !paymentsEnabled && <PaymentsOffNotice />}
    </Screen>
  );
}
