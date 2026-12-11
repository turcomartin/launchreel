// Serves signed links of the LOCAL storage (development, or one Droplet without Spaces).
// With STORAGE=spaces the links point at Spaces and this route answers 404.
import fs from 'node:fs';
import { Readable } from 'node:stream';
import { LocalStorage, contentTypeOf, getStorage, verifyLocal } from '@launchreel/storage';

export async function GET(req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join('/');
  const url = new URL(req.url);
  const storage = getStorage();
  if (!(storage instanceof LocalStorage) || !verifyLocal(key, Number(url.searchParams.get('exp')), url.searchParams.get('sig') ?? '')) return new Response('not found', { status: 404 });
  let file: string;
  try {
    file = storage.path(key);
  } catch {
    return new Response('not found', { status: 404 });
  }
  if (!fs.existsSync(file)) return new Response('not found', { status: 404 });
  const size = fs.statSync(file).size;
  const name = url.searchParams.get('name');
  const head: Record<string, string> = {
    'content-type': contentTypeOf(key),
    'accept-ranges': 'bytes',
    'cache-control': 'private, max-age=300',
    ...(name ? { 'content-disposition': `attachment; filename="${name.replace(/[^\w.-]/g, '_')}"` } : {}),
  };
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? '');
  if (range && (range[1] || range[2])) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    return new Response(Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream, { status: 206, headers: { ...head, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(end - start + 1) } });
  }
  return new Response(Readable.toWeb(fs.createReadStream(file)) as ReadableStream, { headers: { ...head, 'content-length': String(size) } });
}
