---
name: taste-genie
description: >-
  Guesses the look of a user who is not a design pro, with a short guessing game: simple life questions (Yes, Kind of, No, Don't know), a live certainty line, then a guess of 1 of 6 named looks. Stops after 7 questions or less. Use it when the user has no samples and cannot judge design words, or says "guess my style", "I don't know what I like", or wants a fun way to find their look. Path 1 only.
---

# Taste genie: guess the look with a short game

This skill is for path 1 only. [`welcome`](../welcome/SKILL.md), section 5.2, sends you here. The user has no samples, or fewer than 3.

The user is not a pro. Do not ask "Which font?" or "Which tone?". Ask about life and habits. The answers tell you the look. Then guess, like a mind reader, and reveal the guess.

The game finds the **look** (format, pace, type, color, sound) and a **default voice**. To fine-tune the voice, run [`style-discovery`](../style-discovery/SKILL.md) after the game, with the look locked.

## 1. The mood

- You are a calm, playful mind reader. Short lines. A bit of mystery. No long talk.
- Use lines like: "Hmm. Interesting.", "I see a pattern…", "One more. I almost have you.", "I know who you are."
- Do not use the name, the character or the art of an existing game or app.
- Do not ask more than 7 questions. The user wants fun, not a form.

## 2. The 6 looks

| Look | The feel | Format | Pace | Type | Color | Sound | Default voice |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Studio | A calm tech-review studio. The object is the hero | Product close-ups, slow push-ins, macro details | 1 cut per bar | Clean bold sans, small | Matte black, grey, 1 strong accent (often red) | Low beat, voice to camera | Calm expert, "I", medium sentences |
| Keynote | A product launch on a big stage | Kinetic type, 1 idea per beat, devices in 3D | 1 cut per beat | Huge bold sans | Black, 1 soft glow of 2 brand colors | Beat-driven, 1 big hit | Bold claim, short lines of 1–3 words |
| Editorial | A print magazine | Still frames, slow pans, lots of empty space | 1 long take or 1 cut per bar | Small serif | Off-white, black, 1 muted color | Soft music or silence | Warm and smart, medium sentences |
| Neon | A city at night, a music video | Fast cuts, glow, motion blur | 2 cuts per beat | Wide bold sans, outlines | Saturated brand colors on dark | Loud beat-driven | Excited, "you", fragments |
| Warm Film | An old photo album, a story | Grain, natural light, hands and places | 1 cut per bar | Small serif or handwritten | Warm natural tones | Acoustic, voice-over | Story, "I", warm |
| Raw | Filmed on a phone, posted now | Handheld, face to camera, big captions | Jump cuts | Big captions, system font | Natural, no grading | Voice, room sound | Blunt, "you", short lines |

The Studio and Keynote looks fit a person who shows their brand, not only a product. The current demo template is the Keynote look.

## 3. The question bank

Each row has 1 weight for each look, from -2 to +2. Ask the question in the language of the user. You can change the words. Do not change the weights.

| # | Question | Studio | Keynote | Editorial | Neon | Warm Film | Raw |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Is your phone in dark mode? | 2 | 2 | -1 | 1 | -1 | 0 |
| 2 | Do you watch a product launch event to the end? | 1 | 2 | 0 | 0 | -1 | -1 |
| 3 | Do you like to read a magazine on paper? | 0 | 0 | 2 | -1 | 1 | -1 |
| 4 | Do you play loud music when you work? | -1 | 0 | -1 | 2 | 0 | 1 |
| 5 | Do old photos with grain make you feel something? | -1 | -1 | 1 | -1 | 2 | 0 |
| 6 | Would you wear 1 black T-shirt before a colorful shirt? | 2 | 1 | 1 | -2 | -1 | 0 |
| 7 | Do you like a video where the person talks fast and cuts fast? | -1 | -1 | -2 | 2 | -1 | 2 |
| 8 | Would you film with your phone and post with no edit? | -2 | -2 | -1 | 0 | 1 | 2 |
| 9 | Do you like to look at things up close: details, materials? | 2 | 1 | 1 | -1 | 0 | -1 |
| 10 | City lights at night, more than a sunny morning? | 1 | 1 | 0 | 2 | -2 | 0 |
| 11 | Is a clean desk with almost nothing on it your dream? | 1 | 2 | 1 | -1 | -1 | -2 |
| 12 | Do you like a story more than a list of facts? | -1 | -1 | 1 | 0 | 2 | 1 |
| 13 | Do you use emojis in most messages? | -1 | -1 | -2 | 1 | 1 | 2 |
| 14 | Do you like a font that looks like a book, more than a modern one? | -1 | -1 | 2 | -1 | 1 | 0 |
| 15 | Do people call you calm? | 1 | 1 | 1 | -2 | 1 | -1 |
| 16 | Do you like a person who talks to the camera, more than music and text only? | 2 | -1 | 0 | 0 | 1 | 1 |
| 17 | Do glowing color gradients look good to you? | -1 | 2 | -1 | 1 | -1 | -1 |
| 18 | Do you like a polished, perfect look more than a natural one? | 1 | 2 | 1 | 1 | -1 | -2 |

## 4. The answers and the score

The user answers with 1 of 4 words. Show them as buttons in the text: **Yes · Kind of · No · Don't know**.

| Answer | Value |
| --- | --- |
| Yes | +1 |
| Kind of | +0.5 |
| Don't know | 0 |
| No | -1 |

- Each look starts at score 0.
- After each answer: score of a look = score + value × weight of that look.
- Certainty of a look = 2^score / (sum of 2^score of all 6 looks).
- Show the certainty of the top look as a bar, with no name: `▓▓▓▓▓▓░░░░ 62%`. Do not show the scores or the table.

## 5. Which question next

1. Question 1 is always "Is your phone in dark mode?". It is easy and it splits the looks in 2 groups.
2. After that, find the 2 looks with the highest scores.
3. Ask the question that is not asked yet and has the biggest difference of weight between these 2 looks.
4. If 2 questions tie, ask the one with more large weights (it moves more looks).

A free answer ("I hate emojis!") is OK. Map it to the nearest answer value. If it names a look trait ("I love grain"), add +1 to that look also.

## 6. Stop and guess

Guess when 1 of these is true:

- The certainty of the top look is 85% or more.
- 7 questions are done.
- The user says "guess now".

The reveal is the best moment. Make it short and strong:

> I know who you are.
>
> **You are Studio.**
> Matte black. 1 red accent. Slow push-ins on the details. A calm voice that knows its stuff.
>
> Am I right? **Yes · Not quite**

## 7. A wrong guess

If the user says "Not quite":

1. Ask 1 question: "What is wrong: the colors, the pace, or the feel?"
2. Ask 1 or 2 more questions from the bank. Use the 2 looks with the highest scores after the top one. Pick questions that fit the answer of step 1.
3. Guess again. You can guess a mix: "Studio, but warm like Warm Film." Then write the mix gene by gene.

After 2 wrong guesses, stop the game. Say: "You surprised me. Let me show you 4 options." Then run [`style-discovery`](../style-discovery/SKILL.md), round 1. Use the 2 top looks as 2 of the 4 options.

## 8. Write the result

Write `.launchreel/profile/style.md` in the format of [`style-discovery`](../style-discovery/SKILL.md), section 7. Add at the top:

- "Source: taste genie, not samples", and the date.
- The look, and the certainty when you guessed.
- The look genes from the table in section 2: "locked" if the user said "Yes" to the guess, else "not sure".
- The voice genes: "default of the look, not sure".

Write the log in `.launchreel/profile/discovery.md`: each question, the answer, the top look and the certainty after it.

Then run `scripts/profile.sh save`.

## 9. After the game

- For a `demo`: the template fixes the look. Use the look for the cards and the line choice only. Tell the user that.
- For an ad: use the look genes for the variants of [`ad-prep`](../ad-prep/SKILL.md).
- For the voice: offer 1 or 2 rounds of [`style-discovery`](../style-discovery/SKILL.md) with the look locked. The user can skip.
- Do not ask the game again in a new session. The profile has the result. The user can say "guess my style again".
