// Capture: open the customer's URL and take what the reel needs. No LLM here.
// Base: vendor/video-projects/.claude/skills/apple-show-video/templates/scripts/shoot.cjs
// Changes for the SaaS: no fixed section ids, SSRF filter, logo + colors + texts, capture.json.
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium, type BrowserContext, type Page } from 'playwright';
import sharp from 'sharp';
import type { Media } from './materials';
import { checkUrl, makeRequestGuard, type CheckOptions } from './ssrf';

export type Shot = { file: string; reelFile: string; w: number; h: number; label?: string };
export type ColorCandidate = { hex: string; weight: number; source: string };
export type Capture = {
  version: 1;
  url: string;
  finalUrl: string;
  capturedAt: string;
  lang: string;
  brand: { name: string; candidates: string[] };
  title: string;
  description: string;
  texts: { h1: string[]; h2: string[]; buttons: string[]; nav: string[]; paragraphs: string[] };
  colors: { background: string; candidates: ColorCandidate[] };
  logo?: { file: string; bg: string; w: number; h: number };
  /** Screenshots of the site. With no site (materials only), `desktop` is empty and the mobile shots are not there. */
  shots: { desktop: Shot[]; mobileHero?: Shot; mobileFull?: Shot };
  /** Photos and clips that the user gave (materials.ts). */
  media?: Media[];
  /** Words that the user gave for the screen (brief.json of the materials). */
  userLines?: string[];
  blockedRequests: number;
};

export type CaptureOptions = CheckOptions & { timeoutMs?: number; log?: (m: string) => void };

const DESKTOP = { width: 1440, height: 900, scale: 2 };
const MOBILE = { width: 390, height: 844, scale: 3 };
const MOBILE_FULL_SCREENS = 6;

/** Runs in the page. Hides floating UI (cookie bars, chat bubbles, popups). Keeps a top header. */
function hideFloatingUi() {
  const words = /cookie|consent|gdpr|onetrust|chat|intercom|crisp|drift|hubspot|tawk|zendesk|popup|modal|newsletter|subscribe|banner|toast|notification/i;
  let hidden = 0;
  for (const el of Array.from(document.querySelectorAll<HTMLElement>('body *'))) {
    const cs = getComputedStyle(el);
    if (cs.position !== 'fixed' && cs.position !== 'sticky') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const isTopBar = r.top <= 8 && r.height < 160 && r.width > innerWidth * 0.6;
    const named = words.test(el.id + ' ' + el.className + ' ' + (el.getAttribute('aria-label') ?? ''));
    const atBottom = r.bottom >= innerHeight - 8 && r.top > innerHeight * 0.4;
    const cover = cs.position === 'fixed' && r.width > innerWidth * 0.9 && r.height > innerHeight * 0.9;
    if (named || (atBottom && !isTopBar) || cover) {
      el.style.setProperty('display', 'none', 'important');
      hidden++;
    }
  }
  document.documentElement.style.setProperty('overflow', 'auto', 'important');
  document.body.style.setProperty('overflow', 'auto', 'important');
  return hidden;
}

