import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming,
} from 'react-native-reanimated';
import { C } from '../lib/theme';

// Payment-success "crackers": three firework bursts plus a shower of confetti.
// Runs once when mounted, draws above the screen without blocking touches, then removes itself.

const COLORS = [C.blue, C.cyan, C.highlight, '#f97316', '#22c55e', '#facc15', '#ef4444', '#a855f7', '#38bdf8'];
const pick = (i) => COLORS[i % COLORS.length];
const rand = (min, max) => min + Math.random() * (max - min);

const BURSTS = [
  { x: 0.25, y: 0.22, delay: 0 },
  { x: 0.75, y: 0.18, delay: 350 },
  { x: 0.5, y: 0.34, delay: 700 },
];
const SPARKS = 18;
const CONFETTI = 40;
const TOTAL_MS = 4600;

function Spark({ cx, cy, angle, dist, color, delay, size }) {
  const p = useSharedValue(0);
  useEffect(() => { p.set(withDelay(delay, withTiming(1, { duration: 1300, easing: Easing.out(Easing.cubic) }))); }, [p, delay]);
  const style = useAnimatedStyle(() => {
    const d = p.value * dist;
    return {
      opacity: interpolate(p.value, [0, 0.08, 0.7, 1], [0, 1, 1, 0]),
      transform: [
        { translateX: Math.cos(angle) * d },
        { translateY: Math.sin(angle) * d + p.value * p.value * 40 }, // a little gravity
        { scale: interpolate(p.value, [0, 0.15, 1], [0.2, 1.2, 0.4]) },
      ],
    };
  });
  return <Animated.View style={[{ position: 'absolute', left: cx - size / 2, top: cy - size / 2, width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]} />;
}

// Bright flash at the centre of each burst
function Flash({ cx, cy, delay, color }) {
  const p = useSharedValue(0);
  useEffect(() => { p.set(withDelay(delay, withTiming(1, { duration: 600, easing: Easing.out(Easing.quad) }))); }, [p, delay]);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.2, 1], [0, 0.55, 0]),
    transform: [{ scale: interpolate(p.value, [0, 1], [0.2, 2.4]) }],
  }));
  return <Animated.View style={[{ position: 'absolute', left: cx - 30, top: cy - 30, width: 60, height: 60, borderRadius: 30, backgroundColor: color }, style]} />;
}

function Confetti({ x, height, color, delay, duration, sway, spin, w, h }) {
  const p = useSharedValue(0);
  useEffect(() => { p.set(withDelay(delay, withTiming(1, { duration, easing: Easing.in(Easing.quad) }))); }, [p, delay, duration]);
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.05, 0.85, 1], [0, 1, 1, 0]),
    transform: [
      { translateY: interpolate(p.value, [0, 1], [-30, height + 30]) },
      { translateX: Math.sin(p.value * Math.PI * 3) * sway },
      { rotate: `${p.value * spin}deg` },
      { rotateX: `${p.value * spin * 1.5}deg` },
    ],
  }));
  return <Animated.View style={[{ position: 'absolute', left: x, top: 0, width: w, height: h, borderRadius: 2, backgroundColor: color }, style]} />;
}

export default function Celebration({ onDone }) {
  const { width, height } = useWindowDimensions();
  const reduce = useReducedMotion();
  const [visible, setVisible] = useState(true);

  // Random layout fixed once per celebration
  const [sparks] = useState(() => BURSTS.flatMap((b, bi) => Array.from({ length: SPARKS }, (_, i) => ({
    key: `s${bi}-${i}`, burst: b, angle: (i / SPARKS) * Math.PI * 2 + rand(-0.12, 0.12),
    dist: rand(70, 130), color: pick(i + bi * 3), size: rand(5, 9),
  }))));
  const [confetti] = useState(() => Array.from({ length: CONFETTI }, (_, i) => ({
    key: `c${i}`, xr: Math.random(), color: pick(i), delay: rand(200, 1400), duration: rand(2200, 3200),
    sway: rand(10, 30), spin: rand(360, 900) * (i % 2 ? 1 : -1), w: rand(6, 10), h: rand(10, 16),
  })));

  useEffect(() => {
    const t = setTimeout(() => { setVisible(false); onDone?.(); }, reduce ? 0 : TOTAL_MS);
    return () => clearTimeout(t);
  }, [reduce, onDone]);

  if (!visible || reduce) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { zIndex: 50, elevation: 50 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {BURSTS.map((b, i) => <Flash key={`f${i}`} cx={b.x * width} cy={b.y * height} delay={b.delay} color={pick(i + 2)} />)}
      {sparks.map((s) => (
        <Spark key={s.key} cx={s.burst.x * width} cy={s.burst.y * height} angle={s.angle} dist={s.dist} color={s.color} delay={s.burst.delay} size={s.size} />
      ))}
      {confetti.map(({ key, xr, ...c }) => <Confetti key={key} x={xr * width} height={height} {...c} />)}
    </View>
  );
}
