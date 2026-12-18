import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { ReelSpec, SAMPLE_SPEC } from '@launchreel/reel-template/spec';
import { CREATORS, MAX_HERO_MOVES, SLIDERS, Taste, heroMoves, recipe, writeRecipe, type Slider } from './taste';
import { styleProblems } from './validate';

const taste = (pos: Partial<Record<Slider, number>>, open: Slider[] = []): Taste =>
  Taste.parse({
    version: 1,
    sliders: Object.fromEntries(SLIDERS.map((k) => [k, { pos: pos[k] ?? 0, evidence: open.includes(k) ? 0 : 3, state: open.includes(k) ? 'open' : 'clear' }])),
  });

test('a taste with only open sliders keeps the default template', () => {
  const r = recipe(taste({}, [...SLIDERS]));
  assert.deepEqual(r.style, {});
  assert.deepEqual(r.mix, []);
});

test('a taste equal to a creator puts that creator first in the mix', () => {
  for (const name of ['MrBeast', 'MKBHD', 'Chamberlain']) {
    const r = recipe(taste(CREATORS[name]));
    assert.equal(r.mix[0].creator, name, `${name}: ${JSON.stringify(r.mix)}`);
  }
});

test('the example user of the skill: calm, warm, object first', () => {
  const r = recipe(taste({ D: 0.5, E: -0.5, P: 0.5, R: -1, M: 0, W: 0.5, S: -0.5, V: -0.5, F: 0 }));
  assert.ok(heroMoves(r.style).length <= MAX_HERO_MOVES);
  assert.notEqual(r.style.sound, 'playful');
  assert.notEqual(r.style.cut, 'whip');
  assert.equal(r.signature?.slider, 'W'); // the warmth is their own (skill, section 7)
});

test('an energetic, playful person gets energetic moves', () => {
  const r = recipe(taste({ D: -0.5, E: 1, P: -1, R: 0.5, M: 0, W: 0.5, S: 1, V: 0.5, F: 1 }));
  const values = Object.values(r.style);
  assert.ok(values.some((x) => ['punchline-zoom', 'playful', 'abrupt', 'stroke', 'inner-voice', 'whip'].includes(x as string)), JSON.stringify(r.style));
});

test('every recipe of 2000 random tastes: 2 hero moves or less, from different creators, and a valid spec', () => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let i = 0; i < 2000; i++) {
    const pos = Object.fromEntries(SLIDERS.map((k) => [k, Math.round(rnd() * 2) / 2])) as Record<Slider, number>;
    const open = SLIDERS.filter(() => rnd() > 0.7);
    const r = recipe(taste(pos, open));
    const hero = r.moves.filter((m) => m.key !== 'grade');
    assert.ok(hero.length <= MAX_HERO_MOVES);
    assert.equal(new Set(hero.map((m) => m.creator)).size, hero.length);
    const spec = { ...SAMPLE_SPEC, style: r.style };
    assert.equal(ReelSpec.safeParse(spec).success, true, JSON.stringify(r.style));
    assert.deepEqual(styleProblems(spec), []);
  }
});

test('a spec with 3 hero moves is rejected', () => {
  const spec = { ...SAMPLE_SPEC, style: { text: 'stroke', cut: 'whip', ending: 'abrupt', grade: 'film' } } as ReelSpec;
  assert.equal(styleProblems(spec).length, 1);
  assert.deepEqual(styleProblems({ ...spec, style: { text: 'stroke', cut: 'whip', grade: 'film' } }), []);
});

test('writeRecipe writes RECIPE.md only when the job has a taste', async () => {
  const job = await fs.mkdtemp(path.join(os.tmpdir(), 'taste-'));
  const agent = path.join(job, 'agent');
  await fs.mkdir(agent);
  assert.equal(await writeRecipe(job, agent), null);
  await fs.writeFile(path.join(job, 'taste.json'), JSON.stringify(taste({ D: 1, E: -1, P: 1, R: -1 })));
  const r = await writeRecipe(job, agent);
  assert.ok(r);
  const md = await fs.readFile(path.join(agent, 'RECIPE.md'), 'utf8');
  assert.match(md, /Put this in spec\.json/);
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(agent, 'recipe.json'), 'utf8')).style, r.style);
});
