// The agent's working folder: the capture data, and the skills when the agent needs a copy.
// It lives inside the job folder (<job>/agent). SdkRunner and SessionRunner use the same folder.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pickColors } from '@launchreel/capture';
import { writeRecipe } from './taste';
import type { JobCtx } from './types';

const here = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(here, '../../..');
export const VENDOR_SKILLS = path.join(REPO_ROOT, 'vendor/video-projects/.claude/skills');
export const SAAS_SKILLS = path.join(REPO_ROOT, 'skills-saas');
export const SKILLS = ['video-producer', 'apple-show-video', 'sound-designer', 'video-critique'];
export const CRITIC_ROLES = ['creative-director', 'continuity-editor', 'sound-designer', 'scroll-viewer'];

export async function prepareWorkdir(ctx: JobCtx, opts: { copySkills: boolean }): Promise<string> {
  const dir = path.join(ctx.jobDir, 'agent');
  await fs.mkdir(dir, { recursive: true });
  if (opts.copySkills) {
    const skills = path.join(dir, '.claude/skills');
    await fs.mkdir(skills, { recursive: true });
    for (const s of SKILLS) await fs.cp(path.join(VENDOR_SKILLS, s), path.join(skills, s), { recursive: true });
    await fs.cp(path.join(SAAS_SKILLS, 'launchreel-director'), path.join(skills, 'launchreel-director'), { recursive: true });
  }
  const c = ctx.capture;
  await fs.writeFile(path.join(dir, 'capture.json'), JSON.stringify(c, null, 2));
  await fs.writeFile(path.join(dir, 'colors.json'), JSON.stringify(pickColors(c.colors.candidates), null, 2));
  const files = [c.shots.mobileHero.reelFile, c.shots.mobileFull.reelFile, ...c.shots.desktop.map((d) => d.reelFile), ...(c.logo ? [c.logo.file] : [])];
  for (const f of files) await fs.copyFile(path.join(ctx.jobDir, f), path.join(dir, f));
  // The taste of the user (path 1, --taste): RECIPE.md tells the agent which moves to use.
  await writeRecipe(ctx.jobDir, dir);
  return dir;
}
