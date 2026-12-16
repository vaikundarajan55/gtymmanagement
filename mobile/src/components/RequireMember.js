import { router } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { Button, Card, Empty, Screen } from './ui';

// Member-only screens show a login prompt instead of their content when signed out
export default function RequireMember({ children }) {
  const { ready, member } = useAuth();
  if (!ready) return null;
  if (member.token) return children;
  return (
    <Screen>
      <Card>
        <Empty icon="lock-closed" title="Please log in" text="Log in to your GymPro account to continue.">
          <Button title="Log in" icon="log-in-outline" onPress={() => router.push('/auth/login')} />
        </Empty>
      </Card>
    </Screen>
  );
}
