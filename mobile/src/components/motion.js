import { Children, isValidElement, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, {
  Easing, Extrapolation, FadeInDown, FadeInRight, FadeOutLeft, LinearTransition, ZoomIn,
  interpolate, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { C, SHIFT } from '../lib/theme';

// GymPro motion system. One place defines timing so every screen moves the same way.
//   Appear / Stagger  – entrance: fade + rise, children one after another
//   PressableScale    – press feedback: shrink slightly, spring back
//   CountUp           – numbers count up to their value
//   Progress          – meters / bars fill from zero
//   Pulse / Skeleton  – breathing placeholders while loading
// All entrance animations respect the system "reduce motion" setting (Reanimated default).

export const MOTION = {
  stagger: 70,        // ms between siblings
  maxStagger: 8,      // later items appear together, so long lists never feel slow
  duration: 420,
  ease: Easing.out(Easing.cubic),
  spring: { damping: 15, stiffness: 220, mass: 0.6 },
};

const delayFor = (index) => Math.min(index, MOTION.maxStagger) * MOTION.stagger;

export const enterDown = (index = 0) => FadeInDown.delay(delayFor(index)).duration(MOTION.duration).easing(MOTION.ease);
export const enterRight = (index = 0) => FadeInRight.delay(delayFor(index)).duration(MOTION.duration).easing(MOTION.ease);
export const enterZoom = (index = 0) => ZoomIn.delay(delayFor(index)).springify().damping(14).stiffness(160);
export const exitLeft = FadeOutLeft.duration(250);
export const layoutSpring = LinearTransition.springify().damping(18).stiffness(180);

// Fade + rise in. `from`: 'down' (rise up), 'right' (slide in from the right), 'zoom'
export function Appear({ index = 0, from = 'down', style, children, ...rest }) {
  const entering = from === 'right' ? enterRight(index) : from === 'zoom' ? enterZoom(index) : enterDown(index);
  return <Animated.View entering={entering} style={style} {...rest}>{children}</Animated.View>;
}

// Wraps every child in <Appear> with increasing delay
export function Stagger({ children, from, start = 0, gap }) {
  let i = start;
  return Children.toArray(children).map((child) => {
    if (!isValidElement(child)) return child;
    const index = i++;
    return <Appear key={child.key ?? index} index={index} from={from} style={gap ? { marginBottom: gap } : undefined}>{child}</Appear>;
  });
}

// Press feedback: scales down while pressed and springs back
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
// `active` + `tint` animate colours when selection changes, e.g.
//   tint={{ bg: ['#fff', C.soft], border: [C.border, C.cyan] }}  →  off colour, on colour
export function PressableScale({ style, children, scaleTo = 0.96, disabled, onPressIn, onPressOut, active, tint, ...rest }) {
  const scale = useSharedValue(1);
  const on = useSharedValue(active ? 1 : 0);
  useEffect(() => { on.set(withTiming(active ? 1 : 0, { duration: 280, easing: MOTION.ease })); }, [active, on]);
  const bg = tint?.bg, border = tint?.border;
  const anim = useAnimatedStyle(() => {
    const out = { transform: [{ scale: scale.value }] };
    if (bg) out.backgroundColor = interpolateColor(on.value, [0, 1], bg);
    if (border) out.borderColor = interpolateColor(on.value, [0, 1], border);
    return out;
  });
  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => { scale.set(withSpring(scaleTo, MOTION.spring)); onPressIn?.(e); }}
      onPressOut={(e) => { scale.set(withSpring(1, MOTION.spring)); onPressOut?.(e); }}
      style={[style, anim]}
    >
      {children}
    </AnimatedPressable>
  );
}

