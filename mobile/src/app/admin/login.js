import { useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, GradientIcon, Input, Notice, Screen, Sub } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { errorMessage } from '../../lib/api';
import { C, HERO } from '../../lib/theme';
import { Float, Glow, ShiftingGradient } from '../../components/motion';

export default function AdminLogin() {
  const { expired } = useLocalSearchParams();
  const insets = useSafeAreaInsets();
  const { loginAdmin } = useAuth();
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) return toast.error('Enter your email and password');
    setLoading(true);
    try {
      await loginAdmin(email.trim(), password);
      toast.success('Welcome back!');
      router.replace('/admin');
    } catch (err) {
      toast.error(errorMessage(err, 'Login failed'));
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <ShiftingGradient palettes={[HERO, [HERO[0], HERO[2], HERO[1]], [HERO[1], HERO[0], HERO[2]]]} duration={4000}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 320 }} />
      <Screen contentStyle={{ paddingTop: insets.top + 40, backgroundColor: 'transparent' }}>
        <View style={{ alignItems: 'center', gap: 10, marginBottom: 10 }}>
          <Float><Glow size={64} radius={19} color="#22d3ee"><GradientIcon icon="shield-checkmark" size={64} /></Glow></Float>
          <Text style={{ color: '#fff', fontSize: 26, fontWeight: '900' }}>GymPro Admin</Text>
          <Text style={{ color: C.onBrand }}>Manage members, fees, classes and bookings</Text>
        </View>
        <Card accent style={{ paddingVertical: 22 }}>
          {expired ? <View style={{ marginBottom: 12 }}><Notice>Your session expired. Please sign in again.</Notice></View> : null}
          <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" placeholder="admin@gympro.in" />
          <Input label="Password" secure value={password} onChangeText={setPassword} autoComplete="password" placeholder="Password" onSubmitEditing={submit} />
          <Button title="Sign in" icon="log-in-outline" loading={loading} onPress={submit} />
          <Sub style={{ textAlign: 'center', marginTop: 14 }}>Staff only. Members log in from the Account tab.</Sub>
        </Card>
        <Button title="Back to the app" variant="ghost" icon="arrow-back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Text style={{ color: C.faint, textAlign: 'center', fontSize: 12 }}>Admin and member sessions are separate.</Text>
      </Screen>
    </View>
  );
}
