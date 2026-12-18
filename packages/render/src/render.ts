// Render one reel from a ReelSpec. The template bundle is fixed: it is built once (at image
// build time in production). Each job only sends props. No customer code runs here.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import sharp from 'sharp';
import { isEdit, parseSpec, specFrames, specKeyFrames, specMediaFiles, type AnySpec } from '@launchreel/reel-template/edit-spec';
import { isClip, type AssetMeta } from '@launchreel/reel-template/spec';
import { probe } from './checks';
import { BUNDLE_DIR, TEMPLATE_DIR, findBrowser } from './paths';

/** A hash of the template code. A bundle of older code is built again, so a render never uses an old template. */
async function templateHash(): Promise<string> {
  const h = createHash('sha256');
  const src = path.join(TEMPLATE_DIR, 'src');
  for (const f of (await fsp.readdir(src)).sort()) if (!f.endsWith('.test.ts')) h.update(f).update(await fsp.readFile(path.join(src, f)));
  return h.digest('hex');
}

export async function buildBundle(force = false): Promise<string> {
  const marker = path.join(BUNDLE_DIR, 'index.html');
  const stamp = path.join(BUNDLE_DIR, 'template.sha256');
  const hash = await templateHash();
  if (!force && fs.existsSync(marker) && (await fsp.readFile(stamp, 'utf8').catch(() => '')) === hash) return BUNDLE_DIR;
  await fsp.rm(BUNDLE_DIR, { recursive: true, force: true });
  await bundle({
    entryPoint: path.join(TEMPLATE_DIR, 'src/index.ts'),
    publicDir: path.join(TEMPLATE_DIR, 'public'),
    outDir: BUNDLE_DIR,
  });
  await fsp.writeFile(stamp, hash);
  return BUNDLE_DIR;
}

const MIME: Record<string, string> = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.wav': 'audio/wav', '.mp4': 'video/mp4' };

