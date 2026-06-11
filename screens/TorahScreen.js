import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { apiGet } from '../lib/api';
import { colors } from '../lib/theme';

// Torah portions (truthhouse): this week + the full 54-week annual cycle + feasts + upcoming
// events. RN port of web/app/torah/page.js.
export default function TorahScreen() {
  const [week, setWeek] = useState(null);
  const [all, setAll] = useState(null);
  const [feasts, setFeasts] = useState([]);
  const [upcoming, setUpcoming] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let alive = true;
    const opt = (p) => p.catch(() => null);
    Promise.all([
      apiGet('/torah-portion/truthhouse'),
      apiGet('/torah-portion/truthhouse/all'),
      opt(apiGet('/torah-portion/truthhouse/feasts')),
      opt(apiGet('/torah-portion/upcoming-events')),
    ])
      .then(([w, a, f, u]) => {
        if (alive) { setWeek(w); setAll(a.portions || []); setFeasts(f?.feasts || []); setUpcoming(u); }
      })
      .catch((e) => { if (alive) setErr(String(e)); });
    return () => { alive = false; };
  }, []);

  if (err) return <View style={styles.center}><Text style={styles.error}>Error: {err}</Text></View>;
  if (!week || !all) return <View style={styles.center}><ActivityIndicator /></View>;

  const p = week.portion || {};
  const events = [...(upcoming?.holidays || []), ...(upcoming?.rosh_chodesh || [])];

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <View style={styles.card}>
        <Text style={styles.cardLabel}>
          이번 주{week.week_range ? ` · ${week.week_range.start_display} ~ ${week.week_range.end_display}` : ''}
        </Text>
        <Text style={styles.portionTitle}>
          {p.title_ko} {p.title_he ? <Text style={styles.he}>({p.title_he})</Text> : null} — {p.meaning}
        </Text>
        <Text style={styles.sub}>토라: {p.torah_range}</Text>
        {(week.daily_readings || []).map((d) => (
          <Text key={d.day} style={styles.daily}><Text style={styles.bold}>{d.day_name}</Text>: {d.verse_range}</Text>
        ))}
      </View>

      {events.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.h2}>다가오는 일정</Text>
          {events.map((e, i) => (
            <Text key={i} style={styles.eventItem}>
              <Text style={{ color: colors.primaryDark }}>{e.date_korean || e.date_english || e.date}</Text> — {e.title}
              {e.days_until != null ? <Text style={{ color: colors.textMuted }}> ({e.days_until}일 후)</Text> : null}
            </Text>
          ))}
        </View>
      )}

      {feasts.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.h2}>절기 (Feasts)</Text>
          {feasts.map((f) => (
            <Text key={f.id} style={styles.listItem}>
              <Text style={styles.refStrong}>{f.feast_name_ko}</Text>  <Text style={styles.sub}>{f.torah_range}</Text>
            </Text>
          ))}
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.h2}>전체 54주</Text>
        {all.map((pp) => (
          <Text key={pp.id} style={styles.listItem}>
            <Text style={styles.refStrong}>{pp.id}. {pp.title_ko} {pp.title_he ? <Text style={styles.he}>({pp.title_he})</Text> : null}</Text>
            {'  '}<Text style={styles.sub}>{pp.meaning} · {pp.torah_range}</Text>
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  scroll: { padding: 16 },
  error: { color: colors.danger },
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 16, marginBottom: 12 },
  cardLabel: { fontSize: 13, color: colors.textSub },
  portionTitle: { fontSize: 19, fontWeight: '600', marginVertical: 4, color: colors.textStrong },
  he: { color: colors.textSub, writingDirection: 'rtl' },
  sub: { color: colors.textSub },
  bold: { fontWeight: '700' },
  daily: { marginTop: 4, color: colors.text },
  section: { marginVertical: 8 },
  h2: { fontSize: 17, fontWeight: '600', marginBottom: 8, color: colors.textStrong },
  eventItem: { paddingVertical: 3, color: colors.text },
  listItem: { paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.borderLight, color: colors.text },
  refStrong: { color: colors.primaryDark, fontWeight: '600' },
});
