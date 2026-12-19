# Creator cards

[`SKILL.md`](SKILL.md), section 7, uses these cards to build the melange.

How to read them:

- Each card puts 1 creator on the 9 sliders (D, E, P, R, M, W, S, V, F; see `SKILL.md`, section 2). A score is -1, -0.5, 0, +0.5 or +1.
- Each row has a confidence (high, med, low) and a source. "my estimate" means no source was found.
- Each card has patterns in 8 slots. A pattern is a technique to reuse. It is not the look of the person.
- Copy patterns, never the person. Obey the "Do not copy" list of each card.
- Each card has a "Signature edits" table: the 4 or 5 moves that make the style recognizable. A signature edit is a technique, and you can reuse it. A signature identity (a name, a face, a voice, a logo, a set, a catchphrase, a branded intro) is on the "Do not copy" list. Never reuse it.
- The column "In launchreel" says if the current template can make the move from screenshots and text, and how the spec asks for it (`style` in `packages/reel-template/src/spec.ts`). "No" means the move needs filmed footage. "Partly" moves are not built yet.

Limits of this research (December 2026):

- Public web only. No video was downloaded or measured. Almost no shot-length numbers exist.
- Many sources are vendors of caption or editing tools, or fan breakdowns. They are not the teams of the creators.
- Only Hormozi and Abdaal have sources on vertical (9:16) edits. For the others, the vertical use of a pattern is an estimate.
- Styles change. MrBeast slowed his pace in 2024. Chamberlain has 2 eras. Check a card before you trust an old pattern.
- To improve a card: measure real videos (cut times, caption style, grade) and replace "my estimate" rows.

## Summary of the vectors

`*` = low confidence.

| Creator | D | E | P | R | M | W | S | V | F |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MKBHD | +0.5 | -0.5 | +1 | -0.5 | +0.5 | -0.5* | 0 | -0.5* | -0.5 |
| Apple | +0.5 | +0.5 | +1 | -1 | +0.5 | -0.5* | -1 | 0* | -0.5 |
| McKinnon | +0.5 | 0 | +0.5 | +0.5 | -0.5 | +0.5* | +0.5 | -0.5* | +0.5* |
| MrBeast | -0.5 | +1 | +0.5 | +0.5 | +0.5 | +0.5* | +0.5 | +1 | +0.5 |
| Hormozi | +1 | +0.5 | +0.5 | 0 | +0.5 | +0.5* | +1 | 0* | -0.5 |
| Neistat | -0.5* | +0.5 | -0.5 | 0* | -0.5* | -0.5* | +1 | -0.5* | +0.5 |
| Abdaal | -0.5 | -0.5 | +0.5 | 0* | +0.5 | 0* | +1 | -0.5 | 0* |
| J. Harris | 0* | +0.5 | +1 | +1 | -0.5 | +0.5 | +0.5 | -0.5 | -0.5 |
| Chamberlain | -0.5* | +0.5 | -1 | 0* | -0.5 | +0.5* | +1 | 0* | +1 |

