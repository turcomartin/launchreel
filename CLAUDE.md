# launchreel: instructions for Claude

launchreel turns a URL, or the photos and clips of a user, into a 20 s vertical launch reel (1080 × 1920). A user with only an idea gets a custom video in path 1. Read `README.md` for the parts and `docs/saas-plan.md` for the decisions.

## Start here: welcome the user

A hook tells you at the start of the session if the user has a profile (`.launchreel/profile/`).

- No profile, and the user wants a video: run the `welcome` skill first. It greets the user, agrees on the material (a URL, videos, photos, an idea), the goal, the platform and the expectations, and can learn the style of the user.
- A profile exists: read it and confirm it in 1 line.
- After each change to the profile, run `scripts/profile.sh save`. Never `git add` the profile to a work branch.
- Skip the welcome step for code changes and for path 2.

## Pick a path

There are 2 paths. Read the file of the path before you start it.

| The user says | Path | File |
| --- | --- | --- |
| "make a video of <url>", "make a reel", "make an ad from my clips or photos", "set up launchreel", "try it" | 1. Use it from Claude: make reels on this machine | [docs/claude/path-1-use-from-claude.md](docs/claude/path-1-use-from-claude.md) |
| "build the platform", "run the SaaS", "deploy launchreel" | 2. Build the platform: web, worker, queue, emails, server | [docs/claude/path-2-build-the-platform.md](docs/claude/path-2-build-the-platform.md) |

- If the user only asks for a video, use path 1. Do not build the platform for 1 video.
- If the request does not fit 1 path, ask the user.
- Path 2 needs everything from path 1. Do path 1 first.

## Rules for every path

- Write in Simplified Technical English: short sentences, 1 instruction per sentence, active voice.
- Do not edit `vendor/`. It is a copy of `turcomartin/video-projects`. Put SaaS changes in `skills-saas/`. `pnpm sync-vendor --check` must pass.
- The agent writes JSON only (`ReelSpec` in `packages/reel-template/src/spec.ts`, or `EditSpec` in `edit-spec.ts`). Do not add code that runs customer code.
- A file of a user never goes in a reel as it is. `materials.ts` makes each photo and each clip again and gives it a new name. Keep it that way.
- Never set `CAPTURE_ALLOW_PRIVATE` in production. It turns off the SSRF filter for 127.0.0.1.
- Never commit `.env`. Never put keys in chat or in files. Ask the user to set them.
- `apps/web` uses a new Next.js. Read `apps/web/AGENTS.md` before you change it.
- Report what you ran and what you did not run. Use the format of the "Evidence" and "Gaps" sections in PR #2 and PR #3.

## Where things are

| Task | Start here |
| --- | --- |
| The test reel of path 1 (make it 1 time, not in each session) | `scripts/setup-proof.sh`, path 1 step 1.4 |
| A pipeline stage | `apps/worker/src/stages.ts`, tests in `stages.test.ts` |
| Errors and retries | `apps/worker/src/errors.ts`, `handlers.ts` |
| The look of the reel | `packages/reel-template/src/` (Remotion) |
| What the agent writes | `packages/agent/`, `skills-saas/launchreel-director/SKILL.md` |
| A video with no API key: the Claude session is the agent | `AGENT_MODE=session`, `packages/agent/src/session.ts`, path 1 step 1.6 |
| The welcome step, the brief and the style profile of the user, path 1 only | Skills in `.claude/skills/`: `welcome`, `style-analyst` (the user has samples), `style-discovery` (no samples) |
| Keeping the profile between sessions | `scripts/profile.sh`, the hook in `.claude/settings.json`, `welcome` skill sections 6 and 7 |
| An ad for Reels, TikTok or Shorts (not a demo), or a video from only an idea, path 1 only | The `ad-prep` skill (`.claude/skills/ad-prep/SKILL.md`). Do it before the cards |
| Faceless content: script first, text in groups of words on the beat, no voice, path 1 only | The `faceless` skill (`.claude/skills/faceless/SKILL.md`), `"type": "words"` in `edit-spec.ts` |
| Capture and the SSRF filter | `packages/capture/src/` |
| Photos and clips of the user in the fixed template, path 1 only | `packages/capture/src/materials.ts`, `pnpm e2e --materials <folder>`, path 1 step 1.7 |
| A feed format (`montage`, `dump`): cuts on the beat, path 1 only. The `keynote` format is the Apple-style intro | `packages/reel-template/src/edit-spec.ts` and `Edit.tsx`, `pnpm e2e --materials <folder> --format montage`, path 1 step 1.8. A carousel of images from the same spec: `pnpm carousel <job folder>`. Images for a post in the sizes of Instagram and LinkedIn: `pnpm stills <job folder> [instagram\|linkedin\|all]` |
| Database and states | `packages/db/` |
| Web pages | `apps/web/src/app/` |
| README graphics and video | `scripts/readme-graphics.py`, `scripts/readme-video.py` |
