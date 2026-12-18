// Materials: photos and clips that the user gives, with or without a site. No LLM here.
// Each file is made again in a known format (JPEG, or H.264 MP4 with no sound) and gets a new
// name (media-1.jpg, media-2.mp4). So the reel never uses a file name, a codec or metadata
// from the user. The result goes into capture.json: the stages after this one do not change.
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import type { Capture, ColorCandidate } from './capture';

const run = promisify(execFile);

export type Media = {
  /** The file in the job folder: media-<n>.jpg or media-<n>.mp4. */
  file: string;
  kind: 'photo' | 'clip';
  w: number;
  h: number;
  /** Clip only: the length in seconds, after the cut to MAX_CLIP_SEC. */
  durationSec?: number;
  /** Clip only: 6 frames of the clip in 1 picture, so the agent can look at it. */
  sheet?: string;
  /** Clip only: start times in seconds where the picture changes the most (the most motion), best first. A hint for a cut. */
  moments?: number[];
  /** The name of the file of the user. For the log and for the agent. Never a path. */
  source: string;
  /** From brief.json: words of the user that can go on screen under this file. */
  label?: string;
  /** From brief.json: what the file shows. Not for the screen. */
  note?: string;
};

/** brief.json in the materials folder. Claude (path 1) writes it with the words of the user. */
export type Brief = {
  name?: string;
  lang?: string;
  /** The only words that can go on screen, with the name and the fixed phrases. */
  lines?: string[];
  colors?: { primary?: string; accent?: string };
  logo?: string;
  logoBg?: string;
  media?: { file: string; label?: string; note?: string }[];
};

export class MaterialsRefused extends Error {
  constructor(readonly reason: string) {
    super(`materials refused: ${reason}`);
    this.name = 'MaterialsRefused';
  }
}

export const LIMITS = { files: 12, photoBytes: 50 << 20, clipBytes: 500 << 20, clipSec: 20, minClipSec: 1, lines: 40, lineChars: 200, photoPixels: 100e6 };
const PHOTO = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const CLIP = new Set(['.mp4', '.mov', '.m4v', '.webm']);
/** ffmpeg reads a clip only as the container of its extension. So a playlist with the name x.mp4 is not opened as a playlist. */
const demuxer = (file: string) => (path.extname(file).toLowerCase() === '.webm' ? 'matroska' : 'mov');
const HEX = /^#[0-9a-fA-F]{6}$/;
const refuse = (reason: string): never => {
  throw new MaterialsRefused(reason);
};
const oneLine = (s: unknown) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '');

export function parseBrief(raw: unknown): Brief {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) return refuse('brief.json must be a JSON object');
  const b = raw as Record<string, unknown>;
  const out: Brief = {};
  if (b.name !== undefined) {
    out.name = oneLine(b.name);
    if (!out.name || out.name.length > 40) refuse('brief.json "name" must have 1 to 40 characters');
  }
  if (b.lang !== undefined) {
    if (typeof b.lang !== 'string' || !/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{2,8})?$/.test(b.lang)) refuse('brief.json "lang" must be a language code, for example "en" or "es"');
    out.lang = b.lang as string;
  }
  if (b.lines !== undefined) {
    if (!Array.isArray(b.lines) || b.lines.length > LIMITS.lines) refuse(`brief.json "lines" must be a list of ${LIMITS.lines} lines or fewer`);
    out.lines = (b.lines as unknown[]).map(oneLine).filter(Boolean);
    if (out.lines.some((l) => l.length > LIMITS.lineChars)) refuse(`brief.json: a line is longer than ${LIMITS.lineChars} characters`);
  }
  if (b.colors !== undefined) {
    const c = b.colors as Record<string, unknown>;
    if (c === null || typeof c !== 'object') refuse('brief.json "colors" must be an object');
    for (const k of ['primary', 'accent'] as const) if (c[k] !== undefined && (typeof c[k] !== 'string' || !HEX.test(c[k] as string))) refuse(`brief.json "colors.${k}" must be #rrggbb`);
    out.colors = { primary: c.primary as string | undefined, accent: c.accent as string | undefined };
  }
  if (b.logo !== undefined) {
    if (typeof b.logo !== 'string' || path.basename(b.logo) !== b.logo) refuse('brief.json "logo" must be a file name in the materials folder, with no path');
    out.logo = b.logo as string;
  }
  if (b.logoBg !== undefined) {
    if (typeof b.logoBg !== 'string' || !HEX.test(b.logoBg)) refuse('brief.json "logoBg" must be #rrggbb');
    out.logoBg = b.logoBg as string;
  }
  if (b.media !== undefined) {
    if (!Array.isArray(b.media)) refuse('brief.json "media" must be a list');
    out.media = (b.media as unknown[]).map((m) => {
      const e = m as Record<string, unknown>;
      if (e === null || typeof e !== 'object' || typeof e.file !== 'string' || path.basename(e.file) !== e.file) return refuse('brief.json "media": each entry needs "file", a file name with no path');
      const label = oneLine(e.label), note = oneLine(e.note);
      if (label.length > 28) refuse(`brief.json "media": the label of "${e.file}" is longer than 28 characters`);
      return { file: e.file as string, ...(label ? { label } : {}), ...(note ? { note: note.slice(0, 300) } : {}) };
    });
  }
  return out;
}

