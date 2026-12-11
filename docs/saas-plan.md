# launchreel: plan and architecture

Approved on 2026-12-11. This file is the plan as approved, plus section 9 (what changed during the build).

## 1. Context

Goal: earn money with the video skills. The customer pastes the URL of a site or app and gets a vertical reel, 1080 × 1920, keynote style, about 20 s. No Blender.

- New repo: `launchreel`. `turcomartin/video-projects` is a read-only source.
- Infrastructure: DigitalOcean. No AWS.
- Scope: SaaS without payments. Payments in phase 2.

## 2. Decisions

| Topic | Decision | Why |
| --- | --- | --- |
| Scope | SaaS without payments: login, dashboard, quota, emails, admin, legal | Chosen by Martín |
| Agent output | A validated `ReelSpec` JSON on a fixed template. No new code per customer | Safe, fast, stable cost |
| Director's card | The agent writes 2. The customer chooses 1 with a click | The click is a real approval, so `check_director_card.py` passes with no change |
| Agent runtime | Claude Agent SDK in the worker container, one working folder per job | See 2.1 |
| Skills and assets | Versioned copy with a lock file (`vendor.lock.json`) | See 2.2 |
| Backend framework | Effect 4 in the worker: services as Layers, typed errors, stages as Effect programs | Asked by Martín on 2026-12-11 |
| Queue | pg-boss | The SaaS already needs Postgres. No Redis. Low volume, jobs of minutes |
| Deployment | 1 Droplet with Docker Compose (web, worker, Postgres, Caddy) + Spaces | Lowest cost for the MVP. Managed Postgres when there are paying customers |

### 2.1 Agent: Agent SDK or Managed Agents

| Criterion | Agent SDK on DigitalOcean | Managed Agents |
| --- | --- | --- |
| Skills | Reads `.claude/skills/<name>/SKILL.md` from disk: the format of video-projects | Each skill is uploaded by API and versioned |
| Local prototype | The same image runs locally and in production | Needs the cloud service |
| Previz and critique | Chromium, ffmpeg and Python are in the render image | The sandbox has Node 22, Chromium and ffmpeg. Files travel between the sandbox and Spaces |
| Critique roles | SDK subagents | Multi-agent sessions |
| Isolation | Ours (container, no shell tool, path check) | Supplied by the service |
| Cost | Tokens + the Droplet | Tokens + USD 0.08 per active session-hour |
| Maturity | Stable | Beta |

Choice: **Agent SDK**. With a JSON spec, no customer code runs, so the isolation of Managed Agents matters less. `AgentRunner` (`packages/agent/src/types.ts`) is the interface to change later.

### 2.2 Skills and assets: copy, submodule or npm package

- Submodule: no. `ASSETS.md` uses `where: <branch>:<path>` and the assets are on many branches (the repo has 20). A submodule pins one commit. It also puts 97 MB into the Docker context.
- npm package: no. It needs a `package.json` and a publish step in video-projects. That changes the source.
- Copy with a lock file: yes. `scripts/sync-vendor.mjs` reads `vendor.lock.json` (branch, commit SHA, paths) and writes `vendor/video-projects/` (716 KB). `--check` fails if someone edits `vendor/` by hand. SaaS changes go in `skills-saas/`.

Copied for the MVP: skills `apple-show-video`, `video-producer`, `sound-designer`, `video-critique`; asset `site-screens-reel` (`projects/portfolio-reel`: Work Sans, example code). Not copied: `blender-3d-shot`, `logo-write-on`, 3D scenes.

## 3. Architecture

```
Web (Next.js) --> Postgres (tables + pg-boss) --> Worker
                                                    |
   1 capture     Playwright, no LLM
   2 ideas       agent: 2 Director's cards
   3 choice      the customer chooses (email + page)
   4 script      gate, agent: shot list + ReelSpec, music from the spec
   5 critique    previz + measurements + 1 round + fixes to the spec
   6 render      @remotion/renderer --> MP4 --> checks --> Spaces
   7 done        email with the link
```

Internal states: `queued`, `capturing`, `drafting_cards`, `awaiting_choice`, `scripting`, `critiquing`, `rendering`, `done`, `error`, `expired` (`packages/db/src/states.ts`).
Customer steps: capture, your idea, script, render, ready.

## 4. SaaS basics (no payments)