// Counts a number (or the number inside "₹12,500", "24 yrs", "500+") up from 0
const NUM = /-?[\d,]+(\.\d+)?/;
export function CountUp({ value, style, duration = 900, numberOfLines, adjustsFontSizeToFit }) {
  const reduce = useReducedMotion();
  const text = value == null ? '—' : String(value);
  const match = NUM.exec(text);
  const target = match ? Number(match[0].replace(/,/g, '')) : null;
  const decimals = match?.[1] ? Math.min(2, match[1].length - 1) : 0;
  const [shown, setShown] = useState(reduce || target == null ? target : 0);
  const from = useRef(0);

  useEffect(() => {
    if (target == null || !Number.isFinite(target)) return undefined;
    if (reduce) { setShown(target); return undefined; }
    const start = from.current;
    const t0 = Date.now();
    let raf;
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / duration);
      const eased = 1 - (1 - p) ** 3;
      setShown(start + (target - start) * eased);
      if (p < 1) raf = requestAnimationFrame(tick); else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, reduce, duration]);

  if (target == null || !Number.isFinite(target)) return <Text style={style} numberOfLines={numberOfLines} adjustsFontSizeToFit={adjustsFontSizeToFit}>{text}</Text>;
  const formatted = Number(shown ?? 0).toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const out = text.slice(0, match.index) + formatted + text.slice(match.index + match[0].length);
  return <Text style={style} numberOfLines={numberOfLines} adjustsFontSizeToFit={adjustsFontSizeToFit}>{out}</Text>;
}

// Horizontal fill 0 → percent (0-100). Children (e.g. a gradient) fill the animated part.
export function Progress({ percent, delay = 150, style, children }) {
  const p = useSharedValue(0);
  const target = Math.max(0, Math.min(100, Number(percent) || 0)) / 100;
  useEffect(() => { p.value = withDelay(delay, withTiming(target, { duration: 900, easing: MOTION.ease })); }, [target]);
  const fill = useAnimatedStyle(() => ({ flex: p.value }));
  const rest = useAnimatedStyle(() => ({ flex: 1 - p.value }));
  return (
    <View style={[{ flexDirection: 'row', overflow: 'hidden' }, style]}>
      <Animated.View style={[fill, { overflow: 'hidden' }]}>{children}</Animated.View>
      <Animated.View style={rest} />
    </View>
  );
}

// Vertical bar that grows from the bottom to `height`
export function GrowBar({ height, delay = 0, style, children }) {
  const h = useSharedValue(0);
  useEffect(() => { h.value = withDelay(delay, withTiming(height, { duration: 700, easing: MOTION.ease })); }, [height]);
  const anim = useAnimatedStyle(() => ({ height: h.value }));
  return <Animated.View style={[{ overflow: 'hidden', justifyContent: 'flex-end' }, style, anim]}>{children}</Animated.View>;
}

// Gentle breathing loop (live dots, skeletons)
export function Pulse({ style, children, min = 0.35, duration = 800 }) {
  const o = useSharedValue(1);
  useEffect(() => {
    o.value = withRepeat(withSequence(withTiming(min, { duration }), withTiming(1, { duration })), -1);
  }, []);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}

// Placeholder blocks shaped like a card while data loads
export function Skeleton({ lines = 3, avatar = true, style }) {
  const block = (w, h = 12) => <View style={{ width: w, height: h, borderRadius: 6, backgroundColor: '#e2e8f0' }} />;
  return (
    <Pulse style={[{ backgroundColor: '#fff', borderRadius: 20, padding: 16, borderWidth: 1, borderColor: '#eef2f7', flexDirection: 'row', gap: 12 }, style]}>
      {avatar && <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: '#e2e8f0' }} />}
      <View style={{ flex: 1, gap: 10, paddingTop: 2 }}>
        {block('60%', 14)}
        {Array.from({ length: lines - 1 }, (_, i) => <View key={i}>{block(i % 2 ? '45%' : '85%')}</View>)}
      </View>
    </Pulse>
  );
}

// Scale + lift for the focused tab icon
export function TabIconMotion({ focused, children }) {
  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(focused ? 1.12 : 1, MOTION.spring) }, { translateY: withSpring(focused ? -1 : 0, MOTION.spring) }],
    backgroundColor: withTiming(focused ? C.soft : 'rgba(255,255,255,0)', { duration: 250 }),
  }));
  return <Animated.View style={[{ paddingHorizontal: 14, paddingVertical: 3, borderRadius: 14 }, anim]}>{children}</Animated.View>;
}

// One-shot attention pop (e.g. cart badge, success icons)
export function Pop({ trigger, children, style }) {
  const s = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    s.value = withSequence(withSpring(1.25, MOTION.spring), withSpring(1, MOTION.spring));
  }, [trigger]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}

// Slow up/down hover loop (logos, hero icons)
export function Float({ children, distance = 6, duration = 1600, style }) {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    y.set(withRepeat(withSequence(
      withTiming(-distance, { duration, easing: Easing.inOut(Easing.sin) }),
      withTiming(0, { duration, easing: Easing.inOut(Easing.sin) }),
    ), -1));
  }, [reduce, distance, duration, y]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}

