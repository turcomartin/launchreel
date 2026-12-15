---
name: style-discovery
description: >-
  Finds the style of a user who has no samples, by trial and error: rounds of 4 options, the user picks, the next round comes from the picks (a genetic algorithm). Use it when the user has no style yet, has fewer than 3 samples, or wants to try new styles.
---

# Style discovery: find the style by trial and error

This skill is for path 1 only. [`welcome`](../welcome/SKILL.md), section 5.2, sends you here when the user has no samples, or fewer than 3.

The method is a genetic algorithm. The user is the judge. Each round is short: the user looks at 4 options and picks.

| Term | Here |
| --- | --- |
| Gene | 1 style decision, for example the tone |
| Allele | 1 value of a gene, for example "dry humor" |
| Genome | The full set of values of 1 option |
| Population | The 4 options of 1 round |
| Fitness | The choice of the user |
| Elite | The winner. It goes to the next round with no change |
| Crossover | A child takes genes from 2 parents |
| Mutation | A child gets 1 new value on 1 gene |

## 1. The genes

Use these genes. Add an allele if the user asks for one. Remove a gene that does not apply (for example Sound for a text post).

| Gene | Alleles (examples) |
| --- | --- |
| Person | I, you, we |
| Tone | Calm expert, excited, dry humor, blunt, warm |
| Hook | Question, number, bold claim, story, contrarian take |
| Rhythm | Short lines of 1-3 words, medium sentences, long story |
| Value | Teach, opinion, behind the scenes, result, entertainment |
| CTA | Follow, comment, save, link, none |
| Format | Kinetic type, screen demo, product close-ups, UGC style |
| Pace | 1 cut per beat, 1 cut per bar, 1 long take |
| Type | Huge bold sans, small serif, handwritten |
| Color | White, black, brand color, natural |
| Sound | Beat-driven, voice-over, silence and SFX |

The first 6 genes are the voice. The last 5 genes are the look. The look genes are the axes of [`ad-prep`](../ad-prep/SKILL.md), section 4.

## 2. Make each option cheap

Do not render a video for each option. A render takes minutes and costs tokens.

| Stage | What 1 option is | Cost |
| --- | --- | --- |
| Rounds for the voice | A hook and a script of 3 to 5 lines, on the real topic of the user | Seconds |
| Rounds for the look | 1 still frame for each option, or 1 line that describes the look | Seconds to 1 minute |
| Final | 1 video of the winner. 2 videos if the user cannot choose | Minutes |

- Use the goal and the platform from `brief.md`. Do not use a neutral topic.
- Find the voice first. Then find the look with the voice fixed.
- Show the options as A, B, C, D. Do not show the gene table to the user, unless the user asks.

## 3. Round 1: 4 options that are far apart

- Give each option a different value on each gene. If 2 options share a value, change 1 of them.
- Do not make 1 option with 4 small changes. The first round must cover the space.
- If the user gave references (welcome step, 5.1), 1 option can follow them. The other 3 must not.

## 4. Selection: ask the user

Ask 1 question: "Which one sounds like you? Is there one that is never you?"

- The user picks 1 winner. A second pick is optional.
- A "never" pick is useful. Write its values in the avoid list. Do not use them again.
- The user can mix: "the hook of A with the tone of C". Then make that child and make it the elite.
- A reason is optional. If the user gives one, map it to a gene.
- If the user likes none, make a new round 1 with different values. After 2 failed rounds, stop and ask the user to describe a creator they like.

## 5. The next round

Make 4 new options from the picks:

| Option | How to make it | Why |
| --- | --- | --- |
| 1. Elite | The winner, no change | A good option is never lost |
| 2. Crossover | The winner, with 1 or 2 genes from the second pick. No second pick: make another mutation | It mixes 2 good options |
| 3. Mutation | The winner, with 1 gene changed | It tests 1 gene. The pick tells you if that gene is important |
| 4. Wildcard | A new option that is far from the winner. It obeys the avoid list | It prevents a too-early stop on a poor style |

Rules:

- Change 1 gene only in the mutation. Then you know why the user chose it.
- Mutate a different gene each round. Start with the genes you know the least.
- Lock a gene when the picks of 2 rounds in sequence have the same value on it. Do not change a locked gene, except in the wildcard.
- Keep the log (section 7) up to date after each round.

## 6. Stop

Stop when 1 of these is true:

- The user picks the elite 2 rounds in sequence.
- The user says "that is me".
- 4 rounds are done. Use the last winner. Write the genes that are not locked as "not sure".
- The user wants to stop.

Then make the final video (section 2) with path 1 or with `ad-prep`.

## 7. Write the result

Write `.launchreel/profile/style.md` in the format of [`style-analyst`](../style-analyst/SKILL.md): the sections, the "Quick rules" list and the avoid list. Add at the top:

- "Source: discovery, not samples", and the date.
- For each gene: the value, and "locked" or "not sure".

Write the log in `.launchreel/profile/discovery.md`: for each round, the genome of each option, the pick, the "never" pick and the reason.

## 8. The discovery does not end

- Each video that the user posts is 1 more round. Ask later: "Which one did you post? How did it do?"
- The pick of the user measures taste. It does not measure the audience. If the user gives real numbers (views, watch time, saves), write them in the log. Give them more weight than taste for the genes Hook, Pace and CTA.
- A correction from the user ("too loud", "not so formal") is a mutation that the user made. Write it in `style.md` as a rule, with the date.
- If the user gets real samples later, run `style-analyst` on them. Samples replace "not sure" genes.
