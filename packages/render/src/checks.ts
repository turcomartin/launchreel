// Music and measurements. The Python scripts come from the vendored skills (not edited).
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { specCuts, specDuration, specHit, type AnySpec } from '@launchreel/reel-template/edit-spec';
import { PYTHON_DIR, SCRIPTS } from './paths';

const run = promisify(execFile);
const sh = async (cmd: string, args: string[], cwd?: string) => {
  try {
    const { stdout, stderr } = await run(cmd, args, { cwd, maxBuffer: 1 << 26 });
    return { ok: true, out: stdout + (stderr ? `\n${stderr}` : '') };
  } catch (e) {
    const err = e as { stdout?: string; stderr?: string; message: string };
    return { ok: false, out: `${err.stdout ?? ''}\n${err.stderr ?? err.message}` };
  }
};
const PY = process.env.PYTHON || 'python3';

export async function composeMusic(spec: AnySpec, jobDir: string): Promise<{ file: string; hits: number[]; cues: number[] }> {
  const specFile = path.join(jobDir, 'spec.json');
  await fs.writeFile(specFile, JSON.stringify(spec, null, 2));
  const file = path.join(jobDir, 'music.wav');
  const r = await sh(PY, [path.join(PYTHON_DIR, 'music.py'), '--spec', specFile, '--out', file, '--soundlib', SCRIPTS.soundlibDir, '--stems', path.join(jobDir, 'stems')]);
  if (!r.ok) throw new Error(`music.py failed:\n${r.out.slice(-2000)}`);
  const info = JSON.parse(r.out.trim().split('\n').filter((l) => l.startsWith('{')).pop() ?? '{}');
  return { file, hits: info.hits, cues: info.cues };
}

export type AudioReport = { pass: boolean; fails: string[]; warns: string[]; text: string; png: string };

/** analyze_audio.py of the sound-designer skill: loudness, true peak, hit sync, phone playback. */
export async function analyzeAudio(input: string, spec: AnySpec, outDir: string): Promise<AudioReport> {
  await fs.mkdir(outDir, { recursive: true });
  const png = path.join(outDir, 'audio.png');
  const hit = specHit(spec);
  const cues = specCuts(spec).filter((t) => t !== hit).map((t) => t.toFixed(3)).join(',');
  const r = await sh(PY, [SCRIPTS.analyzeAudio, input, '--hits', hit.toFixed(3), '--cues', cues, '--png', png, '--json', path.join(outDir, 'audio.json')]);
  await fs.writeFile(path.join(outDir, 'audio.txt'), r.out);
  const lines = r.out.split('\n');
  // A result line looks like: "True peak                 FAIL  -0.77 dBTP ...". The last line is "N FAIL".
  const fails = lines.filter((l) => /\S\s{2,}FAIL\s{2,}/.test(l));
  const warns = lines.filter((l) => /\S\s{2,}WARN\s{2,}/.test(l));
  return { pass: r.ok && fails.length === 0, fails, warns, text: r.out, png };
}

/** qc_frames.py of the video-producer skill: exposure and color numbers. */
export async function qcFrames(input: string, outDir: string): Promise<string> {
  await fs.mkdir(outDir, { recursive: true });
  const r = await sh(PY, [SCRIPTS.qcFrames, input]);
  await fs.writeFile(path.join(outDir, 'qc.txt'), r.out);
  return r.out;
}

/** cut_strips.py of the video-critique skill: frames around each cut + a shot-length table. */
export async function cutStrips(video: string, spec: AnySpec, outDir: string): Promise<{ ok: boolean; out: string }> {
  return sh(PY, [SCRIPTS.cutStrips, video, '--cuts', specCuts(spec).map((t) => t.toFixed(3)).join(','), '--out', outDir]);
}

/** Contact sheet at 2 frames per second (video-critique section 4). */
export async function contactSheet(video: string, out: string, seconds: number): Promise<boolean> {
  const cols = 10;
  const rows = Math.ceil((seconds * 2) / cols);
  return (await sh('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', `fps=2,scale=120:-1,tile=${cols}x${rows}`, '-frames:v', '1', out])).ok;
}

export type Probe = { width: number; height: number; fps: number; duration: number; vcodec: string; hasAudio: boolean; acodec?: string };
export async function probe(file: string): Promise<Probe> {
  const r = await run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file]);
  const j = JSON.parse(r.stdout);
  const v = j.streams.find((s: { codec_type: string }) => s.codec_type === 'video');
  const a = j.streams.find((s: { codec_type: string }) => s.codec_type === 'audio');
  const [n, d] = String(v.avg_frame_rate).split('/').map(Number);
  return { width: v.width, height: v.height, fps: n / (d || 1), duration: Number(j.format.duration), vcodec: v.codec_name, hasAudio: !!a, acodec: a?.codec_name };
}

export function deliveryProblems(p: Probe, spec: AnySpec): string[] {
  const bad: string[] = [];
  if (p.width !== 1080 || p.height !== 1920) bad.push(`size is ${p.width} x ${p.height}, not 1080 x 1920`);
  if (Math.abs(p.fps - 30) > 0.01) bad.push(`frame rate is ${p.fps}, not 30`);
  const want = specDuration(spec);
  if (Math.abs(p.duration - want) > 0.15) bad.push(`duration is ${p.duration} s, not ${want} s`);
  if (p.vcodec !== 'h264') bad.push(`video codec is ${p.vcodec}, not h264`);
  if (!p.hasAudio) bad.push('no audio stream');
  return bad;
}

export async function directorCardGate(file: string): Promise<{ pass: boolean; out: string }> {
  const r = await sh(PY, [SCRIPTS.checkDirectorCard, file]);
  return { pass: r.ok && /^PASS/m.test(r.out), out: r.out.trim() };
}

export async function critiqueInputsGate(args: string[]): Promise<{ pass: boolean; out: string }> {
  const r = await sh(PY, [SCRIPTS.checkInputs, ...args]);
  return { pass: r.ok && /PASS/.test(r.out) && !/FAIL/.test(r.out), out: r.out.trim() };
}
