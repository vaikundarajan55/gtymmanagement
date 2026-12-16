import { useState } from 'react';
import { Image, Linking, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Button, Card, GradientIcon, H1, Row, Screen, SectionHeader, Sub } from '../../components/ui';
import { BannerSlider, PlanCard, TrainerCard } from '../../components/site';
import { refreshHome, useBanners, useGym, useTeam } from '../../lib/siteData';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { img, PLANS, PROGRAMS, TESTIMONIALS } from '../../data/site';
import { C } from '../../lib/theme';
import { Appear, CountUp, Float, Glow, PressableScale, ShiftingGradient, Stagger } from '../../components/motion';

const QUICK = [
  { label: 'Book class', icon: 'calendar', tone: 'blue', href: '/book' },
  { label: 'Memberships', icon: 'ribbon', tone: 'amber', href: '/book?tab=plans' },
  { label: 'Workouts', icon: 'barbell', tone: 'violet', href: '/workouts' },
  { label: 'Enquiry', icon: 'help-buoy', tone: 'emerald', href: '/enquiry' },
];

export default function Home() {
  const insets = useSafeAreaInsets();
  const gym = useGym();
  const banners = useBanners();
  const team = useTeam();
  const { addItem } = useCart();
  const { member } = useAuth();
  const toast = useToast();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => { setRefreshing(true); await refreshHome(); setRefreshing(false); };

  const buyPlan = (p) => {
    addItem({ type: 'plan', plan: p.name, name: `${p.name} Membership`, price: p.price });
    toast.success(`${p.name} membership added to cart`);
    router.push('/cart');
  };

  return (
    <Screen onRefresh={refresh} refreshing={refreshing} contentStyle={{ paddingTop: insets.top + 12 }}>
      {/* Header */}
      <Row style={{ justifyContent: 'space-between' }}>
        <Row gap={10}>
          <Float distance={3}><GradientIcon icon="flash" size={40} /></Float>
          <View>
            <Text style={{ fontWeight: '900', fontSize: 18, color: C.text }}>{gym.name}</Text>
            <Text style={{ color: C.sub, fontSize: 12 }}>{member.customer ? `Hi, ${member.customer.name.split(' ')[0]} 👋` : gym.tagline}</Text>
          </View>
        </Row>
        <PressableScale onPress={() => Linking.openURL(gym.phoneHref)} accessibilityLabel="Call the gym" scaleTo={0.85}>
          <Glow size={42} color={C.cyan}>
            <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="call" size={20} color={C.primary} />
            </View>
          </Glow>
        </PressableScale>
      </Row>

      <BannerSlider banners={banners.items} gym={gym} />

      {/* Quick actions */}
      <Row style={{ justifyContent: 'space-between' }}>
        {QUICK.map((q, i) => (
          <Appear key={q.label} from="zoom" index={i + 2} style={{ flex: 1 }}>
            <PressableScale onPress={() => router.push(q.href)} scaleTo={0.9} accessibilityRole="button" style={{ alignItems: 'center', gap: 6 }}>
              <GradientIcon icon={q.icon} tone={q.tone} size={52} />
              <Text style={{ fontSize: 12, fontWeight: '700', color: C.text }}>{q.label}</Text>
            </PressableScale>
          </Appear>
        ))}
      </Row>

      {/* Stats */}
      <ShiftingGradient style={{ borderRadius: 22, padding: 18, flexDirection: 'row', flexWrap: 'wrap' }}>
        {gym.stats.map(([v, l]) => (
          <View key={l} style={{ width: '50%', paddingVertical: 8 }}>
            <CountUp value={v} duration={1400} style={{ color: '#fff', fontSize: 26, fontWeight: '900' }} />
            <Text style={{ color: C.onBrand, fontSize: 12, fontWeight: '600' }}>{l}</Text>
          </View>
        ))}
      </ShiftingGradient>

      {/* Programs */}
      <View>
        <SectionHeader title="Popular programs" subtitle="Find a training style that fits you" right={<Button title="All" variant="ghost" small iconRight="arrow-forward" onPress={() => router.push('/workouts')} />} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
          <Stagger from="right">{PROGRAMS.map((p) => (
            <PressableScale key={p.slug} onPress={() => router.push(`/workouts?program=${p.slug}`)} style={{ width: 200, backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#eef2f7' }}>
              <Image source={{ uri: img(p.image, 500) }} style={{ width: 200, height: 110, backgroundColor: '#e2e8f0' }} />
              <View style={{ padding: 12 }}>
                <Text style={{ fontWeight: '800', color: C.text }} numberOfLines={1}>{p.name}</Text>
                <Text style={{ color: C.sub, fontSize: 12, marginTop: 4 }} numberOfLines={2}>{p.summary}</Text>
                <Row gap={10} style={{ marginTop: 8 }}>
                  <Row gap={3}><Ionicons name="timer-outline" size={13} color={C.primary} /><Text style={{ fontSize: 11, color: C.sub }}>{p.duration} min</Text></Row>
                  <Row gap={3}><Ionicons name="flame-outline" size={13} color={C.rose} /><Text style={{ fontSize: 11, color: C.sub }}>{p.calories} kcal</Text></Row>
                </Row>
              </View>
            </PressableScale>
          ))}</Stagger>
        </ScrollView>
      </View>

      {/* Plans */}
      <View style={{ gap: 12 }}>
        <SectionHeader title="Membership plans" subtitle="No joining fee. Prices include full gym access." />
        <Stagger gap={0}>{PLANS.map((p) => <PlanCard key={p.name} plan={p} onBuy={() => buyPlan(p)} />)}</Stagger>
      </View>

      {/* Team */}
      {team.items.length > 0 && (
        <View>
          <SectionHeader title="Meet the team" subtitle="Certified coaches who care about your form" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            <Stagger from="right">{team.items.map((t) => <TrainerCard key={t.id} t={t} />)}</Stagger>
          </ScrollView>
        </View>
      )}

      {/* Testimonials */}
      <View>
        <SectionHeader title="What members say" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
          {TESTIMONIALS.map((t) => (
            <Card key={t.name} style={{ width: 280 }}>
              <Row gap={2}>{[1, 2, 3, 4, 5].map((i) => <Ionicons key={i} name="star" size={14} color={C.amber} />)}</Row>
              <Text style={{ color: C.text, marginTop: 8, lineHeight: 20 }}>“{t.quote}”</Text>
              <Text style={{ fontWeight: '800', color: C.text, marginTop: 10 }}>{t.name}</Text>
              <Sub>{t.since}</Sub>
            </Card>
          ))}
        </ScrollView>
      </View>

      {/* Hours & contact */}
      <Card accent>
        <H1 style={{ fontSize: 18 }}>Opening hours</H1>
        {gym.hours.map(([d, h]) => (
          <Row key={d} style={{ justifyContent: 'space-between', paddingVertical: 6 }}>
            <Text style={{ color: C.sub }}>{d}</Text><Text style={{ fontWeight: '700', color: C.text }}>{h}</Text>
          </Row>
        ))}
        <Row gap={8} style={{ marginTop: 10, alignItems: 'flex-start' }}>
          <Ionicons name="location" size={16} color={C.primary} />
          <Text style={{ color: C.sub, flex: 1 }}>{gym.address}</Text>
        </Row>
        <Row gap={10} style={{ marginTop: 14 }}>
          <Button title="Call" icon="call" variant="secondary" small style={{ flex: 1 }} onPress={() => Linking.openURL(gym.phoneHref)} />
          <Button title="Directions" icon="navigate" small style={{ flex: 1 }}
            onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gym.address)}`)} />
        </Row>
      </Card>
    </Screen>
  );
}
