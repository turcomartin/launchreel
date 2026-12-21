import { Easing } from 'remotion';

export const FPS = 30;
// PACE stretches every scene time. 1.2 with 100 BPM keeps each cut on a beat (1 beat = 0.6 s = 18 frames).
export const PACE = 1.2;
export const sec = (s: number) => Math.round(s * PACE * FPS);
export const TOTAL = sec(42);

// Scene starts in base seconds (multiplied by PACE). Every cut is on a half second = 1 beat at 100 BPM.
// Keep the same times in sound/soundtrack.py (CUES, HITS).
export const S = {
  hook: 0,
  name: 3,
  statement: 6,
  hotelCh: 8.5,
  admin: 10, // dashboard: info 10, style 14.5, city 18, qr 22
  style: 14.5,
  city: 18,
  qr: 22,
  guestCh: 26, // the big hit
  phone: 27.5, // scan 27.5, welcome 29, chat 31.5, ask 35.5
  welcome: 29,
  chat: 31.5,
  ask: 35.5,
  end: 39,
};

export const C = {
  black: '#000000',
  night: '#0B0B0D',
  ink: '#F5F5F3',
  muted: '#A8A9B0',
  dim: '#6E6F77',
  orange: '#FF5A1F',
  orangeSoft: '#FF7A47',
  // product UI (from the design)
  bg: '#F3F4F6',
  card: '#FFFFFF',
  line: '#E3E4E8',
  text: '#111114',
  sub: '#5B5D66',
  link: '#C2410C',
  green: '#1E3A2F',
  ok: '#166534',
  live: '#16A34A',
  room: '#2B2622',
  yellow: '#FFD60A',
};

export const SANS = "'Schibsted Grotesk', system-ui, sans-serif";
export const SERIF = "'Instrument Serif', Georgia, serif";
export const easeOut = Easing.bezier(0.16, 1, 0.3, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
