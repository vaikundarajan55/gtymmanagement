import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Badge, Button, Card, ErrorBox, Loading, QtyStepper, Row, Screen, Segmented, Sub } from '../../components/ui';
import { PaymentsOffNotice, PlanCard } from '../../components/site';
import { refreshCatalog, useCatalog, useSiteUpdate } from '../../lib/siteData';
import { publicApi } from '../../lib/api';
import { useCart, MAX_PEOPLE } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { DAY_NAMES, inr, slotMinutes, ymd } from '../../lib/format';
import { img, PLANS, PROGRAMS } from '../../data/site';
import { C, LEVEL_TONE } from '../../lib/theme';
import { PressableScale } from '../../components/motion';

const SEAT_EVENTS = ['availability'];
const imageFor = (slug) => PROGRAMS.find((p) => p.slug === slug)?.image || '1534438327276-14e5300c3a48';

// Upcoming dates (max 14 shown) on which the class runs
const upcomingDates = (cls, maxDaysAhead) => {
  const out = [];
  const now = new Date();
  for (let i = 0; i <= maxDaysAhead && out.length < 14; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if (cls.days.includes(DAY_NAMES[d.getDay()])) out.push(d);
  }
  return out;
};

export default function BookClass() {
  const params = useLocalSearchParams();
  const { loading, error, classes, maxDaysAhead, paymentsEnabled } = useCatalog();
  const { addItem } = useCart();
  const toast = useToast();
  const [tab, setTab] = useState(params.tab === 'plans' ? 'plans' : 'classes');
  const [selectedId, setSelectedId] = useState(null);
  const [date, setDate] = useState(null);
  const [time, setTime] = useState(null);
  const [qty, setQty] = useState(1);
  const [spots, setSpots] = useState({});
  const [spotsLoading, setSpotsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { if (params.tab) setTab(params.tab === 'plans' ? 'plans' : 'classes'); }, [params.tab]);

  // Preselect from ?class=slug, else the first class (also when the admin hides the selected class)
  useEffect(() => {
    if (!classes.length) return;
    const wanted = params.class && classes.find((c) => c.slug === params.class);
    if (wanted) { setSelectedId(wanted.id); return; }
    if (!classes.some((c) => c.id === selectedId)) setSelectedId(classes[0].id);
  }, [classes, params.class]);

  const cls = classes.find((c) => c.id === selectedId);
  const dates = useMemo(() => (cls ? upcomingDates(cls, maxDaysAhead) : []), [cls, maxDaysAhead]);
  const dateKeys = dates.map(ymd).join(',');

  useEffect(() => { setDate(dates[0] ? ymd(dates[0]) : null); setTime(null); setQty(1); }, [cls?.id]);
  useEffect(() => { setDate((d) => (d && dateKeys.split(',').includes(d) ? d : dates[0] ? ymd(dates[0]) : null)); }, [dateKeys]);
  useEffect(() => { setTime(null); }, [date]);
  useEffect(() => { if (time && cls && !cls.time_slots.includes(time)) setTime(null); }, [cls?.time_slots.join(',')]);

  // Seats left; re-fetched live when someone books or an admin changes capacity
  const [seatsVersion, setSeatsVersion] = useState(0);
  const bumpSeats = useCallback(() => setSeatsVersion((v) => v + 1), []);
  useSiteUpdate(SEAT_EVENTS, bumpSeats);
  const seatsFor = useRef(null);
  useEffect(() => {
    if (!cls || !date) return undefined;
    let alive = true;
    if (seatsFor.current !== `${cls.id}|${date}`) setSpotsLoading(true);
    seatsFor.current = `${cls.id}|${date}`;
    publicApi.get(`/classes/${cls.id}/availability`, { params: { date } })
      .then(({ data }) => alive && setSpots(data.data || {}))
      .catch(() => alive && setSpots({}))
      .finally(() => alive && setSpotsLoading(false));
    return () => { alive = false; };
  }, [cls?.id, date, cls?.capacity, seatsVersion]);

  // If the chosen session fills up while the customer is deciding, adjust
  useEffect(() => {
    if (!time || spotsLoading || spots[time] == null) return;
    if (spots[time] <= 0) { setTime(null); toast.error(`${time} just filled up. Please pick another time.`); } else setQty((q) => Math.min(q, spots[time]));
  }, [spots]);

  const now = new Date();
  const slotPassed = (s) => date === ymd(now) && slotMinutes(s) <= now.getHours() * 60 + now.getMinutes();
  const left = time ? spots[time] ?? cls?.capacity : null;

  const add = (goToCart) => {
    if (!cls || !date || !time) return toast.error('Pick a date and time first');
    addItem({ type: 'class', classId: cls.id, slug: cls.slug, name: cls.name, date, time, qty, price: cls.price });
    toast.success(`${cls.name} added to cart`);
    if (goToCart) router.navigate('/cart');
  };

  const addPlan = (p) => {
    addItem({ type: 'plan', plan: p.name, name: `${p.name} Membership`, price: p.price });
    toast.success(`${p.name} membership added to cart`);
    router.navigate('/cart');
  };

  const refresh = async () => { setRefreshing(true); await refreshCatalog(); bumpSeats(); setRefreshing(false); };

  return (
    <Screen onRefresh={refresh} refreshing={refreshing}>
      <Segmented value={tab} onChange={setTab} options={[['classes', 'Class sessions'], ['plans', 'Memberships']]} />
      {!loading && !paymentsEnabled && <PaymentsOffNotice />}

      {loading ? <Loading /> : error ? <ErrorBox message={error} onRetry={refresh} /> : tab === 'plans' ? (
        <View style={{ gap: 14 }}>{PLANS.map((p) => <PlanCard key={p.name} plan={p} onBuy={() => addPlan(p)} />)}</View>
      ) : (
        <>
          <Text style={styles.step}>1. Choose a class</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 8 }}>
            {classes.map((c) => {
              const active = c.id === selectedId;
              return (
                <PressableScale key={c.id} onPress={() => setSelectedId(c.id)} active={active} tint={{ border: [C.border, C.cyan], bg: ['#ffffff', C.soft] }} style={styles.classCard}>
                  <Image source={{ uri: img(imageFor(c.slug), 300) }} style={styles.classImg} />
                  <View style={{ flex: 1 }}>
                    <Row gap={6}>
                      <Text style={{ fontWeight: '800', color: C.text, flexShrink: 1 }} numberOfLines={1}>{c.name}</Text>
                      {active && <Ionicons name="checkmark-circle" size={18} color={C.cyan} />}
                    </Row>
                    <Text style={{ color: C.sub, fontSize: 11, marginTop: 2 }} numberOfLines={1}>{c.days.join(' · ')}</Text>
                    <Text style={{ color: C.blue, fontWeight: '800', fontSize: 16, marginTop: 4 }}>{inr(c.price)}<Text style={{ fontSize: 11, color: C.faint }}> / person</Text></Text>
                    <Badge label={c.level} tone={LEVEL_TONE[c.level]} style={{ marginTop: 4 }} />
                  </View>
                </PressableScale>
              );
            })}
          </ScrollView>

          {cls && (
            <Card accent>
              <Image source={{ uri: img(imageFor(cls.slug), 800) }} style={{ width: '100%', height: 140, borderRadius: 16, backgroundColor: '#e2e8f0' }} />
              <Text style={{ fontSize: 20, fontWeight: '800', color: C.text, marginTop: 12 }}>{cls.name}</Text>
              {cls.description ? <Sub style={{ marginTop: 4 }}>{cls.description}</Sub> : null}
              <Row gap={14} style={{ marginTop: 8, flexWrap: 'wrap' }}>
                <Row gap={4}><Ionicons name="timer-outline" size={15} color={C.primary} /><Text style={styles.meta}>{cls.duration_min} min</Text></Row>
                <Row gap={4}><Ionicons name="people-outline" size={15} color={C.primary} /><Text style={styles.meta}>Max {cls.capacity}</Text></Row>
                {cls.trainer_name ? <Row gap={4}><Ionicons name="person-outline" size={15} color={C.primary} /><Text style={styles.meta}>{cls.trainer_name}</Text></Row> : null}
              </Row>

              <Text style={[styles.step, { marginTop: 18 }]}>2. Pick a date</Text>
              {dates.length === 0 ? <Sub>No upcoming sessions.</Sub> : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {dates.map((d) => {
                    const v = ymd(d);
                    const on = v === date;
                    return (
                      <PressableScale key={v} onPress={() => setDate(v)} active={on} tint={{ bg: ['#ffffff', C.blue], border: [C.border, C.blue] }} style={styles.dateChip}>
                        <Text style={{ fontSize: 11, fontWeight: '800', color: on ? C.onBrand : C.faint }}>{DAY_NAMES[d.getDay()].toUpperCase()}</Text>
                        <Text style={{ fontSize: 18, fontWeight: '800', color: on ? '#fff' : C.text }}>{d.getDate()}</Text>
                        <Text style={{ fontSize: 11, color: on ? C.onBrand : C.sub }}>{d.toLocaleDateString('en-IN', { month: 'short' })}</Text>
                      </PressableScale>
                    );
                  })}
                </ScrollView>
              )}

              <Text style={[styles.step, { marginTop: 18 }]}>3. Pick a time</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {cls.time_slots.map((slot) => {
                  const free = spots[slot] ?? cls.capacity;
                  const passed = slotPassed(slot);
                  const disabled = spotsLoading || free <= 0 || passed;
                  const on = slot === time;
                  return (
                    <PressableScale key={slot} disabled={disabled} onPress={() => { setTime(slot); setQty((q) => Math.max(1, Math.min(q, free))); }}
                      active={on} tint={{ border: [C.border, C.cyan], bg: ['#ffffff', C.soft] }} style={[styles.slot, disabled && { opacity: 0.4 }]}>
                      <Text style={{ fontWeight: '800', color: C.text }}>{slot}</Text>
                      <Text style={{ fontSize: 12, color: free <= 3 && free > 0 ? C.rose : C.sub, fontWeight: free <= 3 ? '700' : '400' }}>
                        {passed ? 'Started' : free <= 0 ? 'Full' : spotsLoading ? 'Checking…' : `${free} spots left`}
                      </Text>
                    </PressableScale>
                  );
                })}
              </View>

              <Text style={[styles.step, { marginTop: 18 }]}>4. Number of people</Text>
              <Row style={{ justifyContent: 'space-between' }}>
                <QtyStepper value={qty} onChange={setQty} max={Math.min(MAX_PEOPLE, left ?? MAX_PEOPLE)} />
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontSize: 12, color: C.sub }}>{qty} × {inr(cls.price)}</Text>
                  <Text style={{ fontSize: 24, fontWeight: '900', color: C.text }}>{inr(cls.price * qty)}</Text>
                </View>
              </Row>

              <Row gap={10} style={{ marginTop: 18 }}>
                <Button title="Add to cart" icon="cart-outline" variant="secondary" disabled={!time} style={{ flex: 1 }} onPress={() => add(false)} />
                <Button title="Book now" iconRight="arrow-forward" disabled={!time} style={{ flex: 1 }} onPress={() => add(true)} />
              </Row>
            </Card>
          )}
        </>
      )}
    </Screen>
  );
}

const styles = {
  step: { fontSize: 15, fontWeight: '800', color: C.text, marginBottom: 8 },
  meta: { color: C.sub, fontSize: 13 },
  classCard: { width: 280, flexDirection: 'row', gap: 10, padding: 10, borderRadius: 18, borderWidth: 2, borderColor: C.border, backgroundColor: '#fff' },
  classImg: { width: 76, height: 76, borderRadius: 12, backgroundColor: '#e2e8f0' },
  dateChip: { width: 62, paddingVertical: 8, borderRadius: 14, borderWidth: 2, borderColor: C.border, backgroundColor: '#fff', alignItems: 'center' },
  slot: { width: '48%', flexGrow: 1, padding: 12, borderRadius: 14, borderWidth: 2, borderColor: C.border, backgroundColor: '#fff' },
};
