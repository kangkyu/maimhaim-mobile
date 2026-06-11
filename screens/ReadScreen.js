import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { apiGet, stripStrongTags } from '../lib/api';
import { tokenizeVerse } from '../lib/verses';
import { BOOKS, chapterCount } from '../lib/books';
import { VERSIONS, DEFAULT_VERSIONS, availableVersions } from '../lib/versions';
import { loadView, saveView, DEFAULT_VIEW, FONT_MIN, FONT_MAX, FONT_STEP, LINE_OPTIONS, clampFont, BASE_FONT_PX } from '../lib/view-settings';
import { useAudioBible } from '../lib/useAudioBible';
import { colors } from '../lib/theme';
import Select from '../components/Select';
import LexiconModal from '../components/LexiconModal';
import AnalysisModal from '../components/AnalysisModal';

// Bible reading: book/chapter nav, multi-version display, tap-word → lexicon/morph, whole-verse
// analysis, audio Bible (Hebrew WLC), verse multi-select → copy, and a persisted view-settings
// sheet (font size, line spacing, version visibility). RN port of web/app/read/page.js.
export default function ReadScreen({ route }) {
  const [book, setBook] = useState('Genesis');
  const [chapter, setChapter] = useState(1);
  const maxCh = chapterCount(book);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);      // { verse, strong, version }
  const [analyzeVerse, setAnalyzeVerse] = useState(null);
  const [headings, setHeadings] = useState(null);
  const [view, setView] = useState(DEFAULT_VIEW);
  const [showSettings, setShowSettings] = useState(false);
  const [highlightVerse, setHighlightVerse] = useState(null);
  const [picked, setPicked] = useState(() => new Set());
  const [copied, setCopied] = useState(false);

  const audioVerseNums = (() => {
    if (!data) return [];
    const ref = availableVersions(data)[0]?.key;
    return ref ? Object.keys(data[ref]).sort((a, b) => Number(a) - Number(b)) : [];
  })();
  const audio = useAudioBible({ book, chapter, verseNums: audioVerseNums });

  // Deep-link from Search (route.params: { book, chapter, verse }).
  useEffect(() => {
    const p = route?.params;
    if (!p) return;
    if (p.book && BOOKS.some((x) => x.name === p.book)) setBook(p.book);
    if (Number.isFinite(Number(p.chapter)) && Number(p.chapter) > 0) setChapter(Number(p.chapter));
    if (Number.isFinite(Number(p.verse)) && Number(p.verse) > 0) setHighlightVerse(Number(p.verse));
  }, [route?.params]);

  useEffect(() => { loadView().then(setView); }, []);

  useEffect(() => {
    let alive = true;
    setData(null); setError(null); setSelected(null); setPicked(new Set()); setCopied(false);
    apiGet(`/get_chapter_data/${encodeURIComponent(book)}/${chapter}`)
      .then((d) => { if (alive) setData(d); })
      .catch((e) => { if (alive) setError(String(e)); });
    return () => { alive = false; };
  }, [book, chapter]);

  useEffect(() => {
    let alive = true;
    apiGet('/section-headings').then((h) => { if (alive) setHeadings(h); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  function updateView(patch) {
    setView((prev) => { const next = { ...prev, ...patch }; saveView(next); return next; });
  }

  if (error) return <View style={styles.center}><Text style={styles.error}>Error: {error}</Text></View>;
  if (!data) return <View style={styles.center}><ActivityIndicator /></View>;

  const avail = availableVersions(data);
  const availKeys = new Set(avail.map((v) => v.key));
  const shown = view.versions || DEFAULT_VERSIONS;
  const shownVersions = VERSIONS.filter((v) => shown.includes(v.key) && availKeys.has(v.key));
  const refKey = avail[0]?.key;
  const verseNums = refKey ? Object.keys(data[refKey]).sort((a, b) => Number(a) - Number(b)) : [];

  const headingsByVerse = {};
  ((headings?.[book]?.[String(chapter)]) || []).forEach((h) => {
    (headingsByVerse[h.v] ||= []).push(h);
  });

  function toggleVersion(key) {
    const base = view.versions || DEFAULT_VERSIONS;
    const next = base.includes(key) ? base.filter((k) => k !== key) : [...base, key];
    updateView({ versions: next });
  }
  const setFont = (delta) => updateView({ fontScale: clampFont(view.fontScale + delta) });

  function togglePick(n) {
    const num = Number(n);
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num); else next.add(num);
      return next;
    });
    setCopied(false);
  }
  const clearPicked = () => { setPicked(new Set()); setCopied(false); };

  async function copySelected() {
    const nums = [...picked].sort((a, b) => a - b);
    const text = nums.map((n) => {
      const lines = shownVersions.map((v) => data[v.key][n]).filter(Boolean).map(stripStrongTags);
      return [`${book} ${chapter}:${n}`, ...lines].join('\n');
    }).join('\n\n');
    try { await Clipboard.setStringAsync(text); } catch { /* clipboard unavailable */ }
    setCopied(true);
  }

  const fontSize = BASE_FONT_PX * view.fontScale;

  return (
    <View style={styles.flex}>
      {/* Nav bar */}
      <View style={styles.navbar}>
        <Select style={styles.bookSelect} title="책" value={book}
                onChange={(v) => { setBook(v); setChapter(1); setHighlightVerse(null); }}
                options={BOOKS.map((b) => ({ value: b.name, label: b.name }))} />
        <Select style={styles.smallSelect} title="장" value={chapter}
                onChange={(v) => { setChapter(v); setHighlightVerse(null); }}
                options={Array.from({ length: maxCh }, (_, i) => ({ value: i + 1, label: String(i + 1) }))} />
        <Pressable style={styles.navBtn} disabled={chapter <= 1}
                   onPress={() => { setChapter((c) => Math.max(1, c - 1)); setHighlightVerse(null); }}>
          <Text style={[styles.navBtnText, chapter <= 1 && styles.disabled]}>‹</Text>
        </Pressable>
        <Pressable style={styles.navBtn} disabled={chapter >= maxCh}
                   onPress={() => { setChapter((c) => Math.min(maxCh, c + 1)); setHighlightVerse(null); }}>
          <Text style={[styles.navBtnText, chapter >= maxCh && styles.disabled]}>›</Text>
        </Pressable>
        <Pressable style={styles.navBtn} disabled={verseNums.length === 0}
                   onPress={() => (audio.playingVerse != null ? audio.stop() : audio.playFrom(Number(verseNums[0])))}>
          <Text style={styles.navBtnText}>{audio.playingVerse != null ? '■' : '▶'}</Text>
        </Pressable>
        <Pressable style={styles.navBtn} onPress={() => setShowSettings((v) => !v)}>
          <Text style={styles.navBtnText}>⚙</Text>
        </Pressable>
      </View>

      {showSettings && (
        <View style={styles.settings}>
          <View style={styles.settingsRow}>
            <Text style={styles.settingsLabel}>글자 크기</Text>
            <Pressable style={styles.stepBtn} disabled={view.fontScale <= FONT_MIN} onPress={() => setFont(-FONT_STEP)}>
              <Text style={styles.stepBtnText}>A−</Text>
            </Pressable>
            <Text style={styles.fontVal}>{Math.round(view.fontScale * 100)}%</Text>
            <Pressable style={styles.stepBtn} disabled={view.fontScale >= FONT_MAX} onPress={() => setFont(+FONT_STEP)}>
              <Text style={styles.stepBtnText}>A+</Text>
            </Pressable>
          </View>
          <View style={styles.settingsRow}>
            <Text style={styles.settingsLabel}>줄 간격</Text>
            <Select value={view.lineHeight} onChange={(v) => updateView({ lineHeight: v })}
                    options={LINE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))} />
          </View>
          <Text style={[styles.settingsLabel, { marginTop: 6 }]}>번역본 표시</Text>
          <View style={styles.versionToggles}>
            {avail.map((v) => (
              <Pressable key={v.key} style={styles.versionToggle} onPress={() => toggleVersion(v.key)}>
                <Switch value={shown.includes(v.key)} onValueChange={() => toggleVersion(v.key)} />
                <Text style={styles.versionToggleLabel}>{v.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.chapterTitle}>{book} {chapter}</Text>
        {verseNums.map((n) => {
          const num = Number(n);
          const isPlaying = audio.playingVerse === num;
          const isHighlight = num === highlightVerse;
          const isPicked = picked.has(num);
          const rowBg = isPlaying || isPicked ? colors.selected : isHighlight ? colors.highlight : undefined;
          return (
            <View key={n}>
              {(headingsByVerse[n] || []).map((h, hi) => (
                <Text key={`h${hi}`} style={styles.heading}>{h.t}</Text>
              ))}
              <View style={[styles.verse, { lineHeight: fontSize * view.lineHeight }, rowBg && { backgroundColor: rowBg, borderRadius: 6 }]}>
                <View style={styles.verseTools}>
                  <Pressable hitSlop={6} onPress={() => togglePick(n)}>
                    <Text style={styles.checkbox}>{isPicked ? '☑' : '☐'}</Text>
                  </Pressable>
                  <Text style={styles.verseNum}>{n}</Text>
                  <Pressable hitSlop={6} onPress={() => (isPlaying && audio.isPlaying ? audio.toggle() : audio.playFrom(num))}>
                    <Text style={styles.toolBtn}>{isPlaying && audio.isPlaying ? '⏸' : '▶'}</Text>
                  </Pressable>
                  <Pressable hitSlop={6} onPress={() => { setAnalyzeVerse(num); setSelected(null); }}>
                    <Text style={styles.toolBtn}>분석</Text>
                  </Pressable>
                </View>
                {shownVersions.map((v) => {
                  const text = data[v.key][n];
                  if (!text) return null;
                  return (
                    <Text key={v.key} style={[styles.verseLine, { fontSize }, v.dir === 'rtl' && styles.rtl]}>
                      {v.morphVersion
                        ? tokenizeVerse(text).map((tok, i) =>
                            tok.strong ? (
                              <Text key={i} style={styles.strongWord}
                                    onPress={() => { setSelected({ verse: num, strong: tok.strong, version: v.morphVersion }); setAnalyzeVerse(null); }}>
                                {tok.text}
                              </Text>
                            ) : (
                              <Text key={i}>{tok.text}</Text>
                            ),
                          )
                        : stripStrongTags(text)}
                    </Text>
                  );
                })}
              </View>
            </View>
          );
        })}
        <View style={{ height: picked.size > 0 || audio.playingVerse != null ? 120 : 24 }} />
      </ScrollView>

      {/* Audio player bar */}
      {audio.playingVerse != null && (
        <View style={[styles.bar, { bottom: picked.size > 0 ? 56 : 0 }]}>
          <Text style={styles.barTitle}>🔊 {book} {chapter}:{audio.playingVerse}</Text>
          <Pressable hitSlop={8} onPress={audio.playPrev}><Text style={styles.barBtn}>⏮</Text></Pressable>
          <Pressable hitSlop={8} onPress={audio.toggle}><Text style={styles.barBtn}>{audio.isPlaying ? '⏸' : '▶'}</Text></Pressable>
          <Pressable hitSlop={8} onPress={audio.playNext}><Text style={styles.barBtn}>⏭</Text></Pressable>
          <Pressable hitSlop={8} onPress={audio.stop}><Text style={styles.barBtn}>■</Text></Pressable>
          <Select style={styles.rateSelect} value={audio.rate} onChange={(r) => audio.setRate(r)}
                  options={[0.5, 0.75, 1, 1.25, 1.5].map((r) => ({ value: r, label: `${r}×` }))} />
        </View>
      )}

      {/* Verse action bar */}
      {picked.size > 0 && (
        <View style={styles.actionBar}>
          <Text style={styles.pickedCount}>{picked.size}절 선택</Text>
          <View style={{ flex: 1 }} />
          {copied && <Text style={styles.copied}>복사됨</Text>}
          <Pressable style={styles.primaryBtn} onPress={copySelected}><Text style={styles.primaryBtnText}>복사</Text></Pressable>
          <Pressable style={styles.ghostBtn} onPress={clearPicked}><Text>해제</Text></Pressable>
        </View>
      )}

      {selected && (
        <LexiconModal book={book} chapter={chapter} verse={selected.verse} strong={selected.strong}
                      version={selected.version} onClose={() => setSelected(null)} />
      )}
      <AnalysisModal book={book} chapter={chapter} verse={analyzeVerse} onClose={() => setAnalyzeVerse(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  scroll: { padding: 16 },
  error: { color: colors.danger },
  navbar: {
    flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8,
    borderBottomWidth: 1, borderBottomColor: colors.borderLight,
  },
  bookSelect: { flex: 1 },
  smallSelect: { width: 78 },
  navBtn: { paddingHorizontal: 8, paddingVertical: 8 },
  navBtnText: { fontSize: 18, color: colors.primary },
  disabled: { color: colors.border },
  settings: { borderBottomWidth: 1, borderBottomColor: colors.borderLight, padding: 12, gap: 10 },
  settingsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  settingsLabel: { width: 72, color: colors.textSub },
  stepBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  stepBtnText: { fontSize: 14 },
  fontVal: { width: 48, textAlign: 'center' },
  versionToggles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  versionToggle: { flexDirection: 'row', alignItems: 'center', gap: 4, width: '46%' },
  versionToggleLabel: { fontSize: 13, color: colors.text },
  chapterTitle: { fontSize: 22, fontWeight: '700', marginBottom: 8, color: colors.textStrong },
  heading: { fontWeight: '600', color: colors.primaryDark, marginTop: 16, marginBottom: 2 },
  verse: { marginVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.borderLight, paddingBottom: 8, paddingHorizontal: 4 },
  verseTools: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 2 },
  checkbox: { fontSize: 16, color: colors.textMuted },
  verseNum: { color: colors.textMuted, fontWeight: '600' },
  toolBtn: { fontSize: 12, color: colors.primary, paddingHorizontal: 4 },
  verseLine: { marginTop: 4, color: colors.text },
  rtl: { writingDirection: 'rtl', textAlign: 'right' },
  strongWord: { color: colors.text, textDecorationLine: 'underline', textDecorationStyle: 'dotted' },
  bar: {
    position: 'absolute', left: 0, right: 0, flexDirection: 'row', alignItems: 'center', gap: 12,
    paddingHorizontal: 16, paddingVertical: 10, backgroundColor: colors.card,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  barTitle: { fontWeight: '600' },
  barBtn: { fontSize: 18, color: colors.primary },
  rateSelect: { marginLeft: 'auto', width: 70 },
  actionBar: {
    position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 16, paddingVertical: 8, backgroundColor: colors.card,
    borderTopWidth: 1, borderTopColor: colors.border,
  },
  pickedCount: { fontWeight: '600' },
  copied: { color: colors.success },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  primaryBtnText: { color: '#fff', fontWeight: '600' },
  ghostBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
});
