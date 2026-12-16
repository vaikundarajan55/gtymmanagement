import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { C } from '../lib/theme';
import { inr } from '../lib/format';
import { Row } from './ui';
import { CountUp, GrowBar, Progress } from './motion';

const compact = (v) => {
  const n = Number(v || 0);
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(1)}k`;
  return `₹${Math.round(n)}`;
};

// Stacked vertical bars (e.g. monthly fees + online). series: [{ name, color, values }]
export function StackedBars({ labels, titles, series, height = 170 }) {
  const totals = labels.map((_, i) => series.reduce((n, s) => n + Number(s.values[i] || 0), 0));
  const max = Math.max(1, ...totals);
  const [sel, setSel] = useState(labels.length - 1);
  return (
    <View>
      <Row gap={14} style={{ flexWrap: 'wrap', marginBottom: 10 }}>
        {series.map((s) => <Row key={s.name} gap={5}><View style={{ width: 12, height: 4, borderRadius: 2, backgroundColor: s.color }} /><Text style={{ fontSize: 11, fontWeight: '700', color: C.sub }}>{s.name}</Text></Row>)}
      </Row>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', height, gap: 4 }}>
        {labels.map((l, i) => (
          <Pressable key={l + i} onPress={() => setSel(i)} style={{ flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center' }}>
            {/* each bar grows up from the baseline, one after another */}
            <GrowBar height={(totals[i] / max) * (height - 22)} delay={Math.min(i, 12) * 45}
              style={{ width: '78%', borderRadius: 6, opacity: sel === i ? 1 : 0.75 }}>
              {[...series].reverse().map((s) => {
                const h = (Number(s.values[i] || 0) / max) * (height - 22);
                return h > 0 ? <View key={s.name} style={{ height: h, backgroundColor: s.color }} /> : null;
              })}
            </GrowBar>
            {totals[i] === 0 && <View style={{ width: '78%', height: 2, backgroundColor: C.border, borderRadius: 1 }} />}
            <Text style={{ fontSize: 9, color: sel === i ? C.text : C.faint, fontWeight: '700', marginTop: 4 }} numberOfLines={1}>{l}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ marginTop: 10, backgroundColor: C.bg, borderRadius: 12, padding: 10 }}>
        <Text style={{ fontWeight: '800', color: C.text }}>{titles?.[sel] || labels[sel]}: {inr(totals[sel])}</Text>
        <Row gap={12} style={{ flexWrap: 'wrap', marginTop: 2 }}>
          {series.map((s) => <Text key={s.name} style={{ fontSize: 12, color: C.sub }}>{s.name}: <Text style={{ color: s.color, fontWeight: '700' }}>{inr(s.values[sel])}</Text></Text>)}
        </Row>
      </View>
    </View>
  );
}

// Horizontal bars with labels (day-wise collections, report groups)
export function HBars({ data, emptyText = 'No data', format = compact }) {
  const max = Math.max(1, ...data.map((d) => Number(d.value || 0)));
  const total = data.reduce((n, d) => n + Number(d.value || 0), 0);
  if (!total) return <Text style={{ color: C.sub, textAlign: 'center', paddingVertical: 20 }}>{emptyText}</Text>;
  return (
    <View style={{ gap: 10 }}>
      {data.map((d, i) => (
        <View key={d.label}>
          <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: C.text }}>{d.label}{d.sub ? <Text style={{ color: C.faint, fontWeight: '500' }}>  {d.sub}</Text> : null}</Text>
            <Text style={{ fontSize: 12, fontWeight: '800', color: C.text }}>{format(d.value)}</Text>
          </Row>
          <Progress percent={(Number(d.value || 0) / max) * 100} delay={100 + Math.min(i, 10) * 60}
            style={{ height: 8, backgroundColor: '#f1f5f9', borderRadius: 4 }}>
            <LinearGradient colors={[d.color || C.blue, C.cyan]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 8, width: '100%', borderRadius: 4 }} />
          </Progress>
        </View>
      ))}
      <Text style={{ fontSize: 12, color: C.sub, textAlign: 'right' }}>Total <CountUp value={inr(total)} style={{ fontWeight: '800', color: C.text }} /></Text>
    </View>
  );
}
