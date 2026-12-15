<p align="center"><img src="docs/img/hero.png" alt="launchreel: paste a URL, get a 20 s vertical launch reel" width="100%"></p>

<p align="center">
  <b>URL in. Launch reel out.</b> 1080 × 1920 · 20 s · keynote style · no Blender.<br>
  <a href="#how-it-works">How it works</a> · <a href="#the-parts">The parts</a> · <a href="#backend-effect">Backend</a> · <a href="#use-it-with-claude">Use it with Claude</a> · <a href="#run-it-locally">Run it</a> · <a href="docs/saas-plan.md">Plan and decisions</a>
</p>

<p align="center">
  <a href="docs/video/launchreel.mp4"><img src="docs/img/launchreel.gif" alt="17 s animation: a URL goes through the 7 states and becomes a reel" width="100%"></a><br>
  <sub>17 s tour. Click it for the 1080p MP4.</sub>
</p>

## How it works

<img src="docs/img/pipeline.png" alt="The 7 states of a job, from capture to done" width="100%">

| # | State | What happens | Code |
| --- | --- | --- | --- |
| 1 | `capturing` | Playwright opens the URL (SSRF filter), takes desktop and mobile screenshots, logo, colors, texts. From Claude, photos and clips of the user can be the source too (`--materials`) | `packages/capture` |
| 2 | `drafting_cards` | The agent writes 2 Director's cards | `packages/agent` |
| 3 | `awaiting_choice` | The customer chooses 1 card on the web. That click is the approval of the card | `apps/web` |
| 4 | `scripting` | Gate `check_director_card.py`, then shot list + `ReelSpec` JSON, then the music | `apps/worker/src/stages.ts` |
| 5 | `critiquing` | Previz render, measurements, 1 critique round, fixes to the spec | same |
| 6 | `rendering` | `@remotion/renderer` → MP4 → delivery checks → storage | `packages/render` |
| 7 | `done` | Email with the link. Files are deleted after 30 days | `apps/worker/src/handlers.ts` |

The agent writes JSON only (`ReelSpec` in `packages/reel-template/src/spec.ts`, or `EditSpec` in `edit-spec.ts` for the feed formats). The Remotion template is fixed code. No customer code runs.

## The parts

<img src="docs/img/system.png" alt="Deployment: Caddy, web, Postgres and worker on 1 Droplet; Claude API, Spaces and the customer site outside" width="100%">

1 DigitalOcean Droplet with Docker Compose (`infra/`). Postgres holds the tables and the pg-boss queue. No Redis.

## Backend: Effect

<img src="docs/img/worker.png" alt="Worker: stages ask for services, Layers supply them, typed errors decide the retry" width="100%">

