import { useState } from 'react';
import { router } from 'expo-router';
import { Button, Card, Input, Screen } from '../../components/ui';
import RequireMember from '../../components/RequireMember';
import { customerApi, errorMessage } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

function ChangePassword() {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (form.newPassword !== form.confirm) return toast.error('New passwords do not match');
    setSaving(true);
    try {
      await customerApi.put('/customer/password', { currentPassword: form.currentPassword, newPassword: form.newPassword });
      toast.success('Password changed');
      router.back();
    } catch (err) {
      toast.error(errorMessage(err, 'Could not change your password'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Card accent>
        <Input label="Current password" required secure value={form.currentPassword} onChangeText={set('currentPassword')} />
        <Input label="New password" required secure value={form.newPassword} onChangeText={set('newPassword')} hint="At least 8 characters with a letter and a number" />
        <Input label="Confirm new password" required secure value={form.confirm} onChangeText={set('confirm')} />
        <Button title="Update password" icon="key" loading={saving} onPress={submit} />
      </Card>
    </Screen>
  );
}

export default function Page() { return <RequireMember><ChangePassword /></RequireMember>; }
