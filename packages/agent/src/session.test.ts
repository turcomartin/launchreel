import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import type { Capture } from '@launchreel/capture';
import { FixtureRunner } from './fixture';
import { SessionRunner, waitForJson } from './session';

const shot = (n: string) => ({ file: `${n}.png`, reelFile: `${n}.jpg`, w: 1208, h: 2000, label: 'Features' });
const cap: Capture = {
  version: 1,
  url: 'https://brisa.example/',
  finalUrl: 'https://brisa.example/',
  capturedAt: '2026-12-11T00:00:00Z',
  lang: 'en',
  brand: { name: 'Brisa', candidates: ['Brisa'] },
  title: 'Brisa | Scheduling for small clinics',
  description: 'Book patients in seconds, send reminders, and fill empty slots.',
  texts: { h1: ['Full calendars, calm front desks.'], h2: ['Everything the front desk needs', 'Simple pricing'], buttons: ['Start free'], nav: ['Features', 'Results', 'Pricing'], paragraphs: [] },
  colors: { background: '#f7faf9', candidates: [{ hex: '#0f766e', weight: 6, source: 'theme-color' }, { hex: '#f59e0b', weight: 4, source: 'button background' }] },
  shots: { desktop: [shot('desktop-1'), shot('desktop-2')], mobileHero: shot('mobile-hero'), mobileFull: shot('mobile-full') },
  blockedRequests: 0,
};

/** A job folder with the capture files. `later` plays Claude: it writes a file after a short time. */
async function job() {
  const jobDir = await fs.mkdtemp(path.join(os.tmpdir(), 'session-'));
  for (const f of ['desktop-1.jpg', 'desktop-2.jpg', 'mobile-hero.jpg', 'mobile-full.jpg']) await fs.writeFile(path.join(jobDir, f), 'x');
  const lines: string[] = [];
  const runner = new SessionRunner({ pollMs: 10, timeoutSec: 5, log: (m) => lines.push(m) });
  const later = (rel: string, body: unknown, ms = 40) => setTimeout(() => void fs.writeFile(path.join(jobDir, 'agent', rel), typeof body === 'string' ? body : JSON.stringify(body)), ms);
  return { ctx: { jobDir, capture: cap }, runner, lines, later };
}
const fixture = new FixtureRunner();

test('session: waits for cards.json, writes the task, and returns the cards of the session', async () => {
  const { ctx, runner, lines, later } = await job();
  const { cards } = await fixture.draftCards(ctx);
  later('cards.json', cards);
  const r = await runner.draftCards(ctx);
  assert.deepEqual(r.cards, cards);
  assert.equal(r.usage.engine, 'session');
  assert.match(await fs.readFile(path.join(ctx.jobDir, 'agent/TASK.md'), 'utf8'), /phase 1/);
  assert.ok(lines.some((l) => l.includes('WAITING')) && lines.some((l) => l.includes('accepted')));
  assert.ok(await fs.stat(path.join(ctx.jobDir, 'agent/capture.json')));
});

test('session: a file that fails the checks is not used; the next file is', async () => {
  const { ctx, runner, lines, later } = await job();
  const { cards } = await fixture.draftCards(ctx);
  later('cards.json', [cards[0]], 30); // 1 card only
  later('cards.json', cards, 300);
  const r = await runner.draftCards(ctx);
  assert.deepEqual(r.cards, cards);
  assert.ok(lines.some((l) => l.includes('REJECTED')));
  await assert.rejects(fs.stat(path.join(ctx.jobDir, 'agent/PROBLEMS.txt'))); // deleted after the valid file
});

test('session: a spec with text that is not on the site is rejected', async () => {
  const { ctx, runner, lines, later } = await job();
  const card = (await fixture.draftCards(ctx)).cards[0];
  const { spec } = await fixture.writeSpec(ctx, card);
  const bad = structuredClone(spec);
  bad.scenes.end.title = 'Best clinic app in the world';
  later('shotlist.md', '| start | shot |', 10);
  later('spec.json', bad, 30);
  later('spec.json', spec, 300);
  const r = await runner.writeSpec(ctx, card);
  assert.deepEqual(r.spec, spec);
  assert.match(r.shotList, /start/);
  assert.ok(lines.some((l) => l.includes('REJECTED')));
});

test('session: critique rejects a new spec that is not valid, then takes the fixes with a valid spec', async () => {
  const { ctx, runner, lines, later } = await job();
  const card = (await fixture.draftCards(ctx)).cards[0];
  const { spec } = await fixture.writeSpec(ctx, card);
  const inputs = path.join(ctx.jobDir, 'critique');
  await fs.mkdir(inputs, { recursive: true });
  await fs.writeFile(path.join(inputs, 'brief.md'), 'brief');
  const bad = structuredClone(spec);
  bad.scenes.end.title = 'Not on the site at all';
  const good = structuredClone(spec);
  good.scenes.phone!.scroll = 0;
  const fixes = [{ role: 'scroll-viewer', issue: 'the phone scrolls too far', change: 'phone.scroll to 0', field: 'scenes.phone.scroll' }];
  later('spec.json', bad, 150);
  later('critique/fixes.json', fixes, 300);
  later('spec.json', good, 600);
  later('critique/fixes.json', fixes, 750);
  const r = await runner.critique(ctx, card, spec, { dir: inputs, audioReport: '' });
  assert.equal(r.fixes.length, 1);
  assert.equal(r.spec.scenes.phone?.scroll, 0);
  assert.ok(lines.some((l) => l.includes('REJECTED')));
  assert.equal(await fs.readFile(path.join(ctx.jobDir, 'agent/critique/brief.md'), 'utf8'), 'brief');
});

test('session: stops with an error when no file comes', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'session-'));
  await assert.rejects(waitForJson(path.join(dir, 'x.json'), () => ({ problems: [] }), { pollMs: 10, timeoutSec: 0.1, log: () => {} }), /no valid x\.json/);
});
