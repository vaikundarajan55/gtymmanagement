import { useState } from 'react';
import { Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, H1, Input, Row, Screen, Sub } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { errorMessage } from '../../lib/api';
import { C } from '../../lib/theme';

export default function CustomerRegister() {
  const { next } = useLocalSearchParams();
  const { registerMember } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (form.password !== form.confirm) return toast.error('Passwords do not match');
    setLoading(true);
    try {
      const { name, email, phone, password } = form;
      const data = await registerMember({ name: name.trim(), email: email.trim(), phone: phone.replace(/[\s-]/g, ''), password });
      toast.success(`Welcome to GymPro, ${data.customer.name.split(' ')[0]}!`);
      router.replace(next || '/account');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not create your account'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Card accent>
        <H1>Create your account</H1>
        <Sub style={{ marginBottom: 18 }}>Book classes, buy memberships and keep every invoice in one place.</Sub>
        <Input label="Full name" required value={form.name} onChangeText={set('name')} autoComplete="name" placeholder="Your full name" />
        <Input label="Email" required value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="you@email.com" />
        <Input label="Mobile number" required value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" placeholder="9876543210" />
        <Input label="Password" required secure value={form.password} onChangeText={set('password')} hint="At least 8 characters with a letter and a number" />
        <Input label="Confirm password" required secure value={form.confirm} onChangeText={set('confirm')} />
        <Button title="Create account" icon="person-add-outline" loading={loading} onPress={submit} />
        <Row style={{ justifyContent: 'center', marginTop: 16 }} gap={4}>
          <Text style={{ color: C.sub }}>Already a member?</Text>
          <Text style={{ color: C.primary, fontWeight: '800' }} onPress={() => router.replace({ pathname: '/auth/login', params: next ? { next } : {} })}>Log in</Text>
        </Row>
      </Card>
    </Screen>
  );
}
