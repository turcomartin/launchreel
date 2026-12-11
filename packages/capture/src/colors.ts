// Choose 2 brand colors from the color samples of the capture. Pure code, no LLM.
import { hexToRgb, luminance, rgbToHex, saturation, visibleOnBlack } from '@launchreel/reel-template/spec';
import type { ColorCandidate } from './capture';

const hue = (h: string) => {
  const [r, g, b] = hexToRgb(h).map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d === 0) return 0;
  const x = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (x * 60 + 360) % 360;
};
const hueDist = (a: string, b: string) => {
  const d = Math.abs(hue(a) - hue(b));
  return Math.min(d, 360 - d);
};
const rotate = (h: string, deg: number) => {
  const [r, g, b] = hexToRgb(h).map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  const s = mx === 0 ? 0 : (mx - mn) / mx, v = mx, hh = (hue(h) + deg + 360) % 360;
  const c = v * s, x = c * (1 - Math.abs(((hh / 60) % 2) - 1)), m = v - c;
  const [R, G, B] = hh < 60 ? [c, x, 0] : hh < 120 ? [x, c, 0] : hh < 180 ? [0, c, x] : hh < 240 ? [0, x, c] : hh < 300 ? [x, 0, c] : [c, 0, x];
  return rgbToHex((R + m) * 255, (G + m) * 255, (B + m) * 255);
};

export const FALLBACK = { primary: '#4e70ff', accent: '#ff914d' };

export function pickColors(candidates: ColorCandidate[]): { primary: string; accent: string; fromSite: boolean } {
  const score = new Map<string, number>();
  for (const c of candidates) {
    const s = saturation(c.hex), l = luminance(c.hex);
    if (s < 0.3 || l < 0.015 || l > 0.85) continue; // greys, near-black and near-white are not brand colors
    score.set(c.hex, (score.get(c.hex) ?? 0) + c.weight * (0.5 + s));
  }
  const ranked = [...score.entries()].sort((a, b) => b[1] - a[1]).map(([h]) => h);
  if (ranked.length === 0) return { ...FALLBACK, fromSite: false };
  const primary = ranked[0];
  const second = ranked.find((h) => hueDist(h, primary) >= 40);
  const accent = second ?? rotate(primary, hue(primary) > 180 ? -150 : 150);
  return { primary: visibleOnBlack(primary), accent: visibleOnBlack(accent), fromSite: true };
}
