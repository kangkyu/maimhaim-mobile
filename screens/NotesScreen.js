import { useCallback, useEffect, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { apiGet, apiPost, apiPut, apiDelete } from '../lib/api';
import { useAuth } from '../lib/auth';
import { BOOKS } from '../lib/books';
import { colors } from '../lib/theme';
import Select from '../components/Select';
import LoginRequired from '../components/LoginRequired';

// content stored as simple <p>…</p> (matches the web app); strip/rewrap for the plain-text editor.
const unwrap = (html) => String(html || '').replace(/<\/?p>/gi, '').trim();
const wrap = (text) => (text.trim() ? `<p>${text.trim()}</p>` : '<p></p>');

// Backend silently ignores content under 8 plain chars; surface it instead of dropping silently.
const MIN_CONTENT = 8;
const tooShortContent = (text) => { const t = text.trim(); return t.length > 0 && t.length < MIN_CONTENT; };
const SHORT_MSG = `내용은 ${MIN_CONTENT}자 이상이어야 저장됩니다 (짧은 내용은 무시됨).`;

// Notes (auth-gated, member+): list / create / edit / delete verse-linked notes.
// RN port of web/app/notes/page.js.
export default function NotesScreen({ navigation }) {
  const { me } = useAuth();
  const [notes, setNotes] = useState([]);
  const [err, setErr] = useState(null);
  const [busy, setBusy] = useState(false);

  const [book, setBook] = useState('Genesis');
  const [chapter, setChapter] = useState('1');
  const [verse, setVerse] = useState('1');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const [editing, setEditing] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  const loadNotes = useCallback(async () => {
    try { const d = await apiGet('/notes/my'); setNotes(d.notes || []); }
    catch (e) { setErr(String(e)); }
  }, []);

  useFocusEffect(useCallback(() => { if (me) loadNotes(); }, [me, loadNotes]));

  async function createNote() {
    if (tooShortContent(content)) { setErr(SHORT_MSG); return; }
    setBusy(true); setErr(null);
    const r = await apiPost('/notes', {
      book, chapter: Number(chapter), verse: Number(verse),
      title: title.trim(), content: wrap(content), note_type: 'private',
    });
    setBusy(false);
    if (r.ok && r.data?.id) { setTitle(''); setContent(''); loadNotes(); }
    else setErr(r.data?.error || r.data?.message || `생성 실패 (${r.status})`);
  }

  async function startEdit(id) {
    setErr(null);
    try {
      const d = await apiGet(`/notes/${id}`);
      setEditing(id); setEditTitle(d.title || ''); setEditContent(unwrap(d.content));
    } catch (e) { setErr(String(e)); }
  }

  async function saveEdit(id) {
    if (tooShortContent(editContent)) { setErr(SHORT_MSG); return; }
    setBusy(true); setErr(null);
    const r = await apiPut(`/notes/${id}`, { title: editTitle.trim(), content: wrap(editContent) });
    setBusy(false);
    if (r.ok) { setEditing(null); loadNotes(); }
    else setErr(r.data?.error || `수정 실패 (${r.status})`);
  }

  async function removeNote(id) {
    setErr(null);
    const r = await apiDelete(`/notes/${id}`);
    if (r.ok) { if (editing === id) setEditing(null); loadNotes(); }
    else setErr(r.data?.error || `삭제 실패 (${r.status})`);
  }

  if (!me) return <LoginRequired navigation={navigation} title="노트 / Notes" />;

  return (
    <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
      <View style={styles.form}>
        <View style={styles.row}>
          <Select style={{ flex: 1 }} title="책" value={book} onChange={setBook}
                  options={BOOKS.map((b) => ({ value: b.name, label: b.name }))} />
          <TextInput style={styles.num} value={chapter} onChangeText={setChapter} keyboardType="number-pad" placeholder="장" />
          <TextInput style={styles.num} value={verse} onChangeText={setVerse} keyboardType="number-pad" placeholder="절" />
        </View>
        <TextInput style={styles.input} value={title} onChangeText={setTitle} placeholder="제목" />
        <TextInput style={[styles.input, styles.textarea]} value={content} onChangeText={setContent} placeholder="내용" multiline />
        <Pressable style={styles.primaryBtn} disabled={busy} onPress={createNote}>
          <Text style={styles.primaryBtnText}>{busy ? '…' : '저장'}</Text>
        </Pressable>
      </View>

      {err && <Text style={styles.error}>{err}</Text>}

      {notes.length === 0 ? (
        <Text style={styles.empty}>노트가 없습니다.</Text>
      ) : notes.map((n) => (
        <View key={n.id} style={styles.item}>
          {editing === n.id ? (
            <View style={{ gap: 6 }}>
              <TextInput style={styles.input} value={editTitle} onChangeText={setEditTitle} />
              <TextInput style={[styles.input, styles.textarea]} value={editContent} onChangeText={setEditContent} multiline />
              <View style={styles.row}>
                <Pressable style={styles.primaryBtn} disabled={busy} onPress={() => saveEdit(n.id)}><Text style={styles.primaryBtnText}>저장</Text></Pressable>
                <Pressable style={styles.ghostBtn} onPress={() => setEditing(null)}><Text>취소</Text></Pressable>
              </View>
            </View>
          ) : (
            <>
              <View style={styles.itemHead}>
                <Text style={styles.itemTitle}>{n.title || '(제목 없음)'}</Text>
                <View style={styles.row}>
                  <Pressable onPress={() => startEdit(n.id)}><Text style={styles.link}>수정</Text></Pressable>
                  <Pressable onPress={() => removeNote(n.id)}><Text style={styles.delete}>삭제</Text></Pressable>
                </View>
              </View>
              <Text style={styles.ref}>{n.book} {n.chapter}:{n.verse}</Text>
              <Text style={styles.preview}>{n.content_preview}</Text>
            </>
          )}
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
  textarea: { minHeight: 70, textAlignVertical: 'top' },
  num: { width: 64, borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 9 },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 10, alignItems: 'center' },
  primaryBtnText: { color: '#fff', fontWeight: '600' },
  ghostBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10 },
  error: { color: colors.danger, marginBottom: 8 },
  empty: { color: colors.textMuted },
  item: { borderWidth: 1, borderColor: colors.borderLight, borderRadius: 8, padding: 12, marginBottom: 8 },
  itemHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 },
  itemTitle: { fontWeight: '700', color: colors.text, flexShrink: 1 },
  ref: { color: colors.primaryDark, fontSize: 13, marginTop: 2 },
  preview: { color: colors.textSub, marginTop: 4 },
  link: { color: colors.primary },
  delete: { color: colors.danger },
});
