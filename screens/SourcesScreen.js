import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { apiGet } from '../lib/api';
import { colors } from '../lib/theme';

// Ancient Hebrew sources catalog (read-only) — /api/ancient-sources.
// RN port of web/app/sources/page.js.
export default function SourcesScreen() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    let alive = true;
    apiGet('/ancient-sources')
      .then((d) => { if (alive) setData(d); })
      .catch((e) => { if (alive) setErr(String(e)); });
    return () => { alive = false; };
  }, []);

  if (err) return <View style={styles.center}><Text style={styles.error}>Error: {err}</Text></View>;
  if (!data) return <View style={styles.center}><ActivityIndicator /></View>;

  const sources = [...(data.sources || [])].sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0));

  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      <Text style={styles.intro}>성경 외 고대 히브리 문헌 목록</Text>
      {sources.map((s) => (
        <View key={s.code} style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.nameKo}>{s.name_ko}</Text>
            <Text style={styles.nameEn}>{s.name_en}</Text>
            {s.total_chapters != null ? <Text style={styles.chapters}>{s.total_chapters}장</Text> : null}
          </View>
          {s.full_name_ko ? <Text style={styles.fullName}>{s.full_name_ko}</Text> : null}
          {s.description ? <Text style={styles.desc}>{s.description}</Text> : null}
          {Array.isArray(s.sections) && s.sections.length > 0 && (
            <View style={styles.sections}>
              {s.sections.map((sec, i) => (
                <View key={i} style={styles.sectionChip}>
                  <Text style={styles.sectionText}>{sec.name_ko} <Text style={{ color: colors.textMuted }}>({sec.chapters})</Text></Text>
                </View>
              ))}
            </View>
          )}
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
  card: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 16, marginBottom: 12 },
  cardHead: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 },
  nameKo: { fontSize: 18, fontWeight: '600', color: colors.primary },
  nameEn: { color: colors.textSub },
  chapters: { marginLeft: 'auto', color: colors.textMuted, fontSize: 13 },
  fullName: { color: colors.textStrong, marginTop: 2 },
  desc: { color: colors.textSub, marginTop: 8 },
  sections: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  sectionChip: { backgroundColor: colors.section, borderWidth: 1, borderColor: colors.borderLight, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  sectionText: { fontSize: 13, color: colors.text },
});
