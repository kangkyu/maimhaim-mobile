@AGENTS.md

# CLAUDE.md

마임하임 (MaimHaim) **mobile** — a React Native (Expo SDK 56) client for the MaimHaim Bible-study
backend. It is a standalone repo that consumes the same Flask JSON API as the web frontend
(`../MaimHaim_Bible2/web`) and mirrors its feature set. See `README.md` for the feature map and
dev quickstart.

## Architecture

- **Pure API client, no shared build with the backend.** Depends only on the backend's public
  `/api/*` JSON contract. `lib/api.js` mirrors `web/lib/api.js` but stores the Bearer JWT in
  `AsyncStorage` (no `localStorage` in RN) with an in-memory cache hydrated once at startup via
  `loadToken()` — so `authHeaders()` stays synchronous.
- **Auth** is app-wide via `lib/auth.js` (`AuthProvider`/`useAuth`): hydrate token + `/user/me`
  once, screens gate on `me`. Admin login uses `/dev-login` (`realm='admin'` JWT), same as web.
- **Ported verbatim from `web/lib`** (framework-agnostic, keep in sync): `books.js`,
  `versions.js`, `analysis.js`, `verses.js`. When the API or version metadata changes in `web/`,
  update these too.
- **Audio**: `lib/useAudioBible.js` uses **expo-audio** (`createAudioPlayer`), NOT expo-av
  (removed/deprecated in SDK 56). One reusable player, `replace()` per verse, `didJustFinish`
  drives auto-advance; existence resolved via `/api/audio/check`.
- **Navigation**: React Navigation bottom tabs (Read / Search / Torah / More / Account); "More"
  is a native-stack (Calendar, Sources, Notes, Bookmarks). Cross-tab deep links (Search/Bookmarks
  → Read at a verse) use `navigation.navigate('Read', { book, chapter, verse })`.
- **UI**: plain RN + `StyleSheet`, no component library. `components/Select.js` replaces the web
  `<select>` (modal list). `LexiconModal`/`AnalysisModal` are the web side-panels as bottom sheets.

## Conventions

- **No `.env` / dotenv.** The API base is `EXPO_PUBLIC_API_BASE` (default
  `http://localhost:8000/api`), passed inline or exported when starting Expo — matching the
  backend repo's convention. On a physical device, use the machine's LAN IP, not `localhost`.
- Plain JavaScript (matches `web/`), not TypeScript.
- `/ios` and `/android` are gitignored (managed/prebuild-on-demand); don't commit native folders.

## Gotchas

- RN's `URLSearchParams` polyfill is incomplete — build query strings by hand (see
  `SearchScreen.js`).
- Validate changes with `npx expo export --platform ios --output-dir /tmp/x` — it runs Metro and
  catches missing imports / syntax errors without a simulator.