/** Runs in the page. Reads texts, colors and section positions. */
function extract() {
  const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
  const visible = (el: Element) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && Number(cs.opacity) > 0.1;
  };
  const uniq = (a: string[], max: number, maxLen: number) => Array.from(new Set(a.filter((s) => s.length >= 2 && s.length <= maxLen))).slice(0, max);
  const texts = (sel: string, max: number, maxLen: number) => uniq(Array.from(document.querySelectorAll(sel)).filter(visible).map((e) => clean((e as HTMLElement).innerText)), max, maxLen);
  const meta = (sel: string) => clean(document.querySelector(sel)?.getAttribute('content'));

  const toHex = (c: string): string | null => {
    const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+%?))?/.exec(c);
    if (!m) return /^#[0-9a-f]{6}$/i.test(c.trim()) ? c.trim().toLowerCase() : null;
    const alpha = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    if (alpha < 0.5) return null;
    return '#' + [m[1], m[2], m[3]].map((v) => Math.round(Number(v)).toString(16).padStart(2, '0')).join('');
  };
  const colors: { hex: string; weight: number; source: string }[] = [];
  const add = (c: string | null | undefined, weight: number, source: string) => {
    const hex = c ? toHex(c) : null;
    if (hex) colors.push({ hex, weight, source });
  };
  add(meta('meta[name="theme-color"]'), 6, 'theme-color');
  const root = getComputedStyle(document.documentElement);
  for (const name of Array.from(document.styleSheets).flatMap((s) => {
    try {
      return Array.from(s.cssRules).flatMap((r) => (r instanceof CSSStyleRule && /^(:root|html|body)$/.test(r.selectorText) ? Array.from(r.style).filter((p) => p.startsWith('--')) : []));
    } catch {
      return [];
    }
  })) {
    if (/primary|brand|accent|main/i.test(name)) add(root.getPropertyValue(name).trim(), 5, `var ${name}`);
  }
  for (const el of Array.from(document.querySelectorAll('a, button, [role="button"], [class*="btn" i], [class*="button" i]')).filter(visible).slice(0, 300)) {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const isButton = r.height >= 28 && r.height <= 90 && r.width >= 60 && r.width <= 420;
    if (isButton) add(cs.backgroundColor, 4, 'button background');
    add(cs.color, isButton ? 0.5 : 1, 'link color');
    add(cs.borderTopColor, 0.3, 'border');
  }
  for (const el of Array.from(document.querySelectorAll('h1, h2, h1 *, h2 *, svg [fill], [class*="gradient" i], [class*="highlight" i]')).filter(visible).slice(0, 200)) {
    const cs = getComputedStyle(el);
    add(cs.color, 1.5, 'heading color');
    add(cs.fill, 0.5, 'svg fill');
  }
  let bg = '#ffffff';
  for (const el of [document.body, document.documentElement]) {
    const h = toHex(getComputedStyle(el).backgroundColor);
    if (h) {
      bg = h;
      break;
    }
  }

  // Sections: blocks with a heading, at least 60 % of a screen apart.
  const sections: { top: number; label: string }[] = [];
  for (const h of Array.from(document.querySelectorAll('h1, h2, h3')).filter(visible)) {
    const label = clean((h as HTMLElement).innerText);
    if (label.length < 2 || label.length > 80) continue;
    let box: Element = h;
    for (let i = 0; i < 6 && box.parentElement && box.parentElement !== document.body; i++) {
      box = box.parentElement;
      if (/^(SECTION|ARTICLE|MAIN|HEADER|FOOTER)$/.test(box.tagName) || box.getBoundingClientRect().height > innerHeight * 0.5) break;
    }
    if (box.closest('footer, nav')) continue;
    const top = Math.max(0, Math.round(box.getBoundingClientRect().top + scrollY));
    if (sections.every((s) => Math.abs(s.top - top) > innerHeight * 0.45)) sections.push({ top, label });
  }

  const title = clean(document.title);
  const site = meta('meta[property="og:site_name"]') || meta('meta[name="application-name"]');
  const parts = title.split(/\s[|·—–-]\s|: /).map(clean).filter(Boolean);
  const host = location.hostname.replace(/^www\./, '').split('.')[0];
  return {
    lang: document.documentElement.lang || '',
    title,
    description: meta('meta[name="description"]') || meta('meta[property="og:description"]'),
    brandCandidates: uniq([site, ...parts.sort((a, b) => a.length - b.length), host.charAt(0).toUpperCase() + host.slice(1)], 6, 40),
    texts: {
      h1: texts('h1', 5, 120),
      h2: texts('h2', 12, 120),
      buttons: texts('a[class*="btn" i], a[class*="button" i], button, [role="button"]', 12, 32),
      nav: texts('nav a, header a', 12, 28),
      paragraphs: texts('main p, section p, header p, p', 12, 220),
    },
    colors: { background: bg, candidates: colors },
    sections,
    pageHeight: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
  };
}

