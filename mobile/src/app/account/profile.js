import { useEffect, useState } from 'react';
import { Button, Card, DateField, ErrorBox, Input, Loading, Screen, Select, Sub } from '../../components/ui';
import RequireMember from '../../components/RequireMember';
import { customerApi, errorMessage } from '../../lib/api';
import { toDateInput } from '../../lib/format';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const FIELDS = ['name', 'phone', 'gender', 'dob', 'address', 'city'];
const shape = (c) => Object.fromEntries(FIELDS.map((k) => [k, k === 'dob' ? toDateInput(c[k]) : c[k] ?? '']));

function Profile() {
  const { updateCustomer } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const load = () => customerApi.get('/customer/me').then(({ data }) => {
    const f = shape(data.customer);
    setForm(f); setSaved(f); setEmail(data.customer.email);
  }).catch((err) => setError(errorMessage(err, 'Could not load your profile')));

  useEffect(() => { load(); }, []);

  if (error) return <Screen><ErrorBox message={error} onRetry={load} /></Screen>;
  if (!form) return <Loading page />;
  const dirty = FIELDS.some((k) => String(form[k] ?? '') !== String(saved[k] ?? ''));

  const submit = async () => {
    setSaving(true);
    try {
      const { data } = await customerApi.put('/customer/me', { ...form, phone: String(form.phone).replace(/[\s-]/g, '') });
      const f = shape(data.customer);
      setForm(f); setSaved(f);
      await updateCustomer(data.customer);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not save your profile'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Card accent>
        <Input label="Email (login)" value={email} editable={false} style={{ backgroundColor: '#f1f5f9' }} hint="Your email is your login and can't be changed" />
        <Input label="Full name" required value={form.name} onChangeText={set('name')} />
        <Input label="Mobile number" required value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" />
        <Select label="Gender" value={form.gender} onChange={set('gender')} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }, { value: 'other', label: 'Other' }]} />
        <DateField label="Date of birth" value={form.dob} onChange={set('dob')} />
        <Input label="Address" value={form.address} onChangeText={set('address')} maxLength={255} placeholder="House no, street, area" />
        <Input label="City" value={form.city} onChangeText={set('city')} maxLength={80} />
        <Sub style={{ marginBottom: 12 }}>Your address is printed on your invoices.</Sub>
        <Button title={dirty ? 'Save changes' : 'Saved'} icon="save-outline" loading={saving} disabled={!dirty} onPress={submit} />
      </Card>
    </Screen>
  );
}

export default function Page() { return <RequireMember><Profile /></RequireMember>; }
