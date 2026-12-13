# Path 2: build the launchreel platform

Read `CLAUDE.md` first: its rules apply here too.

Use this path only when the user asks for the SaaS: "build the platform", "run the SaaS", "deploy launchreel". Do [Path 1](path-1-use-from-claude.md) first. Path 2 needs everything from path 1.

Goal: the full SaaS runs (web, worker, queue, emails), first on this machine, then on a server.

## 2.1 Run the SaaS on this machine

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

## 2.2 Test the customer flow

Needs: 2.1 running, the test site (`node scripts/serve-fixture.mjs`), `CAPTURE_ALLOW_PRIVATE=1` on the worker, no `SMTP_URL`.

```sh
node scripts/web-smoke.mjs     # expected: 14 pass, 0 fail
CAPTURE_ALLOW_PRIVATE=1 pnpm e2e http://127.0.0.1:4321/ --queue   # through Postgres + pg-boss
```

Screenshots of the smoke test go to `.data/smoke/`. Show them to the user.

## 2.3 Deploy on 1 DigitalOcean Droplet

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

## Done

Path 2 is done when: 1 real customer flow on the domain ends with an MP4 in Spaces and the "ready" email arrives.
