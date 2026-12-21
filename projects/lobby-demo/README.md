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
npx remotion render src/index.ts Reel out/lobby-demo.mp4 --browser-executable=$B
node scripts/stills.mjs out/stills 300 600 900   # quick still frames
```

## Sources

- Screens: rebuilt from the "Hotel AI concierge, first design" canvas. Words: from that canvas and the pitch deck.
- Fonts: Schibsted Grotesk and Instrument Serif (SIL Open Font License, `public/fonts/`).
- Music: original, score as code (`sound/soundtrack.py`), FluidR3_GM sound bank (MIT).