/** Runs in the page. Marks the best logo element and returns its background. */
function findLogo() {
  const sels = [
    'header a[href="/"] img', 'header a[href="/"] svg', 'header img[alt*="logo" i]', 'header [class*="logo" i] img', 'header [class*="logo" i] svg',
    'nav a[href="/"] img', 'nav a[href="/"] svg', 'nav [class*="logo" i] img', 'nav [class*="logo" i] svg', 'header [class*="brand" i] img', 'header [class*="brand" i] svg',
    'img[alt*="logo" i]', 'img[class*="logo" i]', 'img[src*="logo" i]', '[class*="logo" i] svg', 'header img', 'header svg', 'nav img',
  ];
  for (const sel of sels) {
    for (const el of Array.from(document.querySelectorAll(sel))) {
      const r = el.getBoundingClientRect();
      if (r.width < 16 || r.height < 16 || r.width > 420 || r.height > 220 || r.top > 400) continue;
      let bg = '';
      for (let p: Element | null = el; p; p = p.parentElement) {
        const c = getComputedStyle(p).backgroundColor;
        const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.]+))?/.exec(c);
        if (m && (m[4] === undefined || Number(m[4]) > 0.5)) {
          bg = '#' + [m[1], m[2], m[3]].map((v) => Math.round(Number(v)).toString(16).padStart(2, '0')).join('');
          break;
        }
      }
      el.setAttribute('data-launchreel-logo', '1');
      return { bg: bg || '#ffffff' };
    }
  }
  return null;
}

async function open(ctx: BrowserContext, url: string, timeoutMs: number): Promise<Page> {
  const page = await ctx.newPage();
  page.setDefaultTimeout(timeoutMs);
  await page.goto(url, { waitUntil: 'load', timeout: timeoutMs });
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  // Scroll through the page once so lazy images load, then go back to the top.
  await page.evaluate(async () => {
    const h = Math.min(document.documentElement.scrollHeight, 12000);
    for (let y = 0; y < h; y += 600) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    scrollTo(0, 0);
  });
  await page.waitForTimeout(600);
  await page.evaluate(hideFloatingUi);
  return page;
}

const cut = (s: string, max: number) => {
  if (s.length <= max) return s;
  const t = s.slice(0, max + 1);
  const i = t.lastIndexOf(' ');
  return (i > max * 0.5 ? t.slice(0, i) : s.slice(0, max)).replace(/[\s,;:.–—-]+$/, '');
};

async function reelCopy(dir: string, file: string, width: number): Promise<Shot> {
  const reelFile = file.replace(/\.png$/, '.jpg');
  const info = await sharp(path.join(dir, file)).resize({ width, withoutEnlargement: true }).flatten({ background: '#ffffff' }).jpeg({ quality: 88 }).toFile(path.join(dir, reelFile));
  return { file, reelFile, w: info.width, h: info.height };
}

