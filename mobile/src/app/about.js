import { useState } from 'react';
import { ImageBackground, ScrollView, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Card, GradientIcon, H2, Row, Screen, SectionHeader, Sub } from '../components/ui';
import { TrainerCard } from '../components/site';
import { refreshHome, useGym, useTeam } from '../lib/siteData';
import { img, IMAGES } from '../data/site';
import { router } from 'expo-router';
import { C } from '../lib/theme';
import { ColorText, CountUp, ShiftingGradient } from '../components/motion';

// Story, mission, vision and values come from Admin → Gym Details
export default function About() {
  const gym = useGym();
  const team = useTeam();
  const [refreshing, setRefreshing] = useState(false);
  const paragraphs = String(gym.about_story || `${gym.name} started with a simple idea: a clean, friendly gym where every member gets real coaching.`).split(/\n\s*\n/).filter(Boolean);
  const blocks = [
    ['Our mission', gym.mission, 'rocket', 'blue'],
    ['Our vision', gym.vision, 'eye', 'violet'],
    ['Our values', gym.core_values, 'heart', 'rose'],
  ].filter(([, v]) => v);

  return (
    <Screen onRefresh={async () => { setRefreshing(true); await refreshHome(); setRefreshing(false); }} refreshing={refreshing}>
      <ImageBackground source={{ uri: img(IMAGES.interior, 1000) }} style={{ height: 200 }} imageStyle={{ borderRadius: 24 }}>
        <LinearGradient colors={['rgba(11,18,32,0.2)', 'rgba(11,18,32,0.85)']} style={{ flex: 1, borderRadius: 24, padding: 18, justifyContent: 'flex-end' }}>
          <ColorText style={{ fontWeight: '800', fontSize: 12, letterSpacing: 1 }}>ABOUT US</ColorText>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 24 }}>{gym.about_heading || gym.name}</Text>
        </LinearGradient>
      </ImageBackground>

      <Card accent>
        {paragraphs.map((p, i) => <Text key={i} style={{ color: C.text, lineHeight: 22, marginTop: i ? 10 : 0 }}>{p.trim()}</Text>)}
      </Card>

      <ShiftingGradient style={{ borderRadius: 22, padding: 18, flexDirection: 'row', flexWrap: 'wrap' }}>
        {gym.stats.map(([v, l]) => (
          <View key={l} style={{ width: '50%', paddingVertical: 8 }}>
            <CountUp value={v} duration={1400} style={{ color: '#fff', fontSize: 24, fontWeight: '900' }} />
            <Text style={{ color: C.onBrand, fontSize: 12, fontWeight: '600' }}>{l}</Text>
          </View>
        ))}
      </ShiftingGradient>

      {blocks.map(([title, text, icon, tone]) => (
        <Card key={title}>
          <Row gap={12} style={{ alignItems: 'flex-start' }}>
            <GradientIcon icon={icon} tone={tone} size={42} />
            <View style={{ flex: 1 }}>
              <H2>{title}</H2>
              <Text style={{ color: C.sub, lineHeight: 21, marginTop: 4 }}>{text}</Text>
            </View>
          </Row>
        </Card>
      ))}

      {team.items.length > 0 && (
        <View>
          <SectionHeader title="Meet the team" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {team.items.map((t) => <TrainerCard key={t.id} t={t} />)}
          </ScrollView>
        </View>
      )}

      <Card>
        <H2>Visit us</H2>
        <Sub style={{ marginTop: 4 }}>{gym.address}</Sub>
        {gym.hours.map(([d, h]) => (
          <Row key={d} style={{ justifyContent: 'space-between', paddingVertical: 5 }}><Text style={{ color: C.sub }}>{d}</Text><Text style={{ fontWeight: '700', color: C.text }}>{h}</Text></Row>
        ))}
        <Button title="Book a free trial" icon="sparkles" style={{ marginTop: 12 }} onPress={() => router.push('/enquiry')} />
      </Card>
    </Screen>
  );
}
