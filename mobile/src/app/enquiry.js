import { useState } from 'react';
import { Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, Card, H2, Input, Row, Screen, Select, Sub } from '../components/ui';
import { publicApi, errorMessage } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { PLANS, PROGRAMS } from '../data/site';
import { C } from '../lib/theme';

const INTERESTS = [...PROGRAMS.map((p) => p.name), 'Personal Training', 'General Fitness'];
const PERKS = ['Free trial session', 'Free body composition analysis', 'Personal plan from a certified coach'];

export default function Enquiry() {
  const params = useLocalSearchParams();
  const { member } = useAuth();
  const toast = useToast();
  const c = member.customer || {};
  const initial = () => ({
    name: c.name || '', email: c.email || '', phone: c.phone || '', message: '',
    plan: PLANS.some((p) => p.name === params.plan) ? params.plan : '',
    interest: INTERESTS.includes(params.interest) ? params.interest : '',
  });
  const [form, setForm] = useState(initial);
  const [sending, setSending] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.name.trim() || !form.phone.trim()) return toast.error('Please enter your name and phone number');
    setSending(true);
    try {
      await publicApi.post('/enquiries', { ...form, source: 'Mobile App' });
      toast.success('Enquiry sent! Our team will call you shortly.');
      setForm({ ...initial(), plan: '', interest: '' });
    } catch (err) {
      toast.error(errorMessage(err, 'Could not send your enquiry'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen>
      <Card>
        <H2>Start your fitness journey</H2>
        {PERKS.map((p) => (
          <Row key={p} gap={8} style={{ marginTop: 8 }}><Ionicons name="gift-outline" size={16} color={C.emerald} /><Text style={{ color: C.text }}>{p}</Text></Row>
        ))}
      </Card>
      <Card accent>
        <Sub style={{ marginBottom: 14 }}>Tell us a little about yourself and we will call you back.</Sub>
        <Input label="Name" required value={form.name} onChangeText={set('name')} placeholder="Your name" />
        <Input label="Phone" required value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="+91 99999 99999" />
        <Input label="Email" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" placeholder="you@email.com" />
        <Select label="Area of interest" value={form.interest} onChange={set('interest')} options={INTERESTS} placeholder="Select interest..." />
        <Select label="Plan" value={form.plan} onChange={set('plan')} options={PLANS.map((p) => ({ value: p.name, label: `${p.name} – ₹${p.price.toLocaleString('en-IN')}` }))} placeholder="Select plan..." />
        <Input label="Message" value={form.message} onChangeText={set('message')} multiline placeholder="Any goals, injuries or preferred timings?" />
        <Button title="Send enquiry" icon="send" loading={sending} onPress={submit} />
      </Card>
    </Screen>
  );
}
