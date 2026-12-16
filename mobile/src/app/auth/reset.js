import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, H1, Input, Screen, Sub } from '../../components/ui';
import { customerApi, errorMessage } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

// Accepts the token from the email link: either the full link (…/reset-password/<token>) or the token itself
const extractToken = (v) => (String(v).trim().match(/[a-f0-9]{64}/i) || [''])[0].toLowerCase();

export default function ResetPassword() {
  const params = useLocalSearchParams();
  const toast = useToast();
  const [link, setLink] = useState(params.token || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const token = extractToken(link);
    if (!token) return toast.error('Paste the reset link from your email');
    if (password !== confirm) return toast.error('Passwords do not match');
    setLoading(true);
    try {
      const { data } = await customerApi.post('/customer/reset-password', { token, password });
      toast.success(data.message);
      router.replace('/auth/login');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not reset your password'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <Card accent>
        <H1>Set a new password</H1>
        <Sub style={{ marginBottom: 18 }}>Paste the reset link from your email, then choose a new password.</Sub>
        <Input label="Reset link or code" value={link} onChangeText={setLink} autoCapitalize="none" autoCorrect={false} placeholder="https://…/reset-password/…" />
        <Input label="New password" secure value={password} onChangeText={setPassword} hint="At least 8 characters with a letter and a number" />
        <Input label="Confirm new password" secure value={confirm} onChangeText={setConfirm} />
        <Button title="Update password" icon="key" loading={loading} onPress={submit} />
      </Card>
    </Screen>
  );
}
