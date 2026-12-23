import { Easing } from 'remotion';

export const FPS = 30;
// PACE stretches every scene time. 1.2 with 100 BPM keeps each cut on a beat (1 beat = 0.6 s = 18 frames).
export const PACE = 1.2;
export const sec = (s: number) => Math.round(s * PACE * FPS);

// Scene starts in base seconds (multiplied by PACE). Every cut is on a half second = 1 beat at 100 BPM.
// Keep the same times in sound/soundtrack.py (CUES, HITS, TAPS).
export const S = {
  hook: 0,
  hero: 3.5, // the card turns in 3D
  setup: 7, // the hotel types its name and city, and saves
  fold: 14, // the printed sheet folds into a table card
  extras: 18.5, // the optional part
  scan: 22, // the big hit: the guest side
  guest: 24, // the page the QR opens
  ai: 29, // the guest's own AI, with the message
  end: 35.5,
};
export const TOTAL = sec(39);

export const C = {
  // Stage: deep plum night, a warm sunset glow. Colors from the card itself.
  black: '#12070C',
  night: '#1E0D15',
  ink: '#FFF6EE',
  muted: '#C9B3AE',
  dim: '#8C7570',
  accent: '#F28C6B', // sunset coral
  sand: '#FFC9A3', // peach: italic accent words
  wine: '#6B1A33', // the card's burgundy
  gold: '#FFC72C', // the card's yellow buttons
  sun: '#FFB36B',
  // inside the AI app (neutral, no brand colors)
  bg: '#F7F7F8',
  line: '#E4E4E7',
  text: '#18181B',
  sub: '#6B6B73',
};

export const SANS = "'Schibsted Grotesk', system-ui, sans-serif";
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
