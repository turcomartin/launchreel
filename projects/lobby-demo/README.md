# Lobby demo video

A keynote-style product demo of Lobby, an AI concierge for small independent hotels. It shows the admin view (hotel dashboard) and the guest view (scan, pick an AI app, chat). "Lobby" and "Casa Tilo" are placeholder names.

This is custom work with the `apple-show-video` and `sound-designer` skills in `vendor/video-projects/`. It does not use the fixed reel template.

## Make it

```sh
cd projects/lobby-demo
npm install
python3 sound/soundtrack.py          # writes public/music.wav (needs fluidsynth + fluid-soundfont-gm)
npx tsc -p .
B=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
npx remotion render src/index.ts Reel renders/lobby-demo-en.mp4 --browser-executable=$B     # English
npx remotion render src/index.ts ReelES renders/lobby-demo-es.mp4 --browser-executable=$B   # neutral Spanish
node scripts/stills.mjs out/stills 300 600 900             # quick still frames (LANG_ID=es for Spanish)
```

## Versions

- `renders/lobby-demo-en.mp4` and `renders/lobby-demo-es.mp4`: 52.8 s, 1080 × 1920, 30 fps, h264 + aac.
- Words on screen: `src/copy.ts`. Scene times: `src/theme.ts` (`S`, `PACE`). Keep `sound/soundtrack.py` in step with them.

## Sources

- Screens: rebuilt from the "Hotel AI concierge, first design" canvas. Words: from that canvas and the pitch deck.
- Fonts: Schibsted Grotesk and Instrument Serif (SIL Open Font License, `public/fonts/`).
- Music: original, score as code (`sound/soundtrack.py`), FluidR3_GM sound bank (MIT).
