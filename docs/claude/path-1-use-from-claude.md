# Path 1: use launchreel from Claude

Read `CLAUDE.md` first: its rules apply here too.

Use this path when the user wants a video, for example "make a video of my site", "make a launch reel of <url>" or "try launchreel". Claude makes the reel on this machine. There is no database, no web app and no server.

If the user is new (no `.launchreel/profile/brief.md`), run the `welcome` skill first ([`.claude/skills/welcome/SKILL.md`](../../.claude/skills/welcome/SKILL.md)). It answers step 1.5 too.

Goal: the project installs, the tests pass, and 1 MP4 comes out.

## 1.1 Check the tools

| Tool | Check | If it is missing |
| --- | --- | --- |
| Node 22+ | `node -v` | Install Node 22 |
| pnpm 10 | `pnpm -v` | `corepack enable` |
| Python 3 | `python3 -V` | Install Python 3 |
| ffmpeg | `ffmpeg -version` | `apt-get install -y ffmpeg` or `brew install ffmpeg` |

## 1.2 Install

```sh
pip install numpy scipy soundfile pyloudnorm pedalboard mido librosa matplotlib pillow
pnpm install --frozen-lockfile
pnpm exec playwright install chromium   # skip it if Chromium for Playwright is already there
```

## 1.3 Check

```sh
pnpm sync-vendor --check   # expected: PASS
pnpm typecheck             # expected: exit 0
pnpm test                  # expected: 0 fail
```

If a check fails, stop. Show the output to the user. Do not continue to 1.4.

## 1.4 Make a reel of the test site

Do this step every time, also when the user gave a URL. It proves that the setup works.

```sh
node scripts/serve-fixture.mjs &                    # test site on http://127.0.0.1:4321/
CAPTURE_ALLOW_PRIVATE=1 pnpm e2e http://127.0.0.1:4321/
```

- It takes 2 to 4 minutes (146 s in the last test run).
- The last log line is `state: done -> <file>`. That file is the MP4.
- Check it: `ffprobe <file>`. Expected: h264 + aac, 1080 × 1920, 30 fps, about 20 s.
- Stop the test site after the run.

## 1.5 Decide the intent: demo or feed ad

Do this step before you make a reel for the user.

- If the user wants a launch reel or a product demo, go to 1.6.
- If the user wants an ad for Instagram Reels, TikTok or YouTube Shorts (paid or organic), do the prep step in the `ad-prep` skill ([`SKILL.md`](../../.claude/skills/ad-prep/SKILL.md)). Do not do 1.6. The fixed template makes demos, not feed ads.
- An ad is custom work. This repo has no command that makes an ad. Do not use `pnpm e2e` for an ad. Do not change `packages/reel-template/` for an ad. Make the ad in a separate folder outside the repo, with the skills in `vendor/video-projects/.claude/skills/` (`video-producer`, `sound-designer`, `video-critique`). Tell the user that this is custom work.
- If you do not know, ask the user.

## 1.6 Make a reel of the user's URL

Do this step when the user gave a URL.

```sh
pnpm e2e https://the-site.com                                         # fixed rules, no LLM
AGENT_MODE=sdk ANTHROPIC_API_KEY=... pnpm e2e https://the-site.com    # the real agent
```

- A real URL needs open internet. Ask the user before you open a site they did not name.
- `AGENT_MODE=sdk` needs an Anthropic API key. The user sets it in the environment. It costs tokens (limit: `AGENT_MAX_USD`, default 3).
- Without `AGENT_MODE=sdk`, the agent is `fixture`: fixed rules, for tests only.
- For a video the user wants to use, use `AGENT_MODE=sdk`. If there is no key, you can make a `fixture` reel, but tell the user that it is a test result.

## Done

Path 1 is done when the 3 checks pass and the MP4 passes `ffprobe`. If the user gave a URL, the MP4 is of that URL.

For a feed ad, the done criteria are different:

- The 3 checks pass, and the test-site reel of 1.4 passes `ffprobe`.
- Each ad variant is an MP4 that passes `ffprobe`: h264 + aac, 1080 × 1920, 30 fps. The length is the length of the variant (for example 6 s, 10 s or 15 s), not 20 s.
- The human picked a winner (section 5 of the `ad-prep` skill).
- Each line of the pre-launch checklist (section 6 of the `ad-prep` skill) is checked or marked "not checked". Tell the user each "not checked" line. Tell the user where the MP4 is, and send it to them if you can.

If the user then wants the SaaS (accounts, emails, a public site), go to [Path 2](path-2-build-the-platform.md).
