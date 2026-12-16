import { useMemo, useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Badge, Button, Card, Loading, Row, Screen, Segmented, Sub } from '../components/ui';
import { refreshCatalog, useCatalog } from '../lib/siteData';
import { CATEGORIES, img, PROGRAMS } from '../data/site';
import { DAY_NAMES, inr, slotMinutes } from '../lib/format';
import { C, LEVEL_TONE } from '../lib/theme';
import { PressableScale } from '../components/motion';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CATEGORY_TONE = { Yoga: 'violet', Cardio: 'danger', CrossFit: 'warn', Strength: 'info', Core: 'success', Group: 'neutral' };

export default function Workouts() {
  const params = useLocalSearchParams();
  const { loading, classes } = useCatalog();
  const [tab, setTab] = useState('programs');
  const [category, setCategory] = useState('All');
  const [open, setOpen] = useState(params.program || null);
  const [day, setDay] = useState(DAY_NAMES[new Date().getDay()]);
  const [refreshing, setRefreshing] = useState(false);

  const programs = PROGRAMS.filter((p) => category === 'All' || p.category === category);

  // Timetable from the live class schedule (Class Master)
  const sessions = useMemo(() => classes
    .filter((c) => c.days.includes(day))
    .flatMap((c) => c.time_slots.map((t) => ({ c, t })))
    .sort((a, b) => slotMinutes(a.t) - slotMinutes(b.t)), [classes, day]);

  return (
    <Screen onRefresh={async () => { setRefreshing(true); await refreshCatalog(); setRefreshing(false); }} refreshing={refreshing}>
      <Segmented value={tab} onChange={setTab} options={[['programs', 'Programs'], ['timetable', 'Timetable']]} />

      {tab === 'programs' ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {CATEGORIES.map((cat) => (
              <PressableScale key={cat} onPress={() => setCategory(cat)} active={category === cat} tint={{ bg: ['#ffffff', C.primary], border: [C.border, C.primary] }} style={styles.chip}>
                <Text style={{ fontWeight: '700', color: category === cat ? '#fff' : C.sub }}>{cat}</Text>
              </PressableScale>
            ))}
          </ScrollView>
          {programs.map((p) => {
            const expanded = open === p.slug;
            return (
              <Card key={p.slug} style={{ padding: 0 }}>
                <Image source={{ uri: img(p.image, 900) }} style={{ width: '100%', height: 150, backgroundColor: '#e2e8f0' }} />
                <View style={{ padding: 14 }}>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: C.text, flex: 1 }}>{p.name}</Text>
                    <Badge label={p.level} tone={LEVEL_TONE[p.level]} />
                  </Row>
                  <Sub style={{ marginTop: 4 }}>{p.summary}</Sub>
                  <Row gap={14} style={{ marginTop: 8 }}>
                    <Row gap={4}><Ionicons name="timer-outline" size={14} color={C.primary} /><Text style={styles.meta}>{p.duration} min</Text></Row>
                    <Row gap={4}><Ionicons name="flame-outline" size={14} color={C.rose} /><Text style={styles.meta}>{p.calories} kcal</Text></Row>
                    <Row gap={4}><Ionicons name="pricetag-outline" size={14} color={C.violet} /><Text style={styles.meta}>{p.category}</Text></Row>
                  </Row>
                  {expanded && (
                    <View style={{ marginTop: 12, backgroundColor: C.bg, borderRadius: 14, padding: 10 }}>
                      {p.exercises.map(([name, sets], i) => (
                        <Row key={name} style={{ justifyContent: 'space-between', paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: C.border }}>
                          <Text style={{ color: C.text, fontWeight: '600' }}>{i + 1}. {name}</Text>
                          <Text style={{ color: C.primary, fontWeight: '800' }}>{sets}</Text>
                        </Row>
                      ))}
                    </View>
                  )}
                  <Row gap={10} style={{ marginTop: 12 }}>
                    <Button title={expanded ? 'Hide plan' : 'Workout plan'} variant="secondary" small icon={expanded ? 'chevron-up' : 'list'} style={{ flex: 1 }} onPress={() => setOpen(expanded ? null : p.slug)} />
                    {classes.some((c) => c.slug === p.slug) && (
                      <Button title="Book" small icon="calendar" style={{ flex: 1 }} onPress={() => router.navigate({ pathname: '/book', params: { class: p.slug } })} />
                    )}
                  </Row>
                </View>
              </Card>
            );
          })}
        </>
      ) : (
        <>
          <Segmented scroll value={day} onChange={setDay} options={WEEK.map((d) => [d, d])} />
          {loading ? <Loading /> : !sessions.length ? <Card><Sub style={{ textAlign: 'center' }}>No classes on {day}.</Sub></Card> : sessions.map(({ c, t }) => (
            <PressableScale key={`${c.id}-${t}`} onPress={() => router.navigate({ pathname: '/book', params: { class: c.slug } })}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={styles.time}><Text style={{ color: '#fff', fontWeight: '900' }}>{t}</Text></View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '800', color: C.text }}>{c.name}</Text>
                  <Sub>{c.duration_min} min{c.trainer_name ? ` · ${c.trainer_name}` : ''} · {inr(c.price)}</Sub>
                </View>
                {c.category ? <Badge label={c.category} tone={CATEGORY_TONE[c.category]} /> : null}
              </Card>
            </PressableScale>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = {
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 99, backgroundColor: '#fff', borderWidth: 1, borderColor: C.border },
  meta: { color: C.sub, fontSize: 12 },
  time: { backgroundColor: C.blue, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 10, minWidth: 84, alignItems: 'center' },
};
