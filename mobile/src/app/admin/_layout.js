import { Redirect, Stack, useSegments } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { AdminLiveProvider } from '../../context/AdminLiveContext';
import { Loading } from '../../components/ui';
import { HEADER } from '../../lib/theme';

// Every admin screen except login requires an admin session
export default function AdminLayout() {
  const { ready, admin } = useAuth();
  const segments = useSegments();
  const onLogin = segments[segments.length - 1] === 'login';

  if (!ready) return <Loading spinner />;
  if (!admin.token && !onLogin) return <Redirect href="/admin/login" />;
  if (admin.token && onLogin) return <Redirect href="/admin" />;

  return (
    <AdminLiveProvider>
      <Stack screenOptions={HEADER}>
        <Stack.Screen name="login" options={{ title: 'Admin login', headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="index" options={{ title: 'Dashboard' }} />
        <Stack.Screen name="[resource]" options={{ title: '' }} />
        <Stack.Screen name="birthdays" options={{ title: 'Birthdays' }} />
        <Stack.Screen name="plan-completed" options={{ title: 'Plan Completed' }} />
        <Stack.Screen name="gym-details" options={{ title: 'Gym Details' }} />
        <Stack.Screen name="reports" options={{ title: 'Reports' }} />
        <Stack.Screen name="change-password" options={{ title: 'Change Password' }} />
        <Stack.Screen name="notifications" options={{ title: 'Live notifications' }} />
      </Stack>
    </AdminLiveProvider>
  );
}
