import { useState } from 'react';
import {
  ActivityIndicator, FlatList, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BADGE, BRAND, C, STATUS_TONE, TONES } from '../lib/theme';
import { DAY_NAMES, toDateInput, ymd } from '../lib/format';
import { Animated, Appear, CountUp, Pop, PressableScale, Progress, Skeleton, Stagger, enterDown, enterZoom } from './motion';

// ── Layout ────────────────────────────────────────────────────────────────

// Scrollable page with pull-to-refresh and keyboard avoidance
export function Screen({ children, onRefresh, refreshing = false, contentStyle, footer, scroll = true, animate = true }) {
  const insets = useSafeAreaInsets();
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.screen, { paddingBottom: 28 + (footer ? 0 : insets.bottom) }, contentStyle]}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={C.primary} colors={[C.primary]} /> : undefined}
    >
      {animate ? <Stagger>{children}</Stagger> : children}
    </ScrollView>
  ) : <View style={[{ flex: 1 }, contentStyle]}>{children}</View>;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {body}
      {footer && <Appear index={3} style={[styles.footer, { paddingBottom: 12 + insets.bottom }]}>{footer}</Appear>}
    </KeyboardAvoidingView>
  );
}

export function Card({ children, style, accent }) {
  return (
    <View style={[styles.card, style]}>
      {accent && <LinearGradient colors={BRAND} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.accent} />}
      {children}
    </View>
  );
}

export function H1({ children, style }) { return <Text style={[styles.h1, style]}>{children}</Text>; }
export function H2({ children, style }) { return <Text style={[styles.h2, style]}>{children}</Text>; }
export function Sub({ children, style, numberOfLines }) { return <Text numberOfLines={numberOfLines} style={[styles.sub, style]}>{children}</Text>; }

export function SectionHeader({ title, subtitle, right }) {
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <H2>{title}</H2>
        {subtitle ? <Sub style={{ marginTop: 2 }}>{subtitle}</Sub> : null}
      </View>
      {right}
    </View>
  );
}

export const Row = ({ children, style, gap = 8 }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;

// Label/value line used in detail screens
export function InfoRow({ label, value, valueStyle }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      {typeof value === 'string' || typeof value === 'number' || value == null
        ? <Text selectable style={[styles.infoValue, valueStyle]}>{value ?? '—'}</Text>
        : <View style={{ flexShrink: 1, alignItems: 'flex-end' }}>{value}</View>}
    </View>
  );
}

// Skeleton cards while data loads (spinner={true} for a plain spinner)
// page: standalone full-screen placeholder (outside <Screen>)
export function Loading({ style, spinner, page, count = 3 }) {
  if (spinner) return <View style={[{ paddingVertical: 60, alignItems: 'center' }, style]}><ActivityIndicator size="large" color={C.primary} /></View>;
  return (
    <View style={[{ gap: 12, paddingVertical: 4 }, page && { flex: 1, padding: 16, backgroundColor: C.bg }, style]} accessibilityLabel="Loading" accessibilityRole="progressbar">
      {Array.from({ length: count }, (_, i) => <Appear key={i} index={i}><Skeleton lines={i % 2 ? 2 : 3} /></Appear>)}
    </View>
  );
}

export function Empty({ icon = 'file-tray-outline', title = 'Nothing here yet', text, children }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: 40, paddingHorizontal: 20 }}>
      <Animated.View entering={enterZoom(0)}><GradientIcon icon={icon} size={64} /></Animated.View>
      <Text style={[styles.h2, { marginTop: 14, textAlign: 'center' }]}>{title}</Text>
      {text ? <Sub style={{ textAlign: 'center', marginTop: 6 }}>{text}</Sub> : null}
      {children ? <View style={{ marginTop: 16, width: '100%', gap: 10 }}>{children}</View> : null}
    </View>
  );
}

export function ErrorBox({ message, onRetry }) {
  return (
    <Card style={{ alignItems: 'center', gap: 10 }}>
      <Ionicons name="cloud-offline-outline" size={36} color={C.rose} />
      <Text style={{ color: C.rose, textAlign: 'center', fontWeight: '600' }}>{message}</Text>
      {onRetry && <Button title="Retry" variant="secondary" icon="refresh" onPress={onRetry} />}
    </Card>
  );
}