/** Serves the files of one job folder to the render browser, on 127.0.0.1 only. */
async function serveDir(dir: string): Promise<{ base: string; close: () => Promise<void> }> {
  const root = path.resolve(dir);
  const server = http.createServer((req, res) => {
    const name = decodeURIComponent((req.url ?? '/').split('?')[0]).replace(/^\/+/, '');
    const file = path.resolve(root, name);
    const type = MIME[path.extname(file).toLowerCase()];
    // Only files directly in the job folder, only known types.
    if (path.dirname(file) !== root || !type || !fs.existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    const size = fs.statSync(file).size;
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? '');
    const head = { 'content-type': type, 'access-control-allow-origin': '*', 'accept-ranges': 'bytes' };
    if (range) {
      const start = Number(range[1]);
      const end = range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
      res.writeHead(206, { ...head, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 });
      fs.createReadStream(file, { start, end }).pipe(res);
    } else {
      res.writeHead(200, { ...head, 'content-length': size });
      fs.createReadStream(file).pipe(res);
    }
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const port = (server.address() as { port: number }).port;
  return { base: `http://127.0.0.1:${port}`, close: () => new Promise((r) => server.close(() => r())) };
}

export const specFiles = specMediaFiles;

async function assetMeta(spec: AnySpec, jobDir: string): Promise<AssetMeta> {
  const out: AssetMeta = {};
  for (const f of specFiles(spec)) {
    const p = path.join(jobDir, f);
    if (!fs.existsSync(p)) throw new Error(`spec uses "${f}" but the file is not in the job folder`);
    if (isClip(f)) {
      const v = await probe(p);
      out[f] = { w: v.width, h: v.height, dur: v.duration };
    } else {
      const m = await sharp(p).metadata();
      out[f] = { w: m.width ?? 0, h: m.height ?? 0 };
    }
  }
  return out;
}

export type RenderOptions = {
  spec: AnySpec;
  /** Folder with the capture images and music.wav. */
  jobDir: string;
  out: string;
  /** Previz: one third of the size, lower quality. For the critique round, not for delivery. */
  previz?: boolean;
  concurrency?: number;
  onProgress?: (p: number) => void;
};

type Props = { spec: AnySpec; assetBase: string; assets: AssetMeta; audio: boolean };
/** The composition of the bundle: "Reel" is the keynote format, "Edit" is the feed formats. */
const compositionId = (spec: AnySpec) => (isEdit(spec) ? 'Edit' : 'Reel');

async function withProps<T>(o: { spec: AnySpec; jobDir: string; audio: boolean }, fn: (inputProps: Props, serveUrl: string) => Promise<T>): Promise<T> {
  const spec = parseSpec(o.spec);
  const serveUrl = await buildBundle();
  const assets = await assetMeta(spec, o.jobDir);
  const audio = o.audio && fs.existsSync(path.join(o.jobDir, 'music.wav'));
  const srv = await serveDir(o.jobDir);
  try {
    return await fn({ spec, assetBase: srv.base, assets, audio }, serveUrl);
  } finally {
    await srv.close();
  }
}

export async function renderReel(o: RenderOptions): Promise<{ out: string; frames: number; seconds: number; audio: boolean }> {
  const t0 = Date.now();
  await fsp.mkdir(path.dirname(o.out), { recursive: true });
  return withProps({ ...o, audio: true }, async (inputProps, serveUrl) => {
    const browserExecutable = findBrowser();
    const composition = await selectComposition({ serveUrl, id: compositionId(inputProps.spec), inputProps, browserExecutable });
    await renderMedia({
      composition,
      serveUrl,
      codec: 'h264',
      outputLocation: o.out,
      inputProps,
      browserExecutable,
      scale: o.previz ? 1 / 3 : 1,
      crf: o.previz ? 30 : 18,
      pixelFormat: 'yuv420p',
      audioBitrate: '320k',
      concurrency: o.concurrency ?? null,
      logLevel: 'error',
      onProgress: ({ progress }) => o.onProgress?.(progress),
    });
    return { out: o.out, frames: specFrames(inputProps.spec), seconds: (Date.now() - t0) / 1000, audio: inputProps.audio };
  });
}

/** Stills for the critics and for checks: the first frame, then 1 per scene (or per segment). */
export const keyFrames = specKeyFrames;

export async function renderStills(o: { spec: AnySpec; jobDir: string; outDir: string; scale?: number }): Promise<string[]> {
  await fsp.rm(o.outDir, { recursive: true, force: true }); // never leave a stale still (video-critique section 4)
  await fsp.mkdir(o.outDir, { recursive: true });
  return withProps({ ...o, audio: false }, async (inputProps, serveUrl) => {
    const browserExecutable = findBrowser();
    const composition = await selectComposition({ serveUrl, id: compositionId(inputProps.spec), inputProps, browserExecutable });
    const files: string[] = [];
    for (const [i, k] of keyFrames(inputProps.spec).entries()) {
      const output = path.join(o.outDir, `${i}-${k.name}-f${k.frame}.jpg`);
      await renderStill({ composition, serveUrl, output, inputProps, frame: k.frame, imageFormat: 'jpeg', jpegQuality: 85, scale: o.scale ?? 0.5, browserExecutable, logLevel: 'error' });
      files.push(output);
    }
    return files;
  });
}

/** The images of a post from an EditSpec: 1 image for each picture of the spec, then the end card.
 *  The default size is 1080 x 1350 (a carousel for Instagram). */
export async function renderCarousel(o: { spec: AnySpec; jobDir: string; outDir: string; size?: { w: number; h: number }; prefix?: string }): Promise<string[]> {
  if (!isEdit(o.spec)) throw new Error('The images of a post need an EditSpec (a feed format), not a keynote spec');
  await fsp.rm(o.outDir, { recursive: true, force: true });
  await fsp.mkdir(o.outDir, { recursive: true });
  return withProps({ ...o, audio: false }, async (props, serveUrl) => {
    const inputProps = { ...props, size: o.size };
    const browserExecutable = findBrowser();
    const composition = await selectComposition({ serveUrl, id: 'Carousel', inputProps, browserExecutable });
    const files: string[] = [];
    for (let i = 0; i < composition.durationInFrames; i++) {
      const output = path.join(o.outDir, `${o.prefix ?? 'carousel'}-${String(i + 1).padStart(2, '0')}.jpg`);
      await renderStill({ composition, serveUrl, output, inputProps, frame: i, imageFormat: 'jpeg', jpegQuality: 92, scale: 1, browserExecutable, logLevel: 'error' });
      files.push(output);
    }
    return files;
  });
}
