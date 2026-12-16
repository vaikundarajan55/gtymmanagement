import { useState } from 'react';
import { router } from 'expo-router';
import { Button, Card, Input, Screen, Sub } from '../../components/ui';
import { api, errorMessage } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

export default function AdminChangePassword() {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (form.newPassword.length < 6) return toast.error('New password must be at least 6 characters');
    if (form.newPassword !== form.confirm) return toast.error('New passwords do not match');
    setSaving(true);
    try {
      await api.put('/auth/change-password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success('Password changed successfully');
      router.back();
    } catch (err) {
      toast.error(errorMessage(err, 'Could not change password'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Card accent>
        <Sub style={{ marginBottom: 14 }}>Use a strong password you don't use anywhere else.</Sub>
        <Input label="Current password" required secure value={form.currentPassword} onChangeText={set('currentPassword')} />
        <Input label="New password" required secure value={form.newPassword} onChangeText={set('newPassword')} hint="At least 6 characters" />
        <Input label="Confirm new password" required secure value={form.confirm} onChangeText={set('confirm')} />
        <Button title="Update password" icon="key" loading={saving} onPress={submit} />
      </Card>
    </Screen>
  );
}
