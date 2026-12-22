# Lobby demo video

A keynote-style product demo of Lobby, an AI concierge for small independent hotels. It shows the admin view (hotel dashboard) and the guest view (scan, enter the welcome code, add the party, pick an AI app, chat). "Lobby" and "Casa Tilo" are placeholder names.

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

- `renders/lobby-demo-en.mp4`: 71.4 s, 1080 × 1920, 30 fps, h264 + aac. App Store style: 1 clear sans font (Schibsted Grotesk, with its italic for accent words), no small labels above the captions, guest screens as floating cards (no phone frame), visible sidebar taps between dashboard pages.
- `renders/lobby-demo-es.mp4`: the earlier style (v3). Not rendered again with the App Store style. To update it, run the `ReelES` render command.

## What it shows

1. Admin, hotel info: read the hotel website, add notes, "Refine with AI" (with a conflict check).
2. Admin, voice and style.
3. Admin, neighborhood: shared guide, sections on/off, own tips, city data.
4. Admin, live data: weather forecast, public transport status, own facts, guest details and the welcome code of the week.
5. Admin, QR code, print card, scan counts.
6. Guest: scan, enter the welcome code (key card, check-in email or front desk), add the party (dates, adults, children's ages, access needs), pick an AI app. No booking-system link.
7. Guest chat: a greeting for this stay, local customs, a menu, a plan for tomorrow with the live forecast and transport, questions in the hotel's voice.

All guest, weather, transport and scan values are sample data for a made-up hotel. The video does not fetch live data.
- Words on screen: `src/copy.ts`. Scene times: `src/theme.ts` (`S`, `PACE`), `A` in `src/admin.tsx`, `G` in `src/guest.tsx`. Keep `sound/soundtrack.py` in step with them.

## Sources

- Screens: rebuilt from the "Hotel AI concierge, first design" canvas. Words: from that canvas and the pitch deck.
- Fonts: Schibsted Grotesk (regular and italic) and Instrument Serif (only for the hotel name inside the app) (SIL Open Font License, `public/fonts/`).
- Music: original, score as code (`sound/soundtrack.py`), FluidR3_GM sound bank (MIT).
