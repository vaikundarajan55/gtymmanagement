import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { C } from '../lib/theme';

// Small in-app toast, the mobile counterpart of react-hot-toast on the website.
const ToastContext = createContext(null);

const STYLE = {
  success: { icon: 'checkmark-circle', color: '#10b981' },
  error: { icon: 'alert-circle', color: '#e11d48' },
  info: { icon: 'notifications', color: C.primary },
};

export function ToastProvider({ children }) {
  const insets = useSafeAreaInsets();
  const [toast, setToast] = useState(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const timer = useRef(null);

  const show = useCallback((message, type = 'info') => {
    clearTimeout(timer.current);
    setToast({ message: String(message), type });
    Animated.spring(opacity, { toValue: 1, damping: 14, stiffness: 200, useNativeDriver: true }).start();
    timer.current = setTimeout(() => {
      Animated.timing(opacity, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => setToast(null));
    }, type === 'error' ? 3800 : 2600);
  }, [opacity]);

  // Stable object so screens can keep `toast` out of effect dependencies
  const api = useMemo(() => ({
    show,
    success: (m) => show(m, 'success'),
    error: (m) => show(m, 'error'),
    info: (m) => show(m, 'info'),
  }), [show]);

  const s = STYLE[toast?.type] || STYLE.info;

  return (
    <ToastContext.Provider value={api}>
      {children}
      {toast && (
        <Animated.View pointerEvents="none" style={[styles.wrap, {
          top: insets.top + 8, opacity,
          transform: [
            { translateY: opacity.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) },
            { scale: opacity.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
          ],
        }]}>
          <View style={styles.toast}>
            <Ionicons name={s.icon} size={20} color={s.color} />
            <Text style={styles.text}>{toast.message}</Text>
          </View>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 16, right: 16, alignItems: 'center', zIndex: 1000, elevation: 20 },
  toast: {
    flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: '#fff', paddingHorizontal: 16, paddingVertical: 12,
    borderRadius: 14, maxWidth: 520, shadowColor: '#0f172a', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8,
  },
  text: { color: '#0f172a', fontSize: 14, fontWeight: '600', flexShrink: 1 },
});