| Element | MVP |
| --- | --- |
| Landing | URL + email form |
| Accounts | Magic link, session cookie, only token hashes in the database |
| Dashboard | History, state, download, retry |
| Quota | `FREE_REELS_PER_USER` (2), per-account override, limit per network address per day |
| Emails | Login link, choose your idea, reminder (24 h), reel ready, error. Outbox table |
| Admin | Jobs, cost per job, render time, retry, block account, quota, outbox |
| Legal | Terms and privacy drafts, "I have the right to use this content" checkbox |
| Retention | Files deleted 30 days after the reel is ready. A choice not made in 7 days expires |
| Phase 2 | Payments, watermark on the free plan, domain verification, more templates |

## 5. Security

- **SSRF**: only http and https, ports 80 and 443, no private or reserved address, also for redirects and subrequests (`packages/capture/src/ssrf.ts`). Add a firewall rule on the Droplet as a second layer.
- **Prompt injection**: site text is data. The agent has no shell tool and no network tool, and a path check keeps it in the job folder. Every output passes zod and the "text must be on the site" check.
- **Brand abuse**: a customer can paste a site of another person. MVP: checkbox + block from admin. Phase 2: domain verification.
- **Compute abuse**: a job starts only after the email is confirmed.

## 6. Licenses

- Remotion: free for individuals and companies of up to 3 people, automations included. With 4 or more people: Company License, USD 0.01 per render, minimum USD 100 per month.
- Work Sans (OFL). Soundtrack: synthesized by our code.

## 7. Repo structure

```
apps/web/                Next.js: landing, auth, job page, dashboard, admin, legal
apps/worker/             stages (pipeline), queue handlers, e2e scripts
packages/capture/        Playwright + extraction + SSRF filter
packages/agent/          AgentRunner: SdkRunner (real) and FixtureRunner (tests)
packages/reel-template/  Remotion template with props + ReelSpec schema
packages/render/         bundle, render, previz, music, measurements
packages/db/             SQL migrations, states, pg-boss, email outbox
packages/storage/        local folder or DigitalOcean Spaces
skills-saas/             SaaS rules on top of the vendored skills
vendor/video-projects/   synced copy (do not edit by hand)
infra/                   Dockerfile, docker-compose
fixtures/site/           fictional test site
```

## 8. Verification

| Check | Result on 2026-12-11 |
| --- | --- |
| `pnpm typecheck` | 0 errors |
| `pnpm test` | 26 pass, 0 fail |
| `pnpm e2e <fixture>` (no database) | Done: MP4 written |
| `pnpm e2e <fixture> --queue` (Postgres + pg-boss) | Done in 178 s: all states in order, emails `choose` and `ready` in the outbox |
| `ffprobe` on the MP4 | h264 + aac, 1080 × 1920, 30 fps, 20.01 s |
| `analyze_audio.py` on the MP4 | 0 FAIL: -14.2 LUFS, -1.8 dBTP, hit 0.36 frame from the cut, rise 6.2 dB |
| `check_director_card.py`, `check_inputs.py` | PASS in every run |
| `scripts/web-smoke.mjs` (phone viewport) | 14 pass, 0 fail |

Render time on 2 CPU cores: previz 42 s, final 96-100 s.

## 9. What changed during the build

| Plan | Build | Why |
| --- | --- | --- |
| Music: `sound-designer` `soundtrack.py` (FluidSynth), fallback `compose.py` | Music stems synthesized with numpy. SFX, mix helpers and master from `soundlib.py` | FluidSynth could not be installed in the build workspace, so that path could not be tested. The Dockerfile does not install it |
| Master at -1 dBTP | Master at -2 dBTP | The AAC encode raised the true peak from -1.1 to -0.8 dBTP and the final check failed |
| The job starts on submit | The job starts when the customer opens the email link | Without this, anyone can spend compute with the email of another person |
| Plain async worker | Worker rewritten with Effect 4 (`apps/worker/src`) | Asked by Martín. The packages and the Next.js server code stay plain async |
| Critique with the 4 previz roles | Done only by `SdkRunner`. `FixtureRunner` runs rule checks only | The roles need the LLM |

## 10. Open items

1. Run `AGENT_MODE=sdk` with an API key. `SdkRunner` is type-checked, not run.
2. Run a real customer URL (the build workspace had no open internet).
3. Listen to the soundtrack on a phone. It is measured, not heard.
4. Build the Docker image and run the compose file on a Droplet.
5. Test Spaces and SMTP with real credentials.
6. A lawyer reviews the terms and the privacy text.
7. The phone frame has a clean screen: no punch hole and no notch (changed on request, 2026-12-11).
