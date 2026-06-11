// Parse the legacy verse-analysis `btext` blob into structured words.
// Each word is 5 lines: "[surface]", translit, contextMeaning, grammar, "(lemma<WH7225>)".
const STRONG = /<W([HG]\d+[A-Za-z]?)>/;

export function parseVerseAnalysis(btext) {
  const lines = String(btext || '').split('\n').map((l) => l.trim()).filter(Boolean);
  const words = [];
  let cur = null;
  for (const line of lines) {
    const m = line.match(/^\[(.+)\]$/); // "[surface]" starts a new word
    if (m) {
      if (cur) words.push(cur);
      cur = { surface: m[1], rest: [] };
    } else if (cur) {
      cur.rest.push(line);
    }
  }
  if (cur) words.push(cur);

  return words.map((w) => {
    const [translit, meaning, grammar, lemmaLine] = w.rest;
    const codeMatch = (lemmaLine || '').match(STRONG);
    return {
      surface: w.surface,
      translit: translit || '',
      meaning: meaning || '',
      grammar: grammar || '',
      strong: codeMatch ? codeMatch[1] : null,
      lemma: (lemmaLine || '').replace(/[()]/g, '').replace(STRONG, '').trim(),
    };
  });
}
