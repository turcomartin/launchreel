"""Table card demo soundtrack: a warm, cinematic score as code (FluidSynth, FluidR3_GM, MIT).
Felt piano, strings, cello and horns, harp and celesta; timpani and low toms in place of a drum loop.
Each scene has its own color and swell. SFX are synthesized and kept soft.
Mixed with pedalboard, mastered to -14 LUFS / -1.5 dBTP (about -1 after AAC). Based on the sound-designer template.

Run:  python3 sound/soundtrack.py      (writes public/music.wav and sound/stems/*.wav)
Check: analyze_audio.py public/music.wav --hits 26.4,42.6
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
SKILL = os.environ.get("SOUNDLIB", os.path.join(HERE, "..", "..", "..", "vendor/video-projects/.claude/skills/sound-designer/scripts"))
sys.path.insert(0, SKILL)
from soundlib import *  # noqa

# ---- 1. Cues from src/theme.ts (base seconds, times PACE). 100 BPM: every cut is on a beat.
PACE = 1.2                         # same as PACE in src/theme.ts
DUR = 39.0 * PACE
BPM = 100
B = 60 / BPM
bar = 4 * B
CUES = dict(hook=0.0, hero=3.5, setup=7.0, fold=14.0, extras=18.5, scan=22.0, guest=24.0, ai=29.0, end=35.5)
CUES = {k: v * PACE for k, v in CUES.items()}
HITS = ["scan", "end"]
STAND = CUES["fold"] + 2.0 * PACE                     # the card stands up
TAPS = [t * PACE for t in (7.6, 9.0, 10.45, 11.7, 27.3, 30.0)]   # taps: name, city, go to save, save, the AI button, send
POPS = [f / 30 for f in (6, 14, 22)]                  # the 3 AI names in the hook (frames)
QUIET = CUES["end"] - 4 * B                            # 1 quiet bar before the end hit

# ---- 2. Score. F major, warm: F(add9) - C/E - Dm7 - Bbmaj7, 1 chord per bar.
prog = [chord("F2", "add9"), [note("E2"), note("C3"), note("G3"), note("C4")], chord("D2", "min7"), chord("Bb1", "maj7")]
def chord_at(t):
    return prog[int(t // bar) % 4]
def bars(t0, t1):
    t = (int(t0 // bar) + (0 if t0 % bar < 0.01 else 1)) * bar
    while t < t1 - 0.01:
        yield t
        t += bar
def between(a, b, t):
    return CUES[a] <= t < CUES[b]

# Pad: a soft halo under everything, it breathes with the scenes
pad = Track("pad", GM["halo_pad"])
for t in bars(0, CUES["end"]):
    pad.add(t, min(bar + 0.1, CUES["end"] - t), [n + 12 for n in chord_at(t)], vel=56)
pad.add(CUES["end"], DUR - CUES["end"], [note(x) for x in ("F3", "A3", "C4", "G4")], vel=62)
pad.swell(0, 3.0, 30, 80).swell(CUES["scan"] - 1.2, CUES["scan"] - 0.3, 80, 40).swell(CUES["scan"] + 0.3, CUES["scan"] + 2.5, 50, 85).swell(DUR - 3, DUR, 85, 0)

# Felt piano: the theme. A rising question, a falling answer. Soft in the hook, it comes back at the AI.
piano = Track("piano", GM["piano"])
theme = ["A4", "C5", "F5", "E5", "D5", "C5", "A4", "G4"]
def play_theme(t0, t1, vel, step=B, octave=0):
    k, t = 0, t0
    while t < t1 - 0.01:
        piano.add(t, step * 1.6, note(theme[k % 8]) + 12 * octave, vel + (10 if k % 4 == 0 else 0))
        k += 1; t += step
play_theme(0.3, CUES["hero"] - 0.2, 46, step=B)
play_theme(CUES["setup"], CUES["fold"] - B, 40, step=B)
play_theme(CUES["ai"], QUIET, 50, step=B, octave=0)
for t in bars(0, CUES["end"]):               # left hand: low open fifths, very soft
    r = chord_at(t)[0] + 12
    piano.add(t, bar, [r, r + 7], 34)
piano.add(CUES["end"], 4.0, [note(x) for x in ("F3", "C4", "A4", "C5", "G5")], 62)

# Celesta: a small sparkle on each AI name, and on the taps
celesta = Track("celesta", GM["celesta"])
for i, tp in enumerate(POPS):
    celesta.add(tp, 1.2, note(("C6", "F6", "A6")[i]), 70)
for tt in TAPS:
    celesta.add(tt, 0.6, note("C7"), 40)
celesta.add(CUES["end"] + 0.05, 2.5, [note("F6"), note("C7")], 58)

# Strings: enter with the card, swell into the fold and the scan, full on the guest side
strings = Track("strings", GM["slow_strings"])
for t in bars(CUES["hero"], QUIET):
    up = 12 if t >= CUES["scan"] else 0
    strings.add(t, min(bar + 0.1, QUIET - t), [n + 12 + up for n in chord_at(t)[1:]], vel=72)
strings.add(CUES["end"], DUR - CUES["end"], [note(x) for x in ("A4", "C5", "F5")], 78)
strings.swell(CUES["hero"], CUES["hero"] + 2.4, 20, 85)
strings.swell(CUES["setup"], CUES["setup"] + 0.6, 85, 60)                 # make room for the screens
strings.swell(CUES["fold"], STAND, 60, 112).swell(STAND + 0.2, STAND + 1.6, 112, 80)
strings.swell(CUES["extras"], CUES["scan"] - 1.0, 64, 96).swell(CUES["scan"] - 0.95, CUES["scan"] - 0.3, 96, 45)   # build, then a breath before the scan
strings.swell(CUES["scan"], CUES["scan"] + 0.05, 45, 127).swell(CUES["scan"] + 0.3, CUES["scan"] + 2.0, 127, 92)
strings.swell(CUES["ai"], CUES["ai"] + 3.0, 80, 110).swell(QUIET - 1.0, QUIET, 110, 40)
strings.swell(CUES["end"], CUES["end"] + 0.4, 40, 110).swell(DUR - 3.0, DUR, 110, 0)

# Cello and contrabass: the ground, from the setup on
cello = Track("cello", GM["cello"])
for t in bars(CUES["setup"], QUIET):
    r = chord_at(t)[0] + 12
    cello.add(t, bar * 0.95, r, 74)
    if t >= CUES["scan"]:
        cello.add(t + 2 * B, 2 * B * 0.9, r + 7, 62)
cello.add(CUES["end"], 4.0, note("F2"), 80)
bass = Track("bass", GM["contrabass"])
for t in bars(CUES["scan"], QUIET):
    bass.add(t, bar * 0.95, chord_at(t)[0], 70)
bass.add(CUES["end"], 4.0, note("F1"), 84)

# Pizzicato: a light pulse while the hotel types and saves, and in the optional part
pizz = Track("pizz", GM["pizz"])
for t0, t1 in ((CUES["setup"], CUES["fold"] - B), (CUES["extras"], CUES["scan"] - 2 * B)):
    t, k = t0, 0
    while t < t1 - 0.01:
        c = chord_at(t)
        pizz.add(t, B * 0.4, c[1 + k % (len(c) - 1)] + 12, 62 if k % 2 == 0 else 48)
        t += B / 2; k += 1

# Harp: the fold. A rising run while the sheet folds, a soft one at the end
harp = Track("harp", GM["harp"])
run = [note(x) for x in ("F3", "A3", "C4", "F4", "G4", "A4", "C5", "F5", "G5", "A5", "C6", "F6")]
t0, t1 = CUES["fold"] + 0.6 * PACE, STAND
for i, n in enumerate(run):
    harp.add(t0 + (t1 - t0) * i / len(run), 1.5, n, 70 + i * 2)
for i, n in enumerate(run[3:]):
    harp.add(CUES["end"] + 0.6 + i * 0.09, 1.5, n, 52)

# Horns: warm and low on the scan (the guest side starts) and on the end
horns = Track("horns", GM["french_horn"])
horns.add(CUES["scan"], 2 * bar, [note(x) for x in ("F2", "C3", "F3", "A3")], 96)
horns.swell(CUES["scan"], CUES["scan"] + 2 * bar, 120, 60)
for t in bars(CUES["ai"], QUIET):
    horns.add(t, bar, [n + 12 for n in chord_at(t)[:2]], 56)
horns.add(CUES["end"], DUR - CUES["end"], [note(x) for x in ("F2", "C3", "A3")], 84)

# Timpani and low toms: cinematic drums, no loop until the guest side
timp = Track("timp", GM["timpani"])
for t in (CUES["hero"], STAND, CUES["scan"], CUES["end"]):
    timp.add(t, 1.5, note("F2"), 118 if t in (CUES["scan"], CUES["end"]) else 92)
k = 0
for i in range(8):                                    # a short roll, then a breath before the scan
    timp.add(CUES["scan"] - 1.9 + i * 0.12, 0.12, note("C2"), 50 + i * 6)
drums = Track("drums", drums=True)
t, k = CUES["scan"], 0
while t < QUIET - 0.01:                               # a heartbeat on the guest side: low tom, 1 and 3
    if k % 4 in (0, 2):
        drums.hit(t, "low_tom", 92 if k % 4 == 0 else 74)
    if k % 4 == 3:
        drums.hit(t + B / 2, "mid_tom", 52)
    drums.hit(t + B / 2, "shaker", 34)
    t += B; k += 1
drums.hit(CUES["scan"], "crash", 96)
drums.hit(CUES["end"], "crash", 92)

TRACKS = (pad, piano, celesta, strings, cello, bass, pizz, harp, horns, timp, drums)
music_stems = {tr.name: tr.render(DUR) for tr in TRACKS}

# ---- 3. SFX: soft, so the music leads
sfx = np.zeros((int(DUR * SR), 2), np.float32)
place(sfx, shimmer(2.5), CUES["hero"] + 0.1, -24)
place(sfx, whoosh(0.7, 400, 3500), CUES["setup"] - 0.7 * 0.55, -24)
place(sfx, impact(1.5, weight=0.3, bright=0.8), CUES["setup"], -22)        # the designer lands
place(sfx, impact(0.8, weight=0.3, bright=0.9), STAND, -18)                 # the card stands up
for c in ("fold", "extras", "guest", "ai"):
    place(sfx, whoosh(0.6, 400, 3500), CUES[c] - 0.6 * 0.55, -26)
for tt in TAPS:
    place(sfx, click(2200, 0.04), tt, -26)
end_at(sfx, riser(3.0, 150, 3000), CUES["scan"] - 0.25, -24)
place(sfx, impact(3.0, weight=0.6, bright=1.3), CUES["scan"], -2)          # THE hit
place(sfx, sub_drop(1.6), CUES["scan"], -18)
end_at(sfx, reverse_swell(1.2), CUES["end"], -20)
place(sfx, impact(2.0, weight=0.4, bright=1.3), CUES["end"], -6)
place(sfx, shimmer(3.5), CUES["end"], -18)

# ---- 4. Mix: warm (gentle highs), wide room
eq = dict(
    pad=Pedalboard([HighpassFilter(120), PeakFilter(400, -2, 1.0), LowpassFilter(9000)]),
    piano=Pedalboard([HighpassFilter(90), PeakFilter(250, 1.5, 1.0), HighShelfFilter(6000, -2.0)]),
    celesta=Pedalboard([HighpassFilter(400)]),
    strings=Pedalboard([HighpassFilter(110), PeakFilter(300, 1.0, 0.8), HighShelfFilter(8000, -1.5)]),
    cello=Pedalboard([HighpassFilter(55), PeakFilter(220, 1.5, 1.0)]),
    bass=Pedalboard([HighpassFilter(35), LowpassFilter(2500)]),
    pizz=Pedalboard([HighpassFilter(150)]),
    harp=Pedalboard([HighpassFilter(120)]),
    horns=Pedalboard([HighpassFilter(70), PeakFilter(900, 1.5, 1.0), LowpassFilter(6000)]),
    timp=Pedalboard([HighpassFilter(35), Compressor(-16, 3, 5, 150)]),
    drums=Pedalboard([HighpassFilter(35), Compressor(-14, 3, 5, 120)]),
)
level_db = dict(pad=-3, piano=8, celesta=0, strings=4, cello=2, bass=1, pizz=-1, harp=2, horns=1, timp=4, drums=-1)
MUSIC_DB = float(os.environ.get("MUSIC_DB", 12))
music = np.zeros_like(sfx)
for name, x in music_stems.items():
    y = process(x, eq[name]) * 10 ** ((level_db[name] + MUSIC_DB) / 20)
    y = np.pad(y, ((0, max(0, len(music) - len(y))), (0, 0)))[: len(music)]   # float rounding of DUR
    music_stems[name] = y
    music += y
music = room(music, size=0.9, wet=0.28, damp=0.6)
music = duck(music, sfx, depth_db=3)
sfx_wet = room(soft_clip(sfx, 6), size=0.6, wet=0.15)
for k in HITS:
    suck_out(music, CUES[k], 0.2, depth_db=7, fade=0.3)
    suck_out(sfx_wet, CUES[k], 0.2, depth_db=7, fade=0.3)
mix = master(music + sfx_wet, lufs=-14.0, tp=-1.5)   # headroom: the AAC encode adds about 0.4 dB
nf = int(0.8 * SR); mix[-nf:] *= np.linspace(1, 0, nf)[:, None]

os.makedirs(os.path.join(HERE, "stems"), exist_ok=True)
for name, x in music_stems.items():
    write(os.path.join(HERE, "stems", f"{name}.wav"), x)
write(os.path.join(HERE, "stems", "sfx.wav"), sfx_wet)
out = os.path.join(HERE, "..", "public", "music.wav")
write(out, mix)
print("wrote", os.path.normpath(out))
