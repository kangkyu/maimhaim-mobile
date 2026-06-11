import { useCallback, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { apiGet, apiPost, apiDelete, stripStrongTags } from '../lib/api';
import { useAuth } from '../lib/auth';
import { BOOKS } from '../lib/books';
import { colors } from '../lib/theme';
import Select from '../components/Select';
import LoginRequired from '../components/LoginRequired';

// Bookmarks (auth-gated, member+): list / create / delete verse bookmarks.
// RN port of web/app/bookmarks/page.js.
export default function BookmarksScreen({ navigation }) {
  const { me } = useAuth();
  const [items, setItems] = useState([]);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const [book, setBook] = useState('Genesis');
  const [chapter, setChapter] = useState('1');
  const [verse, setVerse] = useState('1');
  const [label, setLabel] = useState('');

  const load = useCallback(async () => {
    try { const d = await apiGet('/bookmarks'); setItems(d.bookmarks || []); }
    catch (e) { setErr(String(e)); }
  }, []);

  useFocusEffect(useCallback(() => { if (me) load(); }, [me, load]));

  async function create() {
    setBusy(true); setErr(null);
    const r = await apiPost('/bookmarks', { book, chapter: Number(chapter), verse: Number(verse), label: label.trim() });
    setBusy(false);
    if (r.ok && (r.data?.success || r.data?.id)) { setLabel(''); load(); }
    else setErr(r.data?.error || `생성 실패 (${r.status})`);
  }

  async function remove(id) {
    setErr(null);
    const r = await apiDelete(`/bookmarks/${id}`);
    if (r.ok) load(); else setErr(r.data?.error || `삭제 실패 (${r.status})`);
  }

  if (!me) return <LoginRequired navigation={navigation} title="북마크 / Bookmarks" />;

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.form}>
        <View style={styles.row}>
          <Select style={{ flex: 1 }} title="책" value={book} onChange={setBook}
                  options={BOOKS.map((b) => ({ value: b.name, label: b.name }))} />
          <TextInput style={styles.num} value={chapter} onChangeText={setChapter} keyboardType="number-pad" placeholder="장" />
          <TextInput style={styles.num} value={verse} onChangeText={setVerse} keyboardType="number-pad" placeholder="절" />
        </View>
        <TextInput style={styles.input} value={label} onChangeText={setLabel} placeholder="라벨 (선택)" />
        <Pressable style={styles.primaryBtn} disabled={busy} onPress={create}>
          <Text style={styles.primaryBtnText}>{busy ? '…' : '북마크 추가'}</Text>
        </Pressable>
      </View>

      {err && <Text style={styles.error}>{err}</Text>}

      {items.length === 0 ? (
        <Text style={styles.empty}>북마크가 없습니다.</Text>
      ) : items.map((b) => (
        <View key={b.id} style={[styles.item, { borderLeftColor: b.color || colors.primary }]}>
          <View style={styles.itemHead}>
            <Pressable onPress={() => navigation.navigate('Read', { book: b.book, chapter: b.chapter, verse: b.verse })}>
              <Text style={styles.ref}>{b.book} {b.chapter}:{b.verse}</Text>
            </Pressable>
            <Pressable onPress={() => remove(b.id)}><Text style={styles.delete}>삭제</Text></Pressable>
          </View>
          {b.label ? <Text style={styles.label}>{b.label}</Text> : null}
          {b.verse_text ? <Text style={styles.verseText}>{stripStrongTags(b.verse_text)}</Text> : null}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16 },
  form: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 14, gap: 8, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 9, fontSize: 15 },
  num: { width: 64, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 9 },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '600' },
  error: { color: colors.danger, marginBottom: 8 },
  empty: { color: colors.textMuted },
  item: { borderLeftWidth: 4, backgroundColor: colors.section, borderRadius: 6, padding: 12, marginBottom: 8 },
  itemHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  ref: { color: colors.primaryDark, fontWeight: '600' },
  delete: { color: colors.danger },
  label: { marginTop: 2, color: colors.text },
  verseText: { color: colors.textSub, marginTop: 4, fontSize: 14 },
});
