import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { ToastProvider } from '../context/ToastContext';
import { HEADER } from '../lib/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <StatusBar style="dark" />
            <Stack screenOptions={HEADER}>
              <Stack.Screen name="(site)" options={{ headerShown: false }} />
              <Stack.Screen name="admin" options={{ headerShown: false, animation: 'fade' }} />
              <Stack.Screen name="about" options={{ title: 'About us' }} />
              <Stack.Screen name="workouts" options={{ title: 'Workouts & timetable' }} />
              <Stack.Screen name="contact" options={{ title: 'Contact us' }} />
              <Stack.Screen name="enquiry" options={{ title: 'Membership enquiry' }} />
              <Stack.Screen name="checkout" options={{ title: 'Checkout', animation: 'slide_from_bottom' }} />
              <Stack.Screen name="payment/[id]/index" options={{ title: 'Payment' }} />
              <Stack.Screen name="payment/[id]/status" options={{ title: 'Payment status', headerBackVisible: false, animation: 'fade', gestureEnabled: false }} />
              <Stack.Screen name="auth/login" options={{ title: 'Log in', animation: 'fade_from_bottom' }} />
              <Stack.Screen name="auth/register" options={{ title: 'Create account', animation: 'fade_from_bottom' }} />
              <Stack.Screen name="auth/forgot" options={{ title: 'Forgot password' }} />
              <Stack.Screen name="auth/reset" options={{ title: 'Reset password' }} />
              <Stack.Screen name="account/bookings" options={{ title: 'My bookings' }} />
              <Stack.Screen name="account/booking/[no]" options={{ title: 'Booking details' }} />
              <Stack.Screen name="account/profile" options={{ title: 'My profile' }} />
              <Stack.Screen name="account/password" options={{ title: 'Change password' }} />
            </Stack>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}
