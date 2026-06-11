import { useCallback, useEffect, useRef, useState } from 'react';
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { apiGet } from './api';

// Audio Bible playback (RN port of web/lib/useAudioBible.js, on expo-audio). Pre-recorded Hebrew
// (WLC) .opus per verse, streamed from R2 via /api/audio/check (returns the resolved URL).
// Continuous chapter playback: auto-advances verse→verse, skips verses with no audio (the API
// returns no url), and stops at chapter end.
//
// One reusable AudioPlayer whose source is swapped per verse via replace(); didJustFinish drives
// the auto-advance. (expo-av's <audio>-style element + onended is gone in SDK 56.)
//
// Usage: const audio = useAudioBible({ book, chapter, verseNums });  // verseNums = string[] in order
//   audio.playFrom(n) · audio.toggle() · audio.stop() · audio.playingVerse · audio.isPlaying · audio.rate/setRate
export function useAudioBible({ book, chapter, verseNums }) {
  const [playingVerse, setPlayingVerse] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [rate, setRate] = useState(1);

  const playerRef = useRef(null);
  const subRef = useRef(null);
  const stopFlag = useRef(false);
  const curIdxRef = useRef(-1);     // index currently playing (for didJustFinish → advance)
  const handledFinishRef = useRef(-1); // last index whose finish we already acted on (de-dupe)
  const playIdxRef = useRef(async () => {});

  // latest book/chapter/verse-list/rate for the async play loop (avoids stale closures)
  const ctx = useRef({ book, chapter, verseNums, rate });
  ctx.current = { book, chapter, verseNums, rate };

  // Create the single player + status listener once.
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
    const player = createAudioPlayer(null);
    playerRef.current = player;
    subRef.current = player.addListener('playbackStatusUpdate', (status) => {
      if (stopFlag.current) return;
      if (status.didJustFinish && handledFinishRef.current !== curIdxRef.current) {
        handledFinishRef.current = curIdxRef.current;
        playIdxRef.current(curIdxRef.current + 1);
      } else if (status.isLoaded) {
        setIsPlaying(status.playing);
      }
    });
    return () => {
      stopFlag.current = true;
      try { subRef.current?.remove(); } catch {}
      try { player.remove(); } catch {}
      playerRef.current = null;
    };
  }, []);

  const stop = useCallback(() => {
    stopFlag.current = true;
    curIdxRef.current = -1;
    try { playerRef.current?.pause(); } catch {}
    setIsPlaying(false);
    setPlayingVerse(null);
  }, []);

  // Recursive verse player, kept in a ref so the status listener and recursion share one closure.
  playIdxRef.current = async (i) => {
    if (stopFlag.current) return;
    const { book, chapter, verseNums, rate } = ctx.current;
    const player = playerRef.current;
    if (!player) return;
    if (i >= verseNums.length) { stop(); return; }
    const vn = verseNums[i];

    let info = null;
    try {
      info = await apiGet(`/audio/check?book=${encodeURIComponent(book)}&chapter=${chapter}&verse=${vn}`);
    } catch { /* network error → treat as missing, skip */ }
    if (stopFlag.current) return;
    if (!info || !info.url) return playIdxRef.current(i + 1);

    try {
      curIdxRef.current = i;
      handledFinishRef.current = -1;
      player.replace({ uri: info.url });
      player.setPlaybackRate(rate, 'high');
      player.play();
      setPlayingVerse(Number(vn));
      setIsPlaying(true);
    } catch {
      if (!stopFlag.current) playIdxRef.current(i + 1);
    }
  };

  // Play continuously starting at `startVerse` (a verse number).
  const playFrom = useCallback((startVerse) => {
    const { verseNums } = ctx.current;
    let start = verseNums.indexOf(String(startVerse));
    if (start < 0) start = verseNums.findIndex((n) => Number(n) >= Number(startVerse));
    if (start < 0) return;
    stopFlag.current = false;
    playIdxRef.current(start);
  }, []);

  // Pause/resume the current verse without leaving playback.
  const toggle = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      if (player.playing) { player.pause(); setIsPlaying(false); }
      else { player.play(); setIsPlaying(true); }
    } catch { /* source swapped — ignore */ }
  }, []);

  const step = useCallback((dir) => {
    const { verseNums } = ctx.current;
    const idx = verseNums.indexOf(String(playingVerse));
    const next = verseNums[idx + dir];
    if (next != null) playFrom(Number(next));
  }, [playFrom, playingVerse]);

  // Live-apply rate to the current player.
  useEffect(() => {
    try { playerRef.current?.setPlaybackRate(rate, 'high'); } catch {}
  }, [rate]);

  // Stop when the chapter/book changes (the verse list is now different).
  useEffect(() => { stop(); }, [book, chapter, stop]);

  return {
    playingVerse, isPlaying, rate, setRate,
    playFrom, toggle, stop,
    playNext: () => step(1),
    playPrev: () => step(-1),
  };
}
