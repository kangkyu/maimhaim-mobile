import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { apiGet, stripStrongTags } from '../lib/api';
import { BOOKS } from '../lib/books';
import { colors } from '../lib/theme';
import Select from '../components/Select';

const MAX_RENDER = 200; // cap rendered rows; full count shown separately

// Backend searches one language per query (lang param); 'unified' searches across.
const LANGS = [
  ['kor', '한국어'], ['eng', 'English'], ['heb', '히브리어'], ['grk', '헬라어'],
  ['translit_grk', '헬라어 음역'], ['unified', '통합'],
];

// op_range proximity (only applies to AND/OR queries). '0' = same verse, 'chapter' = same chapter.
const PROXIMITY = [
  ['0', '같은 절'], ['chapter', '같은 장'],
  ...Array.from({ length: 10 }, (_, i) => [String(i + 1), `±${i + 1}절`]),
];

// Verse search across languages with optional book/chapter/verse-range + proximity filters.
// RN port of web/app/search/page.js. Tapping a result jumps to the Read tab at that verse.
export default function SearchScreen({ navigation }) {
  const [q, setQ] = useState('');
  const [lang, setLang] = useState('kor');
  const [scope, setScope] = useState('');
  const [chapter, setChapter] = useState('');
  const [vStart, setVStart] = useState('');
  const [vEnd, setVEnd] = useState('');
  const [opRange, setOpRange] = useState('0');
  const [res, setRes] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState(null);

  async function doSearch() {
    const query = q.trim();
    if (!query) return;
    setLoading(true); setErr(null); setRes(null);
    try {
      // Build the query string by hand — RN's URLSearchParams polyfill is incomplete.
      const parts = [`q=${encodeURIComponent(query)}`, `lang=${encodeURIComponent(lang)}`];
      if (scope) parts.push(`books=${encodeURIComponent(JSON.stringify([scope]))}`);
      if (chapter) parts.push(`chapter=${encodeURIComponent(chapter)}`);
      if (vStart) parts.push(`verse_start=${encodeURIComponent(vStart)}`);
      if (vEnd) parts.push(`verse_end=${encodeURIComponent(vEnd)}`);
      if (opRange !== '0') parts.push(`op_range=${encodeURIComponent(opRange)}`);
      setRes(await apiGet(`/search?${parts.join('&')}`));
    } catch (ex) {
      setErr(String(ex));
    } finally {
      setLoading(false);
    }
  }

  const results = res?.results || [];
  const total = res ? (res.count ?? res.total ?? results.length) : 0;

  return (
    <View style={styles.flex}>
      <View style={styles.form}>
        <View style={styles.row}>
          <Select style={{ width: 110 }} title="언어" value={lang} onChange={setLang}
                  options={LANGS.map(([v, l]) => ({ value: v, label: l }))} />
          <Select style={{ flex: 1 }} title="책" value={scope} onChange={setScope}
                  options={[{ value: '', label: '전체 (모든 책)' }, ...BOOKS.map((b) => ({ value: b.name, label: b.name }))]} />
        </View>
        <View style={styles.row}>
          <TextInput style={styles.search} value={q} onChangeText={setQ} placeholder="단어 검색… (AND / OR)"
                     returnKeyType="search" onSubmitEditing={doSearch} />
          <Pressable style={styles.searchBtn} onPress={doSearch}><Text style={styles.searchBtnText}>검색</Text></Pressable>
        </View>
        <View style={styles.row}>
          <TextInput style={styles.num} value={chapter} onChangeText={setChapter} placeholder="장" keyboardType="number-pad" />
          <TextInput style={styles.num} value={vStart} onChangeText={setVStart} placeholder="절 시작" keyboardType="number-pad" />
          <TextInput style={styles.num} value={vEnd} onChangeText={setVEnd} placeholder="절 끝" keyboardType="number-pad" />
          <Select style={{ flex: 1 }} title="근접" value={opRange} onChange={setOpRange}
                  options={PROXIMITY.map(([v, l]) => ({ value: v, label: l }))} />
        </View>
      </View>

      {loading && <ActivityIndicator style={{ marginTop: 16 }} />}
      {err && <Text style={styles.error}>Error: {err}</Text>}

      {res && (
        <ScrollView contentContainerStyle={styles.results}>
          <Text style={styles.count}>{total} results</Text>
          {results.slice(0, MAX_RENDER).map((r, i) => (
            <Pressable key={i} style={styles.result}
                       onPress={() => navigation.navigate('Read', { book: r.book, chapter: r.chapter, verse: r.verse })}>
              <Text style={styles.ref}>{r.book} {r.chapter}:{r.verse}</Text>
              <Text style={styles.resultText}>{stripStrongTags(r.text)}</Text>
            </Pressable>
          ))}
          {results.length > MAX_RENDER && (
            <Text style={styles.more}>… showing first {MAX_RENDER} of {total}</Text>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  form: { padding: 12, gap: 8, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  search: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 9, fontSize: 15 },
  searchBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10 },
  searchBtnText: { color: '#fff', fontWeight: '600' },
  num: { width: 64, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 7 },
  error: { color: colors.danger, padding: 16 },
  results: { padding: 16 },
  count: { color: colors.textMuted, marginBottom: 8 },
  result: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  ref: { color: colors.primaryDark, fontWeight: '600' },
  resultText: { color: colors.text, marginTop: 2, lineHeight: 22 },
  more: { color: colors.textMuted, marginTop: 8 },
});
