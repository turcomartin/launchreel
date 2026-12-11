// File storage. Production: DigitalOcean Spaces (S3 API). Local: a folder on disk.
// STORAGE=spaces needs SPACES_ENDPOINT, SPACES_REGION, SPACES_BUCKET, SPACES_KEY, SPACES_SECRET.
// The Spaces adapter is NOT TESTED in the build workspace (no bucket there).
import { createHmac, timingSafeEqual } from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';

export interface Storage {
  readonly kind: 'local' | 'spaces';
  putFile(key: string, file: string, contentType?: string): Promise<void>;
  getFile(key: string, file: string): Promise<boolean>;
  list(prefix: string): Promise<string[]>;
  /** A link that works for `expiresSec` seconds. */
  signedUrl(key: string, expiresSec: number, downloadName?: string): Promise<string>;
  removePrefix(prefix: string): Promise<number>;
}

const safeKey = (key: string) => {
  if (!/^[\w./-]+$/.test(key) || key.includes('..') || key.startsWith('/')) throw new Error(`bad storage key: ${key}`);
  return key;
};
const TYPES: Record<string, string> = { '.mp4': 'video/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.wav': 'audio/wav', '.md': 'text/markdown', '.txt': 'text/plain' };
export const contentTypeOf = (key: string) => TYPES[path.extname(key).toLowerCase()] ?? 'application/octet-stream';

// ---------- local ----------
const secret = () => {
  const s = process.env.FILES_SECRET;
  if (!s && process.env.NODE_ENV === 'production') throw new Error('FILES_SECRET is not set');
  return s ?? 'dev-only-secret';
};
export const signLocal = (key: string, exp: number) => createHmac('sha256', secret()).update(`${key}\n${exp}`).digest('hex');
export function verifyLocal(key: string, exp: number, sig: string): boolean {
  if (!Number.isFinite(exp) || exp < Date.now() / 1000) return false;
  const want = Buffer.from(signLocal(key, exp));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}

export class LocalStorage implements Storage {
  readonly kind = 'local' as const;
  constructor(private root: string, private publicUrl: string) {}
  path(key: string) {
    return path.join(/*turbopackIgnore: true*/ this.root, safeKey(key));
  }
  async putFile(key: string, file: string) {
    await fsp.mkdir(path.dirname(this.path(key)), { recursive: true });
    await fsp.copyFile(file, this.path(key));
  }
  async getFile(key: string, file: string) {
    if (!fs.existsSync(this.path(key))) return false;
    await fsp.mkdir(path.dirname(file), { recursive: true });
    await fsp.copyFile(this.path(key), file);
    return true;
  }
  async list(prefix: string) {
    const base = this.path(prefix.replace(/\/$/, ''));
    const out: string[] = [];
    const walk = async (d: string) => {
      for (const e of await fsp.readdir(d, { withFileTypes: true }).catch(() => [])) {
        const p = path.join(d, e.name);
        if (e.isDirectory()) await walk(p);
        else out.push(path.relative(this.root, p).split(path.sep).join('/'));
      }
    };
    await walk(base);
    return out.sort();
  }
  async signedUrl(key: string, expiresSec: number, downloadName?: string) {
    const exp = Math.floor(Date.now() / 1000) + expiresSec;
    const q = new URLSearchParams({ exp: String(exp), sig: signLocal(safeKey(key), exp), ...(downloadName ? { name: downloadName } : {}) });
    return `${this.publicUrl.replace(/\/$/, '')}/api/files/${key}?${q}`;
  }
  async removePrefix(prefix: string) {
    const keys = await this.list(prefix);
    await fsp.rm(this.path(prefix.replace(/\/$/, '')), { recursive: true, force: true });
    return keys.length;
  }
}

