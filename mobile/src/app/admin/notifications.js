import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Empty, GradientIcon, Row, Screen, Sub } from '../../components/ui';
import { useAdminLive } from '../../context/AdminLiveContext';
import { fmtDateTime } from '../../lib/format';
import { C } from '../../lib/theme';
import { PressableScale } from '../../components/motion';

const KIND = {
  booking: { icon: 'calendar-number', tone: 'cyan', href: '/admin/bookings' },
  enquiry: { icon: 'help-buoy', tone: 'amber', href: '/admin/enquiries' },
  contact: { icon: 'chatbox-ellipses', tone: 'blue', href: '/admin/contacts' },
  fee: { icon: 'wallet', tone: 'rose', href: '/admin/fees' },
};

// Events received over the admin socket while the app is open
export default function Notifications() {
  const { notifications, clear, connected } = useAdminLive();
  return (
    <Screen>
      <Sub>{connected ? 'Connected. New bookings, enquiries and messages appear here instantly.' : 'Not connected to live updates. Check the server connection.'}</Sub>
      {notifications.length === 0 ? <Card><Empty icon="notifications-outline" title="No notifications yet" /></Card> : (
        <>
          <Card>
            {notifications.map((n) => {
              const k = KIND[n.type] || KIND.contact;
              return (
                <PressableScale key={n.id} onPress={() => router.push(k.href)}>
                  <Row gap={12} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' }}>
                    <GradientIcon icon={k.icon} tone={k.tone} size={38} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: '700', color: C.text }}>{n.message}</Text>
                      <Sub>{fmtDateTime(n.at)}</Sub>
                    </View>
                  </Row>
                </PressableScale>
              );
            })}
          </Card>
          <Button title="Clear all" variant="dangerOutline" icon="trash-outline" onPress={clear} />
        </>
      )}
    </Screen>
  );
}