export function Notice({ tone = 'warn', icon = 'alert-circle-outline', children }) {
  const [bg, fg] = BADGE[tone];
  return (
    <View style={[styles.notice, { backgroundColor: bg, borderColor: fg + '33' }]}>
      <Ionicons name={icon} size={20} color={fg} />
      <Text style={{ color: fg, flex: 1, fontSize: 13, lineHeight: 19 }}>{children}</Text>
    </View>
  );
}

// ── Brand elements ────────────────────────────────────────────────────────

export function GradientIcon({ icon, tone, colors, size = 44, iconSize, radius }) {
  return (
    <LinearGradient
      colors={colors || (tone ? TONES[tone] : BRAND)} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: radius ?? size * 0.3, alignItems: 'center', justifyContent: 'center' }}
    >
      <Ionicons name={icon} size={iconSize || size * 0.48} color="#fff" />
    </LinearGradient>
  );
}

export function Avatar({ name, size = 40, tone = 'blue' }) {
  return (
    <LinearGradient colors={TONES[tone]} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '800', fontSize: size * 0.4 }}>{String(name || '?')[0].toUpperCase()}</Text>
    </LinearGradient>
  );
}

export function Badge({ label, tone, status, style }) {
  const t = tone || STATUS_TONE[status || label] || 'neutral';
  const [bg, fg] = BADGE[t];
  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      <Text style={[styles.badgeText, { color: fg }]} numberOfLines={1}>{label ?? status}</Text>
    </View>
  );
}

export function MetricCard({ label, value, sub, icon, color = 'blue', percent, style }) {
  const pct = Math.max(0, Math.min(100, Number(percent ?? 100)));
  return (
    <View style={[styles.metric, style]}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <View style={{ flex: 1 }}>
          <Text style={styles.metricLabel}>{label}</Text>
          <CountUp value={value} style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit />
        </View>
        {icon && <GradientIcon icon={icon} tone={color} size={38} />}
      </Row>
      {sub ? <Text style={styles.metricSub} numberOfLines={1}>{sub}</Text> : null}
      <View style={styles.meterTrack}>
        <Progress percent={pct} style={{ flex: 1 }}>
          <LinearGradient colors={TONES[color]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[styles.meterFill, { width: '100%' }]} />
        </Progress>
      </View>
    </View>
  );
}

// Two-column grid of children (metric cards, quick links)
export function Grid({ children, columns = 2, gap = 12 }) {
  const items = Array.isArray(children) ? children.filter(Boolean) : [children];
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
      {items.map((child, i) => (
        <View key={i} style={{ width: `${(100 - (columns - 1) * 3) / columns}%`, flexGrow: 1 }}>{child}</View>
      ))}
    </View>
  );
}

// ── Controls ──────────────────────────────────────────────────────────────

export function Button({ title, onPress, variant = 'primary', icon, iconRight, loading, disabled, style, small }) {
  const off = disabled || loading;
  const pad = small ? { paddingVertical: 9, paddingHorizontal: 14 } : { paddingVertical: 14, paddingHorizontal: 18 };
  const content = (color) => (
    <Row gap={8} style={{ justifyContent: 'center' }}>
      {loading ? <ActivityIndicator size="small" color={color} /> : icon ? <Ionicons name={icon} size={small ? 16 : 18} color={color} /> : null}
      <Text style={{ color, fontWeight: '700', fontSize: small ? 13 : 15 }}>{title}</Text>
      {iconRight && !loading ? <Ionicons name={iconRight} size={small ? 16 : 18} color={color} /> : null}
    </Row>
  );

  if (variant === 'primary' || variant === 'danger' || variant === 'success') {
    const colors = variant === 'danger' ? TONES.rose : variant === 'success' ? TONES.emerald : [C.blue, C.cyan];
    return (
      <PressableScale onPress={onPress} disabled={off} accessibilityRole="button" style={[{ opacity: off ? 0.5 : 1, borderRadius: 14 }, style]}>
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={[{ borderRadius: 14 }, pad]}>
          {content('#fff')}
        </LinearGradient>
      </PressableScale>
    );
  }
  const color = variant === 'ghost' ? C.primary : variant === 'dangerOutline' ? C.rose : C.text;
  return (
    <PressableScale onPress={onPress} disabled={off} accessibilityRole="button"
      style={[styles.btnSecondary, pad, variant === 'ghost' && { borderColor: 'transparent', backgroundColor: 'transparent' },
        { opacity: off ? 0.5 : 1 }, style]}>
      {content(color)}
    </PressableScale>
  );
}