// ---------- DigitalOcean Spaces ----------
export class SpacesStorage implements Storage {
  readonly kind = 'spaces' as const;
  private client: Promise<import('@aws-sdk/client-s3').S3Client>;
  constructor(private cfg: { endpoint: string; region: string; bucket: string; key: string; secret: string }) {
    this.client = import('@aws-sdk/client-s3').then(({ S3Client }) => new S3Client({ endpoint: cfg.endpoint, region: cfg.region, credentials: { accessKeyId: cfg.key, secretAccessKey: cfg.secret } }));
  }
  async putFile(key: string, file: string, contentType = contentTypeOf(key)) {
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    await (await this.client).send(new PutObjectCommand({ Bucket: this.cfg.bucket, Key: safeKey(key), Body: await fsp.readFile(file), ContentType: contentType, ACL: 'private' }));
  }
  async getFile(key: string, file: string) {
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    try {
      const r = await (await this.client).send(new GetObjectCommand({ Bucket: this.cfg.bucket, Key: safeKey(key) }));
      await fsp.mkdir(path.dirname(file), { recursive: true });
      await fsp.writeFile(file, Buffer.from(await r.Body!.transformToByteArray()));
      return true;
    } catch (e) {
      if ((e as { name?: string }).name === 'NoSuchKey') return false;
      throw e;
    }
  }
  async list(prefix: string) {
    const { ListObjectsV2Command } = await import('@aws-sdk/client-s3');
    const out: string[] = [];
    let token: string | undefined;
    do {
      const r = await (await this.client).send(new ListObjectsV2Command({ Bucket: this.cfg.bucket, Prefix: prefix, ContinuationToken: token }));
      for (const o of r.Contents ?? []) if (o.Key) out.push(o.Key);
      token = r.NextContinuationToken;
    } while (token);
    return out.sort();
  }
  async signedUrl(key: string, expiresSec: number, downloadName?: string) {
    const { GetObjectCommand } = await import('@aws-sdk/client-s3');
    const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
    const cmd = new GetObjectCommand({ Bucket: this.cfg.bucket, Key: safeKey(key), ...(downloadName ? { ResponseContentDisposition: `attachment; filename="${downloadName.replace(/[^\w.-]/g, '_')}"` } : {}) });
    return getSignedUrl(await this.client, cmd, { expiresIn: expiresSec });
  }
  async removePrefix(prefix: string) {
    const { DeleteObjectsCommand } = await import('@aws-sdk/client-s3');
    const keys = await this.list(prefix);
    for (let i = 0; i < keys.length; i += 1000)
      await (await this.client).send(new DeleteObjectsCommand({ Bucket: this.cfg.bucket, Delete: { Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })) } }));
    return keys.length;
  }
}

/** DATA_DIR, or <repo>/.data (the folder above the cwd that holds pnpm-workspace.yaml).
 *  Web and worker must use the same folder, or STORAGE=spaces. */
export function dataDir(): string {
  if (process.env.DATA_DIR) return path.resolve(/*turbopackIgnore: true*/ process.env.DATA_DIR);
  let dir = process.cwd();
  for (let i = 0; i < 6; i++) {
    if (fs.existsSync(path.join(/*turbopackIgnore: true*/ dir, 'pnpm-workspace.yaml'))) break;
    dir = path.dirname(dir);
  }
  return path.join(/*turbopackIgnore: true*/ dir, '.data');
}

let cached: Storage | undefined;
export function getStorage(): Storage {
  if (cached) return cached;
  if ((process.env.STORAGE ?? 'local') === 'spaces') {
    const need = (k: string) => {
      const v = process.env[k];
      if (!v) throw new Error(`STORAGE=spaces needs ${k}`);
      return v;
    };
    cached = new SpacesStorage({ endpoint: need('SPACES_ENDPOINT'), region: need('SPACES_REGION'), bucket: need('SPACES_BUCKET'), key: need('SPACES_KEY'), secret: need('SPACES_SECRET') });
  } else {
    cached = new LocalStorage(path.join(dataDir(), 'storage'), process.env.PUBLIC_URL || 'http://localhost:3000');
  }
  return cached;
}

/** Upload every file of `dir` under `prefix`. `skip` leaves out folders (for example node caches). */
export async function syncUp(s: Storage, dir: string, prefix: string, skip: (rel: string) => boolean = () => false): Promise<number> {
  let n = 0;
  const walk = async (d: string) => {
    for (const e of await fsp.readdir(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      const rel = path.relative(dir, p).split(path.sep).join('/');
      if (skip(rel)) continue;
      if (e.isDirectory()) await walk(p);
      else if (/^[\w./-]+$/.test(rel)) {
        await s.putFile(`${prefix.replace(/\/$/, '')}/${rel}`, p);
        n++;
      }
    }
  };
  await walk(dir);
  return n;
}

export async function syncDown(s: Storage, prefix: string, dir: string): Promise<number> {
  const base = prefix.replace(/\/$/, '') + '/';
  const keys = await s.list(base);
  for (const k of keys) await s.getFile(k, path.join(dir, k.slice(base.length)));
  return keys.length;
}
