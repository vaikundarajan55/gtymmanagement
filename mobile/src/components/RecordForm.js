import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Ionicons from '@expo/vector-icons/Ionicons';
import { api, errorMessage } from '../lib/api';
import { assetUrl } from '../lib/config';
import { toDateInput } from '../lib/format';
import { useToast } from '../context/ToastContext';
import { C } from '../lib/theme';
import { Button, DateField, Field, Input, Row, Select, Sheet } from './ui';

// Mobile counterpart of the website's RecordModal: one form driven by a field list.
// Field: { name, label, type: text|email|tel|number|textarea|select|date|image, options, required, default, hint, uploadPath }

const buildForm = (fields, record) => Object.fromEntries(fields.map((f) => {
  const v = record?.[f.name];
  if (f.type === 'date') return [f.name, record ? toDateInput(v) : (f.default ?? '')];
  return [f.name, v ?? (record ? '' : (f.default ?? ''))];
}));

const KEYBOARD = { email: 'email-address', tel: 'phone-pad', number: 'decimal-pad' };

const MAX_MB = 3;

function ImageField({ value, onChange, uploadPath }) {
  const toast = useToast();
  const [uploading, setUploading] = useState(false);

  const pick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return toast.error('Allow photo access to upload an image');
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.8, allowsEditing: true, aspect: [16, 9] });
    if (result.canceled || !result.assets?.[0]?.base64) return;
    const asset = result.assets[0];
    const mime = ['image/png', 'image/webp'].includes(asset.mimeType) ? asset.mimeType : 'image/jpeg';
    if (asset.base64.length * 0.75 > MAX_MB * 1024 * 1024) return toast.error(`Image must be ${MAX_MB} MB or smaller`);
    setUploading(true);
    try {
      const { data } = await api.post(uploadPath, { image: `data:${mime};base64,${asset.base64}` }, { timeout: 60000 });
      onChange(data.url);
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(errorMessage(err, 'Upload failed'));
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={{ gap: 8 }}>
      <Pressable onPress={pick} disabled={uploading} style={{ height: 150, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.border, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f8fafc' }}>
        {value ? <Image source={{ uri: assetUrl(value) }} style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : (
          <View style={{ alignItems: 'center', gap: 6 }}>
            <Ionicons name="image-outline" size={32} color={C.faint} />
            <Text style={{ color: C.sub, fontWeight: '600' }}>Tap to choose an image</Text>
            <Text style={{ color: C.faint, fontSize: 12 }}>PNG, JPG or WebP, max {MAX_MB} MB</Text>
          </View>
        )}
        {uploading && <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={C.primary} size="large" /></View>}
      </Pressable>
      <Input value={value} onChangeText={onChange} autoCapitalize="none" placeholder="…or paste an https:// image URL" />
    </View>
  );
}

export default function RecordForm({ visible, title, fields, record, onClose, onSubmit, submitLabel }) {
  const [form, setForm] = useState(() => buildForm(fields, record));
  const [saving, setSaving] = useState(false);
  const [lookups, setLookups] = useState({ trainers: [], members: [] });

  useEffect(() => { if (visible) setForm(buildForm(fields, record)); }, [visible, record]);

  const needsLookups = fields.some((f) => f.options === 'trainers' || f.options === 'members');
  useEffect(() => {
    if (visible && needsLookups) api.get('/options').then(({ data }) => setLookups(data)).catch(() => {});
  }, [visible, needsLookups]);

  const set = (name) => (value) => setForm((f) => ({ ...f, [name]: value }));

  const optionsFor = (f) => {
    if (f.options === 'trainers') return (lookups.trainers || []).map((t) => ({ value: t.id, label: t.name }));
    if (f.options === 'members') return (lookups.members || []).map((m) => ({ value: m.id, label: `${m.name} (${m.phone})` }));
    return f.options.map((o) => (typeof o === 'object' ? o : { value: o, label: o }));
  };

  const missing = fields.find((f) => f.required && String(form[f.name] ?? '').trim() === '');

  const submit = async () => {
    setSaving(true);
    try { await onSubmit(form); } finally { setSaving(false); }
  };

  const renderField = (f) => {
    if (f.type === 'select') return <Select key={f.name} label={f.label} required={f.required} hint={f.hint} value={form[f.name]} onChange={set(f.name)} options={optionsFor(f)} />;
    if (f.type === 'date') return <DateField key={f.name} label={f.label} required={f.required} hint={f.hint} value={form[f.name]} onChange={set(f.name)} />;
    if (f.type === 'image') return <Field key={f.name} label={f.label} required={f.required} hint={f.hint}><ImageField value={form[f.name]} onChange={set(f.name)} uploadPath={f.uploadPath} /></Field>;
    return (
      <Input key={f.name} label={f.label} required={f.required} hint={f.hint} multiline={f.type === 'textarea'}
        value={String(form[f.name] ?? '')} onChangeText={set(f.name)} keyboardType={KEYBOARD[f.type] || 'default'}
        autoCapitalize={f.type === 'email' ? 'none' : 'sentences'} />
    );
  };

  return (
    <Sheet visible={visible} onClose={onClose} title={title} full>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }} contentContainerStyle={{ paddingBottom: 8 }}>
        {fields.map(renderField)}
      </ScrollView>
      <Row gap={10} style={{ marginTop: 8 }}>
        <Button title="Cancel" variant="secondary" style={{ flex: 1 }} onPress={onClose} />
        <Button title={submitLabel || (record ? 'Save changes' : 'Create')} icon="checkmark" loading={saving} disabled={Boolean(missing)} style={{ flex: 1 }} onPress={submit} />
      </Row>
      {missing ? <Text style={{ color: C.sub, fontSize: 12, textAlign: 'center', marginTop: 8 }}>Fill in “{missing.label}” to continue</Text> : null}
    </Sheet>
  );
}
