#!/bin/bash
# Tests for scripts/profile.sh. Run: bash scripts/profile.test.sh
# It uses a temporary bare repo as "origin" and a fake gh. It does not touch the network.
set -u
SRC="$(cd "$(dirname "$0")" && pwd)/profile.sh"
R=$(mktemp -d); trap 'rm -rf "$R"' EXIT; T="$R/t"   # the slug of origin is t/origin
mkdir -p "$T/bin"; printf '#!/bin/bash\necho "${FAKE_PRIVATE:-true}"\n' > "$T/bin/gh"; chmod +x "$T/bin/gh"
export PATH="$T/bin:$PATH" LAUNCHREEL_HOME="$T/home"
export GIT_AUTHOR_NAME=t GIT_AUTHOR_EMAIL=t@t GIT_COMMITTER_NAME=t GIT_COMMITTER_EMAIL=t@t
unset CLAUDE_CODE_REMOTE CLAUDE_PROJECT_DIR
git init -q --bare "$T/origin.git"
pass=0; fail=0
ok() { if eval "$2"; then pass=$((pass+1)); echo "ok   $1"; else fail=$((fail+1)); echo "FAIL $1"; fi; }
clone() { git clone -q "$T/origin.git" "$T/$1" 2>/dev/null; cd "$T/$1" || exit 1; mkdir -p scripts; cp "$SRC" scripts/; echo ".launchreel/" > .gitignore; }
run() { CLAUDE_PROJECT_DIR="$PWD" scripts/profile.sh "$@" 2>&1; }
remote_has() { git -C "$T/origin.git" rev-parse -q --verify "refs/heads/launchreel-profile" >/dev/null; }

clone a
ok "hook: no profile -> asks for the welcome skill" 'run hook | grep -q "No user profile"'
ok "save: no profile -> exit 1" '! run save >/dev/null'
mkdir -p .launchreel/profile; echo goal-1 > .launchreel/profile/brief.md
ok "hook in a cloud session: warns that the profile is not in git" 'CLAUDE_CODE_REMOTE=true run hook | grep -q WARNING'
ok "hook on a computer: no warning" '! run hook | grep -q WARNING'
ok "save: home copy on, git copy off by default" 'run save | grep -q "git: off" && [ -f "$T/home/profiles/t/origin/profile/brief.md" ] && ! remote_has'
ok "save in a cloud session with no git copy: prints a warning" 'CLAUDE_CODE_REMOTE=true run save | grep -q WARNING'
ok "save on a computer: no warning" '! run save | grep -q WARNING'
ok "git-check: says not possible for a repo that is not private" '! FAKE_PRIVATE=false run git-check >/dev/null && run git-check | grep -q "possible (the repo"'
ok "no-git: stops the warning in save and in the hook" 'run no-git >/dev/null && ! CLAUDE_CODE_REMOTE=true run save | grep -q WARNING && CLAUDE_CODE_REMOTE=true run hook | grep -q "Do not ask again"'
ok "the no-git marker is in the home copy" '[ -f "$T/home/profiles/t/origin/profile/.no-git" ]'
ok "save --git: refused when the repo is not private" '! FAKE_PRIVATE=false run save --git >/dev/null && ! remote_has'
ok "save --git: pushes the branch when the repo is private" 'run save --git | grep -q "git: saved" && remote_has'
ok "save --git after a no: removes the no-git marker" '[ ! -e .launchreel/profile/.no-git ]'
ok "the branch holds only the profile" '[ "$(git -C "$T/origin.git" ls-tree -r --name-only launchreel-profile)" = ".launchreel/profile/brief.md" ]'
ok "save in a cloud session with a git copy: no warning" '! CLAUDE_CODE_REMOTE=true run save | grep -q WARNING'
ok "save again: up to date, no new commit" 'run save | grep -q "up to date"'
echo style-1 > .launchreel/profile/style.md
ok "status: sees a change" 'run status | grep -q "Git copy: changed"'
ok "save after the first --git: updates git with no flag" 'run save | grep -q "git: saved" && [ "$(git -C "$T/origin.git" rev-list --count launchreel-profile)" = 2 ]'
ok "the work tree has no staged profile" '[ -z "$(git status --short -- .launchreel)" ]'

rm -rf "$T/home"; mkdir -p "$T/home/profiles/t/origin/profile"; echo OLD > "$T/home/profiles/t/origin/profile/brief.md"
clone b
ok "new clone: the hook restores from git, and git wins over an old home copy" 'run hook | grep -q "from: git" && [ "$(cat .launchreel/profile/brief.md)" = goal-1 ] && [ -f .launchreel/profile/style.md ]'
echo LOCAL > .launchreel/profile/brief.md
ok "a profile that is here is not overwritten" 'run hook | grep -q "from: here" && [ "$(cat .launchreel/profile/brief.md)" = LOCAL ]'

git -C "$T/origin.git" update-ref -d refs/heads/launchreel-profile
clone c
ok "new clone, no git copy: the hook restores from home" 'run hook | grep -q "from: home" && [ "$(cat .launchreel/profile/brief.md)" = OLD ]'
run save --git >/dev/null
ok "forget: deletes the folder, the home copy and the branch" 'run forget >/dev/null; [ ! -e .launchreel/profile ] && [ ! -e "$T/home/profiles/t/origin/profile" ] && ! remote_has'
ok "hook always exits 0" 'run hook >/dev/null'

echo "$pass pass, $fail fail"; [ "$fail" = 0 ]
