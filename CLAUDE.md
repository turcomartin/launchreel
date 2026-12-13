# launchreel: instructions for Claude

launchreel turns a URL into a 20 s vertical launch reel (1080 × 1920). Read `README.md` for the parts and `docs/saas-plan.md` for the decisions.

The user picks one of 2 paths. If the request does not say which, ask:

| The user says | Path |
| --- | --- |
| "set up launchreel", "make a reel of <url>", "try it" | [Path 1: set up and make a reel](#path-1-set-up-and-make-a-reel) |
| "build the platform", "run the SaaS", "deploy launchreel" | [Path 2: build the platform](#path-2-build-the-platform) |

Do path 1 before path 2. Path 2 needs everything from path 1.

## Rules for every path

- Write in Simplified Technical English: short sentences, 1 instruction per sentence, active voice.
- Do not edit `vendor/`. It is a copy of `turcomartin/video-projects`. Put SaaS changes in `skills-saas/`. `pnpm sync-vendor --check` must pass.
- The agent writes JSON only (`ReelSpec`, `packages/reel-template/src/spec.ts`). Do not add code that runs customer code.
- Never set `CAPTURE_ALLOW_PRIVATE` in production. It turns off the SSRF filter for 127.0.0.1.
- Never commit `.env`. Never put keys in chat or in files. Ask the user to set them.
- `apps/web` uses a new Next.js. Read `apps/web/AGENTS.md` before you change it.
- Report what you ran and what you did not run. Use the format of the "Evidence" and "Gaps" sections in PR #2 and PR #3.

## Path 1: set up and make a reel

Goal: the project installs, the tests pass, and 1 MP4 comes out. No database, no web, no LLM.

### 1.1 Check the tools

| Tool | Check | If it is missing |
| --- | --- | --- |
| Node 22+ | `node -v` | Install Node 22 |
| pnpm 10 | `pnpm -v` | `corepack enable` |
| Python 3 | `python3 -V` | Install Python 3 |
| ffmpeg | `ffmpeg -version` | `apt-get install -y ffmpeg` or `brew install ffmpeg` |

### 1.2 Install

```sh
pip install numpy scipy soundfile pyloudnorm pedalboard mido librosa matplotlib pillow
pnpm install --frozen-lockfile
pnpm exec playwright install chromium   # skip it if Chromium for Playwright is already there
```

### 1.3 Check

```sh
pnpm sync-vendor --check   # expected: PASS
pnpm typecheck             # expected: exit 0
pnpm test                  # expected: 0 fail
```

If a check fails, stop. Show the output to the user. Do not continue to 1.4.

### 1.4 Make a reel of the test site

```sh
node scripts/serve-fixture.mjs &                    # test site on http://127.0.0.1:4321/
CAPTURE_ALLOW_PRIVATE=1 pnpm e2e http://127.0.0.1:4321/
```

- It takes about 3 minutes on 2 CPU cores.
- The last log line is `state: done -> <file>`. That file is the MP4.
- Check it: `ffprobe <file>`. Expected: h264 + aac, 1080 × 1920, 30 fps, about 20 s.
- Stop the test site after the run.

### 1.5 Make a reel of a real URL (optional)

```sh
pnpm e2e https://the-site.com                                         # fixed rules, no LLM
AGENT_MODE=sdk ANTHROPIC_API_KEY=... pnpm e2e https://the-site.com    # the real agent
```

- A real URL needs open internet. Ask the user before you open a site they did not name.
- `AGENT_MODE=sdk` needs an Anthropic API key. The user sets it in the environment. It costs tokens (limit: `AGENT_MAX_USD`, default 3).
- Without `AGENT_MODE=sdk`, the agent is `fixture`: fixed rules, for tests only.

Path 1 is done when: the 3 checks pass and 1 MP4 passes `ffprobe`. Tell the user where the MP4 is.

## Path 2: build the platform

Goal: the full SaaS runs (web, worker, queue, emails), first on this machine, then on a server.

### 2.1 Run the SaaS on this machine

Needs: path 1, plus Postgres 16.

```sh
cp .env.example .env          # then set FILES_SECRET to a long random value
createdb launchreel
pnpm migrate
pnpm worker &                 # queue worker
pnpm web                      # http://localhost:3000
```

- `.env.example` lists every setting, with a comment for each.
- Without `SMTP_URL`, emails stay in the `emails` table. In development, the "check your email" page shows the login link.
- The job starts when the customer opens the email link, not on submit.

### 2.2 Test the customer flow

Needs: 2.1 running, the test site (`node scripts/serve-fixture.mjs`), `CAPTURE_ALLOW_PRIVATE=1` on the worker, no `SMTP_URL`.

```sh
node scripts/web-smoke.mjs     # expected: 14 pass, 0 fail
CAPTURE_ALLOW_PRIVATE=1 pnpm e2e http://127.0.0.1:4321/ --queue   # through Postgres + pg-boss
```

Screenshots of the smoke test go to `.data/smoke/`. Show them to the user.

### 2.3 Deploy on 1 DigitalOcean Droplet

`infra/Dockerfile` and `infra/docker-compose.yml` run Caddy (HTTPS), web, worker and Postgres. They are NOT TESTED yet. Tell the user that before you start.

The user must supply (ask for each one, do not guess):

| Setting | What it is |
| --- | --- |
| `DOMAIN` | The domain. Its DNS must point to the Droplet before Caddy can get a certificate |
| `PUBLIC_URL` | `https://<DOMAIN>` |
| `POSTGRES_PASSWORD`, `FILES_SECRET` | Long random values |
| `SMTP_URL`, `MAIL_FROM` | Email server |
| `STORAGE=spaces`, `SPACES_*` | DigitalOcean Spaces bucket and keys |
| `AGENT_MODE=sdk`, `ANTHROPIC_API_KEY` | The real agent |
| `ADMIN_EMAILS` | Who can open `/admin` |

```sh
cp .env.example .env          # on the Droplet; fill in the values above
docker compose -f infra/docker-compose.yml --env-file .env up -d --build
docker compose -f infra/docker-compose.yml exec web pnpm migrate
```

After the deploy:

1. Open `https://<DOMAIN>`. Make 1 reel of a real site, from the login email to the download.
2. Add the firewall rule from the comment in `infra/docker-compose.yml`. It blocks the worker from private networks (second layer of the SSRF filter).
3. Go through "Open items" in `docs/saas-plan.md` section 10 with the user.

Path 2 is done when: 1 real customer flow on the domain ends with an MP4 in Spaces and the "ready" email arrives.

## Where things are

| Task | Start here |
| --- | --- |
| A pipeline stage | `apps/worker/src/stages.ts`, tests in `stages.test.ts` |
| Errors and retries | `apps/worker/src/errors.ts`, `handlers.ts` |
| The look of the reel | `packages/reel-template/src/` (Remotion) |
| What the agent writes | `packages/agent/`, `skills-saas/launchreel-director/SKILL.md` |
| Capture and the SSRF filter | `packages/capture/src/` |
| Database and states | `packages/db/` |
| Web pages | `apps/web/src/app/` |
| README graphics and video | `scripts/readme-graphics.py`, `scripts/readme-video.py` |