export function IconButton({ icon, onPress, tone = 'blue', size = 36, label, disabled }) {
  return (
    <PressableScale onPress={onPress} disabled={disabled} accessibilityLabel={label} hitSlop={6} scaleTo={0.88} style={{ opacity: disabled ? 0.4 : 1 }}>
      <GradientIcon icon={icon} tone={tone} size={size} radius={10} />
    </PressableScale>
  );
}

export function Field({ label, required, hint, children, error }) {
  return (
    <View style={{ marginBottom: 14 }}>
      {label ? <Text style={styles.label}>{label}{required ? <Text style={{ color: C.rose }}> *</Text> : null}</Text> : null}
      {children}
      {error ? <Text style={[styles.hint, { color: C.rose }]}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Input({ label, required, hint, multiline, style, secure, ...props }) {
  const [hidden, setHidden] = useState(true);
  const input = (
    <View>
      <TextInput
        placeholderTextColor={C.faint}
        multiline={multiline}
        secureTextEntry={secure && hidden}
        style={[styles.input, multiline && { minHeight: 96, textAlignVertical: 'top', paddingTop: 12 }, secure && { paddingRight: 46 }, style]}
        {...props}
      />
      {secure && (
        <Pressable onPress={() => setHidden(!hidden)} style={styles.eye} hitSlop={8} accessibilityLabel={hidden ? 'Show password' : 'Hide password'}>
          <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={20} color={C.sub} />
        </Pressable>
      )}
    </View>
  );
  return label !== undefined ? <Field label={label} required={required} hint={hint}>{input}</Field> : input;
}

// Dropdown: opens a bottom sheet with the options. options: [{ value, label }] or strings
export function Select({ label, required, hint, value, onChange, options = [], placeholder = 'Select…', allowEmpty = true }) {
  const [open, setOpen] = useState(false);
  const opts = options.map((o) => (typeof o === 'object' ? o : { value: o, label: String(o) }));
  const current = opts.find((o) => String(o.value) === String(value ?? ''));
  const list = allowEmpty && !required ? [{ value: '', label: '— None —' }, ...opts] : opts;
  return (
    <Field label={label} required={required} hint={hint}>
      <Pressable onPress={() => setOpen(true)} style={[styles.input, styles.selectBox]}>
        <Text style={{ color: current ? C.text : C.faint, flex: 1, fontSize: 15 }} numberOfLines={1}>{current?.label || placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color={C.sub} />
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label || placeholder}>
        <FlatList
          data={list}
          keyExtractor={(o) => String(o.value)}
          style={{ maxHeight: 420 }}
          renderItem={({ item }) => {
            const on = String(item.value) === String(value ?? '');
            return (
              <Pressable onPress={() => { onChange(item.value); setOpen(false); }} style={[styles.option, on && { backgroundColor: C.soft }]}>
                <Text style={{ flex: 1, fontSize: 15, color: C.text, fontWeight: on ? '700' : '500' }}>{item.label}</Text>
                {on && <Ionicons name="checkmark" size={20} color={C.primary} />}
              </Pressable>
            );
          }}
        />
      </Sheet>
    </Field>
  );
}

// Date picker with a month calendar; value/onChange use "YYYY-MM-DD"
export function DateField({ label, required, hint, value, onChange }) {
  const [open, setOpen] = useState(false);
  const initial = value ? new Date(`${toDateInput(value)}T00:00:00`) : new Date();
  const [cursor, setCursor] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const selected = toDateInput(value);

  const first = cursor.getDay();
  const days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const move = (m) => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + m, 1));
  const moveYear = (y) => setCursor(new Date(cursor.getFullYear() + y, cursor.getMonth(), 1));
  const pick = (d) => { onChange(ymd(new Date(cursor.getFullYear(), cursor.getMonth(), d))); setOpen(false); };
  const today = ymd(new Date());

  return (
    <Field label={label} required={required} hint={hint}>
      <Pressable onPress={() => { if (value) setCursor(new Date(initial.getFullYear(), initial.getMonth(), 1)); setOpen(true); }} style={[styles.input, styles.selectBox]}>
        <Ionicons name="calendar-outline" size={18} color={C.primary} />
        <Text style={{ color: selected ? C.text : C.faint, flex: 1, fontSize: 15 }}>
          {selected ? new Date(`${selected}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Pick a date'}
        </Text>
        {selected && !required ? (
          <Pressable onPress={() => onChange('')} hitSlop={8} accessibilityLabel="Clear date"><Ionicons name="close-circle" size={18} color={C.faint} /></Pressable>
        ) : null}
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label || 'Pick a date'}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}>
          <Row gap={4}>
            <IconNav icon="play-back" onPress={() => moveYear(-1)} label="Previous year" />
            <IconNav icon="chevron-back" onPress={() => move(-1)} label="Previous month" />
          </Row>
          <Text style={{ fontWeight: '800', fontSize: 16, color: C.text }}>{cursor.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</Text>
          <Row gap={4}>
            <IconNav icon="chevron-forward" onPress={() => move(1)} label="Next month" />
            <IconNav icon="play-forward" onPress={() => moveYear(1)} label="Next year" />
          </Row>
        </Row>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {DAY_NAMES.map((d) => <Text key={d} style={styles.calHead}>{d}</Text>)}
          {cells.map((d, i) => {
            if (!d) return <View key={`e${i}`} style={styles.calCell} />;
            const key = ymd(new Date(cursor.getFullYear(), cursor.getMonth(), d));
            const on = key === selected;
            return (
              <Pressable key={key} onPress={() => pick(d)} style={styles.calCell}>
                <View style={[styles.calDay, on && { backgroundColor: C.primary }, key === today && !on && { borderWidth: 1.5, borderColor: C.primary }]}>
                  <Text style={{ color: on ? '#fff' : C.text, fontWeight: on ? '800' : '500' }}>{d}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>
        <Button title="Today" variant="secondary" small icon="today-outline" style={{ marginTop: 10 }} onPress={() => { onChange(today); setOpen(false); }} />
      </Sheet>
    </Field>
  );
}

const IconNav = ({ icon, onPress, label }) => (
  <Pressable onPress={onPress} hitSlop={6} accessibilityLabel={label} style={styles.calNav}><Ionicons name={icon} size={16} color={C.text} /></Pressable>
);

// Bottom sheet modal
export function Sheet({ visible, onClose, title, children, full }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: 16 + insets.bottom }, full && { maxHeight: '92%' }]}>
          <View style={styles.grabber} />
          <Row style={{ justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={[styles.h2, { flex: 1 }]} numberOfLines={1}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close"><Ionicons name="close" size={24} color={C.sub} /></Pressable>
          </Row>
          {visible ? <Animated.View entering={enterDown(1)} style={{ flexShrink: 1 }}>{children}</Animated.View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Segmented tabs: options [[key, label]]
export function Segmented({ value, onChange, options, scroll }) {
  const inner = options.map(([k, l]) => {
    const on = k === value;
    return (
      <PressableScale key={k} onPress={() => onChange(k)} scaleTo={0.94} accessibilityRole="tab" accessibilityState={{ selected: on }}
        active={on} tint={{ bg: ['rgba(255,255,255,0)', '#ffffff'] }}
        style={[styles.segment, on && styles.segmentOn, !scroll && { flex: 1 }]}>
        <Text style={{ fontWeight: '700', fontSize: 13, color: on ? C.primary : C.sub }} numberOfLines={1}>{l}</Text>
      </PressableScale>
    );
  });
  return scroll
    ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.segmentWrap}>{inner}</ScrollView>
    : <View style={styles.segmentWrap}>{inner}</View>;
}

export function QtyStepper({ value, onChange, min = 1, max = 10 }) {
  return (
    <Row gap={0} style={styles.stepper}>
      <Pressable onPress={() => onChange(Math.max(min, value - 1))} disabled={value <= min} style={[styles.stepBtn, value <= min && { opacity: 0.3 }]} accessibilityLabel="Fewer">
        <Ionicons name="remove" size={18} color={C.text} />
      </Pressable>
      <Pop trigger={value}><Text style={{ width: 34, textAlign: 'center', fontWeight: '800', fontSize: 16, color: C.text }}>{value}</Text></Pop>
      <Pressable onPress={() => onChange(Math.min(max, value + 1))} disabled={value >= max} style={[styles.stepBtn, value >= max && { opacity: 0.3 }]} accessibilityLabel="More">
        <Ionicons name="add" size={18} color={C.text} />
      </Pressable>
    </Row>
  );
}

export function Checkbox({ checked, onChange, children }) {
  return (
    <Pressable onPress={() => onChange(!checked)} style={styles.checkRow}>
      <View style={[styles.checkbox, checked && { backgroundColor: C.primary, borderColor: C.primary }]}>
        {checked && <Animated.View entering={enterZoom(0)}><Ionicons name="checkmark" size={14} color="#fff" /></Animated.View>}
      </View>
      <Text style={{ flex: 1, color: C.sub, fontSize: 13, lineHeight: 19 }}>{children}</Text>
    </Pressable>
  );
}

// Tappable list row with icon and chevron (menus)
export function MenuItem({ icon, tone = 'blue', title, subtitle, onPress, right }) {
  return (
    <PressableScale onPress={onPress} scaleTo={0.97} accessibilityRole="button" style={styles.menuItem}>
      <GradientIcon icon={icon} tone={tone} size={40} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: C.text, fontSize: 15 }}>{title}</Text>
        {subtitle ? <Text style={{ color: C.sub, fontSize: 12, marginTop: 2 }} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {right ?? <Ionicons name="chevron-forward" size={18} color={C.faint} />}
    </PressableScale>
  );
}

export const styles = StyleSheet.create({
  screen: { padding: 16, gap: 16 },
  footer: { paddingHorizontal: 16, paddingTop: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: C.border },
  card: {
    backgroundColor: C.card, borderRadius: 20, padding: 16, overflow: 'hidden',
    shadowColor: '#0f172a', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 2,
    borderWidth: 1, borderColor: '#eef2f7',
  },
  accent: { position: 'absolute', top: 0, left: 0, right: 0, height: 4 },
  h1: { fontSize: 24, fontWeight: '800', color: C.text },
  h2: { fontSize: 18, fontWeight: '800', color: C.text },
  sub: { fontSize: 13, color: C.sub, lineHeight: 19 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  infoLabel: { color: C.sub, fontSize: 14 },
  infoValue: { color: C.text, fontWeight: '600', fontSize: 14, textAlign: 'right', flexShrink: 1 },
  notice: { flexDirection: 'row', gap: 10, padding: 14, borderRadius: 16, borderWidth: 1, alignItems: 'flex-start' },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, alignSelf: 'flex-start' },
  badgeText: { fontSize: 11, fontWeight: '800', textTransform: 'capitalize' },
  metric: { backgroundColor: '#fff', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#eef2f7' },
  metricLabel: { fontSize: 12, fontWeight: '700', color: C.sub, textTransform: 'uppercase', letterSpacing: 0.5 },
  metricValue: { fontSize: 22, fontWeight: '800', color: C.text, marginTop: 4 },
  metricSub: { fontSize: 12, color: C.sub, marginTop: 6 },
  meterTrack: { height: 5, borderRadius: 4, backgroundColor: '#f1f5f9', marginTop: 10, overflow: 'hidden' },
  meterFill: { height: 5, borderRadius: 4 },
  btnSecondary: { borderRadius: 14, borderWidth: 1.5, borderColor: C.border, backgroundColor: '#fff' },
  label: { fontSize: 13, fontWeight: '600', color: '#475569', marginBottom: 6 },
  hint: { fontSize: 12, color: C.sub, marginTop: 4 },
  input: { borderWidth: 1.5, borderColor: C.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, color: C.text, backgroundColor: '#fff' },
  eye: { position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' },
  selectBox: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  option: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingHorizontal: 12, borderRadius: 12 },
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.45)' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, maxHeight: '85%' },
  grabber: { width: 40, height: 5, borderRadius: 3, backgroundColor: '#cbd5e1', alignSelf: 'center', marginBottom: 12 },
  calHead: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 11, fontWeight: '800', color: C.faint, marginBottom: 6 },
  calCell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
  calDay: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  calNav: { width: 34, height: 34, borderRadius: 10, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' },
  segmentWrap: { flexDirection: 'row', backgroundColor: C.border, borderRadius: 14, padding: 4, gap: 4 },
  segment: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, alignItems: 'center' },
  segmentOn: { shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 4, elevation: 2 },
  stepper: { borderWidth: 1.5, borderColor: C.border, borderRadius: 12, backgroundColor: '#fff' },
  stepBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  checkRow: { flexDirection: 'row', gap: 12, padding: 14, borderRadius: 14, backgroundColor: C.bg, borderWidth: 1, borderColor: C.border, alignItems: 'flex-start' },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: C.faint, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 4, borderRadius: 12 },
});
