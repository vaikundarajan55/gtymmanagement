import { useEffect, useState } from 'react';
import { publicApi } from './api';
import { onSiteUpdate } from './socket';
import { CONTACT, HOURS, STATS } from '../data/site';

// A shared, self-refreshing value for public data (same behaviour as the website):
// every screen using the hook shares one fetch, and all of them re-render when an
// admin changes the data — no pull-to-refresh needed.
function createLiveStore({ load, resources, initial }) {
  let value = initial;
  let pending = null;
  let fresh = false;
  let unsubscribe = null;
  const subscribers = new Set();

  const refresh = () => {
    pending ||= load(value).then((v) => {
      value = v;
      fresh = subscribers.size > 0;
      pending = null;
      subscribers.forEach((set) => set(v));
      return v;
    });
    return pending;
  };

  const subscribe = (set) => {
    subscribers.add(set);
    unsubscribe ||= onSiteUpdate(resources, refresh);
    return () => {
      subscribers.delete(set);
      if (!subscribers.size) { unsubscribe?.(); unsubscribe = null; fresh = false; }
    };
  };

  function useLive() {
    const [state, setState] = useState(value);
    useEffect(() => {
      const off = subscribe(setState);
      if (fresh) setState(value); else refresh();
      return off;
    }, []);
    return state;
  }

  return { use: useLive, refresh };
}

const FALLBACK_GYM = {
  name: 'GymPro Fitness Centre',
  tagline: "Chennai's modern fitness club",
  phone: CONTACT.phone,
  email: CONTACT.email,
  address: CONTACT.address,
  weekday_hours: HOURS[0][1],
  saturday_hours: HOURS[1][1],
  sunday_hours: HOURS[2][1],
  members_count: STATS[0][0],
  trainers_count: STATS[1][0],
  machines_count: STATS[2][0],
};

const shapeGym = (g) => {
  const gym = { ...FALLBACK_GYM, ...Object.fromEntries(Object.entries(g || {}).filter(([, v]) => v != null && v !== '')) };
  const years = gym.founded_year ? Math.max(1, new Date().getFullYear() - gym.founded_year) : 5;
  return {
    ...gym,
    phoneHref: `tel:${String(gym.phone).replace(/[^\d+]/g, '')}`,
    hours: [['Mon – Fri', gym.weekday_hours], ['Saturday', gym.saturday_hours], ['Sunday', gym.sunday_hours]],
    stats: [
      [gym.members_count, 'Active Members'],
      [gym.trainers_count, 'Expert Trainers'],
      [gym.machines_count, 'Modern Machines'],
      [`${years}+`, 'Years of Coaching'],
    ],
  };
};

const gymStore = createLiveStore({
  resources: ['gym'],
  initial: shapeGym(null),
  load: (prev) => publicApi.get('/gym').then(({ data }) => shapeGym(data)).catch(() => prev),
});

const catalogStore = createLiveStore({
  resources: ['classes', 'trainers'],
  initial: { loading: true, error: null, classes: [], plans: [], gstRate: 0.18, paymentsEnabled: false, maxDaysAhead: 30 },
  load: (prev) => publicApi.get('/catalog')
    .then(({ data }) => ({ loading: false, error: null, ...data }))
    .catch(() => ({ ...prev, loading: false, error: prev.classes.length ? null : 'Could not load classes. Pull down to retry.' })),
});

const bannerStore = createLiveStore({
  resources: ['banners'],
  initial: { loading: true, items: [] },
  load: (prev) => publicApi.get('/banners/active').then(({ data }) => ({ loading: false, items: data.data || [] })).catch(() => ({ ...prev, loading: false })),
});

const teamStore = createLiveStore({
  resources: ['trainers'],
  initial: { loading: true, items: [] },
  load: (prev) => publicApi.get('/trainers/team').then(({ data }) => ({ loading: false, items: data.data || [] })).catch(() => ({ ...prev, loading: false })),
});

export const useGym = gymStore.use;
export const useCatalog = catalogStore.use;
export const useBanners = bannerStore.use;
export const useTeam = teamStore.use;

export const refreshGym = () => gymStore.refresh();
export const refreshCatalog = () => catalogStore.refresh();
export const refreshHome = () => Promise.all([gymStore.refresh(), bannerStore.refresh(), teamStore.refresh(), catalogStore.refresh()]);

// Runs `fn` whenever the server announces a change to one of `resources`
export function useSiteUpdate(resources, fn) {
  useEffect(() => onSiteUpdate(resources, fn), [resources.join(','), fn]);
}
