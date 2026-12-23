# Table card demo video

A keynote-style video, 1080 × 1920, about 47 s, of the hotel table card at `/arrive/card/` and the guest page at `/arrive/` (repository `turcomartin/mywww`). Casa Luma is a made-up hotel.

Story: the guest already has an AI → the real card turns in 3D → the hotel types its name and its city, and saves → the printed sheet folds into a table card → the optional part → the guest scans → the guest page welcomes them to Casa Luma and they pick their AI → the message is ready, they send it → their own AI answers with the hotel in mind → end card.

Rules from the owner: talk to one person, the AI apps by name only (no logos), never "prompt" to guests, do not pitch it as saving staff time.

## Status

**Final:** `renders/arrive-demo-en.mp4`, made from mywww PR 6 head `22f3b8a` (`claude/easy-setup`; its page code is the same as `c305c21`, which passed 3363 real-browser checks, 0 fail) and the guest page of mywww `main` (`8a37bd7`).

## Make it

```sh
cd projects/arrive-demo
npm ci

# 1. Serve the pages: arrive/index.html from mywww main, arrive/card/index.html from the checked PR 6
mkdir -p /tmp/site/arrive/card
cp ../../../mywww/public/arrive/index.html /tmp/site/arrive/
cp <PR 6 checkout>/public/arrive/card/index.html /tmp/site/arrive/card/
(cd /tmp/site && python3 -m http.server 8765 &)

# 2. Capture the real screens, the print PDF and the card faces
node scripts/capture.cjs          # public/capture/*.jpg, pos.json, card.pdf
python3 scripts/faces.py          # public/capture/face-front.jpg, face-back.jpg, face-base.jpg

# 3. Sound, check, render
python3 sound/soundtrack.py       # public/music.wav (needs fluidsynth + fluid-soundfont-gm)
npx tsc -p .
B=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
npx remotion render src/index.ts Reel renders/arrive-demo-en.mp4 --browser-executable=$B
node scripts/stills.mjs out/stills 90 300 600   # quick still frames
```

If the page changes, step 2 measures the new positions (`pos.json`). Check the stills: the scroll and tap times in `src/Reel.tsx` use those positions.

## Files

- Words on screen: `src/copy.ts`. Scene times: `src/theme.ts` (`S`, `PACE`). Keep `sound/soundtrack.py` in step.
- The 3D card: `src/card3d.tsx`, from the faces of the real print PDF.
- Fonts: Schibsted Grotesk, regular and italic (SIL Open Font License, `public/fonts/`).
- Music: original, warm and cinematic, score as code (`sound/soundtrack.py`): felt piano, strings, cello, horns, harp, celesta, timpani and low toms. FluidR3_GM sound bank (MIT).
- The AI answer in the chat is a sample, written for the video. The message the guest sends is the real one from the guest page.