## Marques Brownlee (MKBHD)
- Format focus: both. Vertical style comes first, but it is thinly sourced. A separate "MKBHD Shorts" channel exists (https://en.wikipedia.org/wiki/Marques_Brownlee). I found no breakdown of how its videos are edited, so the vertical notes are my estimate. Long-form reviews are well documented.
- Summary: Calm, clean, very polished tech reviews. The look is made with cinema cameras and a robot arm. The product sits on an uncluttered set, with one accent color, and a confident, measured voice carries the story.

| Dim | Score | Confidence | Evidence (short) | Source |
| --- | --- | --- | --- | --- |
| D | +0.5 | med | Dark, matte set with product on a dark surface; light text on dark (my estimate) | my estimate |
| E | -0.5 | med | Smooth, slow programmed camera moves; measured talk. Music is mostly 85-145 BPM, moods "confident/dreamy" | https://www.epidemicsound.com/music/themes/creators-picks/best-of-mkbhd/ |
| P | +1 | high | RED cameras on a $250k remote robot arm; log + 10-bit, grade in Resolve + Dehancer | https://www.gearpatrol.com/tech/marques-brownlee-interview/ ; https://www.skillshare.com/en/classes/youtube-success-script-shoot-and-edit-with-mkbhd/731552530 |
| R | -0.5 | med | "Clean and minimalistic visuals", uncluttered backgrounds | https://bootcamp.uxdesign.cc/how-simple-design-helped-mkbhd-become-a-popular-content-creator-58a3c15e8188 (search snippet; page 403) |
| M | +0.5 | med | Bold sans graphics, clean modern lower-thirds, no print/film look (my estimate) | my estimate |
| W | -0.5 | low | Neutral-to-cool grade, white/grey surfaces (my estimate) | my estimate |
| S | 0 | med | Face to camera talking, but the product gets the hero shots | my estimate |
| V | -0.5 | low | One saturated color belongs to the product; the rest is white/grey/muted (thumbnail-template site, secondhand) | https://alici.ai/youtube-thumbnails/mkbhd |
| F | -0.5 | med | Earnest and informative, with light dry humor | my estimate |

| Slot | Pattern (concrete, reusable, 1 line) | Measurable cue if known | Source |
| --- | --- | --- | --- |
| cut rhythm | Talk segments hold for whole sentences; B-roll inserts cut on phrase ends, not on every beat | estimate: 2-5 s per shot | my estimate |
| camera move | Slow, perfectly repeatable push-ins/orbits around the product (motion-control look: constant speed, eased ends) | 6-axis arm, keyframed moves | https://4kshooters.net/2018/05/21/dope-camera-movements-with-the-kira-camera-robot-and-red-monstro-8k-vv |
| transition | Plain hard cuts; the camera move gives the motion, not the transition | — | my estimate |
| text on screen | Few words, bold sans, high contrast, 1 spec or label at a time next to the product | — | my estimate |
| color grade | Get 80% right in camera, grade the last 20%; log, 10-bit, then add a fine grain/halation | "80/20" rule | https://www.skillshare.com/en/classes/youtube-success-script-shoot-and-edit-with-mkbhd/731552530 (via course summaries) |
| sound design | Low-key instrumental hip-hop/electro bed under the voice; music never fights the narration | 85-145 BPM typical | https://www.epidemicsound.com/music/themes/creators-picks/best-of-mkbhd/ |
| hook (first 3 s) | Start with a beautiful product shot plus 1 strong opinion line; vertical (estimate): a hand holds the product, a punch-in, and the verdict in the first sentence | — | my estimate |
| ending | A clear verdict line, then a short out; no long outro | — | my estimate |

**Signature edits.** The moves that make the style recognizable. They are techniques: reuse them. "est." = estimate.

| Move | How to make it | Timing (30 fps) | Source | In launchreel |
| --- | --- | --- | --- | --- |
| Constant-speed orbit | Move the camera around the object at 1 constant speed. Ease only the first and last frames. No handheld shake | 3-5 s per shot (est.) | 4kshooters (robot arm) | Partly: a slow 3D rotate of the device frame |
| 1 spec at a time | After the move settles, fade in 1 short label in bold sans next to the object. Remove it before the next label | label holds 1.5-2 s (est.) | my estimate | Yes: built in (desktop labels, 1 at a time) |
| Matte object, 1 color | Dark matte background and surface. The only saturated color is the color of the product | - | alici.ai (secondhand) | Yes: `style.grade: "matte"` |
| Verdict close | End on 1 sentence of opinion. Hard cut. No outro | - | my estimate | Yes: spec text (`end.title`, `end.label`) |

- Do not copy: the red/black logo and its red accent, the studio set and its backdrop, the robot-arm "signature" orbit as a branded intro, the "MKBHD" naming, his intro sting and music cues, his voice and catchphrases.
- Open questions: How the Shorts are edited (native vs cropped from long-form). Real average shot length. The exact grade/LUT. The text styles (font, sizes). Who edits (team not named in sources).

## Apple (keynote and launch films, treated as one creator)
- Format focus: both. Short launch/product films (closest to a 20 s reel) come first, then keynote presenter segments. I found no source on Apple's vertical social cuts.
- Summary: A single product shown as a sculpture: dark stage, light sweeps, macro detail, exploded views, perfect CG and invisible transitions. The words are few, short and in a bold sans. The pace goes from slow reveals to fast word-by-word bursts, and each film ends on a quiet product lockup.

| Dim | Score | Confidence | Evidence (short) | Source |
| --- | --- | --- | --- | --- |
| D | +0.5 | med | Product films: dark/black stage, backlit glow, deep-black macro. Keynote presenters often shot in bright Apple Park (bimodal) | https://www.manfrotto.com/global-en/stories/how-to-shoot-cinematic-tech-videos-like-apple/ ; https://www.designrush.com/best-designs/video/new-macbook-pro-with-proled-xdr-display-the-first-ever-mac-with-touch-video-design |
| E | +0.5 | med | Launch films: words on screen 5-7 frames, percussion-driven; then a sudden calm lockup. Keynote segments are calmer | https://motionographer.com/2016/09/14/4-ways-dont-blink-is-a-masterclass-of-type-and-rhythm/ |
| P | +1 | high | Heavy post, CG/VFX, cranes, dollies, drones, custom rigs, seamless transitions | https://appleinsider.com/articles/23/10/31/how-apples-iphone-15-pro-max-captured-the-scary-fast-apple-event ; https://9to5mac.com/2023/06/21/apple-keynote-videos-transitions-and-editing/ |
| R | -1 | high | One product or one word per frame; sparse white-space lockup at the end | https://motionographer.com/2016/09/14/4-ways-dont-blink-is-a-masterclass-of-type-and-rhythm/ |
| M | +0.5 | med | Bold sans, kinetic type, CG renders; restrained (no gradients-everywhere UI look) | https://motionographer.com/2016/09/14/4-ways-dont-blink-is-a-masterclass-of-type-and-rhythm/ |
| W | -0.5 | low | Neutral/cool, metal-and-glass light; warmth only from product finishes (my estimate) | my estimate |
| S | -1 | high | The product is the hero; materials and parts get their own films | https://www.macstories.net/stories/apples-keynote-videos-more-frequent-and-more-cinematic/ |
| V | 0 | low | Neutral frames, with the product's color as the only saturated element (my estimate) | my estimate |
| F | -0.5 | med | Earnest, with small witty beats (word becomes a water balloon; z-space joke in specs) | https://motionographer.com/2016/09/14/4-ways-dont-blink-is-a-masterclass-of-type-and-rhythm/ |

| Slot | Pattern (concrete, reusable, 1 line) | Measurable cue if known | Source |
| --- | --- | --- | --- |
| cut rhythm | Bursts of 1-2-syllable words, one at a time, cut to percussion, then a hard drop into stillness | 5-7 frames per word (~0.2 s) | https://motionographer.com/2016/09/14/4-ways-dont-blink-is-a-masterclass-of-type-and-rhythm/ |
| cut rhythm | Structure: slow hero reveal -> detail shots -> product in context | 3 parts | https://www.manfrotto.com/global-en/stories/how-to-shoot-cinematic-tech-videos-like-apple/ |
| camera move | Slow macro glide along an edge while a line of light sweeps and wraps around it | — | https://www.manfrotto.com/global-en/stories/how-to-shoot-cinematic-tech-videos-like-apple/ |
| transition | Invisible "through-object" cut: push into a macro detail and come out in a new place; the cut is hidden in the move | hard to find without frame-by-frame | https://9to5mac.com/2023/06/21/apple-keynote-videos-transitions-and-editing/ |
| transition | Exploded view: the parts separate, float, then reassemble into the final hero shot | — | https://houstonvideoagency.squarespace.com/articles/a-breakdown-of-a-3d-animated-video-apple-watch-series-4 |
| text on screen | Kinetic type that acts out its meaning (a word re-forms into the next word) | 1 word on screen at a time | https://motionographer.com/2016/09/14/4-ways-dont-blink-is-a-masterclass-of-type-and-rhythm/ |
| color grade | Deep blacks, controlled specular highlights (45° reflection), neutral palette; the product color is the pop | — | https://www.manfrotto.com/global-en/stories/how-to-shoot-cinematic-tech-videos-like-apple/ |
| sound design | Percussive track drives the cuts; a single clean sound (e.g. chime) on the final lockup after the build | — | https://motionographer.com/2016/09/14/4-ways-dont-blink-is-a-masterclass-of-type-and-rhythm/ |
| hook (first 3 s) | Mystery reveal: the product is half in shadow, light slowly finds an edge; no words yet | — | https://www.manfrotto.com/global-en/stories/how-to-shoot-cinematic-tech-videos-like-apple/ |
| ending | Sudden silence and white (or black) space: product + name + 1 short line, centered, held 2-3 s (hold length is my estimate) | — | https://motionographer.com/2016/09/14/4-ways-dont-blink-is-a-masterclass-of-type-and-rhythm/ |

**Signature edits.** The moves that make the style recognizable. They are techniques: reuse them. "est." = estimate.

| Move | How to make it | Timing (30 fps) | Source | In launchreel |
| --- | --- | --- | --- | --- |
| Word burst | Show 1 word per cut, 1-2 syllables, on each drum hit. Then drop hard into silence and stillness | 5-7 frames per word | Motionographer (measured) | Yes: `style.statement: "word-burst"` |
| Light-sweep reveal | Keep the object half in shadow. Move a thin line of light along its edge. No words yet | 1.5-2 s (est.) | Manfrotto | Yes: built in (the name scene) |
| Through-object cut | Push into a macro detail until it fills the frame. Cut inside the move. Pull out in a new place | cut hides in 4-8 frames of motion (est.) | 9to5mac | Yes: `style.desktop: "through-object"` |
| Exploded view | Separate the parts, let them float, then put them back together as the hero shot | 2-3 s (est.) | Houston Video Agency | Partly: split the UI layers of a screenshot |
| Silent lockup | Stop the music. Show the name and 1 short line, centered, in empty space. 1 clean sound | hold 2-3 s (est.) | Motionographer | Yes: `style.ending: "silent-lockup"` |

- Do not copy: the Apple logo, the SF fonts as an Apple signature, Apple Park and the Steve Jobs Theater, product names and taglines ("Shot on iPhone", "One more thing"), the exact chime/startup sounds, presenters and Apple's own copy.
- Open questions: Real shot lengths in recent (2024-2026) launch films. Apple's vertical social editing. The exact grade. The music sourcing. How much is CG vs practical in each film (one 2026 report says props were handmade: https://petapixel.com/2026/04/24/how-apple-filmed-its-flashy-macbook-neo-video-using-handmade-props/).

## Peter McKinnon
- Format focus: long-form first, because it is the documented part (vlogs, tutorials, cinematic B-roll films). I found no source on his Shorts/Reels editing, so treat vertical patterns as adapted from long-form (my estimate).
- Summary: Moody, textured, "cinematic" B-roll stitched with hidden cuts, speed ramps and whip pans, under a personal, high-energy host. The images carry film grit (grain, dust, film mats, light leaks), and dense layered sound design makes every motion feel physical.

| Dim | Score | Confidence | Evidence (short) | Source |
| --- | --- | --- | --- | --- |
| D | +0.5 | med | Moody, contrasty grade, deep shadows; a "moody tone" for B-roll films | https://sozai.app/transcript/edit-b-roll-sound-design/ |
| E | 0 | med | Cuts "aren't rushed" in the main body; intros are "frantic" (clips sped up, cut to a few seconds) | https://async.com/blog/who-is-peter-mckinnon/ ; https://rosetta.to/u/petermckinnon/how-to-make-a-killer-after-effects-intro-for-your-videos-easy |
| P | +0.5 | med | High-end cinematic shots, custom LUTs, masked grades; but handheld energy and deliberate grit | https://async.com/blog/who-is-peter-mckinnon/ ; https://sozai.app/transcript/edit-b-roll-sound-design/ |
| R | +0.5 | high | Layers of grain, dust, film mats, scratches, light leaks; an intro of ~200 layers | https://rosetta.to/u/petermckinnon/how-to-make-a-killer-after-effects-intro-for-your-videos-easy |
| M | -0.5 | med | Film look: 4x3 film mat, rolling film frame, sepia tint, grain | https://rosetta.to/u/petermckinnon/how-to-make-a-killer-after-effects-intro-for-your-videos-easy |
| W | +0.5 | low | Sepia-tinted blacks in intros; golden, natural-light coffee/outdoor B-roll | https://rosetta.to/u/petermckinnon/how-to-make-a-killer-after-effects-intro-for-your-videos-easy ; https://async.com/blog/who-is-peter-mckinnon/ |
| S | +0.5 | med | His personality hosts; B-roll adds "emotion" and place around his story | https://async.com/blog/who-is-peter-mckinnon/ |
| V | -0.5 | low | Desaturated, moody matte tones (my estimate) | my estimate |
| F | +0.5 | low | Loud, joking, self-aware host energy (my estimate) | my estimate |

| Slot | Pattern (concrete, reusable, 1 line) | Measurable cue if known | Source |
| --- | --- | --- | --- |
| cut rhythm | Pick the music first; cut B-roll to its mood and beat; chain shots with the same screen direction so unrelated clips flow | — | https://sozai.app/transcript/edit-b-roll-sound-design/ |
| camera move | Handheld or gimbal action with speed ramps: normal speed -> slow motion on the key moment -> back to normal | shot at 120 fps, 500% = real time at 24 fps | https://rosetta.to/u/petermckinnon/how-using-a-speed-ramp-can-improve-your-videos |
| transition | Hidden cut: mask a cut inside a moving element (water, a pass-by) or under a light leak; whip pan between scenes | masked cut lasts ~4 frames | https://sozai.app/transcript/edit-b-roll-sound-design/ ; https://rosetta.to/u/petermckinnon/how-to-make-a-video-suck-less |
| text on screen | Short title cards and an end title over the footage; a logo "punch" (quick scale-up) on an inverted flash | — | https://rosetta.to/u/petermckinnon/how-to-make-a-killer-after-effects-intro-for-your-videos-easy |
| color grade | Moody grade + accents: grain (size ~1.5), film mat on Multiply, sepia-tinted blacks; light leaks only now and then | "overuse = amateur" | https://rosetta.to/u/petermckinnon/how-to-make-a-killer-after-effects-intro-for-your-videos-easy ; https://rosetta.to/u/petermckinnon/how-to-make-a-video-suck-less |
| sound design | One sound per visual action: whooshes, hits and foley, often built from odd sources (low-passed jet = whoosh, slowed swim = bubbles); check it with the music muted | — | https://sozai.app/transcript/edit-b-roll-sound-design/ |
| hook (first 3 s) | Open on an emotional B-roll moment (light on a coffee cup, a sweeping aerial) before any talking | — | https://async.com/blog/who-is-peter-mckinnon/ |
| ending | End where the music ends: cut the track at a matching waveform point, no long fade; then the end title | — | https://sozai.app/transcript/edit-b-roll-sound-design/ |

**Signature edits.** The moves that make the style recognizable. They are techniques: reuse them. "est." = estimate.

| Move | How to make it | Timing (30 fps) | Source | In launchreel |
| --- | --- | --- | --- | --- |
| Speed ramp | Normal speed, then slow motion on the key moment, then normal speed again | shot at 120 fps, slow part at 20-25% (source: 500% = real time) | his tutorial (rosetta.to) | Partly: an easing curve on a move |
| Masked cut | Hide the cut inside a moving element (water, a person who passes) or under a light leak | about 4 frames | his tutorial (sozai.app) | Partly: a light-leak overlay over the cut |
| Whip pan | A fast pan with motion blur ends 1 scene and starts the next, with a whoosh | 6-8 frames (est.) | his tutorial (rosetta.to) | Yes: `style.cut: "whip"` |
| Film texture stack | Grain (size about 1.5), a film mat on Multiply, sepia-tinted blacks. Light leaks only now and then | - | his tutorial (rosetta.to) | Yes: `style.grade: "film"` |
| 1 sound per action | Give each visible motion its own whoosh, hit or foley. Check it with the music muted | - | his tutorial (sozai.app) | Yes: `style.sound: "per-action"` |

- Do not copy: his face and voice, the coffee-cup ritual as a signature, his catchphrases and greetings, his own logo/intro sting, his preset/LUT and overlay pack names, his music picks.
- Open questions: His Shorts/Reels editing. Average shot length. His exact LUT/colors. How much humor is on screen vs in talk (F is an estimate). How his style has changed since 2020.

## MrBeast (Jimmy Donaldson)
- Format focus: both. Vertical is described first, but no primary source covers his Shorts edits. The vertical patterns are adapted from the long-form production doc and caption analyses, and the adaptation is my estimate.
- Summary: This is retention editing. A big, simple promise comes first. Then come constant visual changes, short bold text and a payoff that ends abruptly. Since 2024 he says he has slowed the pace ("let scenes breathe, yelled less"), so very fast cutting is the older version of his style.

| Dim | Score | Confidence | Evidence (short) | Source |
|---|---|---|---|---|
| D | -0.5 | med | Bright daylight sets, light frames, bold yellow and white text with black stroke | videocaptions.ai/mrbeast-font; my estimate |
| E | +1 | high | 38 cuts in 1 min (2023). The 2024 sample had 23. "lots of quick scene changes" | tubefilter 2024-03-04; alexanderjarvis memo |
| P | +0.5 | med | Big crew and many angles. "camera angles need to always get better... the color, the lighting". Shots still look like reality TV | alexanderjarvis memo |
| R | +0.5 | med | Text cards, counters and many scene changes. Each frame stays simple ("highly stimulating simple content") | alexanderjarvis memo |
| M | +0.5 | med | Heavy all-caps display fonts, thick stroke, drop shadow | videocaptions.ai/mrbeast-font |
| W | +0.5 | low | Yellow accent (#FFD700 per one analysis) and sunny, punchy looks | videocaptions.ai; my estimate |
| S | +0.5 | med | The host and the challenge or spectacle share the hero role. The "wow factor" is the stakes, not the face | alexanderjarvis memo |
| V | +1 | med | High saturation and primary colors | my estimate |
| F | +0.5 | med | Jokes and high energy, but the stakes are treated as real | alexanderjarvis memo ("the jokes") |

| Slot | Pattern | Measurable cue | Source |
|---|---|---|---|
| cut rhythm | Change the scene or angle every 1-3 s. Cut nothing that moves the story; cut all dead air | 23-38 cuts/min in long-form | tubefilter 2024 |
| camera move | Cover each action with many angles and step up the angle at key beats. No slow cinematic drifts | - | alexanderjarvis memo |
| transition | Use hard cuts only. Add a "re-engagement" beat (a new twist or reveal) partway through | Long-form: at about 3 min and 6 min. In a 20 s reel: about 8-10 s (my estimate) | alexanderjarvis memo |
| text on screen | Use 1-3 uppercase words per card in a heavy display font. Give the text a thick black stroke and use yellow or white fill | Text is about 10-15% of frame height | videocaptions.ai |
| color grade | Use a bright, saturated, high-key look with clean skin and punchy primaries | - | my estimate |
| sound design | Use a loud, constant music bed with risers before reveals. Keep the voice far above the music | - | my estimate |
| hook (first 3 s) | Show the payoff or the stakes at once ("show, don't tell"). Make frame 1 match the thumbnail promise | First minute = "most important minute" | alexanderjarvis memo |
| ending | Deliver the payoff, then end abruptly. Never signal the end | "endings must always be abrupt to protect retention" | alexanderjarvis memo |

**Signature edits.** The moves that make the style recognizable. They are techniques: reuse them. "est." = estimate.

| Move | How to make it | Timing (30 fps) | Source | In launchreel |
| --- | --- | --- | --- | --- |
| Payoff first | Frame 1 shows the stakes or the result. It matches the promise of the thumbnail | first 1-3 s | production memo | Yes: spec text (the intro and the name show the result) |
| Re-engagement twist | Add a new twist or reveal in the middle, before attention drops | about 8-10 s in a 20 s reel (est.) | production memo | Yes: timeline (the hit at about 8.5 s) |
| Big stroke text | 1-3 uppercase words, heavy display font, thick black stroke, yellow or white fill | text 10-15% of the frame height | videocaptions.ai (fan analysis) | Yes: `style.text: "stroke"` |
| Abrupt end | Deliver the payoff and cut. Never signal the end | - | production memo | Yes: `style.ending: "abrupt"` |

- Do not copy: the "MrBeast" name and the beast logo, Komika/Obelix-style lettering as a branded look, his exact yellow, giant cash or prize stacks, "Beast Games" sets, his face or voice.
- Open questions: There is no primary breakdown of his Shorts. Font names are fan analyses, and the channel has published no style guide. I have no measured data on grade or sound. The document's date is unconfirmed, and his pace has slowed since 2024.

## Alex Hormozi
- Format focus: shorts first. These are vertical clips cut from talks and podcasts. His long-form is calmer (a lecture with slides), but this card covers the clips.
- Summary: This is one person talking in a dark room, held together by big word-by-word captions with 1 highlighted word. Tight jump cuts and small punch-ins on emphasis words keep the energy up. Most of the energy comes from the voice, not from effects.

| Dim | Score | Confidence | Evidence (short) | Source |
|---|---|---|---|---|
| D | +1 | med | Black or very dim background, crushed blacks, soft key light on the face | choppity.com (Hormozi page) |
| E | +0.5 | med | Jump cuts every 1-3 s and no pauses, but steady low music and no SFX on transitions | choppity.com |
| P | +0.5 | med | Clean studio light and close-mic voice with noise removed. Effects stay simple | choppity.com |
| R | 0 | med | "one person, one camera, minimal B-roll", plus a heavy caption layer and some emoji | choppity.com; riverside.com |
| M | +0.5 | high | Bold all-caps sans (Montserrat Black-like) with animated word pop | choppity.com; sendshort.ai |
| W | +0.5 | low | Warm skin tones against a black background | choppity.com |
| S | +1 | high | Face and voice are the whole video. The speaker fills 60% or more of the frame | choppity.com |
| V | 0 | low | Mostly black and white, with 1 bright accent color (yellow) on the spoken word | choppity.com |
| F | -0.5 | med | Blunt, earnest business advice with dry humor and few gags | my estimate |

| Slot | Pattern | Measurable cue | Source |
|---|---|---|---|
| cut rhythm | Jump-cut every pause and filler word. Land cuts on emphasis words | 1 cut every 1-3 s | choppity.com |
| camera move | Alternate a medium shot and a tight close-up. Add a digital punch-in on key words, and an optional slow push on static parts | Punch-ins of 10-20% | choppity.com; opus.pro guide |
| transition | Use hard cuts only. Hide the cuts with scale changes (medium to close), not effects | - | choppity.com |
| text on screen | Use word-by-word captions with 2-4 words visible: all caps, white with thick black stroke. Turn the active word yellow and pop it in with a small bounce | Lower third, large | choppity.com |
| color grade | Use high contrast with crushed blacks and a warm face on a near-black background | - | choppity.com |
| sound design | Use a clean, dry voice up front and a quiet music bed. Sources disagree on SFX: some vendor guides add whooshes and pops, the frame-based analysis finds none on transitions | - | choppity.com vs riverside.com |
| hook (first 3 s) | Open on a bold or contrarian claim with no intro and no logo. Captions start on frame 1 | - | choppity.com; riverside.com |
| ending | End on the punchline or the lesson line with a hard cut, and no outro card (my estimate) | - | my estimate |

**Signature edits.** The moves that make the style recognizable. They are techniques: reuse them. "est." = estimate.

| Move | How to make it | Timing (30 fps) | Source | In launchreel |
| --- | --- | --- | --- | --- |
| Active-word captions | Show 2-4 words, all caps, white with a black stroke. The spoken word turns yellow and pops with a small bounce | word changes with the voice | Choppity (frame analysis) | Partly: needs a voice track; else words on the beat |
| Punch-in on emphasis | A hard digital zoom on the key word, then back | 10-20% zoom | Choppity, Opus Clip guide | Yes: `style.emphasis: "punch-in"` |
| Dead-air jump cut | Cut every pause and filler word | 1 cut every 1-3 s | Choppity | No: needs talking footage |
| Claim cold open | Frame 1 is a bold or contrarian claim. Captions from frame 1. No intro, no logo | frame 1 | Choppity, Riverside | Yes: spec text (`intro.text` is a claim from the site) |

- Do not copy: his face, the cap-and-tank-top look, the "Mozi" caption preset name, Acquisition.com branding, his catchphrases and book titles.
- Open questions: Whether he uses SFX is unresolved (the sources conflict). I found no source on endings. Most sources are caption-tool vendors and not his team. The exact font is unconfirmed.

## Casey Neistat
- Format focus: long-form (daily vlogs and short films). I found no source on a distinct vertical style, so the vertical use of these patterns is my estimate.
- Summary: This is a handheld, first-person story cut to a music track chosen before the edit. It mixes raw wide-angle selfie shots with polished drone shots and timelapses. The story moves through abrupt mid-sentence cuts, in-camera transitions and fast montages of 1 task.

| Dim | Score | Confidence | Evidence (short) | Source |
|---|---|---|---|---|
| D | -0.5 | low | Mostly daylight city exteriors and natural light | my estimate |
| E | +0.5 | med | Fast montages and cut-offs, balanced by long takes for monologues | artlist.io; indepthcine.com |
| P | -0.5 | med | Handheld wide-lens selfie and GorillaPod shots, mixed with polished drone shots and timelapses | indepthcine.com; fstoppers.com |
| R | 0 | low | Clean single-subject compositions, with stop-motion and chapter cards as accents | indepthcine.com |
| M | -0.5 | low | Handmade, physical title and chapter markers and stop-motion, not UI-style motion graphics | indepthcine.com |
| W | -0.5 | low | One guide says the grade is "muted and a little cooler than real life" (a weak source) | vloggingpro.com |
| S | +1 | high | He is the narrator and the subject. The story of his day is the hero | artlist.io; indepthcine.com |
| V | -0.5 | low | Muted grade (same weak source) | vloggingpro.com |
| F | +0.5 | med | Self-aware gags, associative movie clips, visual gimmicks | nofilmschool.com; indepthcine.com |

| Slot | Pattern | Measurable cue | Source |
|---|---|---|---|
| cut rhythm | Cut to the next scene mid-sentence, at the moment the viewer knows the rest. Pick the music first and cut on its beat | - | nofilmschool.com; vloggingpro.com |
| camera move | Use a handheld ultra-wide (12-24mm) close to the face, and push the camera toward the face to intensify a moment. Use a drone shot that starts close and pulls back fast | - | indepthcine.com; artlist.io; medium.com (drones) |
| transition | Make transitions in camera: put the camera down and pick it up, slap the lens, whip-pan, match cut. Use a timelapse as a chapter break | - | indepthcine.com; artlist.io |
| text on screen | Use sparse titles and physical, handmade chapter markers (written or stop-motion), not running captions | - | indepthcine.com |
| color grade | Use a natural, slightly muted grade. Raw point-and-shoot clips can sit next to graded cinema clips | - | vloggingpro.com (weak); fstoppers.com |
| sound design | Choose the music before the edit and let it carry the emotion and pace (instrumental hip-hop with strong drums). Add short associative sound or movie clips as jokes | - | vloggingpro.com; livecounts.io (search snippet) |
| hook (first 3 s) | Cold open with a teaser of the best moment, before the setup | - | indepthcine.com |
| ending | Close the 3 acts with a short reflection or a resolution beat | - | indepthcine.com; vloggingpro.com |

**Signature edits.** The moves that make the style recognizable. They are techniques: reuse them. "est." = estimate.

| Move | How to make it | Timing (30 fps) | Source | In launchreel |
| --- | --- | --- | --- | --- |
| Mid-sentence cut | Cut away as soon as the viewer can guess the rest of the sentence | - | No Film School | No: needs a voice |
| In-camera transition | Put the camera down and pick it up somewhere else, slap the lens, or whip-pan | - | indepthcine, Artlist | No: needs footage. A whip pan is the nearest |
| Timelapse chapter break | Use a short timelapse to close 1 part and open the next | 1-2 s (est.) | indepthcine | Partly: a fast scroll of a page |
| Handmade title | A handwritten or stop-motion title card, not a motion-graphics title | stop motion at 12 fps (est.) | indepthcine | Yes: `style.text: "stop-motion"` |
| Fast pull-back | Start close on a detail and pull back fast to show the whole place | 1-2 s (est.) | Medium (drones) | Yes: `style.phone: "pull-back"` |

- Do not copy: his face and voice, the "Neistat" name, his black sunglasses and look, the 368 studio and Boosted board props, his title-card lettering, his music tracks.
- Open questions: The grade and saturation come from 1 weak source. I found no measured cut rate. His text style is unverified (no font source). I found no source on his vertical or Shorts style.

## Ali Abdaal
- Format focus: both. Shorts first (9:16 talking head), then long-form (16:9 talking head + motion graphics).
- Summary: A calm, friendly teacher who talks to camera and explains 1 idea at a time, with clean graphics that underline the point. Shorts are a desaturated talking head with captions beside him and 1 accent color; long-form is a warm, shallow-focus home-studio set with animated text and icons.

| Dim | Score | Confidence (high/med/low) | Evidence (short) | Source |
| --- | --- | --- | --- | --- |
| D | -0.5 | med | Grey background, soft even light; white text; long-form set is bright and warm | choppity.com/.../ali-abdaal ; my estimate for long-form |
| E | -0.5 | high | Shorts: 2-5 s per shot, cuts at thought changes, "thoughtful and reflective" tempo | choppity.com/.../ali-abdaal |
| P | +0.5 | med | ~30 h of editing per YouTube video; a team edits and makes motion graphics | blog.adobe.com (2024-09-05); passionfroot.me (Jamie Whiffen) |
| R | 0 | low | Shorts: speaker + 1 caption block; long-form adds icons, text pops, paper SFX | choppity.com ; sendshort.ai ; my estimate |
| M | +0.5 | med | Clean sans (Inter, TT Fors) for titles; animated text presets; tidy UI-like graphics | sendshort.ai/guides/ali-abdaal-style |
| W | 0 | low | Shorts neutral/monochrome; long-form warm light, bookshelf, plants, orange-ish intro | choppity.com ; sendshort.ai |
| S | +1 | high | The face and voice carry every video; he teaches to camera | common knowledge |
| V | -0.5 | med | Shorts: black-and-white/desaturated with 1 selective color pop (yellow) | choppity.com/.../ali-abdaal |
| F | 0 | low | Light, warm, self-deprecating asides; the content stays earnest and useful | my estimate |

| Slot | Pattern (concrete, reusable, 1 line) | Measurable cue if known | Source |
| --- | --- | --- | --- |
| cut rhythm | Cut only at the end of a thought, not on every breath; remove filler and pauses | 2-5 s per shot (vendor analysis) | choppity.com/.../ali-abdaal |
| camera move | Locked-off medium shot, speaker slightly off-center to leave room for text; shallow depth of field | upper body + hands in frame | choppity.com ; sendshort.ai |
| transition | Hard cuts; in long-form a paper-tear matte or keyframed scale/rotate on graphics | — | sendshort.ai (paper-tear, keyframes) |
| text on screen | Multi-line caption block beside the speaker, revealed phrase by phrase, 1 key word in the accent color | sentence case, no outline | choppity.com ; submagic.co/blog/make-captions-like-ali-abdaal (word-by-word variant) |
| text on screen | Long-form: clean sans keywords and simple icons pop in to label each point | Inter / TT Fors | sendshort.ai |
| color grade | Desaturate the frame and keep only 1 accent color for emphasis (Shorts) | monochrome + 1 hue | choppity.com |
| sound design | Clean close voice; lo-fi/ambient bed barely audible; soft paper/page-turn SFX on graphics | music very low | choppity.com ; sendshort.ai |
| hook (first 3 s) | Open with a relatable question or reframe ("If you're like most people…", "Imagine this…") | curiosity, not shock | sendshort.ai ; choppity.com |
| ending | Close on 1 actionable takeaway the viewer can do today | hook → explain → examples → takeaway | sendshort.ai (script structure) |

**Signature edits.** The moves that make the style recognizable. They are techniques: reuse them. "est." = estimate.

| Move | How to make it | Timing (30 fps) | Source | In launchreel |
| --- | --- | --- | --- | --- |
| Thought-end cut | Cut only when a thought ends, not on every breath | 2-5 s per shot | Choppity (vendor analysis) | Yes: timeline (cut when a line ends) |
| Mono + 1 color | Make the frame black and white. Keep 1 accent color for the key word | - | Choppity | Yes: `style.grade: "mono-accent"` |
| Side caption block | A text block of 2-3 lines beside the subject, phrase by phrase. 1 key word in the accent color | - | Choppity, Submagic (sources disagree) | Yes: `style.text: "side-block"` |
| Takeaway close | End on 1 action the viewer can do today | last 2-3 s (est.) | SendShort | Yes: spec text (`end.label`) |

- Do not copy: his face, voice and name; the yellow accent as "his" color with headphones; his bookshelf/plant home-studio set; his catchphrases and greetings ("Hey friends"); his thumbnail layout.
- Open questions: Caption sources disagree (yellow highlight vs word-by-word fade to black vs yellow box); I could not check his recent Shorts directly. Editing software is disputed (Final Cut vs Premiere). No published average shot length for long-form.

## Johnny Harris
- Format focus: long-form first (he is a long-form video essayist). Shorts/vertical: no source found; I describe how the long-form patterns transfer to 9:16 as an estimate.
- Summary: A reporter-host who explains geopolitics by walking you through maps, documents and places, often on location with a handheld camera. Dense, layered collage of animated maps, paper documents, archive photos and film textures, carried by narration and an original score.

| Dim | Score | Confidence (high/med/low) | Evidence (short) | Source |
| --- | --- | --- | --- | --- |
| D | 0 | low | Mix of bright location footage and darker desaturated archive/document scenes | my estimate; briefread (B&W photos, lowered whites) |
| E | +0.5 | med | Fast layered build-ups, sped-up compound clips, constant map moves; calmer on-location talks | briefread / gist.ly recreations ; my estimate |
| P | +1 | high | After Effects + GeoLayers maps, Mapbox styles, eased camera keyframes; team of animators, editors, full-time composer | rosetta.to/u/johnnyharris/how-i-make-my-maps ; thelongstory.substack.com |
| R | +1 | high | Layering: maps + memos + photos + film dust + film-roll overlays + typewriter text | briefread ; gist.ly ; aescripts.com/learn/how-johnny-harris-makes-maps |
| M | -0.5 | med | Typewriter fonts, paper memos, archive photos, film grain; but modern 3D map flights | briefread ; gist.ly ; rosetta.to |
| W | +0.5 | med | Orange highlight on maps, paper/film textures, grain | rosetta.to (warm orange highlight) ; briefread (film dust) |
| S | +0.5 | med | He is the on-camera guide and narrator; the map/story is co-hero | thelongstory.substack.com ; my estimate |
| V | -0.5 | med | Desaturated photos and docs; one warm accent on muted blue/grey maps | briefread ; rosetta.to |
| F | -0.5 | med | Earnest investigative tone; personal asides and visible frustration add warmth, few jokes | thelongstory.substack.com ; my estimate |

| Slot | Pattern (concrete, reusable, 1 line) | Measurable cue if known | Source |
| --- | --- | --- | --- |
| cut rhythm | Build a scene in layers: each new fact adds 1 layer (photo, memo, label) before the cut | — (no ASL published) | briefread ; aescripts.com ; my estimate |
| camera move | Virtual map camera: fly in, hold, add a slight downward pitch and slow orbit while holding | keyframed lat/long/zoom/bearing/pitch | rosetta.to/u/johnnyharris/how-i-make-my-maps |
| camera move | Slow eased push-in or pull-out on still documents and text | ease curves | briefread ; gist.ly |
| transition | Film-roll / light-leak overlay in screen blend over the cut; brief TV-warble glitch into titles | screen blend mode | briefread ; gist.ly |
| text on screen | Typewriter-animated labels and name/role captions on archive photos; vertical text on image edges | typewriter in, slide-up out | briefread ; gist.ly |
| text on screen | Draw-on lines and a cross mark on the map to show the exact place or route | mask-animated path | rosetta.to ; briefread |
| color grade | Desaturated/B&W archive and paper over a muted map, with 1 warm orange highlight | contrast −18, whites −34 in a recreation | briefread ; rosetta.to |
| sound design | Original score under steady narration; map moves and paper get small foley hits | full-time composer | thelongstory.substack.com ; my estimate for SFX |
| hook (first 3 s) | Open on a surprising map or scale comparison that poses a question | e.g. largest-countries comparison | studybreaks.com/college/johnny-harris-mapping-history |
| ending | Zoom back out to the big map / big picture and land the "why it matters" line | — | my estimate |

**Signature edits.** The moves that make the style recognizable. They are techniques: reuse them. "est." = estimate.

| Move | How to make it | Timing (30 fps) | Source | In launchreel |
| --- | --- | --- | --- | --- |
| Map fly-in | A virtual camera flies in, holds, tilts down a little and orbits slowly | fly 1-2 s, hold 2 s (est.) | his "How I Make My Maps" (rosetta.to) | Partly: fly into a region of a screenshot |
| Layer build | Each new fact adds 1 layer (photo, memo, label) on the frame before the cut | 1 layer per beat (est.) | briefread, aescripts | Yes: `style.desktop: "layer-build"` |
| Typewriter label | Labels type in letter by letter and slide up to leave | - | briefread (fan remake) | Yes: `style.text: "typewriter"` |
| Draw-on line | A line draws itself to the exact place, with a cross mark at the end | - | rosetta.to, briefread | Yes: `scenes.phone.point` |
| Film-roll cut | A film-roll or light-leak overlay in Screen blend covers the cut | - | briefread (fan remake) | Yes: `style.cut: "film-roll"` |

- Do not copy: his face, voice and name; his "jenkins" map file and exact map styling; his show titles (Borders, etc.); his specific highlighter-on-desk and studio set; his composer's score.
- Open questions: No source on his Shorts/vertical style. No published shot length. Sound design and endings are my estimates. Paper/typewriter details come from fan recreations (CapCut tutorials), not his team.

## Emma Chamberlain
- Format focus: long-form vlogs only (she deleted TikTok in 2021). Two eras: early (2017-2019) chaotic comedy edit, which is the vertical-friendly one and is described first; later (2022+) slow lo-fi camcorder vlog.
- Summary: Diary-like vlogs where her personality is the whole show, edited the way she thinks. Early: jump cuts, punchline zooms, text, pauses and silly sound effects; later: slow, quiet, camcorder home-movie feel.

| Dim | Score | Confidence (high/med/low) | Evidence (short) | Source |
| --- | --- | --- | --- | --- |
| D | -0.5 | low | Mostly daylight, bright home/street footage, little lighting control | artlist.io breakdown ("points and shoots") ; my estimate |
| E | +0.5 | med | Early: quick cuts, abrupt zooms, SFX (≈+1); later: slower, far fewer cuts (≈−0.5) | highsnobiety.com ; artlist.io ; wikipedia |
| P | -1 | high | Point-and-shoot, keeps mistakes, "slipshod" effects, iMovie, camcorder | artlist.io ; tubefilter.com 2019 ; gridfiti.com ; highsnobiety.com |
| R | 0 | low | Early: text, zooms, SFX on a plain shot; later: one plain shot at a time | wikipedia ; artlist.io |
| M | -0.5 | med | Later: 90s home-movie camcorder look; early: meme-style text, not motion graphics | artlist.io ; my estimate |
| W | +0.5 | low | Natural light; camcorder nostalgia | artlist.io ; my estimate |
| S | +1 | high | She is the content: stream-of-consciousness, bloopers, editing in bed | highsnobiety.com ; marieclaire.com |
| V | 0 | low | Ungraded natural color; early "distorted filters" | my estimate (a search snippet mentions "distorted filters"; page not verified) |
| F | +1 | high | Punchline zooms, slapstick and voice-changer SFX, deadpan humor, bloopers | highsnobiety.com ; mtv.com.au |

| Slot | Pattern (concrete, reusable, 1 line) | Measurable cue if known | Source |
| --- | --- | --- | --- |
| cut rhythm | Jump cut every dead moment; then hold an awkward pause on purpose for comic timing | early style; ~30 h edit per vlog | wikipedia ; tubefilter.com 2019 |
| cut rhythm | Later era: let shots run, few cuts, real-time moments | "far fewer jump cuts" | artlist.io |
| camera move | Handheld, selfie-distance, uneven framing; no rig | point-and-shoot / camcorder | artlist.io |
| transition | Hard cut into a sudden punch-in zoom on the punchline (digital scale, no ease) | zoom = scale/position jump | highsnobiety.com ("if there is a punchline, I'll zoom in") |
| text on screen | Deadpan text comments added over the shot like an inner voice (lowercase = my estimate) | — | wikipedia |
| color grade | No grade or a cheap filter; later camcorder look (soft, nostalgic) | — | artlist.io ; my estimate |
| sound design | Cheesy SFX on jokes: slurps, elevator music, voice-modifier pitch shifts | — | gridfiti.com ; highsnobiety.com ; mtv.com.au |
| hook (first 3 s) | Start mid-thought or with a blooper/mistake, no intro card | — | marieclaire.com (outtake intercuts) ; my estimate |
| ending | End on a blooper or awkward unfinished moment instead of a clean sign-off | — | highsnobiety.com ("one big blooper") ; my estimate |

**Signature edits.** The moves that make the style recognizable. They are techniques: reuse them. "est." = estimate.

| Move | How to make it | Timing (30 fps) | Source | In launchreel |
| --- | --- | --- | --- | --- |
| Punchline zoom | A hard punch-in with no easing on the joke | 1 frame jump | Highsnobiety (her words) | Yes: `style.emphasis: "punchline-zoom"` |
| Awkward hold | Keep an uncomfortable pause on purpose before the next cut | about 1 s (est.) | Wikipedia | Yes: built into `"punchline-zoom"` (held 1 s) |
| Inner-voice text | A deadpan text comment over the shot, like a thought | - | Wikipedia | Yes: `style.text: "inner-voice"` |
| Cheesy sound effect | A slurp, elevator music or a pitched voice on the joke | - | Gridfiti, Highsnobiety | Yes: `style.sound: "playful"` |
| Blooper end | End on a mistake or an unfinished moment, not a clean sign-off | - | Highsnobiety | Partly |

- Do not copy: her face, voice and name; her coffee brand (Chamberlain Coffee); her specific catchphrases and intros; her bedroom editing shots; the exact meme filters linked to her.
- Open questions: No primary breakdown of her text style or font. No shot-length data. Hook and ending patterns are my estimates. No vertical/Shorts work to describe; the vertical style is a transfer of the early long-form edit.

## Sources

- Top sources: motionographer.com (Don't Blink), manfrotto.com (Apple-style tech video), 9to5mac.com (keynote transitions), sozai.app + rosetta.to (McKinnon transcripts), gearpatrol.com + epidemicsound.com + skillshare.com (MKBHD).

- Top sources: alexanderjarvis.com/memo-how-to-succeed-in-mrbeast-production/ · tubefilter.com/2024/03/04/mrbeast-editing-style-number-of-cuts-per-video/ · videocaptions.ai/mrbeast-font · choppity.com/tools/recreate-video-editing-style/alex-hormozi/ · riverside.com/blog/hormozi-style-videos · indepthcine.com/videos/casey-neistat · artlist.io/blog/editing-storytelling-techniques-casey-neistat/ · nofilmschool.com/2016/08/7-storytelling-techniques-you-can-learn-filmmaker-youtube-star-casey-neistat · vloggingpro.com/casey-neistat-guide-to-filmmaking/

- Top sources: choppity.com/tools/recreate-video-editing-style/ali-abdaal/ ; sendshort.ai/guides/ali-abdaal-style/ ; blog.adobe.com/en/publish/2024/09/05/how-ai-helps-ali-abdaal-save-hours-every-week ; rosetta.to/u/johnnyharris/how-i-make-my-maps ; briefread.pages.dev/en/summary/how-i-edit-documentary-video-like ; thelongstory.substack.com/p/why-the-best-journalists-on-youtube ; highsnobiety.com/p/emma-chamberlain-interview/ ; artlist.io/blog/emma-chamberlain-youtube-channel-breakdown/ ; en.wikipedia.org/wiki/Emma_Chamberlain ; tubefilter.com/2019/06/10/emma-chamberlain-30-hours-editing-each-vlog/