export async function capture(rawUrl: string, outDir: string, opts: CaptureOptions = {}): Promise<Capture> {
  const log = opts.log ?? (() => {});
  const timeoutMs = opts.timeoutMs ?? 30000;
  const url = await checkUrl(rawUrl, opts);
  const guard = makeRequestGuard(opts);
  await fs.mkdir(outDir, { recursive: true });
  let blockedRequests = 0;

  const browser = await chromium.launch({ args: ['--disable-dev-shm-usage'] });
  try {
    const newCtx = async (v: { width: number; height: number; scale: number }, mobile: boolean) => {
      const ctx = await browser.newContext({
        viewport: { width: v.width, height: v.height },
        deviceScaleFactor: v.scale,
        isMobile: mobile,
        hasTouch: mobile,
        serviceWorkers: 'block',
        acceptDownloads: false,
        ...(mobile ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' } : {}),
      });
      // tsx (esbuild) wraps named functions with __name(). The page does not have it: define it.
      await ctx.addInitScript('globalThis.__name = globalThis.__name || ((f) => f);');
      await ctx.route('**/*', async (route) => {
        if (await guard(route.request().url())) return route.continue();
        blockedRequests++;
        return route.abort('blockedbyclient');
      });
      return ctx;
    };

    // ---- desktop ----
    const dctx = await newCtx(DESKTOP, false);
    const dpage = await open(dctx, url.href, timeoutMs);
    const finalUrl = dpage.url();
    await checkUrl(finalUrl, opts); // a redirect must also be public
    const data = await dpage.evaluate(extract);
    log(`desktop: ${data.sections.length} sections, ${data.colors.candidates.length} color samples`);

    const tops: { top: number; label: string }[] = [{ top: 0, label: cut(data.brandCandidates[0] ?? data.texts.h1[0] ?? 'Home', 28) }];
    for (const s of data.sections) {
      if (tops.length >= 3) break;
      if (s.top > DESKTOP.height * 0.45 && tops.every((t) => Math.abs(t.top - s.top) > DESKTOP.height * 0.45)) tops.push({ top: s.top, label: cut(s.label, 28) });
    }
    for (let i = 1; tops.length < 3 && i * DESKTOP.height < data.pageHeight - DESKTOP.height * 0.5; i++) {
      const top = i * DESKTOP.height;
      if (tops.every((t) => Math.abs(t.top - top) > DESKTOP.height * 0.6)) tops.push({ top, label: cut(data.texts.nav[i] ?? data.texts.h2[i - 1] ?? tops[0].label, 28) });
    }
    const desktop: Shot[] = [];
    for (const [i, t] of tops.entries()) {
      await dpage.evaluate((y) => scrollTo(0, Math.max(0, y - 40)), t.top);
      await dpage.waitForTimeout(500);
      const file = `desktop-${i + 1}.png`;
      await dpage.screenshot({ path: path.join(outDir, file) });
      desktop.push({ ...(await reelCopy(outDir, file, 1880)), label: t.label });
    }

    // ---- logo ----
    let logo: Capture['logo'];
    await dpage.evaluate(() => scrollTo(0, 0));
    const found = await dpage.evaluate(findLogo);
    if (found) {
      try {
        const buf = await dpage.locator('[data-launchreel-logo="1"]').first().screenshot({ omitBackground: true, timeout: 5000 });
        const info = await sharp(buf).png().toFile(path.join(outDir, 'logo.png'));
        logo = { file: 'logo.png', bg: found.bg, w: info.width, h: info.height };
      } catch (e) {
        log(`logo: element screenshot failed (${(e as Error).message.split('\n')[0]})`);
      }
    }
    await dctx.close();

    // ---- mobile ----
    const mctx = await newCtx(MOBILE, true);
    const mpage = await open(mctx, url.href, timeoutMs);
    await mpage.screenshot({ path: path.join(outDir, 'mobile-hero.png') });
    const mh = await mpage.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
    await mpage.screenshot({
      path: path.join(outDir, 'mobile-full.png'),
      fullPage: true,
      clip: { x: 0, y: 0, width: MOBILE.width, height: Math.min(mh, MOBILE.height * MOBILE_FULL_SCREENS) },
    });
    await mctx.close();
    const mobileHero = await reelCopy(outDir, 'mobile-hero.png', 1208);
    const mobileFull = await reelCopy(outDir, 'mobile-full.png', 1208);

    const cap: Capture = {
      version: 1,
      url: url.href,
      finalUrl,
      capturedAt: new Date().toISOString(),
      lang: data.lang,
      brand: { name: data.brandCandidates[0] ?? url.hostname, candidates: data.brandCandidates },
      title: data.title,
      description: data.description,
      texts: data.texts,
      colors: data.colors,
      logo,
      shots: { desktop, mobileHero, mobileFull },
      blockedRequests,
    };
    await fs.writeFile(path.join(outDir, 'capture.json'), JSON.stringify(cap, null, 2));
    return cap;
  } finally {
    await browser.close();
  }
}