const rgbHex = (c: { r: number; g: number; b: number }) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

async function ffprobe(file: string): Promise<{ w: number; h: number; dur: number } | null> {
  try {
    const { stdout } = await run('ffprobe', ['-v', 'error', '-protocol_whitelist', 'file', '-f', demuxer(file), '-print_format', 'json', '-show_streams', '-show_format', file]);
    const j = JSON.parse(stdout);
    const v = j.streams?.find((s: { codec_type: string }) => s.codec_type === 'video');
    const dur = Number(j.format?.duration);
    return v && Number.isFinite(dur) ? { w: v.width, h: v.height, dur } : null;
  } catch {
    return null;
  }
}

/**
 * Where a clip moves the most. ffmpeg gives each frame a score for the change from the frame before it.
 * The scores are added for each second. The best seconds come first, with 1.5 s or more between them.
 */
export async function clipMoments(file: string, dur: number, max = 4): Promise<number[]> {
  const r = await run('ffmpeg', ['-v', 'error', '-i', file, '-vf', "fps=5,scale=160:-2,select='gte(scene,0)',metadata=print:file=-", '-an', '-f', 'null', '-'], { maxBuffer: 1 << 24 }).catch(() => undefined);
  if (!r) return [0];
  const perSec = new Map<number, number>();
  let t = 0;
  for (const line of r.stdout.split('\n')) {
    const pts = /pts_time:([\d.]+)/.exec(line);
    if (pts) t = Number(pts[1]);
    const sc = /scene_score=([\d.]+)/.exec(line);
    if (sc) perSec.set(Math.floor(t), (perSec.get(Math.floor(t)) ?? 0) + Number(sc[1]));
  }
  const ranked = [...perSec.entries()].filter(([s]) => s <= dur - 1).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  const out: number[] = [];
  for (const [s] of ranked) if (out.length < max && out.every((o) => Math.abs(o - s) >= 1.5)) out.push(s);
  return out.length ? out : [0];
}

/** Regular files directly in the folder. No links, no folders, no hidden files. */
async function listFiles(dir: string): Promise<{ name: string; ext: string; size: number }[]> {
  const out: { name: string; ext: string; size: number }[] = [];
  for (const name of (await fs.readdir(dir)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))) {
    if (name.startsWith('.')) continue;
    const st = await fs.lstat(path.join(dir, name));
    if (st.isFile()) out.push({ name, ext: path.extname(name).toLowerCase(), size: st.size });
  }
  return out;
}

export type IngestOptions = { /** The capture of the site, when the user also gave a URL. */ base?: Capture; log?: (m: string) => void };

/**
 * Reads the materials folder, writes media-<n> files and capture.json to the job folder.
 * With no site (`base`), brief.json must give the name and 1 line or more.
 */
