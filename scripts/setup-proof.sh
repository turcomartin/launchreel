#!/bin/bash
# Remembers that the setup of path 1 made a correct test reel, so Claude does not make it again.
#   setup-proof.sh status         exit 0 if the setup is proven for this code and these dependencies
#   setup-proof.sh record <mp4>   check the test reel with ffprobe; if it is correct, write the proof
#   setup-proof.sh forget         delete the proof
# The proof is .data/setup-proof (not in git). It stops being valid when the lockfiles,
# the pipeline code (packages, apps/worker, vendor) or node_modules change.
set -u
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)" || exit 2
PROOF=.data/setup-proof
PATHS="pnpm-lock.yaml vendor.lock.json packages apps/worker vendor"

key() {
  { cat pnpm-lock.yaml vendor.lock.json 2>/dev/null
    for p in packages apps/worker vendor; do git rev-parse -q --verify "HEAD:$p" 2>/dev/null; done
    git diff HEAD -- $PATHS 2>/dev/null
    git ls-files --others --exclude-standard -- $PATHS 2>/dev/null
  } | sha256sum | cut -d' ' -f1
}

case "${1:-status}" in
  status)
    [ -f "$PROOF" ] || { echo "setup: not proven (no test reel was made here)"; exit 1; }
    [ -d node_modules ] || { echo "setup: not proven (node_modules is not there)"; exit 1; }
    [ "$(sed -n 1p "$PROOF")" = "$(key)" ] || { echo "setup: not proven (the code or the dependencies changed after the last test reel)"; exit 1; }
    echo "setup: proven on $(sed -n 2p "$PROOF"). Do not make the test reel again." ;;
  record)
    f="${2:-}"; [ -f "$f" ] || { echo "usage: setup-proof.sh record <mp4>"; exit 2; }
    v=$(ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate -of csv=p=0 "$f" 2>/dev/null | head -1 | cut -d, -f1-4 | sed "s/,*$//")
    a=$(ffprobe -v error -select_streams a:0 -show_entries stream=codec_name -of csv=p=0 "$f" 2>/dev/null | head -1 | cut -d, -f1-4 | sed "s/,*$//")
    d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f" 2>/dev/null)
    bad=0
    [ "$v" = "h264,1080,1920,30/1" ] || { echo "FAIL video: got '$v', expected 'h264,1080,1920,30/1'"; bad=1; }
    [ "$a" = "aac" ] || { echo "FAIL audio: got '$a', expected 'aac'"; bad=1; }
    awk -v d="${d:-0}" 'BEGIN{exit !(d>=19 && d<=21)}' || { echo "FAIL length: got '${d:-none}' s, expected 19 to 21 s"; bad=1; }
    [ "$bad" = 0 ] || { echo "setup: not proven. Show this output to the user."; exit 1; }
    mkdir -p "$(dirname "$PROOF")"; { key; date -u +%Y-%m-%d; echo "$f"; } > "$PROOF"
    echo "PASS: h264 + aac, 1080 x 1920, 30 fps, $d s. setup: proven." ;;
  forget) rm -f "$PROOF"; echo "setup: proof deleted" ;;
  *) echo "usage: setup-proof.sh status|record <mp4>|forget"; exit 2 ;;
esac
