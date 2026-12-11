import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = path.resolve(here, '../../..');
export const TEMPLATE_DIR = path.join(REPO_ROOT, 'packages/reel-template');
export const BUNDLE_DIR = process.env.REMOTION_BUNDLE_DIR || path.join(REPO_ROOT, 'packages/render/.bundle');
export const PYTHON_DIR = path.join(REPO_ROOT, 'packages/render/python');
export const SKILLS = path.join(REPO_ROOT, 'vendor/video-projects/.claude/skills');
export const SCRIPTS = {
  soundlibDir: path.join(SKILLS, 'sound-designer/scripts'),
  analyzeAudio: path.join(SKILLS, 'sound-designer/scripts/analyze_audio.py'),
  qcFrames: path.join(SKILLS, 'video-producer/scripts/qc_frames.py'),
  cutStrips: path.join(SKILLS, 'video-critique/scripts/cut_strips.py'),
  checkInputs: path.join(SKILLS, 'video-critique/scripts/check_inputs.py'),
  checkDirectorCard: path.join(SKILLS, 'video-producer/scripts/check_director_card.py'),
};

/** Chrome for Remotion. In Docker, `npx remotion browser ensure` installs it and this returns null. */
export function findBrowser(): string | null {
  if (process.env.REMOTION_BROWSER_EXECUTABLE) return process.env.REMOTION_BROWSER_EXECUTABLE;
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (!base || !fs.existsSync(base)) return null;
  for (const d of fs.readdirSync(base).filter((n) => n.startsWith('chromium_headless_shell-')).sort().reverse()) {
    const sub = path.join(base, d);
    for (const s of fs.readdirSync(sub)) {
      const p = path.join(sub, s, 'chrome-headless-shell');
      if (fs.existsSync(p)) return p;
      const q = path.join(sub, s, 'headless_shell');
      if (fs.existsSync(q)) return q;
    }
  }
  return null;
}
