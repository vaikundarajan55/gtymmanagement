import { Alert, Image, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, Card, Empty, QtyStepper, Row, Screen } from '../../components/ui';
import { ItemMeta, OrderSummary, PaymentsOffNotice, Steps } from '../../components/site';
import { useCart, MAX_PEOPLE } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useCatalog } from '../../lib/siteData';
import { inr } from '../../lib/format';
import { img, PROGRAMS } from '../../data/site';
import { C } from '../../lib/theme';
import { Animated, CountUp, enterDown, exitLeft, layoutSpring } from '../../components/motion';

const imageFor = (item) => (item.type === 'plan' ? '1540497077202-7c8a3999166f' : PROGRAMS.find((p) => p.slug === item.slug)?.image || '1534438327276-14e5300c3a48');

export default function Cart() {
  const { items, setQty, removeItem, clearCart } = useCart();
  const { member } = useAuth();
  const { gstRate, paymentsEnabled, loading } = useCatalog();

  const checkout = () => {
    // Checkout needs a member account so the booking appears under My Bookings
    if (!member.token) router.push({ pathname: '/auth/login', params: { next: '/checkout' } });
    else router.push('/checkout');
  };

  const confirmClear = () => Alert.alert('Clear cart?', 'All items will be removed.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Clear', style: 'destructive', onPress: clearCart },
  ]);

  if (!items.length) {
    return (
      <Screen>
        <Card>
          <Empty icon="cart" title="Your cart is empty" text="Book a class session or pick a membership plan to get started.">
            <Button title="Book a class" icon="calendar" onPress={() => router.navigate('/book')} />
            <Button title="View memberships" variant="secondary" onPress={() => router.navigate('/book?tab=plans')} />
          </Empty>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen
      footer={(
        <Row style={{ justifyContent: 'space-between' }} gap={12}>
          <View>
            <Text style={{ color: C.sub, fontSize: 12 }}>{items.length} item{items.length > 1 ? 's' : ''} + GST</Text>
            <Text style={{ fontWeight: '900', fontSize: 20, color: C.text }}>{inr(items.reduce((n, i) => n + i.price * i.qty, 0) * (1 + gstRate))}</Text>
          </View>
          <Button title="Checkout" iconRight="arrow-forward" style={{ flex: 1 }} disabled={!loading && !paymentsEnabled} onPress={checkout} />
        </Row>
      )}
    >
      <Steps current={1} />
      <Row style={{ justifyContent: 'space-between' }}>
        <Text style={{ color: C.sub }}>{items.length} item{items.length > 1 ? 's' : ''} ready for checkout</Text>
        <Pressable onPress={confirmClear}><Text style={{ color: C.rose, fontWeight: '700' }}>Clear cart</Text></Pressable>
      </Row>

      <View style={{ gap: 16 }}>
      {items.map((it, i) => (
        <Animated.View key={it.key} entering={enterDown(i)} exiting={exitLeft} layout={layoutSpring}>
        <Card style={{ padding: 12 }}>
          <Row gap={12} style={{ alignItems: 'flex-start' }}>
            <Image source={{ uri: img(imageFor(it), 240) }} style={{ width: 70, height: 70, borderRadius: 12, backgroundColor: '#e2e8f0' }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '800', color: C.text }}>{it.name}</Text>
              <ItemMeta item={it} />
              <Text style={{ color: C.sub, fontSize: 12, marginTop: 4 }}>{inr(it.price)} {it.type === 'class' ? 'per person' : ''}</Text>
            </View>
            <Pressable onPress={() => removeItem(it.key)} hitSlop={8} accessibilityLabel={`Remove ${it.name}`}>
              <Ionicons name="trash-outline" size={20} color={C.rose} />
            </Pressable>
          </Row>
          <Row style={{ justifyContent: 'space-between', marginTop: 10 }}>
            {it.type === 'class' ? <QtyStepper value={it.qty} max={MAX_PEOPLE} onChange={(q) => setQty(it.key, q)} /> : <View />}
            <CountUp value={inr(it.price * it.qty)} duration={400} style={{ fontWeight: '900', fontSize: 17, color: C.text }} />
          </Row>
        </Card>
        </Animated.View>
      ))}
      </View>

      <Button title="Continue booking" icon="arrow-back" variant="ghost" onPress={() => router.navigate('/book')} />
      <OrderSummary items={items} gstRate={gstRate} compact />
      {!loading && !paymentsEnabled && <PaymentsOffNotice />}
    </Screen>
  );
}
