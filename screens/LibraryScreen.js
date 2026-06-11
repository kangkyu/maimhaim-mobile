import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../lib/theme';

// "More" tab landing — links to the secondary screens that don't get their own bottom tab
// (Calendar, Sources) plus the auth-gated Notes / Bookmarks.
const ITEMS = [
  { route: 'Calendar', emoji: '📅', label: '유대력 / Calendar', desc: '절기·월삭 (Hebcal)' },
  { route: 'Sources', emoji: '📜', label: '고대 문헌 / Sources', desc: '성경 외 고대 히브리 문헌' },
  { route: 'Notes', emoji: '📝', label: '노트 / Notes', desc: '절 단위 메모 (로그인)' },
  { route: 'Bookmarks', emoji: '🔖', label: '북마크 / Bookmarks', desc: '절 북마크 (로그인)' },
];

export default function LibraryScreen({ navigation }) {
  return (
    <ScrollView contentContainerStyle={styles.scroll}>
      {ITEMS.map((it) => (
        <Pressable key={it.route} style={styles.item} onPress={() => navigation.navigate(it.route)}>
          <Text style={styles.emoji}>{it.emoji}</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>{it.label}</Text>
            <Text style={styles.desc}>{it.desc}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16 },
  item: {
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 16, marginBottom: 12,
  },
  emoji: { fontSize: 24 },
  label: { fontSize: 16, fontWeight: '600', color: colors.textStrong },
  desc: { color: colors.textSub, marginTop: 2, fontSize: 13 },
  chevron: { fontSize: 24, color: colors.textMuted },
});
