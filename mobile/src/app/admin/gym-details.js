import { useEffect, useState } from 'react';
import { Card, ErrorBox, GradientIcon, H2, Input, Loading, Row, Screen, Sub, Button } from '../../components/ui';
import { api, errorMessage } from '../../lib/api';
import { refreshGym } from '../../lib/siteData';
import { fmtDateTime } from '../../lib/format';
import { useToast } from '../../context/ToastContext';

// Single gym profile record: update only. Shown on About, Contact, invoices and the app home.
const SECTIONS = [
  { title: 'Gym profile', icon: 'business', tone: 'blue', fields: [
    { name: 'name', label: 'Gym name', required: true },
    { name: 'tagline', label: 'Tagline (home page badge)' },
    { name: 'founded_year', label: 'Founded year', type: 'number' },
  ] },
  { title: 'Contact & opening hours', icon: 'call', tone: 'emerald', fields: [
    { name: 'phone', label: 'Phone', type: 'tel' },
    { name: 'email', label: 'Email', type: 'email' },
    { name: 'address', label: 'Address' },
    { name: 'gstin', label: 'GSTIN (printed on invoices)' },
    { name: 'weekday_hours', label: 'Mon – Fri hours' },
    { name: 'saturday_hours', label: 'Saturday hours' },
    { name: 'sunday_hours', label: 'Sunday hours' },
  ] },
  { title: 'About us page', icon: 'book', tone: 'violet', fields: [
    { name: 'about_heading', label: 'Story heading' },
    { name: 'about_story', label: 'Our story (leave a blank line between paragraphs)', type: 'textarea' },
    { name: 'mission', label: 'Our mission', type: 'textarea' },
    { name: 'vision', label: 'Our vision', type: 'textarea' },
    { name: 'core_values', label: 'Our values', type: 'textarea' },
  ] },
  { title: 'Headline numbers', icon: 'stats-chart', tone: 'orange', fields: [
    { name: 'members_count', label: 'Active members (e.g. 500+)' },
    { name: 'trainers_count', label: 'Expert trainers (e.g. 15)' },
    { name: 'machines_count', label: 'Machines (e.g. 50+)' },
  ] },
];
const ALL = SECTIONS.flatMap((s) => s.fields.map((f) => f.name));
const KEYBOARD = { email: 'email-address', tel: 'phone-pad', number: 'number-pad' };
const shape = (g) => Object.fromEntries(ALL.map((k) => [k, g[k] == null ? '' : String(g[k])]));

export default function GymDetails() {
  const toast = useToast();
  const [form, setForm] = useState(null);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = () => api.get('/gym').then(({ data }) => { setForm(shape(data)); setSaved({ ...shape(data), updated_at: data.updated_at }); })
    .catch((err) => setError(errorMessage(err, 'Could not load gym details')));
  useEffect(() => { load(); }, []);

  if (error) return <Screen><ErrorBox message={error} onRetry={load} /></Screen>;
  if (!form) return <Loading page />;

  const dirty = ALL.some((k) => form[k] !== saved[k]);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.name.trim()) return toast.error('Gym name is required');
    setSaving(true);
    try {
      const { data } = await api.put('/gym', form);
      setForm(shape(data.gym)); setSaved({ ...shape(data.gym), updated_at: data.gym.updated_at });
      refreshGym();
      toast.success('Gym details updated on the website and app');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not save'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen footer={<Button title={dirty ? 'Update details' : 'Saved'} icon="save-outline" loading={saving} disabled={!dirty} onPress={submit} />}>
      <Sub>Your gym's master profile and About Us content. There is only one record.{saved?.updated_at ? ` Last updated ${fmtDateTime(saved.updated_at)}.` : ''}</Sub>
      {SECTIONS.map((s) => (
        <Card key={s.title} accent>
          <Row gap={10} style={{ marginBottom: 14 }}>
            <GradientIcon icon={s.icon} tone={s.tone} size={40} />
            <H2>{s.title}</H2>
          </Row>
          {s.fields.map((f) => (
            <Input key={f.name} label={f.label} required={f.required} value={form[f.name]} onChangeText={set(f.name)}
              multiline={f.type === 'textarea'} keyboardType={KEYBOARD[f.type] || 'default'} autoCapitalize={f.type === 'email' ? 'none' : 'sentences'} />
          ))}
        </Card>
      ))}
    </Screen>
  );
}
