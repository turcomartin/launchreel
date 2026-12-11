# launchreel

SaaS: the customer pastes the URL of a site or app and gets a 20 s vertical launch reel (1080 × 1920, keynote style). No Blender.

Architecture and decisions: [docs/saas-plan.md](docs/saas-plan.md).

## How it works

| # | State | What happens | Code |
| --- | --- | --- | --- |
| 1 | `capturing` | Playwright opens the URL (SSRF filter), takes desktop and mobile screenshots, logo, colors, texts | `packages/capture` |
| 2 | `drafting_cards` | The agent writes 2 Director's cards | `packages/agent` |
| 3 | `awaiting_choice` | The customer chooses 1 card on the web. That click is the approval of the card | `apps/web` |
| 4 | `scripting` | Gate `check_director_card.py`, then shot list + `ReelSpec` JSON, then the music | `apps/worker/src/stages.ts` |
| 5 | `critiquing` | Previz render, measurements, 1 critique round, fixes to the spec | same |
| 6 | `rendering` | `@remotion/renderer` → MP4 → delivery checks → storage | `packages/render` |
| 7 | `done` | Email with the link. Files are deleted after 30 days | `apps/worker/src/handlers.ts` |

## Backend: Effect

The worker (`apps/worker`) is written with [Effect](https://effect.website) 4.

| File | What it holds |
| --- | --- |
| `src/errors.ts` | Typed errors (`UrlRefused`, `GateFailed`, `DeliveryFailed`, `JobNotReady`, `StepFailed`). Each one says if a retry can help and what the customer sees |
| `src/services.ts` | Services and Layers: `Settings`, `Agent`, `Studio` (capture, music, render, gates), `JobFiles`, `Jobs` (database, queue, email), `JobLog` |
| `src/stages.ts` | The 6 stages as Effect programs. They ask for services; they have no database code |
| `src/handlers.ts` | pg-boss gives a job, an Effect program does the work. A retryable error goes back to pg-boss (durable retry). Any other error sets the state `error` |
| `src/stages.test.ts` | Stage tests with fake Layers (no browser, no render, no database) |

The libraries under the worker (`packages/*`) and the Next.js server code are plain async code. pg-boss is still the queue.

The agent writes JSON only (`ReelSpec`, `packages/reel-template/src/spec.ts`). The Remotion template is fixed code. No customer code runs.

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

# The whole SaaS:
createdb launchreel && pnpm migrate
pnpm worker &                     # queue worker
pnpm web                          # http://localhost:3000
node scripts/web-smoke.mjs        # browser test of the customer flow
```

Without `SMTP_URL`, emails stay in the `emails` table. In development the "check your email" page shows the login link.

### The real agent

The default is `AGENT_MODE=fixture`: fixed rules, no LLM. It is for tests only. The product is:

```sh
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

## License notes

- Remotion: free for individuals and for companies of up to 3 people. A company of 4 or more needs a Company License (see remotion.dev/license).
- Work Sans: OFL (`packages/reel-template/public/fonts/`).
- The soundtrack is synthesized by `packages/render/python/music.py`. No samples.