The worker (`apps/worker`) is written with [Effect](https://effect.website) 4.

| File | What it holds |
| --- | --- |
| `src/errors.ts` | Typed errors (`UrlRefused`, `GateFailed`, `DeliveryFailed`, `JobNotReady`, `StepFailed`). Each one says if a retry can help and what the customer sees |
| `src/services.ts` | Services and Layers: `Settings`, `Agent`, `Studio` (capture, music, render, gates), `JobFiles`, `Jobs` (database, queue, email), `JobLog` |
| `src/stages.ts` | The 6 stages as Effect programs. They ask for services; they have no database code |
| `src/handlers.ts` | pg-boss gives a job, an Effect program does the work. A retryable error goes back to pg-boss (durable retry). Any other error sets the state `error` |
| `src/stages.test.ts` | Stage tests with fake Layers (no browser, no render, no database) |

The libraries under the worker (`packages/*`) and the Next.js server code are plain async code. pg-boss is still the queue.

## Use it with Claude

Open the repo in [Claude Code](https://claude.com/claude-code). Claude reads [`CLAUDE.md`](CLAUDE.md) and picks 1 of 2 paths:

| Path | Say to Claude | Result |
| --- | --- | --- |
| [1. Use it from Claude](docs/claude/path-1-use-from-claude.md) | *"Make a video of https://your-site.com."* | Claude sets up the project and makes the MP4 on this machine. No database, no server |
| [2. Build the platform](docs/claude/path-2-build-the-platform.md) | *"Build the launchreel platform."* | The SaaS runs on this machine (web, worker, queue, emails), then on 1 DigitalOcean Droplet |

The first time you ask for a video, Claude [welcomes you](.claude/skills/welcome/SKILL.md): it asks what you have (a site, videos, photos or only an idea), your goal and your platform (LinkedIn, Instagram, TikTok, YouTube Shorts), tells you what you get, and can learn your style from your old posts. Claude keeps your profile between sessions. With your agreement, it saves it in a separate branch (`launchreel-profile`) of your private repo. Say "skip" to go straight to the video.

If you only ask for a video, Claude uses path 1. A video from Claude needs no API key. For the platform, Claude asks for keys and domains. It does not guess them. Put keys in `.env` or the environment, not in the chat.

## Run it locally

Needs: Node 22, pnpm, Python 3 (`pip install numpy scipy soundfile pyloudnorm pedalboard mido librosa matplotlib pillow`), ffmpeg, Postgres 16, Chromium for Playwright (`pnpm exec playwright install chromium`).

```sh
pnpm install
pnpm sync-vendor --check          # vendor/ matches vendor.lock.json
pnpm test                         # unit tests

# One URL, no database, no web:
node scripts/serve-fixture.mjs &  # test site on http://127.0.0.1:4321/
CAPTURE_ALLOW_PRIVATE=1 pnpm e2e http://127.0.0.1:4321/
pnpm e2e https://your-site.com    # a real URL
pnpm e2e --materials ./my-files   # no site: photos, clips and brief.json (docs/claude/path-1-use-from-claude.md, step 1.7)
pnpm e2e --materials ./my-files --format montage   # a feed edit: full-screen cuts on the beat. Or --format dump (step 1.8)

# The whole SaaS:
createdb launchreel && pnpm migrate
pnpm worker &                     # queue worker
pnpm web                          # http://localhost:3000
node scripts/web-smoke.mjs        # browser test of the customer flow
```

Without `SMTP_URL`, emails stay in the `emails` table. In development the "check your email" page shows the login link.

### The real agent

`AGENT_MODE` selects who writes the cards and the script:

| Mode | Who writes | Use it for |
| --- | --- | --- |
| `fixture` (default) | Fixed rules, no LLM | Tests only |
| `session` | The Claude session that runs `pnpm e2e`. The run waits for each file and checks it. No API key | A video from Claude (path 1) |
| `sdk` | A separate agent (Claude Agent SDK). It needs `ANTHROPIC_API_KEY` | The SaaS worker (path 2) |

```sh
AGENT_MODE=session pnpm e2e https://your-site.com   # from a Claude session
AGENT_MODE=sdk ANTHROPIC_API_KEY=... pnpm e2e https://your-site.com
```

## Skills and assets from video-projects

`turcomartin/video-projects` is read-only for this repo. `vendor.lock.json` pins a commit and a list of paths. `pnpm sync-vendor` copies them into `vendor/video-projects/` (committed). `pnpm sync-vendor --update` moves to the newest commit. Do not edit `vendor/` by hand: SaaS changes go in `skills-saas/`.

## What is tested and what is not

| Part | Status |
| --- | --- |
| Capture, spec, music, previz, critique gates, render, delivery checks | Tested end to end on the fixture site |
| Queue (pg-boss), states, emails to the outbox, local storage | Tested with Postgres 16 |
| Failure paths: refused URL (no retry), failed step (1 retry, then `error`) | Tested with the queue |
| Web flow on a phone viewport (`scripts/web-smoke.mjs`) | 14 checks pass |
| `SdkRunner` (Claude Agent SDK) | Type-checked only. Not run: no API key in the build workspace |
| `SpacesStorage`, SMTP sending | Not run: no bucket and no SMTP server in the build workspace |
| `infra/Dockerfile`, `infra/docker-compose.yml` | Not run: no Docker daemon in the build workspace |
| A real customer URL | Not run: the build workspace has no open internet |
| How the music sounds | Measured with `analyze_audio.py`. Nobody listened to it |

## The README graphics

The images in `docs/img/` and the video in `docs/video/` are drawn with Python Cairo. The colors and the font (Work Sans) come from `apps/web/src/app/globals.css`. ffmpeg encodes the video. To draw them again:

```sh
pip install pycairo
cp packages/reel-template/public/fonts/WorkSans-Variable.ttf ~/.local/share/fonts/ && fc-cache -f
python3 scripts/readme-graphics.py   # PNGs
python3 scripts/readme-video.py      # MP4 + GIF preview (needs ffmpeg)
```

## License notes

- Remotion: free for individuals and for companies of up to 3 people. A company of 4 or more needs a Company License (see remotion.dev/license).
- Work Sans: OFL (`packages/reel-template/public/fonts/`).
- The soundtrack is synthesized by `packages/render/python/music.py`. No samples.
