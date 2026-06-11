import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { apiGet } from '../lib/api';
import { colors } from '../lib/theme';

// Word lexicon/morph detail (RN port of web's LexiconPanel). Opened by tapping a Strong-tagged
// word in an original-language verse. The morph endpoint is looked up in the word's own version
// (wlc / aleppo / lxx / sbl) so Hebrew H-codes and Greek G-codes both resolve. Enrichments
// (transliteration / root / occurrences) degrade gracefully if missing.
export default function LexiconModal({ book, chapter, verse, strong, version = 'wlc', onClose }) {
  const [morph, setMorph] = useState(null);
  const [translit, setTranslit] = useState(null);
  const [root, setRoot] = useState(null);
  const [occ, setOcc] = useState(null);
  const [err, setErr] = useState(null);

  const open = strong != null;

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setMorph(null); setTranslit(null); setRoot(null); setOcc(null); setErr(null);
    const opt = (p) => p.catch(() => null);
    Promise.all([
      apiGet(`/analysis/${encodeURIComponent(book)}/${chapter}/${verse}/morph/${strong}?version=${version}`),
      opt(apiGet(`/transliteration/${strong}`)),
      opt(apiGet(`/morphology/root/${strong}`)),
      opt(apiGet(`/word-occurrences/${strong}`)),
    ])
      .then(([m, t, r, o]) => { if (alive) { setMorph(m && m.morph); setTranslit(t); setRoot(r); setOcc(o); } })
      .catch((e) => { if (alive) setErr(String(e)); });
    return () => { alive = false; };
  }, [open, book, chapter, verse, strong, version]);

  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.strong}>{strong}</Text>
            <Pressable onPress={onClose} hitSlop={10}><Text style={styles.close}>✕</Text></Pressable>
          </View>
          <ScrollView>
            {err && <Text style={styles.error}>Error: {err}</Text>}
            {!err && !morph && <Text style={styles.loading}>Loading…</Text>}
            {morph && (
              <View>
                <Text style={styles.surface}>{morph.surface}</Text>
                <Text style={styles.sub}>{morph.surfaceTranslit}</Text>
                <Text style={styles.meaning}>{morph.contextMeaning}</Text>
                <Text style={styles.grammar}>{morph.grammar}</Text>
              </View>
            )}
            {translit && (translit.english || translit.korean) ? (
              <Text style={styles.extra}>음역: {translit.english}{translit.korean ? ` · ${translit.korean}` : ''}</Text>
            ) : null}
            {root?.forms?.length > 0 ? (
              <Text style={styles.extra}>
                어근: {[...new Set(root.forms.map((f) => f.root).filter(Boolean))].join(', ')}
              </Text>
            ) : null}
            {occ && occ.total_count != null ? (
              <Text style={styles.extra}>
                출현 {occ.total_count}회{occ.category_counts ? ` (${Object.keys(occ.category_counts).join(', ')})` : ''}
              </Text>
            ) : null}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.card, borderTopLeftRadius: 16, borderTopRightRadius: 16, padding: 18, maxHeight: '70%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  strong: { fontWeight: '700', fontSize: 16, color: colors.textStrong },
  close: { fontSize: 18, color: colors.textMuted },
  surface: { fontSize: 26, color: colors.textStrong, writingDirection: 'rtl' },
  sub: { color: colors.textSub, marginTop: 2 },
  meaning: { fontWeight: '700', fontSize: 16, marginTop: 8, color: colors.text },
  grammar: { color: colors.textSub, fontSize: 14, marginTop: 2 },
  extra: { marginTop: 8, color: colors.textSub },
  error: { color: colors.danger },
  loading: { color: colors.textMuted },
});
