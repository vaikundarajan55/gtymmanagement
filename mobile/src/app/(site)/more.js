import { Linking, Text } from 'react-native';
import { router } from 'expo-router';
import { Card, MenuItem, Screen, Sub } from '../../components/ui';
import { useGym } from '../../lib/siteData';
import { useAuth } from '../../context/AuthContext';
import { SERVER_URL } from '../../lib/config';
import { C } from '../../lib/theme';

export default function More() {
  const gym = useGym();
  const { admin } = useAuth();
  return (
    <Screen>
      <Card>
        <Text style={styles.cap}>Explore</Text>
        <MenuItem icon="information-circle" tone="blue" title="About us" subtitle="Our story, mission and team" onPress={() => router.push('/about')} />
        <MenuItem icon="barbell" tone="violet" title="Workouts & timetable" subtitle="Programs and weekly class schedule" onPress={() => router.push('/workouts')} />
        <MenuItem icon="ribbon" tone="amber" title="Membership plans" subtitle="Monthly to yearly" onPress={() => router.navigate('/book?tab=plans')} />
      </Card>
      <Card>
        <Text style={styles.cap}>Get in touch</Text>
        <MenuItem icon="help-buoy" tone="emerald" title="Membership enquiry" subtitle="Free trial session and a callback" onPress={() => router.push('/enquiry')} />
        <MenuItem icon="mail" tone="cyan" title="Contact us" subtitle={gym.email} onPress={() => router.push('/contact')} />
        <MenuItem icon="call" tone="sky" title="Call the gym" subtitle={gym.phone} onPress={() => Linking.openURL(gym.phoneHref)} />
      </Card>
      <Card>
        <Text style={styles.cap}>Staff</Text>
        <MenuItem icon="shield-checkmark" tone="rose" title="Admin panel" subtitle={admin.token ? `Signed in as ${admin.user?.email || 'admin'}` : 'Staff login'} onPress={() => router.push('/admin')} />
      </Card>
      <Sub style={{ textAlign: 'center' }}>Server: {SERVER_URL}</Sub>
    </Screen>
  );
}

const styles = { cap: { fontSize: 11, fontWeight: '800', color: C.faint, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 4 } };