export async function ingestMaterials(srcDir: string, outDir: string, opts: IngestOptions = {}): Promise<Capture> {
  const log = opts.log ?? (() => {});
  const st = await fs.stat(srcDir).catch(() => undefined);
  if (!st?.isDirectory()) refuse('the materials folder does not exist');
  if (path.resolve(srcDir) === path.resolve(outDir)) refuse('the materials folder and the job folder must be different');
  await fs.mkdir(outDir, { recursive: true });

  const all = await listFiles(srcDir);
  let brief: Brief = {};
  if (all.some((f) => f.name === 'brief.json')) {
    const text = await fs.readFile(path.join(srcDir, 'brief.json'), 'utf8');
    try {
      brief = parseBrief(JSON.parse(text));
    } catch (e) {
      if (e instanceof MaterialsRefused) throw e;
      refuse(`brief.json is not valid JSON (${(e as Error).message})`);
    }
  }
  if (!opts.base) {
    if (!brief.name) refuse('with no site, brief.json must give "name"');
    if (!brief.lines?.length) refuse('with no site, brief.json must give "lines": the words of the user that can go on screen');
  }

  const heic = all.filter((f) => f.ext === '.heic' || f.ext === '.heif').map((f) => f.name);
  if (heic.length) refuse(`HEIC photos are not supported: ${heic.join(', ')}. Export them as JPEG`);
  const known = all.filter((f) => f.name !== 'brief.json' && f.name !== brief.logo && (PHOTO.has(f.ext) || CLIP.has(f.ext)));
  for (const f of all) if (f.name !== 'brief.json' && f.name !== brief.logo && !known.includes(f)) log(`materials: skipped "${f.name}" (not a photo or a clip)`);
  if (known.length === 0) refuse('no photo and no clip in the materials folder (use .jpg, .png, .webp, .mp4, .mov, .m4v or .webm)');
  if (known.length > LIMITS.files) refuse(`${known.length} files. The limit is ${LIMITS.files}. Choose the best ones`);

  // The order of brief.json first, then the other files by name.
  const listed = (brief.media ?? []).map((m) => m.file);
  for (const n of listed) if (!known.some((f) => f.name === n)) refuse(`brief.json "media" names "${n}", but that file is not in the folder`);
  const order = [...listed.map((n) => known.find((f) => f.name === n)!), ...known.filter((f) => !listed.includes(f.name))];

  const media: Media[] = [];
  const candidates: ColorCandidate[] = [];
  for (const [i, f] of order.entries()) {
    const src = path.join(srcDir, f.name);
    const extra = brief.media?.find((m) => m.file === f.name);
    const meta = { source: f.name, ...(extra?.label ? { label: extra.label } : {}), ...(extra?.note ? { note: extra.note } : {}) };
    if (PHOTO.has(f.ext)) {
      if (f.size > LIMITS.photoBytes) refuse(`"${f.name}" is larger than ${LIMITS.photoBytes >> 20} MB`);
      const file = `media-${i + 1}.jpg`;
      const info = await sharp(src, { limitInputPixels: LIMITS.photoPixels })
        .rotate() // apply the EXIF orientation of a phone photo
        .resize({ width: 2160, height: 2160, fit: 'inside', withoutEnlargement: true })
        .flatten({ background: '#ffffff' })
        .jpeg({ quality: 90 })
        .toFile(path.join(outDir, file))
        .catch((e: Error) => refuse(`"${f.name}" is not a picture that can be read (${e.message.split('\n')[0]})`));
      media.push({ file, kind: 'photo', w: info.width, h: info.height, ...meta });
      candidates.push({ hex: rgbHex((await sharp(path.join(outDir, file)).stats()).dominant), weight: 2, source: `photo ${f.name}` });
    } else {
      if (f.size > LIMITS.clipBytes) refuse(`"${f.name}" is larger than ${LIMITS.clipBytes >> 20} MB`);
      const before = await ffprobe(src);
      if (!before) refuse(`"${f.name}" is not a video that can be read`);
      if (before!.dur < LIMITS.minClipSec) refuse(`"${f.name}" is shorter than ${LIMITS.minClipSec} s`);
      const file = `media-${i + 1}.mp4`;
      const out = path.join(outDir, file);
      // No sound (-an), 30 fps, at most 1080 x 1920, never larger than the source. ffmpeg applies the rotation of a phone clip.
      await run(
        'ffmpeg',
        ['-v', 'error', '-y', '-protocol_whitelist', 'file', '-f', demuxer(src), '-i', src, '-t', String(LIMITS.clipSec), '-an', '-sn', '-dn', '-map', '0:v:0', '-map_metadata', '-1',
          '-vf', "scale=w='min(1080,iw)':h='min(1920,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2,fps=30,format=yuv420p",
          '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-g', '15', '-movflags', '+faststart', out],
        { maxBuffer: 1 << 24 },
      ).catch((e: { stderr?: string; message: string }) => refuse(`"${f.name}" could not be converted (${(e.stderr || e.message).trim().split('\n').pop()})`));
      const after = await ffprobe(out);
      if (!after) refuse(`"${f.name}" could not be converted`);
      const sheet = `media-${i + 1}-sheet.jpg`;
      await run('ffmpeg', ['-v', 'error', '-y', '-i', out, '-vf', `fps=${(6 / Math.max(after!.dur, 0.5)).toFixed(4)},scale=-2:480,tile=6x1`, '-frames:v', '1', path.join(outDir, sheet)]);
      media.push({ file, kind: 'clip', w: after!.w, h: after!.h, durationSec: Math.round(after!.dur * 100) / 100, sheet, moments: await clipMoments(out, after!.dur), ...meta });
      candidates.push({ hex: rgbHex((await sharp(path.join(outDir, sheet)).stats()).dominant), weight: 2, source: `clip ${f.name}` });
      if (before!.dur > LIMITS.clipSec) log(`materials: "${f.name}" is ${before!.dur.toFixed(0)} s. Only the first ${LIMITS.clipSec} s are used`);
    }
    const m = media[media.length - 1];
    if (Math.min(m.w, m.h) < 540) log(`materials: "${f.name}" is small (${m.w} x ${m.h}). It can look soft in the reel`);
  }

  // Colors that the user gave win over colors from the pictures.
  if (brief.colors?.primary) candidates.push({ hex: brief.colors.primary.toLowerCase(), weight: 1000, source: 'brief primary' });
  if (brief.colors?.accent) candidates.push({ hex: brief.colors.accent.toLowerCase(), weight: 900, source: 'brief accent' });

  let logo: Capture['logo'];
  if (brief.logo) {
    const lf = all.find((f) => f.name === brief.logo);
    if (!lf || !(PHOTO.has(lf.ext) || lf.ext === '.svg')) refuse(`brief.json "logo": "${brief.logo}" is not a .png, .jpg, .webp or .svg file in the folder`);
    if (lf!.size > LIMITS.photoBytes) refuse(`the logo "${brief.logo}" is larger than ${LIMITS.photoBytes >> 20} MB`);
    // From memory, not from the path: an SVG then cannot load another file of the disk.
    const info = await sharp(await fs.readFile(path.join(srcDir, brief.logo)), { limitInputPixels: LIMITS.photoPixels })
      .resize({ width: 600, height: 600, fit: 'inside', withoutEnlargement: true })
      .png()
      .toFile(path.join(outDir, 'logo.png'))
      .catch((e: Error) => refuse(`the logo "${brief.logo}" cannot be read (${e.message.split('\n')[0]})`));
    logo = { file: 'logo.png', bg: brief.logoBg ?? '#ffffff', w: info.width, h: info.height };
  }

  const lines = brief.lines ?? [];
  const b = opts.base;
  const cap: Capture = b
    ? {
        ...b,
        brand: brief.name ? { name: brief.name, candidates: [brief.name, ...b.brand.candidates.filter((c) => c !== brief.name)] } : b.brand,
        texts: { ...b.texts, paragraphs: [...b.texts.paragraphs, ...lines] },
        colors: { ...b.colors, candidates: [...b.colors.candidates, ...candidates] },
        logo: logo ?? b.logo,
        media,
        userLines: lines,
      }
    : {
        version: 1,
        url: '',
        finalUrl: '',
        capturedAt: new Date().toISOString(),
        lang: brief.lang ?? 'en',
        brand: { name: brief.name!, candidates: [brief.name!] },
        title: brief.name!,
        description: lines[0],
        texts: { h1: [lines[0]], h2: lines.slice(1), buttons: [], nav: [], paragraphs: [] },
        colors: { background: '#000000', candidates },
        logo,
        shots: { desktop: [] },
        media,
        userLines: lines,
        blockedRequests: 0,
      };
  await fs.writeFile(path.join(outDir, 'capture.json'), JSON.stringify(cap, null, 2));
  log(`materials: ${media.filter((m) => m.kind === 'photo').length} photos, ${media.filter((m) => m.kind === 'clip').length} clips, ${lines.length} lines of the user, logo ${logo ? 'yes' : 'no'}`);
  return cap;
}
