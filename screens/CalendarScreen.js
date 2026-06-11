import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { apiGet } from '../lib/api';
import { colors } from '../lib/theme';

const MAX_RENDER = 500;

const CAT = {
  holiday: ['절기', '#0F52BA'],
  roshchodesh: ['월삭', '#2e7d32'],
  parashat: ['파라샤', '#8a5a00'],
  candles: ['촛불', '#b8860b'],
  havdalah: ['하브달라', '#777'],
  mevarchim: ['축복', '#777'],
};

function monthLabel(ym) {
  const [y, m] = ym.split('-');
  return `${y}년 ${Number(m)}월`;
}

// Hebcal calendar (read-only) — /api/hebcal/full-calendar, grouped by month.
// RN port of web/app/calendar/page.js.
export default function CalendarScreen() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let alive = true;
    apiGet('/hebcal/full-calendar')
      .then((d) => { if (alive) setData(d); })
      .catch((e) => { if (alive) setErr(String(e)); });
    return () => { alive = false; };
  }, []);

  if (err) return <View style={styles.center}><Text style={styles.error}>Error: {err}</Text></View>;
  if (!data) return <View style={styles.center}><ActivityIndicator /></View>;

  const items = (data.items || []).filter((i) => i.date).slice(0, MAX_RENDER);
  const groups = [];
  const byMonth = {};
  for (const it of items) {
    const ym = it.date.slice(0, 7);
    if (!byMonth[ym]) { byMonth[ym] = []; groups.push(ym); }
    byMonth[ym].push(it);
  }

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.intro}>
        {data.start_year}–{data.start_year + (data.years || 1) - 1} · 절기·월삭{data.source === 'file_cache' ? ' (캐시)' : ''}
      </Text>
      {items.length === 0 && <Text style={styles.empty}>일정이 없습니다.</Text>}
      {groups.map((ym) => (
        <View key={ym} style={styles.month}>
          <Text style={styles.monthTitle}>{monthLabel(ym)}</Text>
          {byMonth[ym].map((it, i) => {
            const [label, color] = CAT[it.category] || [it.category, colors.textMuted];
            const day = it.date.slice(8, 10);
            return (
              <View key={i} style={styles.item}>
                <Text style={styles.day}>{day}</Text>
                <Text style={styles.itemTitle}>{it.title}</Text>
                {it.hebrew ? <Text style={styles.hebrew}>{it.hebrew}</Text> : null}
                <View style={[styles.badge, { backgroundColor: color }]}><Text style={styles.badgeText}>{label}</Text></View>
              </View>
            );
          })}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  scroll: { padding: 16 },
  error: { color: colors.danger },
  intro: { color: colors.textSub, marginBottom: 8 },
  empty: { color: colors.textMuted },
  month: { marginVertical: 8 },
  monthTitle: { fontSize: 16, fontWeight: '600', color: colors.textStrong, borderBottomWidth: 1, borderBottomColor: colors.border, paddingBottom: 4, marginBottom: 4 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  day: { width: 28, textAlign: 'right', color: colors.textMuted, fontVariant: ['tabular-nums'] },
  itemTitle: { flex: 1, color: colors.text },
  hebrew: { color: colors.textSub, writingDirection: 'rtl' },
  badge: { borderRadius: 9, paddingHorizontal: 7, paddingVertical: 1 },
  badgeText: { fontSize: 11, color: '#fff' },
});