// Soft ring that keeps expanding and fading behind a child (call button, live status, hero icon)
export function Glow({ children, size = 44, color = C.cyan, radius, duration = 1800 }) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    t.set(withRepeat(withTiming(1, { duration, easing: Easing.out(Easing.quad) }), -1));
  }, [reduce, duration, t]);
  const ring = useAnimatedStyle(() => ({
    opacity: interpolate(t.value, [0, 1], [0.45, 0]),
    transform: [{ scale: interpolate(t.value, [0, 1], [1, 1.7]) }],
  }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {!reduce && <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: radius ?? size / 2, backgroundColor: color }, ring]} />}
      {children}
    </View>
  );
}

// Pager dot that stretches when active
export function Dot({ active, color = C.primary, idle = '#cbd5e1', size = 8, activeWidth = 22 }) {
  const a = useSharedValue(active ? 1 : 0);
  useEffect(() => { a.set(withTiming(active ? 1 : 0, { duration: 300, easing: MOTION.ease })); }, [active, a]);
  const anim = useAnimatedStyle(() => ({
    width: interpolate(a.value, [0, 1], [size, activeWidth]),
    opacity: interpolate(a.value, [0, 1], [0.6, 1]),
  }));
  return <Animated.View style={[{ height: size, borderRadius: size / 2, backgroundColor: active ? color : idle }, anim]} />;
}

// Parallax helpers for a horizontal pager driven by a scroll shared value
export function useParallax(scrollX, index, width) {
  const image = useAnimatedStyle(() => {
    const p = scrollX.value / width - index;
    return { transform: [
      { translateX: interpolate(p, [-1, 0, 1], [-width * 0.25, 0, width * 0.25], Extrapolation.CLAMP) },
      { scale: interpolate(p, [-1, 0, 1], [1.15, 1.05, 1.15], Extrapolation.CLAMP) },
    ] };
  });
  const content = useAnimatedStyle(() => {
    const p = scrollX.value / width - index;
    return {
      opacity: interpolate(Math.abs(p), [0, 0.6], [1, 0], Extrapolation.CLAMP),
      transform: [{ translateX: interpolate(p, [-1, 0, 1], [-60, 0, 60], Extrapolation.CLAMP) }],
    };
  });
  return { image, content };
}

// Gradient that slowly drifts through several palettes (cross-fading layers, runs on the UI thread)
function ShiftLayer({ colors, t, i, n, start, end }) {
  const anim = useAnimatedStyle(() => {
    const d = Math.abs(((t.value - i + n + n / 2) % n) - n / 2); // circular distance from this layer
    return { opacity: Math.max(0, 1 - d) };
  });
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, anim]}>
      <LinearGradient colors={colors} start={start} end={end} style={{ flex: 1 }} />
    </Animated.View>
  );
}
export function ShiftingGradient({ palettes = SHIFT, duration = 3500, style, children, start = { x: 0, y: 0 }, end = { x: 1, y: 1 } }) {
  const reduce = useReducedMotion();
  const n = palettes.length;
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduce || n < 2) return;
    t.set(withRepeat(withTiming(n, { duration: duration * n, easing: Easing.linear }), -1));
  }, [reduce, n, duration, t]);
  return (
    <View style={[{ overflow: 'hidden' }, style]}>
      <LinearGradient colors={palettes[0]} start={start} end={end} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
      {!reduce && palettes.map((p, i) => <ShiftLayer key={i} colors={p} t={t} i={i} n={n} start={start} end={end} />)}
      {children}
    </View>
  );
}

// Text whose colour glides between colours in a loop (hero highlights)
export function ColorText({ colors = [C.highlight, C.cyan, C.onBrand], duration = 2400, style, children, ...rest }) {
  const reduce = useReducedMotion();
  const t = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    t.set(withRepeat(withTiming(colors.length - 1, { duration: duration * (colors.length - 1), easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [reduce, colors.length, duration, t]);
  const range = colors.map((_, i) => i);
  const anim = useAnimatedStyle(() => ({ color: interpolateColor(t.value, range, colors) }));
  return <Animated.Text {...rest} style={[style, anim]}>{children}</Animated.Text>;
}

export { Animated };
