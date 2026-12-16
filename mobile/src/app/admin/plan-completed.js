import { useMemo, useState } from 'react';
import { Linking } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import ResourceScreen from '../../components/ResourceScreen';
import { Segmented } from '../../components/ui';
import { useGym } from '../../lib/siteData';
import { fmtDate, inr, waNumber } from '../../lib/format';

// Members whose paid plan period has ended (or ends within 7 days), with WhatsApp / call reminders
const METRICS = [
  { label: 'Completed', sub: 'Plan Period Ended', icon: 'calendar-clear', color: 'rose', value: (s) => s.completed, percent: (s) => (s.total ? (s.completed / s.total) * 100 : 0) },
  { label: 'Expiring', sub: 'Within 7 Days', icon: 'hourglass', color: 'amber', value: (s) => s.expiring, percent: (s) => (s.total ? (s.expiring / s.total) * 100 : 0) },
  { label: 'Running', sub: 'Plans Still Active', icon: 'checkmark-circle', color: 'emerald', value: (s) => s.running, percent: (s) => (s.total ? (s.running / s.total) * 100 : 0) },
];

const overdueText = (v) => {
  const n = Number(v);
  if (n < 0) return { label: `Ends in ${-n} day${n === -1 ? '' : 's'}`, tone: 'warn' };
  if (n === 0) return { label: 'Ends today', tone: 'warn' };
  return { label: `${n} day${n === 1 ? '' : 's'} overdue`, tone: n > 30 ? 'danger' : 'warn' };
};

export default function PlanCompleted() {
  const params = useLocalSearchParams();
  const [tab, setTab] = useState(params.tab === 'expiring' ? 'expiring' : 'completed');
  const gym = useGym();

  const config = useMemo(() => ({
    title: 'Plan Completed', entity: 'Member', path: '/memberships/completed', icon: 'hourglass',
    statsUrl: '/memberships/stats', metrics: METRICS,
    subtitle: tab === 'expiring' ? 'Renewals coming up (7 days)' : 'Month completed members',
    card: (r) => ({
      avatar: r.name, avatarTone: 'orange', title: r.name, subtitle: r.phone,
      badges: [{ label: r.plan, tone: 'info' }, overdueText(r.days_since_end), { label: r.status, status: r.status }],
      lines: [
        ['calendar-outline', `${tab === 'expiring' ? 'Plan ends' : 'Plan ended'} ${fmtDate(r.end_date)}`],
        ['wallet-outline', r.last_paid ? `Last paid ${fmtDate(r.last_paid)} · ${inr(r.last_amount)}` : 'No payment'],
        r.trainer_name && ['barbell-outline', `Trainer: ${r.trainer_name}`],
      ],
    }),
    actions: (r) => {
      const text = tab === 'expiring'
        ? `Hi ${r.name}, your ${r.plan} plan at ${gym.name} ends on ${fmtDate(r.end_date)}. Renew now to keep training without a break! Call ${gym.phone}.`
        : `Hi ${r.name}, your ${r.plan} plan at ${gym.name} ended on ${fmtDate(r.end_date)}. We miss you! Renew today and get back on track. Call ${gym.phone}.`;
      return [
        { label: 'WhatsApp', icon: 'logo-whatsapp', tone: 'emerald', onPress: () => Linking.openURL(`https://wa.me/${waNumber(r.phone)}?text=${encodeURIComponent(text)}`) },
        { label: 'Call', icon: 'call', tone: 'sky', onPress: () => Linking.openURL(`tel:${r.phone}`) },
      ];
    },
    exportColumns: [
      { label: 'Member', value: (r) => r.name }, { label: 'Phone', value: (r) => r.phone }, { label: 'Plan', value: (r) => r.plan },
      { label: 'Trainer', value: (r) => r.trainer_name || '' }, { label: 'Last paid', value: (r) => (r.last_paid ? `${fmtDate(r.last_paid)} (${inr(r.last_amount)})` : 'No payment') },
      { label: tab === 'expiring' ? 'Plan ends' : 'Plan ended', value: (r) => fmtDate(r.end_date) }, { label: 'Days', value: (r) => overdueText(r.days_since_end).label },
    ],
  }), [tab, gym.name, gym.phone]);

  return (
    <ResourceScreen
      key={tab}
      config={config}
      params={{ filter: tab }}
      headerExtra={<Segmented value={tab} onChange={setTab} options={[['completed', 'Month completed'], ['expiring', 'Expiring in 7 days']]} />}
    />
  );
}
