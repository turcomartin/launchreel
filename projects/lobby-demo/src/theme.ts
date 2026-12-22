import { Easing } from 'remotion';

export const FPS = 30;
// PACE stretches every scene time. 1.2 with 100 BPM keeps each cut on a beat (1 beat = 0.6 s = 18 frames).
export const PACE = 1.2;
export const sec = (s: number) => Math.round(s * PACE * FPS);
export const TOTAL = sec(59.5);

// Scene starts in base seconds (multiplied by PACE). Every cut is on a half second = 1 beat at 100 BPM.
// Keep the same times in sound/soundtrack.py (CUES, HITS).
// Dashboard pages: see A in admin.tsx. Phone screens: see G in guest.tsx.
export const S = {
  hook: 0,
  name: 3,
  statement: 6,
  hotelCh: 8.5,
  admin: 10, // info 10, style 18, city 21.5, live 26.5, qr 31.5
  guestCh: 35.5, // the big hit
  phone: 37, // scan 37, code + party 38.5, welcome 42.5, chat 45, plan 48.5, ask 53
  end: 56.5,
};

export const C = {
  // Stage: midnight blue, Lisbon tile blue as the brand accent, warm sand for the serif words.
  black: '#070B14',
  night: '#0E1524',
  ink: '#F4F1EA',
  muted: '#A9B1C2',
  dim: '#6B7487',
  accent: '#3D6BFF',
  sand: '#E9D6B0',
  // product UI (from the design)
  bg: '#F3F4F6',
  card: '#FFFFFF',
  line: '#E3E4E8',
  text: '#111114',
  sub: '#5B5D66',
  link: '#2449C9',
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
