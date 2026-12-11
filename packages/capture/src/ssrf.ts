// SSRF filter. The customer gives a URL and our server opens it in a browser.
// Without this filter, the URL can point at our own network (database, cloud metadata).
// This filter is the first layer. In production, also block private ranges at the
// network level (firewall on the capture container): DNS can change between check and use.
import dns from 'node:dns/promises';
import net from 'node:net';

export class UrlNotAllowed extends Error {
  constructor(public reason: string) {
    super(`URL not allowed: ${reason}`);
  }
}

const blocked = new net.BlockList();
for (const [addr, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) blocked.addSubnet(addr, bits, 'ipv4');
for (const [addr, bits] of [
  ['::', 128], ['::1', 128], ['64:ff9b::', 96], ['100::', 64], ['2001:db8::', 32],
  ['fc00::', 7], ['fe80::', 10], ['ff00::', 8],
] as const) blocked.addSubnet(addr, bits, 'ipv6');

export function isBlockedIp(ip: string): boolean {
  const v = net.isIP(ip);
  if (v === 0) return true;
  if (v === 6) {
    // IPv4-mapped (::ffff:a.b.c.d or ::ffff:hhhh:hhhh): check the IPv4 address inside.
    const m = /^::ffff:(?:(\d+\.\d+\.\d+\.\d+)|([0-9a-f]{1,4}):([0-9a-f]{1,4}))$/i.exec(ip);
    if (m) {
      const v4 = m[1] ?? [parseInt(m[2], 16) >> 8, parseInt(m[2], 16) & 255, parseInt(m[3], 16) >> 8, parseInt(m[3], 16) & 255].join('.');
      return blocked.check(v4, 'ipv4');
    }
    return blocked.check(ip, 'ipv6');
  }
  return blocked.check(ip, 'ipv4');
}

export type CheckOptions = {
  /** Only for local tests against a fixture site on 127.0.0.1. Never set it in production. */
  allowPrivate?: boolean;
  lookup?: (host: string) => Promise<string[]>;
};

const defaultLookup = async (host: string) => (await dns.lookup(host, { all: true, verbatim: true })).map((a) => a.address);

/** Returns the parsed URL, or throws UrlNotAllowed. */
export async function checkUrl(raw: string, opts: CheckOptions = {}): Promise<URL> {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    throw new UrlNotAllowed('not a valid URL');
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new UrlNotAllowed('only http and https');
  if (u.username || u.password) throw new UrlNotAllowed('no user or password in the URL');
  if (opts.allowPrivate) return u;
  if (u.port && u.port !== '80' && u.port !== '443') throw new UrlNotAllowed('only ports 80 and 443');
  const host = u.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (host === 'localhost' || /\.(localhost|local|internal|lan|home|corp)$/.test(host)) throw new UrlNotAllowed('private host name');
  if (net.isIP(host)) {
    if (isBlockedIp(host)) throw new UrlNotAllowed('private or reserved IP address');
    return u;
  }
  if (!host.includes('.')) throw new UrlNotAllowed('host name without a domain');
  let addrs: string[];
  try {
    addrs = await (opts.lookup ?? defaultLookup)(host);
  } catch {
    throw new UrlNotAllowed('host name does not resolve');
  }
  if (addrs.length === 0) throw new UrlNotAllowed('host name does not resolve');
  if (addrs.some(isBlockedIp)) throw new UrlNotAllowed('host resolves to a private or reserved IP address');
  return u;
}

/** A checker with a per-host cache, for the request filter of the browser. */
export function makeRequestGuard(opts: CheckOptions = {}) {
  const cache = new Map<string, Promise<boolean>>();
  return (requestUrl: string): Promise<boolean> => {
    let u: URL;
    try {
      u = new URL(requestUrl);
    } catch {
      return Promise.resolve(false);
    }
    if (u.protocol === 'data:' || u.protocol === 'blob:' || u.protocol === 'about:') return Promise.resolve(true);
    const key = `${u.protocol}//${u.host}`;
    let p = cache.get(key);
    if (!p) {
      p = checkUrl(key, opts).then(() => true, () => false);
      cache.set(key, p);
    }
    return p;
  };
}
