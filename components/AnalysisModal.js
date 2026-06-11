import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { apiGet } from '../lib/api';
import { parseVerseAnalysis } from '../lib/analysis';
import { colors } from '../lib/theme';

// Whole-verse word-by-word analysis (RN port of web's VerseAnalysisPanel). Parses the legacy
// `btext` blob into structured words (surface / translit / meaning / grammar).
export default function AnalysisModal({ book, chapter, verse, onClose }) {
  const [words, setWords] = useState(null);
  const [err, setErr] = useState(null);
  const open = verse != null;

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setWords(null); setErr(null);
    apiGet(`/analysis/${encodeURIComponent(book)}/${chapter}/${verse}`)
      .then((d) => { if (alive) { const item = Array.isArray(d) ? d[0] : d; setWords(parseVerseAnalysis(item?.btext)); } })
      .catch((e) => { if (alive) setErr(String(e)); });
    return () => { alive = false; };
  }, [open, book, chapter, verse]);

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.title}>{book} {chapter}:{verse} 분석</Text>
            <Pressable onPress={onClose} hitSlop={10}><Text style={styles.close}>✕</Text></Pressable>
          </View>
          {err && <Text style={styles.error}>Error: {err}</Text>}
          {!err && !words && <Text style={styles.loading}>Loading…</Text>}
          {words && (
            <ScrollView>
              {words.map((w, i) => (
                <View key={i} style={styles.word}>
                  <Text>
                    <Text style={styles.he}>{w.surface}</Text>
                    <Text style={styles.translit}>  {w.translit}</Text>
                  </Text>
                  <Text>
                    <Text style={styles.meaning}>{w.meaning}</Text>
                    <Text style={styles.grammar}>  {w.grammar}</Text>
                  </Text>
                </View>
              ))}
            </ScrollView>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 18, maxHeight: '75%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  title: { fontWeight: '700', fontSize: 16, color: colors.textStrong },
  close: { fontSize: 18, color: colors.textMuted },
  word: { borderBottomWidth: 1, borderBottomColor: colors.borderLight, paddingVertical: 8 },
  he: { fontSize: 20, color: colors.textStrong, writingDirection: 'rtl' },
  translit: { color: colors.textSub },
  meaning: { fontWeight: '700', color: colors.text },
  grammar: { color: colors.textSub, fontSize: 13 },
  error: { color: colors.danger },
  loading: { color: colors.textMuted },
});
