import { useState } from 'react';
import { Linking } from 'react-native';
import { Button, Card, H2, Input, MenuItem, Screen, Sub } from '../components/ui';
import { publicApi, errorMessage } from '../lib/api';
import { useGym } from '../lib/siteData';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function Contact() {
  const gym = useGym();
  const { member } = useAuth();
  const toast = useToast();
  const c = member.customer || {};
  const empty = () => ({ name: c.name || '', email: c.email || '', phone: c.phone || '', subject: '', message: '' });
  const [form, setForm] = useState(empty);
  const [sending, setSending] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    if (!form.name.trim() || !form.message.trim()) return toast.error('Please enter your name and a message');
    setSending(true);
    try {
      await publicApi.post('/contacts', form);
      toast.success("Message sent! We'll get back to you soon.");
      setForm(empty());
    } catch (err) {
      toast.error(errorMessage(err, 'Could not send your message'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen>
      <Card>
        <MenuItem icon="call" tone="blue" title={gym.phone} subtitle="Call us" onPress={() => Linking.openURL(gym.phoneHref)} />
        <MenuItem icon="mail" tone="emerald" title={gym.email} subtitle="Email us" onPress={() => Linking.openURL(`mailto:${gym.email}`)} />
        <MenuItem icon="location" tone="rose" title="Get directions" subtitle={gym.address}
          onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gym.address)}`)} />
      </Card>
      <Card accent>
        <H2>Send us a message</H2>
        <Sub style={{ marginBottom: 14 }}>We usually reply within one working day.</Sub>
        <Input label="Name" required value={form.name} onChangeText={set('name')} placeholder="Your name" />
        <Input label="Email" value={form.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" placeholder="you@email.com" />
        <Input label="Phone" value={form.phone} onChangeText={set('phone')} keyboardType="phone-pad" placeholder="+91 99999 99999" />
        <Input label="Subject" value={form.subject} onChangeText={set('subject')} placeholder="How can we help?" />
        <Input label="Message" required value={form.message} onChangeText={set('message')} multiline placeholder="Your message" />
        <Button title="Send message" icon="send" loading={sending} onPress={submit} />
      </Card>
    </Screen>
  );
}
