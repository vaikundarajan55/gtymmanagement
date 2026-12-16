import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, Text, TextInput, View } from 'react-native';
import { Stack } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, errorMessage } from '../lib/api';
import { sharePdf, tableHtml } from '../lib/pdf';
import { useToast } from '../context/ToastContext';
import { C } from '../lib/theme';
import { Avatar, Badge, Card, Empty, Grid, IconButton, MetricCard, Row, Sub } from './ui';
import RecordForm from './RecordForm';
import { Animated, PressableScale, Skeleton, enterDown, enterZoom, exitLeft, layoutSpring } from './motion';

const PAGE_SIZE = 15;

// One screen for every admin list: summary metrics, search, infinite scroll,
// add / edit / delete through RecordForm, row actions and PDF export.
// `config` comes from src/admin/resources.js; `params` adds extra query params (e.g. a tab filter);
// `headerExtra` renders above the search box (e.g. tabs).
export default function ResourceScreen({ config, params, headerExtra, listKey }) {
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [stats, setStats] = useState(null);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, row = edit
  const [exporting, setExporting] = useState(false);
  const [detail, setDetail] = useState(null);
  const requestId = useRef(0);

  const listUrl = config.listPath || config.path;
  const paramKey = JSON.stringify(params || {});

  // Debounce typing → query
  useEffect(() => { const t = setTimeout(() => setQuery(search.trim()), 350); return () => clearTimeout(t); }, [search]);

  const loadStats = useCallback(() => {
    const url = config.statsUrl || (config.statsKey && `/stats/${config.statsKey}`);
    if (url) api.get(url).then(({ data }) => setStats(data)).catch(() => {});
  }, [config.statsKey, config.statsUrl]);

  const load = useCallback(async (p = 1) => {
    const id = ++requestId.current;
    if (p === 1) setError(null); else setLoadingMore(true);
    try {
      const { data } = await api.get(listUrl, { params: { ...params, page: p, limit: PAGE_SIZE, search: query } });
      if (id !== requestId.current) return;
      const list = data.data || [];
      setRows((prev) => (p === 1 ? list : [...prev, ...list]));
      setPagination(data.pagination || null);
      setPage(p);
    } catch (err) {
      if (id === requestId.current) setError(errorMessage(err, 'Could not load records'));
    } finally {
      if (id === requestId.current) { setLoading(false); setLoadingMore(false); }
    }
  }, [listUrl, query, paramKey]);

  useEffect(() => { setLoading(true); load(1); }, [load]);
  useEffect(() => { loadStats(); }, [loadStats, paramKey]);

  const reload = async () => { setRefreshing(true); loadStats(); await load(1); setRefreshing(false); };
  const hasMore = pagination && pagination.totalPages && page < pagination.totalPages;
  const loadMore = () => { if (hasMore && !loadingMore && !loading) load(page + 1); };

  const crud = Boolean(config.fields);
  const save = async (form) => {
    try {
      if (editing.id) {
        await api.put(`${config.path}/${editing.id}`, form);
        toast.success(`${config.entity} updated`);
      } else {
        await api.post(config.createPath || config.path, form);
        toast.success(`${config.entity} added`);
      }
      setEditing(null);
      reload();
    } catch (err) { toast.error(errorMessage(err)); }
  };

  const remove = (row) => {
    const label = config.recordLabel ? config.recordLabel(row) : row.name;
    Alert.alert(`Delete ${config.entity.toLowerCase()}?`, `"${label || `#${row.id}`}" will be permanently deleted. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`${config.path}/${row.id}`);
            toast.success(`${config.entity} deleted`);
            setRows((r) => r.filter((x) => x.id !== row.id));
            loadStats();
          } catch (err) { toast.error(errorMessage(err)); }
        },
      },
    ]);
  };

  const exportPdf = async () => {
    setExporting(true);
    try {
      const { data } = await api.get(listUrl, { params: { ...params, search: query, page: 1, limit: 'all' } });
      const subtitle = [config.subtitle, query && `Search: "${query}"`].filter(Boolean).join(' · ');
      await sharePdf(tableHtml(config.title, subtitle, config.exportColumns, data.data || []), config.title);
    } catch (err) {
      toast.error(errorMessage(err, 'Export failed'));
    } finally {
      setExporting(false);
    }
  };

  const ctx = { reload, toast, openDetail: setDetail };
  const pct = (n) => (stats?.total ? Math.round((n / stats.total) * 100) : 0);

  const header = (
    <View style={{ gap: 14, marginBottom: 14 }}>
      {config.metrics?.length > 0 && (
        <Grid>
          {config.metrics.map((m) => {
            const v = stats ? m.value(stats) : null;
            return (
              <MetricCard key={m.label} label={m.label} sub={m.sub} icon={m.icon} color={m.color}
                value={v == null ? '—' : m.format ? m.format(v) : String(v)}
                percent={m.percent ? m.percent(stats || {}, pct) : 100} />
            );
          })}
        </Grid>
      )}
      {headerExtra}
      <Row gap={8} style={config.searchable === false ? { justifyContent: 'flex-end' } : undefined}>
        {config.searchable !== false && <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1.5, borderColor: C.border, paddingHorizontal: 12 }}>
          <Ionicons name="search" size={18} color={C.faint} />
          <TextInput value={search} onChangeText={setSearch} placeholder={`Search ${config.title.toLowerCase()}…`} placeholderTextColor={C.faint}
            style={{ flex: 1, paddingVertical: 11, paddingHorizontal: 8, fontSize: 15, color: C.text }} returnKeyType="search" autoCorrect={false} />
          {search ? <Pressable onPress={() => setSearch('')} hitSlop={8}><Ionicons name="close-circle" size={18} color={C.faint} /></Pressable> : null}
        </View>}
        {config.exportColumns && <IconButton icon={exporting ? 'hourglass-outline' : 'download-outline'} tone="emerald" size={46} label="Export PDF" onPress={exportPdf} disabled={exporting} />}
      </Row>
      {pagination ? <Sub>{pagination.total} record{pagination.total === 1 ? '' : 's'}{query ? ` matching "${query}"` : ''}</Sub> : null}
    </View>
  );

  const renderItem = ({ item, index }) => {
    const c = config.card(item);
    const actions = config.actions?.(item, ctx) || [];
    return (
      <Animated.View entering={enterDown(index % PAGE_SIZE)} exiting={exitLeft} layout={layoutSpring}>
      <Card style={{ marginBottom: 12 }}>
        <PressableScale scaleTo={0.98} onPress={config.onPress ? () => config.onPress(item, ctx) : crud && config.allowEdit !== false ? () => setEditing(item) : undefined}>
          <Row gap={12} style={{ alignItems: 'flex-start' }}>
            {c.avatar !== undefined && <Avatar name={c.avatar} tone={c.avatarTone || 'blue'} size={42} />}
            <View style={{ flex: 1 }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <Text style={{ fontWeight: '800', color: C.text, fontSize: 15, flex: 1 }} numberOfLines={2}>{c.title}</Text>
                {c.amount != null && <Text style={{ fontWeight: '900', color: C.text, fontSize: 15 }}>{c.amount}</Text>}
              </Row>
              {c.subtitle ? <Sub numberOfLines={2}>{c.subtitle}</Sub> : null}
              {c.badges?.length ? (
                <Row gap={6} style={{ flexWrap: 'wrap', marginTop: 6 }}>
                  {c.badges.filter(Boolean).map((b, i) => <Badge key={i} label={b.label} status={b.status} tone={b.tone} />)}
                </Row>
              ) : null}
              {c.lines?.filter(Boolean).map(([icon, text], i) => (
                <Row key={i} gap={6} style={{ marginTop: 5 }}>
                  <Ionicons name={icon} size={13} color={C.faint} />
                  <Text style={{ color: C.sub, fontSize: 12, flex: 1 }} numberOfLines={2}>{text}</Text>
                </Row>
              ))}
            </View>
          </Row>
        </PressableScale>
        {(actions.length > 0 || crud) && (
          <Row gap={8} style={{ justifyContent: 'flex-end', marginTop: 10, borderTopWidth: 1, borderTopColor: '#f1f5f9', paddingTop: 10 }}>
            {actions.map((a) => <IconButton key={a.label} icon={a.icon} tone={a.tone || 'sky'} label={a.label} onPress={a.onPress} />)}
            {crud && config.allowEdit !== false && <IconButton icon="create-outline" tone="blue" label="Edit" onPress={() => setEditing(item)} />}
            {crud && config.allowDelete !== false && <IconButton icon="trash-outline" tone="rose" label="Delete" onPress={() => remove(item)} />}
          </Row>
        )}
      </Card>
      </Animated.View>
    );
  };

  const Detail = config.Detail;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Stack.Screen options={{ title: config.title }} />
      <Animated.FlatList
        key={listKey}
        data={rows}
        keyExtractor={(r, i) => String(r.id ?? i)}
        renderItem={renderItem}
        ListHeaderComponent={header}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 + insets.bottom }}
        keyboardShouldPersistTaps="handled"
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={reload} tintColor={C.primary} colors={[C.primary]} />}
        ListEmptyComponent={loading ? <View style={{ gap: 12 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} lines={i % 2 ? 2 : 3} />)}</View>
          : error ? <Card><Empty icon="cloud-offline-outline" title="Could not load" text={error} /></Card>
            : <Card><Empty icon={config.icon} title={`No ${config.title.toLowerCase()} found`} text={query ? 'Try a different search.' : undefined} /></Card>}
        ListFooterComponent={loadingMore ? <ActivityIndicator color={C.primary} style={{ marginVertical: 16 }} /> : null}
      />

      {crud && config.allowCreate !== false && (
        <Animated.View entering={enterZoom(4)} style={{ position: 'absolute', right: 20, bottom: 24 + insets.bottom }}>
        <PressableScale onPress={() => setEditing({})} accessibilityLabel={`Add ${config.entity}`} accessibilityRole="button" scaleTo={0.92}>
          <LinearGradient colors={[C.blue, C.cyan]} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 18, paddingVertical: 14, borderRadius: 30, elevation: 6, shadowColor: C.blue, shadowOpacity: 0.35, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }}>
            <Ionicons name="add" size={22} color="#fff" />
            <Text style={{ color: '#fff', fontWeight: '800' }}>Add {config.entity}</Text>
          </LinearGradient>
        </PressableScale>
        </Animated.View>
      )}

      {crud && (
        <RecordForm
          visible={Boolean(editing)}
          title={editing?.id ? `Edit ${config.entity}` : `Add ${config.entity}`}
          fields={config.fields}
          record={editing?.id ? editing : null}
          onClose={() => setEditing(null)}
          onSubmit={save}
        />
      )}
      {Detail && detail && <Detail row={detail} onClose={() => setDetail(null)} />}
    </View>
  );
}
