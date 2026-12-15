#!/bin/bash
# Tests for scripts/setup-proof.sh. Run: bash scripts/setup-proof.test.sh
# It needs ffmpeg. It works in a temporary git repo.
set -u
SRC="$(cd "$(dirname "$0")" && pwd)/setup-proof.sh"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t
cd "$T" && git init -q . && mkdir -p scripts packages apps/worker vendor node_modules
cp "$SRC" scripts/; echo lock-1 > pnpm-lock.yaml; echo v-1 > vendor.lock.json
echo a > packages/a.ts; echo b > apps/worker/b.ts; echo c > vendor/c.md
printf '.data/\nnode_modules/\n*.mp4\n' > .gitignore
git add -A && git commit -qm init
mk() { ffmpeg -v error -y -f lavfi -i "testsrc=size=$2:rate=$3" -f lavfi -i sine -t "$4" -c:v libx264 -preset ultrafast -pix_fmt yuv420p -c:a aac "$1"; }
mk good.mp4 1080x1920 30 20; mk wide.mp4 1920x1080 30 20; mk short.mp4 1080x1920 30 6
pass=0; fail=0
ok() { if eval "$2"; then pass=$((pass+1)); echo "ok   $1"; else fail=$((fail+1)); echo "FAIL $1"; fi; }
run() { scripts/setup-proof.sh "$@" 2>&1; }

ok "status: not proven at the start" '! run status >/dev/null'
ok "record: refuses a 1920 x 1080 file" '! run record wide.mp4 >/dev/null && run record wide.mp4 | grep -q "FAIL video"'
ok "record: refuses a 6 s file" 'run record short.mp4 | grep -q "FAIL length"'
ok "a refused file writes no proof" '! run status >/dev/null'
ok "record: accepts a correct test reel" 'run record good.mp4 | grep -q PASS'
ok "status: proven after a correct record" 'run status | grep -q "setup: proven on"'
ok "the proof is not in git status" '[ -z "$(git status --short)" ]'
echo x >> packages/a.ts
ok "a change in the pipeline code cancels the proof" '! run status >/dev/null'
git checkout -q packages/a.ts
ok "the proof is valid again when the change is gone" 'run status >/dev/null'
echo new > packages/new.ts
ok "a new file in the pipeline code cancels the proof" '! run status >/dev/null'
rm packages/new.ts; echo lock-2 > pnpm-lock.yaml
ok "a change of the lockfile cancels the proof" '! run status >/dev/null'
git checkout -q pnpm-lock.yaml; mv node_modules nm
ok "no node_modules cancels the proof" 'run status | grep -q node_modules'
mv nm node_modules; echo docs > README.md
ok "a change outside the pipeline keeps the proof" 'run status >/dev/null'
ok "forget: deletes the proof" 'run forget >/dev/null; ! run status >/dev/null'
echo "$pass pass, $fail fail"; [ "$fail" = 0 ]
