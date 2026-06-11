// API client for the MaimHaim backend JSON API (Railway), mirroring web/lib/api.js but using
// AsyncStorage instead of localStorage (React Native has no localStorage) and an in-memory token
// cache so the auth header can be attached synchronously after a one-time load at app start.
//
// Base is read from an Expo public env var (baked at build/start time):
//   EXPO_PUBLIC_API_BASE=https://<backend-origin>/api   (prod)
//   EXPO_PUBLIC_API_BASE=http://localhost:8000/api      (local dev — use your LAN IP on a device)
import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_BASE = (process.env.EXPO_PUBLIC_API_BASE || 'http://localhost:8000/api').replace(/\/+$/, '');

// Same conceptual key the web app uses; AsyncStorage is app-private so the namespace is our own.
const TOKEN_KEY = 'maimhaim_access_token';

let _token = null; // in-memory cache, hydrated by loadToken() at startup

// Call once at app start (before rendering authed UI) to hydrate the cached token.
export async function loadToken() {
  try { _token = await AsyncStorage.getItem(TOKEN_KEY); } catch { _token = null; }
  return _token;
}

export function getToken() {
  return _token;
}
export async function setToken(token) {
  _token = token || null;
  try {
    if (token) await AsyncStorage.setItem(TOKEN_KEY, token);
    else await AsyncStorage.removeItem(TOKEN_KEY);
  } catch { /* storage unavailable — in-memory token still works for this session */ }
}
export async function clearToken() {
  return setToken(null);
}

export function apiUrl(path) {
  return API_BASE + (path.startsWith('/') ? path : '/' + path);
}

function authHeaders(extra) {
  return { ...(extra || {}), ...(_token ? { Authorization: `Bearer ${_token}` } : {}) };
}

export async function apiGet(path) {
  const res = await fetch(apiUrl(path), { headers: authHeaders() });
  if (!res.ok) throw new Error(`API ${path} → ${res.status}`);
  return res.json();
}

// POST JSON; returns { ok, status, data } (does not throw on non-2xx — callers inspect).
export async function apiPost(path, body) {
  const res = await fetch(apiUrl(path), {
    method: 'POST',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body || {}),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function apiPut(path, body) {
  const res = await fetch(apiUrl(path), {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body || {}),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function apiDelete(path) {
  const res = await fetch(apiUrl(path), { method: 'DELETE', headers: authHeaders() });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

// Strip inline Strong-code markup (<WH7225> / <WG1722>) for plain display.
export function stripStrongTags(text) {
  return String(text || '').replace(/<W[HG]\d+>/g, '');
}
