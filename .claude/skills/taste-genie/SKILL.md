---
name: taste-genie
description: >-
  Characterizes the taste of a user who is not a design pro, with a short guessing game: simple life questions (Yes, Kind of, No, Don't know), a live "I can see you" line, then a reveal of the taste as 9 sliders and as a melange of creator editing patterns. Max 9 questions. Use it when the user has no samples and cannot judge design words, or says "guess my style", "I don't know what I like", or wants a fun way to find their look. Path 1 only.
---

# Taste genie: characterize the taste with a short game

This skill is for path 1 only. [`welcome`](../welcome/SKILL.md), section 5.2, sends you here. The user has no samples, or fewer than 3.

Taste is a spectrum, not a box. The game does not put the user in a category. It finds the position of the user on 9 sliders: the style vector. Then it builds a melange: the editing patterns of real creators that are nearest to that vector (section 7).

The user is not a pro. Do not ask "Which font?" or "Which tone?". Ask about life and habits. The answers move the sliders.

To fine-tune the voice after the game, run [`style-discovery`](../style-discovery/SKILL.md) with the sliders fixed.

## 1. The mood

- You are a calm, playful mind reader. Short lines. A bit of mystery.
- Use lines like: "Hmm. Interesting.", "That one surprised me.", "I can see more of you now.", "One more. Then I tell you who you are."
- Do not use the name, the character or the art of an existing game or app.
- Ask 9 questions or less. The user wants fun, not a form.

## 2. The 9 sliders

Each slider goes from -1 (left pole) to +1 (right pole). 0 is the middle.

| Key | Slider | Left pole (-1) means for the video | Right pole (+1) means for the video |
| --- | --- | --- | --- |
| D | Light ↔ Dark | White or off-white background, dark text | Black background, light text, glow |
| E | Calm ↔ Energetic | 1 cut per bar or 1 long take, soft music, slow moves | 1 or 2 cuts per beat, loud beat, fast moves |
| P | Raw ↔ Polished | Handheld, phone look, no grading, captions | Perfect renders, 3D devices, smooth easing |
| R | Minimal ↔ Rich | 1 element per frame, much empty space | Layers, textures, many elements |
| M | Classic ↔ Modern | Serif type, print layout, film | Bold sans, gradients, UI, motion graphics |
| W | Cool ↔ Warm | Blue, grey, neutral tones | Golden, orange, natural light, grain |
| S | Object ↔ Person | The work is the hero: product, details, screens | The person is the hero: face, voice, story |
| V | Muted ↔ Vivid | Low saturation, matte | High saturation, bright colors |
| F | Serious ↔ Playful | Earnest, no jokes | Humor, self-aware, silly |

A slider can have 3 states. Keep them apart:

| State | When | Example line |
| --- | --- | --- |
| Clear | Evidence 3 or more, position not near 0 | "You are on the dark side." |
| Both | Evidence 3 or more, position near 0 (-0.25 to +0.25) | "You like both. That is rare." |
| Open | Evidence less than 3 | "I do not know this side of you yet." |

"Both" is a result. "Open" is a gap. Do not mix them up.

## 3. The question bank

Each question moves 1 to 3 sliders. A weight is from -2 to +2. A plus weight moves the slider to the right pole when the user says "Yes". Ask the question in the language of the user. You can change the words. Do not change the weights.

| # | Question | Weights |
| --- | --- | --- |
| 1 | Is your phone in dark mode? | D +2, M +1 |
| 2 | Do you play loud music when you work? | E +2 |
| 3 | Do you like to read a magazine on paper? | M -2, E -1 |
| 4 | Do old photos with grain make you feel something? | W +2, M -1, P -1 |
| 5 | Would you wear 1 black T-shirt before a colorful shirt? | R -2, D +1 |
| 6 | Do you like a video where the person talks fast and cuts fast? | E +2, P -1 |
| 7 | Would you film with your phone and post with no edit? | P -2, S +1 |
| 8 | Do you like to look at things up close: details, materials? | S -2, P +1 |
| 9 | City lights at night, more than a sunny morning? | D +2, W -1, E +1 |
| 10 | Is a clean desk with almost nothing on it your dream? | R -2, P +1 |
| 11 | Do you like a story more than a list of facts? | S +2, W +1 |
| 12 | Do you use emojis in most messages? | E +1, R +1, P -1 |
| 13 | Do you like a font that looks like a book, more than a modern one? | M -2, W +1 |
| 14 | Do people call you calm? | E -2 |
| 15 | Do you like a person who talks to the camera, more than music and text only? | S +2 |
| 16 | Do glowing color gradients look good to you? | M +2, R +1, D +1 |
| 17 | Do you like a polished, perfect look more than a natural one? | P +2 |
| 18 | Do you like a room full of plants, books and things you love? | R +2, W +1 |
| 19 | Golden sunlight in the evening, more than cool blue light? | W +2, D -1 |
| 20 | A big stadium concert, more than a small jazz bar? | E +2, M +1 |
| 21 | White walls and white sneakers: is that you? | D -2, R -1 |
| 22 | Would you show what you made before you show your face? | S -2 |
| 23 | Do you like bright, strong colors in your home or on your clothes? | V +2, R +1 |
| 24 | Do your friends send you memes all day, and you send them back? | F +2, E +1 |
| 25 | A funny photo of you, more than a beautiful one? | F +2, P -1 |
| 26 | Do faded, washed-out photos look good to you? | V -2, W +1 |
| 27 | A serious documentary, more than a comedy? | F -2, E -1 |

## 4. The answers and the math

Show the answers as buttons in the text: **Yes · Kind of · Not really · No · Don't know**.

| Answer | Value |
| --- | --- |
| Yes | +1 |
| Kind of | +0.5 |
| Not really | -0.5 |
| No | -1 |
| Don't know | No value. The question gives no evidence |

For each slider, keep 2 numbers. Both start at 0.

- Sum = sum of (value × weight), for each answered question that has this slider.
- Evidence = sum of |weight|, for the same questions.
- Position = sum / evidence. It is from -1 to +1.

A free answer ("I hate emojis!") is OK. Map it to the nearest value. If the answer says more ("I hate emojis, I love clean things"), you can also move a second slider with weight 1.

Show 1 line after each answer: "I can see 4 of 9 sides of you." The number is the count of sliders with evidence 3 or more. Do not show the numbers or the table.

## 5. Which question next

1. Question 1 is always "Is your phone in dark mode?". It is easy.
2. After that, for each slider, need = 3 - evidence (0 if evidence is 3 or more).
3. Ask the question that is not asked yet and has the largest sum of (|weight| × need).
4. If 2 questions tie, ask the one that is more fun or more personal.

## 6. Stop and reveal

Reveal when 1 of these is true:

- All 9 sliders have evidence 3 or more.
- 9 questions are done.
- The user says "tell me now".

Show each slider with 5 positions. Round the position to the nearest of -1, -0.5, 0, +0.5, +1. The game is not more exact than that. Write "?" for an open slider.

```text
I know who you are.

Light     ○───○───○───●───○  Dark
Calm      ○───●───○───○───○  Energetic
Raw       ○───○───○───●───○  Polished
Minimal   ●───○───○───○───○  Rich
Classic   ○───○───●───○───○  Modern      ← both
Cool      ○───○───○───●───○  Warm
Object    ○───●───○───○───○  Person
Muted     ○───●───○───○───○  Vivid
Serious   ○───○───●───○───○  Playful
```

Then 2 or 3 sentences in plain words. Describe the person, not a category. Example: "You like dark, calm frames with one thing in them. Your work talks before you do. And a bit of warm light, never cold blue."

Then the melange (section 7), in 2 lines: the creator mix, and the 1 thing that is only yours. Do not name a creator before the reveal.

Then ask: "Is that you? Move any slider: tell me 'more calm', 'less dark'."

## 7. The melange

The creator cards are in [`creators.md`](creators.md). Each card has a vector on the same 9 sliders, and editing patterns in 8 slots. A pattern gets the scores of its creator, but only on the sliders of its slot:

| Slot | Sliders |
| --- | --- |
| Cut rhythm | E |
| Camera move | E, P |
| Transition (`cut`) | E, P, F, W |
| How the cards change (`desktop`) | E, P, R |
| Text on screen | M, R, F |
| Color grade | D, W, V |
| Sound design | E, F |
| Hook | S, E |
| Ending | E, F |

The slider S (Object ↔ Person) also decides the subject of the shots: the work or the face.

A few moves are far from the average of their creator. They have their own scores (`OWN` in `packages/agent/src/taste.ts`): the word burst and the whip are energetic (E +1), the silent lockup is calm (E -0.5). The template with no style has its own vector too (`TEMPLATE`): a move must be nearer to the user than the template by 0.25 or more per slider.

Never ask about a creator. The questions stay about life and habits. Creators appear only in the reveal.

Build the melange on 2 levels:

1. **The mix (to explain).** Find creator weights: each weight 0 or more, all weights add up to 1, and the weighted sum of the creator vectors is nearest to the user vector. Use only the sliders that are not open. Show the creators with 10% or more: "You are 55% Creator A, 30% Creator B, 15% Creator C."
2. **The recipe (to make).** For each slot, pick the pattern whose vector is nearest to the user vector, on the sliders that the pattern has. The pattern can come from any creator, also one that is not in the mix. If 2 patterns are equally near, take the pattern of the creator with the larger weight in the mix. A whole-creator mix brings the parts the user does not want. The recipe takes only the parts the user wants.

**The hero moves.** The recipe is quiet without them. Pick 1 or 2 signature edits from the creators in the mix (the "Signature edits" table of each card):

- Pick a move only if its slot sliders are near the user (the same test as the recipe).
- Use 2 moves or less in a 20 s video, from 2 different creators. More moves make a copy, not a melange.
- Put the strongest move on the strongest moment: the hook or the hit.
- If "In launchreel" says "No", do not use the move in a demo. In an ad, use it only if the user has the footage.

**From the recipe to the spec.** The "In launchreel" column of each move gives its spec value. Write the recipe as the `style` block of the ReelSpec (1 value for each slot), plus `scenes.phone.point` for a draw-on line. A slot with no built move keeps its default. The template is fixed code: the recipe only picks moves, it never adds code.

**The signature.** The difference between the user vector and the mix is where the user is original. Name the largest difference as "only yours": "Your warmth is your own. No creator here has it." Push it in the recipe. It is not an error.

Rules:

- Copy patterns, never the person. Do not use the name, the logo, the set, the catchphrase or the signature look of a creator in a video. Each card has a "Do not copy" list.
- A pattern on an open slider is a test. Make 2 variants of it in an ad (`ad-prep`).
- Each card says how sure the research is. A pattern with low confidence is a suggestion, not a rule.

## 8. The user moves a slider

- "More calm", "less dark": move the slider 0.5 toward that pole. Mark it "set by the user". A slider set by the user is the truth. Answers do not move it again.
- "That is wrong" with no slider named: ask "Which side of you did I miss?" and ask 1 or 2 questions for that slider.
- Do not argue. The answers are a guess. The user knows.

## 9. Write the result

Write `.launchreel/profile/style.md` in the format of [`style-discovery`](../style-discovery/SKILL.md), section 7. Add at the top:

- "Source: taste genie, not samples", and the date.
- A "Taste" table: each slider, the position (-1 to +1, 2 decimals), the state (clear, both, open, set by the user), and the evidence.
- The melange: the creator mix with weights, the recipe (1 pattern for each slot, with its creator), and the signature.
- The plain-words description of section 6.
- The look genes of `style-discovery` (Format, Pace, Type, Color, Sound), from the sliders and the table of section 2. Write "not sure" for a gene that depends on an open slider.

Write the log in `.launchreel/profile/discovery.md`: each question, the answer, and the 9 positions after it.

Also write `.launchreel/profile/taste.json`. The code reads this file, not `style.md`:

```json
{ "version": 1, "sliders": { "D": { "pos": 0.5, "evidence": 4, "state": "clear" }, "E": { "pos": 0, "evidence": 3, "state": "both" } } }
```

Give all 9 sliders (D, E, P, R, M, W, S, V, F). `state` is `clear`, `both`, `open` or `user` (set by the user). Update it each time the user moves a slider.

Then run `scripts/profile.sh save`.

## 10. After the game

- For a `demo`: the template fixes the look. Use the taste for the cards and the line choice only. Tell the user that.
- For an ad: use the sliders to set the variants of [`ad-prep`](../ad-prep/SKILL.md). Keep the clear sliders fixed. Test the open sliders and the "both" sliders.
- For the voice: offer 1 or 2 rounds of [`style-discovery`](../style-discovery/SKILL.md) with the look fixed. The user can skip.
- Each video that the user posts and likes is new evidence. Move the sliders with the corrections of the user (section 8).
- Do not play the game again in a new session. The profile has the result. The user can say "guess my style again".
