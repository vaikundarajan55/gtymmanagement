import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

// Tokens live in the device keychain/keystore. SecureStore has no web implementation,
// so the web preview falls back to localStorage.
const isWeb = Platform.OS === 'web';

export const secure = {
  get: async (key) => (isWeb ? globalThis.localStorage?.getItem(key) ?? null : SecureStore.getItemAsync(key)),
  set: async (key, value) => (isWeb ? globalThis.localStorage?.setItem(key, value) : SecureStore.setItemAsync(key, value)),
  remove: async (key) => (isWeb ? globalThis.localStorage?.removeItem(key) : SecureStore.deleteItemAsync(key)),
  getJSON: async (key) => {
    try { return JSON.parse((await secure.get(key)) || 'null'); } catch { return null; }
  },
};

// Non-sensitive app data (cart)
export const local = {
  getJSON: async (key, fallback) => {
    try { return JSON.parse((await AsyncStorage.getItem(key)) || 'null') ?? fallback; } catch { return fallback; }
  },
  setJSON: (key, value) => AsyncStorage.setItem(key, JSON.stringify(value)).catch(() => {}),
  remove: (key) => AsyncStorage.removeItem(key).catch(() => {}),
};

export const KEYS = {
  adminToken: 'gym_token',
  adminUser: 'gym_user',
  customerToken: 'gym_customer_token',
  customer: 'gym_customer',
  cart: 'gym_cart',
};
