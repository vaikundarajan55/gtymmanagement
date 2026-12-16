import { useState } from 'react';
import { Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, GradientIcon, H1, Input, Notice, Row, Screen, Sub } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { errorMessage } from '../../lib/api';
import { C } from '../../lib/theme';
import { Float, Glow } from '../../components/motion';

export default function CustomerLogin() {
  const { next, expired } = useLocalSearchParams();
  const { loginMember } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const done = () => {
    if (next) router.replace(next);
    else if (router.canGoBack()) router.back();
    else router.replace('/account');
  };

  const submit = async () => {
    if (!form.email.trim() || !form.password) return toast.error('Enter your email and password');
    setLoading(true);
    try {
      const data = await loginMember(form.email.trim(), form.password);
      toast.success(`Welcome back, ${data.customer.name.split(' ')[0]}!`);
      done();
    } catch (err) {
      toast.error(errorMessage(err, 'Login failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen contentStyle={{ paddingTop: 28 }}>
      <Card accent style={{ paddingVertical: 24 }}>
        <Float><Glow size={56} radius={17}><GradientIcon icon="flash" size={56} /></Glow></Float>
        <H1 style={{ marginTop: 14 }}>Welcome back</H1>
        <Sub style={{ marginBottom: 18 }}>{next === '/checkout' ? 'Log in to complete your booking.' : 'Log in to manage your bookings.'}</Sub>
        {expired ? <Notice tone="warn">Your session expired. Please log in again.</Notice> : null}
        <Input label="Email" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="you@email.com" />
        <Input label="Password" secure value={form.password} onChangeText={set('password')} autoComplete="password" placeholder="Your password" onSubmitEditing={submit} />
        <Text style={{ color: C.primary, fontWeight: '700', alignSelf: 'flex-end', marginBottom: 14 }} onPress={() => router.push('/auth/forgot')}>Forgot password?</Text>
        <Button title="Log in" icon="log-in-outline" loading={loading} onPress={submit} />
        <Row style={{ justifyContent: 'center', marginTop: 16 }} gap={4}>
          <Text style={{ color: C.sub }}>New here?</Text>
          <Text style={{ color: C.primary, fontWeight: '800' }} onPress={() => router.replace({ pathname: '/auth/register', params: next ? { next } : {} })}>Create an account</Text>
        </Row>
      </Card>
    </Screen>
  );
}
