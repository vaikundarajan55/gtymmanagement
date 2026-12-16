import { Tabs } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useCart } from '../../context/CartContext';
import { C } from '../../lib/theme';
import { TabIconMotion } from '../../components/motion';

const icon = (name) => {
  const TabIcon = ({ color, focused, size }) => (
    <TabIconMotion focused={focused}><Ionicons name={focused ? name : `${name}-outline`} size={size} color={color} /></TabIconMotion>
  );
  return TabIcon;
};

export default function SiteTabs() {
  const { count } = useCart();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: '#fff' },
        headerTitleStyle: { fontWeight: '800', color: C.text },
        headerShadowVisible: false,
        tabBarActiveTintColor: C.primary,
        tabBarInactiveTintColor: C.faint,
        tabBarLabelStyle: { fontWeight: '700', fontSize: 11 },
        sceneStyle: { backgroundColor: C.bg },
        animation: 'shift',          // tab switch: fade + slight slide
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home', headerShown: false, tabBarIcon: icon('home') }} />
      <Tabs.Screen name="book" options={{ title: 'Book', headerTitle: 'Book a class', tabBarIcon: icon('calendar') }} />
      <Tabs.Screen name="cart" options={{ title: 'Cart', headerTitle: 'Your cart', tabBarIcon: icon('cart'), tabBarBadge: count || undefined, tabBarBadgeStyle: { backgroundColor: C.rose } }} />
      <Tabs.Screen name="account" options={{ title: 'Account', headerTitle: 'My account', tabBarIcon: icon('person-circle') }} />
      <Tabs.Screen name="more" options={{ title: 'More', headerTitle: 'GymPro', tabBarIcon: icon('grid') }} />
    </Tabs>
  );
}
