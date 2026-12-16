import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Where the GymPro backend runs.
// Set EXPO_PUBLIC_SERVER_URL in mobile/.env for a deployed server (e.g. https://gym.example.com).
// In development it is guessed from the machine running `expo start`, so a phone on the same
// Wi-Fi reaches the backend at http://<your-PC-IP>:5030 without any configuration.
const PORT = process.env.EXPO_PUBLIC_API_PORT || '5030';

const devHost = () => {
  const hostUri = Constants.expoConfig?.hostUri; // "192.168.1.20:8081"
  const host = hostUri ? hostUri.split(':')[0] : null;
  if (host) return host;
  // Android emulator reaches the host PC through 10.0.2.2
  return Platform.OS === 'android' ? '10.0.2.2' : 'localhost';
};

const trim = (u) => u.replace(/\/+$/, '');

export const SERVER_URL = trim(process.env.EXPO_PUBLIC_SERVER_URL || `http://${devHost()}:${PORT}`);
export const API_URL = `${SERVER_URL}/api`;
export const SOCKET_URL = SERVER_URL;
// The website (used for the hosted Razorpay payment page). The backend serves the built website itself.
export const WEB_URL = trim(process.env.EXPO_PUBLIC_WEB_URL || SERVER_URL);

// "/uploads/banners/x.jpg" → "http://host:5030/uploads/banners/x.jpg"; full URLs pass through
export const assetUrl = (path) => (path && path.startsWith('/uploads/') ? `${SERVER_URL}${path}` : path || '');
