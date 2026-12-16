import { useEffect, useRef, useState } from 'react';
import { Dimensions, Linking, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { C, TONES } from '../lib/theme';
import { fmtDay, inr } from '../lib/format';
import { assetUrl } from '../lib/config';
import { img, IMAGES } from '../data/site';
import { Button, Card, Notice, Row } from './ui';
import { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { Animated, ColorText, Dot, ShiftingGradient, enterZoom, useParallax } from './motion';

export function PaymentsOffNotice() {
  return <Notice>Online payment isn't switched on yet. You can still add items to your cart; checkout opens as soon as payments are enabled.</Notice>;
}

// Normalises cart items (camelCase) and booking items (snake_case) into one shape
const norm = (i) => ({
  title: i.title || i.name,
  type: i.item_type || i.type,
  date: i.session_date || i.date,
  time: i.time_slot || i.time,
  qty: Number(i.qty || 1),
  amount: i.amount != null ? Number(i.amount) : Number(i.price) * Number(i.qty || 1),
});

export function ItemMeta({ item }) {
  const i = norm(item);
  if (i.type === 'plan') {
    return <Row gap={4}><Ionicons name="ribbon" size={13} color={C.amber} /><Text style={s.meta}>Membership plan</Text></Row>;
  }
  return (
    <Row gap={10} style={{ flexWrap: 'wrap', marginTop: 2 }}>
      <Row gap={4}><Ionicons name="calendar-outline" size={13} color={C.primary} /><Text style={s.meta}>{fmtDay(i.date)}</Text></Row>
      <Row gap={4}><Ionicons name="time-outline" size={13} color={C.primary} /><Text style={s.meta}>{i.time}</Text></Row>
      <Row gap={4}><Ionicons name="people-outline" size={13} color={C.primary} /><Text style={s.meta}>{i.qty} {i.qty > 1 ? 'people' : 'person'}</Text></Row>
    </Row>
  );
}

// Pass either cart items + gstRate (totals computed for display) or explicit server totals
export function OrderSummary({ items, gstRate = 0.18, totals, title = 'Order summary', compact, children }) {
  const lines = items.map(norm);
  const subtotal = totals ? Number(totals.subtotal) : lines.reduce((n, l) => n + l.amount, 0);
  const tax = totals ? Number(totals.tax) : Math.round(subtotal * gstRate * 100) / 100;
  const total = totals ? Number(totals.total) : subtotal + tax;
  return (
    <Card accent>
      <Text style={s.h2}>{title}</Text>
      {!compact && items.map((it, idx) => (
        <View key={it.key || idx} style={s.line}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: C.text }} numberOfLines={1}>{lines[idx].title}</Text>
            <ItemMeta item={it} />
          </View>
          <Text style={{ fontWeight: '700', color: C.text }}>{inr(lines[idx].amount)}</Text>
        </View>
      ))}
      <View style={{ marginTop: 10, gap: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}><Text style={s.muted}>Subtotal</Text><Text style={s.bold}>{inr(subtotal)}</Text></Row>
        <Row style={{ justifyContent: 'space-between' }}><Text style={s.muted}>GST ({Math.round((totals ? (subtotal ? tax / subtotal : 0) : gstRate) * 100)}%)</Text><Text style={s.bold}>{inr(tax)}</Text></Row>
        <Row style={{ justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: C.border, paddingTop: 10, marginTop: 4 }}>
          <Text style={[s.bold, { fontSize: 16 }]}>Total</Text><Text style={[s.bold, { fontSize: 20 }]}>{inr(total)}</Text>
        </Row>
      </View>
      {children}
    </Card>
  );
}

// Checkout progress: Cart → Details → Payment → Done
export function Steps({ current }) {
  const steps = ['Cart', 'Details', 'Payment', 'Done'];
  return (
    <Row gap={6} style={{ justifyContent: 'center' }}>
      {steps.map((label, i) => {
        const n = i + 1;
        const done = n < current, on = n === current;
        return (
          <Row key={label} gap={6}>
            <View style={[s.stepDot, (done || on) && { backgroundColor: done ? C.emerald : C.primary, borderColor: 'transparent' }]}>
              {done ? <Animated.View entering={enterZoom(i)}><Ionicons name="checkmark" size={12} color="#fff" /></Animated.View> : <Text style={{ fontSize: 11, fontWeight: '800', color: on ? '#fff' : C.faint }}>{n}</Text>}
            </View>
            <Text style={{ fontSize: 12, fontWeight: '700', color: on ? C.text : C.faint }}>{label}</Text>
            {n < steps.length && <View style={{ width: 12, height: 2, backgroundColor: C.border }} />}
          </Row>
        );
      })}
    </Row>
  );
}

// Home hero: admin-managed banners (auto-advancing), falls back to a static slide
const { width: SCREEN_W } = Dimensions.get('window');

const openLink = (link) => {
  if (!link) return;
  if (/^https?:\/\//i.test(link)) return Linking.openURL(link);
  // Website paths → app screens
  if (link.startsWith('/book')) return router.push(link.includes('plans') ? '/book?tab=plans' : '/book');
  if (link.includes('plans')) return router.push('/book?tab=plans');
  const map = { '/about': '/about', '/workouts': '/workouts', '/contact': '/contact', '/enquiry': '/enquiry', '/cart': '/cart' };
  const target = Object.keys(map).find((k) => link.startsWith(k));
  router.push(target ? map[target] : '/book');
};

export function BannerSlider({ banners, gym }) {
  const width = Math.min(SCREEN_W, 900) - 32;
  const slides = banners.length ? banners : [{
    id: 'default', image_url: img(IMAGES.hero, 1200), tag: gym.tagline, title: 'Forge your', highlight: 'best self',
    subtitle: 'Modern equipment, certified coaches and classes for every level.', button_text: 'Book a class', button_link: '/book',
  }];
  const [index, setIndex] = useState(0);
  const ref = useRef(null);
  const scrollX = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { scrollX.value = e.contentOffset.x; });

  useEffect(() => {
    if (slides.length < 2) return undefined;
    const t = setInterval(() => {
      setIndex((i) => {
        const next = (i + 1) % slides.length;
        ref.current?.scrollToIndex({ index: next, animated: true });
        return next;
      });
    }, 5000);
    return () => clearInterval(t);
  }, [slides.length]);

  return (
    <View>
      <Animated.FlatList
        ref={ref}
        data={slides}
        onScroll={onScroll}
        scrollEventThrottle={16}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(b) => String(b.id)}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        style={{ width, borderRadius: 24 }}
        renderItem={({ item: b, index: i }) => <BannerSlide b={b} i={i} width={width} scrollX={scrollX} />}
      />
      {slides.length > 1 && (
        <Row gap={6} style={{ justifyContent: 'center', marginTop: 10 }}>
          {slides.map((b, i) => <Dot key={b.id} active={i === index} color={C.primary} />)}
        </Row>
      )}
    </View>
  );
}

