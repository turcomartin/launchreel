#!/bin/bash
# Keeps the user profile (.launchreel/profile/) between sessions.
#   profile.sh status          print the state of the profile
#   profile.sh save            copy to the home folder; also push to git if the git copy is on
#   profile.sh save --git      turn the git copy on (private repos only), then save
#   profile.sh git-check       say if the git copy is possible (the repo must be private)
#   profile.sh no-git          record that the user does not want the git copy
#   profile.sh restore         get the profile back if it is not here
#   profile.sh forget          delete the profile here, in the home folder and in git
#   profile.sh hook            SessionStart hook: restore, then print the state for Claude
# The git copy is 1 branch (launchreel-profile) that holds only the profile.
# It is never part of a work branch or a PR.
set -u
cd "${CLAUDE_PROJECT_DIR:-$(git rev-parse --show-toplevel 2>/dev/null || pwd)}" || exit 0

DIR=.launchreel/profile
BRANCH=launchreel-profile
url=$(git remote get-url origin 2>/dev/null || true)
slug=$(printf '%s' "$url" | sed -E 's#\.git$##; s#^.*[:/]([^/:]+/[^/]+)$#\1#')
HOME_COPY="${LAUNCHREEL_HOME:-$HOME/.launchreel}/profiles/${slug:-local}"

has_profile() { [ -f "$DIR/brief.md" ] || [ -f "$DIR/style.md" ]; }
is_private() { [ "$(gh api "repos/$slug" --jq .private 2>/dev/null)" = "true" ]; }
fetch_branch() { timeout 20 git fetch -q origin "$BRANCH" 2>/dev/null && git rev-parse -q --verify FETCH_HEAD^{commit}; }
profile_tree() {
  local idx; idx=$(mktemp -u)
  GIT_INDEX_FILE=$idx git add -f "$DIR" >/dev/null 2>&1 && GIT_INDEX_FILE=$idx git write-tree
  rm -f "$idx"
}

save_home() { mkdir -p "$HOME_COPY" && rm -rf "$HOME_COPY/profile" && cp -R "$DIR" "$HOME_COPY/profile"; }

save_git() { # $1 = "--git" to turn the git copy on
  local parent tree commit
  parent=$(fetch_branch || true)
  if [ -z "$parent" ] && [ "${1:-}" != "--git" ]; then
    if [ -f "$DIR/.no-git" ]; then echo "git: off (the user said no)"; else echo "git: off (run 'save --git' after the user agrees)"; fi
    return 0
  fi
  rm -f "$DIR/.no-git"
  if ! is_private; then echo "WARNING: git: not saved. The repo '$slug' is not private, or gh cannot check it."; return 1; fi
  tree=$(profile_tree) || { echo "WARNING: git: not saved. Could not read $DIR."; return 1; }
  if [ -n "$parent" ] && [ "$(git rev-parse "$parent^{tree}")" = "$tree" ]; then echo "git: up to date ($BRANCH)"; return 0; fi
  commit=$(git -c user.name="${GIT_AUTHOR_NAME:-launchreel}" -c user.email="${GIT_AUTHOR_EMAIL:-launchreel@localhost}" \
    commit-tree "$tree" ${parent:+-p "$parent"} -m "Save the launchreel profile")
  if timeout 30 git push -q origin "$commit:refs/heads/$BRANCH" 2>/dev/null; then echo "git: saved ($BRANCH)"
  else echo "WARNING: git: not saved. The push to '$BRANCH' failed."; return 1; fi
}

restore() {
  has_profile && { echo "here"; return 0; }
  local c; c=$(fetch_branch || true)
  if [ -n "$c" ] && git archive "$c" "$DIR" 2>/dev/null | tar -x 2>/dev/null && has_profile; then echo "git"; return 0; fi
  if [ -d "$HOME_COPY/profile" ]; then mkdir -p .launchreel && cp -R "$HOME_COPY/profile" "$DIR" && { echo "home"; return 0; }; fi
  return 1
}

git_state() {
  local c; c=$(fetch_branch || true)
  if [ -z "$c" ]; then echo off
  elif [ "$(git rev-parse "$c^{tree}")" = "$(profile_tree)" ]; then echo saved
  else echo changed; fi
}

case "${1:-status}" in
  save)
    has_profile || { echo "No profile in $DIR. Nothing to save."; exit 1; }
    save_home && echo "home: saved ($HOME_COPY)"
    save_git "${2:-}"; rc=$?
    if [ "${CLAUDE_CODE_REMOTE:-}" = "true" ] && [ "$(git_state)" != saved ] && [ ! -f "$DIR/.no-git" ]; then
      echo "WARNING: this is a cloud session and the profile is not saved in git. It is lost when the session ends. Ask the user now (welcome skill, section 7)."
    fi
    exit $rc ;;
  git-check)
    if is_private; then echo "git copy: possible (the repo '$slug' is private)"; else echo "git copy: not possible. The repo '$slug' is not private, or gh cannot check it."; exit 1; fi ;;
  no-git)
    has_profile || { echo "No profile in $DIR."; exit 1; }
    touch "$DIR/.no-git"; save_home; echo "Recorded: the user does not want the git copy." ;;
  restore)
    if from=$(restore); then echo "Profile: present (from: $from)"; else echo "Profile: not found"; exit 1; fi ;;
  forget)
    rm -rf "$DIR" "$HOME_COPY/profile"; echo "Deleted: $DIR and the home copy"
    if [ -n "$(fetch_branch || true)" ]; then
      timeout 30 git push -q origin ":refs/heads/$BRANCH" 2>/dev/null && echo "Deleted: git branch $BRANCH" || echo "NOT deleted: git branch $BRANCH. Delete it by hand."
    fi ;;
  status)
    has_profile && echo "Profile: present. Git copy: $(git_state)" || echo "Profile: not found" ;;
  hook)
    if from=$(restore); then
      g=$(git_state)
      echo "[launchreel] The user profile is in $DIR (from: $from). Git copy: $g."
      echo "If the user wants a video, read $DIR/*.md and confirm the profile in 1 line (welcome skill, section 6)."
      if [ -f "$DIR/.no-git" ]; then
        echo "The user said no to the git copy. Do not ask again."
      elif [ "$g" != saved ] && [ "${CLAUDE_CODE_REMOTE:-}" = "true" ]; then
        echo "WARNING: this is a cloud session and the profile is not saved in git. It is lost when the session ends. Tell the user and offer 'scripts/profile.sh save --git' (welcome skill, section 7)."
      fi
    else
      echo "[launchreel] No user profile. If the user wants a video, run the welcome skill first. Skip it for code changes and for path 2."
    fi
    exit 0 ;;
  *) echo "usage: profile.sh status|save [--git]|git-check|no-git|restore|forget|hook"; exit 2 ;;
esac
