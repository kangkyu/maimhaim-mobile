// Display metadata for the translations in a get_chapter_data payload.
// Original-language versions carry a `morphVersion` (the backend morph-endpoint `version` param) →
// their tokenized words are clickable and the lexicon/morph panel looks them up in that version.
// Translations have no `morphVersion`, so they render as plain text.
export const VERSIONS = [
  { key: 'korean_verses',  id: 'ko',     label: '개역한글',      dir: 'ltr' },
  { key: 'nkrv_verses',    id: 'nkrv',   label: '개역개정',      dir: 'ltr' },
  { key: 'english_verses', id: 'kjv',    label: 'KJV',          dir: 'ltr' },
  { key: 'esv_verses',     id: 'esv',    label: 'ESV',          dir: 'ltr' },
  { key: 'bsb_verses',     id: 'bsb',    label: 'BSB',          dir: 'ltr' },
  { key: 'web_verses',     id: 'web',    label: 'WEB',          dir: 'ltr' },
  { key: 'hebrew_verses',  id: 'he',     label: 'WLC (히브리어)', dir: 'rtl', morphVersion: 'wlc' },
  { key: 'aleppo_verses',  id: 'aleppo', label: 'Aleppo',       dir: 'rtl', morphVersion: 'aleppo' },
  { key: 'lxx_verses',     id: 'lxx',    label: 'LXX (헬라어)',  dir: 'ltr', morphVersion: 'lxx' },
  { key: 'greek_verses',   id: 'greek',  label: 'Greek NT',     dir: 'ltr', morphVersion: 'sbl' },
];

// Default visible versions (matches the prior KO + HE view).
export const DEFAULT_VERSIONS = ['korean_verses', 'hebrew_verses'];

// Versions that actually have verses in this chapter payload.
export function availableVersions(data) {
  return VERSIONS.filter((v) => data[v.key] && Object.keys(data[v.key]).length > 0);
}