// One hero slide: the photo drifts slower than the swipe (parallax) and the text slides/fades with it
function BannerSlide({ b, i, width, scrollX }) {
  const { image, content } = useParallax(scrollX, i, width);
  return (
    <View style={{ width, height: 300, borderRadius: 24, overflow: 'hidden', backgroundColor: C.dark }}>
      <Animated.Image source={{ uri: assetUrl(b.image_url) }} style={[{ position: 'absolute', top: 0, left: 0, width, height: 300 }, image]} />
      <LinearGradient colors={['rgba(11,18,32,0.25)', 'rgba(11,18,32,0.9)']} style={s.heroOverlay}>
        <Animated.View style={content}>
          {b.tag ? <View style={s.heroTag}><Text style={s.heroTagText}>{b.tag}</Text></View> : null}
          <Text style={s.heroTitle}>{b.title}</Text>
          {b.highlight ? <ColorText style={s.heroTitle}>{b.highlight}</ColorText> : null}
          {b.subtitle ? <Text style={s.heroSub} numberOfLines={3}>{b.subtitle}</Text> : null}
          {b.button_text ? (
            <Button title={b.button_text} iconRight="arrow-forward" small style={{ alignSelf: 'flex-start', marginTop: 12 }} onPress={() => openLink(b.button_link)} />
          ) : null}
        </Animated.View>
      </LinearGradient>
    </View>
  );
}

