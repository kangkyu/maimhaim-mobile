// Tokenize a verse string into word tokens, splitting ON the Strong tag (like the legacy
// bible-panel-renderer-text.js). Each tag attaches to the text segment immediately before it,
// which handles both space-separated words (Hebrew: "בְּרֵאשִׁית<WH7225> בָּרָא<WH1254>") and
// glued words with internal tags (Korean: "천<WH8064>지를<WH776>"). Untagged text → plain tokens.
//
// Returns: [{ text: '천', strong: 'H8064' }, { text: '지를', strong: 'H776' }, { text: '.', strong: null }]
const SPLIT_RE = /(<W[HG]\d+[A-Za-z]?>)/g;
const TAG_RE = /^<W([HG]\d+[A-Za-z]?)>$/;

export function tokenizeVerse(text) {
  if (!text) return [];
  const tokens = [];
  let pending = '';
  for (const part of String(text).split(SPLIT_RE)) {
    if (part === '') continue;
    const m = part.match(TAG_RE);
    if (m) {
      // this tag belongs to the preceding text segment → a clickable word
      tokens.push({ text: pending, strong: m[1] });
      pending = '';
    } else {
      if (pending) tokens.push({ text: pending, strong: null }); // untagged leftover
      pending = part;
    }
  }
  if (pending) tokens.push({ text: pending, strong: null });
  return tokens;
}
