import { useState } from 'react';
import { router } from 'expo-router';
import { Button, Card, H1, Input, Notice, Screen, Sub } from '../../components/ui';
import { customerApi, errorMessage } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

// The backend emails a reset link (in development it also returns it as devResetUrl).
// The member then pastes the link — or just the token — on the reset screen.
export default function ForgotPassword() {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(null);

  const submit = async () => {
    setLoading(true);
    try {
      const { data } = await customerApi.post('/customer/forgot-password', { email: email.trim() });
      setSent(data);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not send the reset link'));
    } finally {
      setLoading(false);
    }
  };

  const devToken = sent?.devResetUrl ? sent.devResetUrl.split('/').pop() : null;

  return (
    <Screen>
      <Card accent>
        <H1>Forgot password?</H1>
        <Sub style={{ marginBottom: 18 }}>Enter your account email and we'll send you a link to set a new password.</Sub>
        {sent ? (
          <>
            <Notice tone="success" icon="mail-outline">{sent.message}</Notice>
            {devToken && <Notice tone="info" icon="construct-outline">Development mode: the reset link was returned by the server.</Notice>}
            <Button title="I have the reset link" icon="key-outline" style={{ marginTop: 14 }}
              onPress={() => router.replace({ pathname: '/auth/reset', params: devToken ? { token: devToken } : {} })} />
          </>
        ) : (
          <>
            <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@email.com" />
            <Button title="Send reset link" icon="send" loading={loading} onPress={submit} />
          </>
        )}
      </Card>
    </Screen>
  );
}
