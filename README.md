# 마임하임 (MaimHaim) — Mobile

A React Native (Expo) mobile client for the **MaimHaim** Hebrew/Greek original-language Bible
study app. It talks to the same Flask JSON API as the web frontend (`MaimHaim_Bible2/web`) and
mirrors its features.

<img width="544" height="1036" alt="Screenshot 2026-06-10 at 6 13 33 PM" src="https://github.com/user-attachments/assets/8eb036ae-aca1-4eaf-bdda-f96500634044" />

## Features

| Tab | Screen | Notes |
| --- | --- | --- |
| 읽기 (Read) | `screens/ReadScreen.js` | Book/chapter nav, multi-version display, tap a Strong-tagged original-language word → lexicon/morph sheet, whole-verse analysis sheet, **audio Bible** (Hebrew WLC, via `expo-audio`), multi-verse select → copy, persisted view settings (font size, line spacing, version visibility). |
| 검색 (Search) | `screens/SearchScreen.js` | Multi-language search (한/영/히/헬/음역/통합) with book, chapter, verse-range, and proximity filters. Tap a result → jumps to Read. |
| 토라 (Torah) | `screens/TorahScreen.js` | This week's portion + full 54-week cycle + feasts + upcoming events. |
| 더보기 (More) | `screens/LibraryScreen.js` | Menu → Calendar (Hebcal), Sources (ancient texts), Notes, Bookmarks. |
| 로그인/계정 (Account) | `screens/AccountScreen.js` | User login + admin login + 2-step email-code signup; profile + logout. |

Notes & Bookmarks are auth-gated CRUD (member+).

## Architecture

- **API client** — `lib/api.js`. Same endpoints as `web/lib/api.js`, but the JWT is stored in
  `AsyncStorage` (RN has no `localStorage`) with an in-memory cache hydrated once at startup
  (`loadToken()`), so the `Authorization: Bearer <jwt>` header can be attached synchronously.
- **Auth state** — `lib/auth.js` (`AuthProvider` / `useAuth`). Hydrates the token + `/user/me`
  once; screens gate on `me`.
- **Shared logic ported verbatim from `web/lib`** — `books.js`, `versions.js`, `analysis.js`,
  `verses.js` are framework-agnostic and copied as-is.
- **Audio** — `lib/useAudioBible.js`, a port of the web hook onto `expo-audio`'s `AudioPlayer`
  (one reusable player, source swapped per verse, `didJustFinish` drives auto-advance). Verse
  existence is resolved via `/api/audio/check`.
- **Navigation** — React Navigation bottom tabs; the "More" tab is a native-stack.
- **UI** — plain React Native + `StyleSheet`, no component library. `components/Select.js` is a
  modal-list dropdown (replaces the web `<select>`); `LexiconModal` / `AnalysisModal` are the
  web side-panels as bottom sheets.

## Setup

Requires Node 20+ and the Expo tooling (bundled via `npx`).

```bash
npm install
```

### Point it at a backend

The API base is read from `EXPO_PUBLIC_API_BASE` at start/build time (default
`http://localhost:8000/api`). No `.env` file is used — pass it inline or export it (matching the
backend repo's "no dotenv" convention):

```bash
# Local backend — on a physical device use your machine's LAN IP, not localhost:
EXPO_PUBLIC_API_BASE=http://192.168.1.20:8000/api npx expo start

# Against a deployed backend:
EXPO_PUBLIC_API_BASE=https://<backend-origin>/api npx expo start
```

Then press `i` (iOS simulator), `a` (Android emulator), or scan the QR with **Expo Go**.

> The backend must allow this client's origin via CORS. For local web/dev the backend already
> allows localhost; for Expo Go set `EXTRA_CORS_ORIGINS` on the backend if needed.

## Scripts

```bash
npm start            # expo start
npm run ios          # expo start --ios
npm run android      # expo start --android
npx expo export --platform ios --output-dir /tmp/x   # sanity-bundle (no device needed)
```

## Relationship to the backend repo

This is a **separate repo** from `MaimHaim_Bible2`. It depends only on the backend's public
`/api/*` JSON contract — no shared build, no shared data. Keep the ported `lib/*` files in sync
with `web/lib/*` when the API or display metadata changes.