export function PlanCard({ plan, onBuy }) {
  const popular = plan.popular;
  const inner = (
    <>
      {popular && <View style={s.popular}><Ionicons name="star" size={11} color={C.text} /><Text style={{ fontSize: 11, fontWeight: '800' }}>Best value</Text></View>}
      <Text style={[s.h2, popular && { color: '#fff' }]}>{plan.name}</Text>
      <Text style={{ marginTop: 6 }}>
        <Text style={{ fontSize: 30, fontWeight: '800', color: popular ? '#fff' : C.text }}>{inr(plan.price)}</Text>
        <Text style={{ color: popular ? C.onBrand : C.sub }}> / {plan.period}</Text>
      </Text>
      <View style={{ marginTop: 12, gap: 8 }}>
        {plan.features.map((f) => (
          <Row key={f} gap={8} style={{ alignItems: 'flex-start' }}>
            <Ionicons name="checkmark-circle" size={16} color={popular ? '#fff' : C.emerald} />
            <Text style={{ color: popular ? C.soft : C.sub, flex: 1 }}>{f}</Text>
          </Row>
        ))}
      </View>
      <Button title={`Buy ${plan.name}`} icon="cart" variant={popular ? 'secondary' : 'primary'} style={{ marginTop: 16 }} onPress={onBuy} />
    </>
  );
  return popular
    ? <ShiftingGradient style={s.plan}>{inner}</ShiftingGradient>
    : <View style={[s.plan, { backgroundColor: '#fff', borderWidth: 1, borderColor: C.border }]}>{inner}</View>;
}

export function TrainerCard({ t }) {
  return (
    <View style={s.trainer}>
      <LinearGradient colors={TONES.blue} style={s.trainerAvatar}><Text style={{ color: '#fff', fontWeight: '800', fontSize: 26 }}>{t.name?.[0]?.toUpperCase()}</Text></LinearGradient>
      <Text style={{ fontWeight: '800', color: C.text, marginTop: 10, textAlign: 'center' }} numberOfLines={1}>{t.name}</Text>
      <Text style={{ color: C.primary, fontSize: 12, fontWeight: '600', textAlign: 'center' }} numberOfLines={1}>{t.specialization || 'Fitness coach'}</Text>
      {t.experience ? <Text style={{ color: C.sub, fontSize: 11, marginTop: 2 }}>{t.experience} yrs experience</Text> : null}
    </View>
  );
}

export const linkTo = (href) => () => router.push(href);

const s = StyleSheet.create({
  h2: { fontSize: 18, fontWeight: '800', color: C.text },
  meta: { fontSize: 12, color: C.sub },
  muted: { color: C.sub },
  bold: { fontWeight: '700', color: C.text },
  line: { flexDirection: 'row', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  stepDot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  heroOverlay: { flex: 1, borderRadius: 24, padding: 20, justifyContent: 'flex-end' },
  heroTag: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4, marginBottom: 8 },
  heroTagText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  heroTitle: { color: '#fff', fontSize: 30, fontWeight: '900', lineHeight: 34 },
  heroSub: { color: '#e2e8f0', marginTop: 6, fontSize: 14, lineHeight: 20 },
  popular: { position: 'absolute', top: 14, right: 14, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#fbbf24', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 4 },
  plan: { borderRadius: 24, padding: 20 },
  trainer: { width: 140, backgroundColor: '#fff', borderRadius: 20, padding: 14, alignItems: 'center', borderWidth: 1, borderColor: '#eef2f7' },
  trainerAvatar: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
});
