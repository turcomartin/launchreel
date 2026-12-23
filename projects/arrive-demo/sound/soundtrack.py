"""Table card demo soundtrack: original score as code (FluidSynth, FluidR3_GM, MIT), SFX synthesized,
mixed with pedalboard, mastered to -14 LUFS / -1.5 dBTP (about -1 after AAC). Based on the sound-designer template.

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
# keys kept from the Lobby score: name = hero card, hotel/admin = setup, style = fold, city = extras,
# guest = the scan (THE hit), phone = the guest page, ai = the AI app, end = end card
CUES = dict(name=3.5, statement=3.5, hotel=7.0, admin=7.0, style=14.0, city=18.5, ai=29.0,
            guest=22.0, phone=24.0, end=35.5)
CUES = {k: v * PACE for k, v in CUES.items()}
HITS = ["guest", "end"]
TAPS = [t * PACE for t in (7.6, 9.0, 10.45, 11.7, 27.3, 30.0)]   # taps: name, city, go to save, save, the AI button, send
POPS = [f / 30 for f in (6, 14, 22)]                        # the 3 AI names in the hook (frames)

# ---- 2. Score. Key: F major, warm and open. Fmaj7 - Am7 - Bbmaj7 - C(sus2)
prog = [chord("F3", "maj7"), chord("A2", "min7"), chord("Bb2", "maj7"), chord("C3", "sus2")]

def chord_at(t):
    return prog[int(t // bar) % 4]

pad = Track("pad", GM["warm_pad"])
for i in range(int(DUR / bar) + 1):
    t = i * bar
    if t < CUES["end"]:
        pad.add(t, min(bar + 0.05, CUES["end"] - t), chord_at(t), vel=62)
pad.add(CUES["end"], DUR - CUES["end"], chord("F3", "add9"), vel=70)
pad.swell(0, 2.5, 40, 85).swell(CUES["guest"] - 0.6, CUES["guest"], 85, 70).swell(DUR - 2.5, DUR, 85, 0)

# Piano motif: a question (rising) and an answer (falling). Lead, above 250 Hz.
piano = Track("piano", GM["piano"])
q = ["C5", "F5", "A5", "G5"]
a = ["A5", "G5", "F5", "C5"]
def motif(t0, t1, vel=64, step=B):
    k = 0; t = t0
    while t < t1 - 0.01:
        seq = q if (k // 4) % 2 == 0 else a
        piano.add(t, step * 0.9, note(seq[k % 4]), vel + (8 if k % 4 == 0 else 0))
        k += 1; t += step
motif(0.05, CUES["hotel"] - 0.25, 60)
motif(CUES["admin"], CUES["guest"] - B, 56)
motif(CUES["phone"], CUES["end"] - 4 * B, 66)   # 1 quiet bar before the end hit
piano.add(CUES["end"], 3.0, [note("F4"), note("A4"), note("C5"), note("G5")], 70)

bass = Track("bass", GM["fingered_bass"])
for i in range(int(DUR / bar) + 1):
    t = i * bar
    if CUES["admin"] <= t < CUES["end"]:
        r = chord_at(t)[0] - 12
        for k in range(4):
            tb = t + k * B
            if not (CUES["guest"] - B <= tb < CUES["guest"]) and tb < CUES["end"] - 2 * B:
                bass.add(tb, B * 0.8, r, 78 if k == 0 else 64)
bass.add(CUES["end"], 2.5, note("F1"), 80)

strings = Track("strings", GM["slow_strings"])
for i in range(int(DUR / bar) + 1):
    t = i * bar
    if CUES["guest"] <= t < CUES["end"] - 4 * B:   # 1 quiet bar before the end hit
        strings.add(t, min(bar + 0.05, CUES["end"] - 4 * B - t), [n + 12 for n in chord_at(t)], vel=72)
strings.add(CUES["guest"] - 2.0, 1.95, [note("C4"), note("G4"), note("C5")], 60)
strings.swell(CUES["guest"] - 2.0, CUES["guest"] - 0.25, 30, 100).swell(CUES["guest"], CUES["guest"] + 0.5, 120, 85)

horns = Track("horns", GM["brass"])
horns.add(CUES["guest"], 2 * bar, chord("F3", "power"), vel=104).swell(CUES["guest"], CUES["guest"] + 2 * bar, 125, 50)

drums = Track("drums", drums=True)
t = CUES["admin"]
k = 0
while t < CUES["end"] - 4 * B - 0.01:   # 1 quiet bar (no drums) before the end card
    in_guest = t >= CUES["guest"]
    if not (CUES["guest"] - B <= t < CUES["guest"]):
        if in_guest:
            drums.hit(t, "kick", 110 if k % 4 == 0 else 88)
        elif k % 2 == 0:
            drums.hit(t, "kick", 80)
        if in_guest and k % 2 == 1:
            drums.hit(t, "clap", 78)
        drums.hit(t + B / 2, "closed_hat", 60 if in_guest else 46)
    t += B; k += 1
drums.hit(CUES["guest"], "crash", 122)
drums.hit(CUES["end"], "crash", 115)

music_stems = {tr.name: tr.render(DUR) for tr in (pad, piano, bass, strings, horns, drums)}

# ---- 3. SFX on the cues
sfx = np.zeros((int(DUR * SR), 2), np.float32)
for tpop in POPS:
    place(sfx, click(1800, 0.05), tpop, -26)
place(sfx, impact(2.0, weight=0.25, bright=1.2), CUES["name"], -14)       # soft hit: the name
place(sfx, shimmer(2.5), CUES["name"] + 0.1, -22)
place(sfx, whoosh(0.7), CUES["hotel"] - 0.7 * 0.55, -18)
place(sfx, impact(1.5, weight=0.3, bright=1.0), CUES["admin"], -18)        # the designer lands
place(sfx, impact(0.8, weight=0.2, bright=1.4), CUES["style"] + 2.0 * PACE, -16)   # the card stands up
for c in ("style", "city", "ai"):
    place(sfx, whoosh(0.5, 600, 5000), CUES[c] - 0.5 * 0.55, -24)
for tt in TAPS:
    place(sfx, click(2600, 0.04), tt, -20)
end_at(sfx, riser(3.0), CUES["guest"] - 0.25, -22)
place(sfx, impact(3.0, weight=0.55, bright=1.4), CUES["guest"], -2)        # THE hit
place(sfx, sub_drop(1.6), CUES["guest"], -18)
place(sfx, whoosh(0.8), CUES["phone"] - 0.8 * 0.55, -18)
end_at(sfx, reverse_swell(1.2), CUES["end"], -20)
place(sfx, impact(2.0, weight=0.35, bright=1.6), CUES["end"], -5)
place(sfx, shimmer(3.0), CUES["end"], -16)

# ---- 4. Mix
eq = dict(
    pad=Pedalboard([HighpassFilter(140), PeakFilter(400, -2, 1.0)]),
    piano=Pedalboard([HighpassFilter(180), PeakFilter(2800, 2.5, 1.0), HighShelfFilter(7000, 2.0)]),
    bass=Pedalboard([HighpassFilter(38), LowpassFilter(3500)]),
    strings=Pedalboard([HighpassFilter(150), HighShelfFilter(8000, 1.5)]),
    horns=Pedalboard([HighpassFilter(90), PeakFilter(1200, 2, 1.0)]),
    drums=Pedalboard([HighpassFilter(30), Compressor(-14, 3, 5, 120)]),
)
level_db = dict(pad=-2, piano=10, bass=2, strings=2, horns=0, drums=1)
MUSIC_DB = float(os.environ.get("MUSIC_DB", 12))
music = np.zeros_like(sfx)
for name, x in music_stems.items():
    y = process(x, eq[name]) * 10 ** ((level_db[name] + MUSIC_DB) / 20)
    y = np.pad(y, ((0, max(0, len(music) - len(y))), (0, 0)))[: len(music)]   # float rounding of DUR
    music_stems[name] = y
    music += y
music = room(music, size=0.75, wet=0.2)
music = duck(music, sfx, depth_db=4)
sfx_wet = room(soft_clip(sfx, 8), size=0.5, wet=0.12)
for k in HITS:
    suck_out(music, CUES[k], 0.2, depth_db=7, fade=0.3)
    suck_out(sfx_wet, CUES[k], 0.2, depth_db=7, fade=0.3)
mix = master(music + sfx_wet, lufs=-14.0, tp=-1.5)   # headroom: the AAC encode adds about 0.4 dB
nf = int(0.6 * SR); mix[-nf:] *= np.linspace(1, 0, nf)[:, None]

os.makedirs(os.path.join(HERE, "stems"), exist_ok=True)
for name, x in music_stems.items():
    write(os.path.join(HERE, "stems", f"{name}.wav"), x)
write(os.path.join(HERE, "stems", "sfx.wav"), sfx_wet)
out = os.path.join(HERE, "..", "public", "music.wav")
write(out, mix)
print("wrote", os.path.normpath(out))
