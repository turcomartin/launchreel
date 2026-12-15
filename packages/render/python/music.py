"""Original soundtrack for one reel, from its spec (ReelSpec or EditSpec). No samples from other people.

  python3 music.py --spec spec.json --out music.wav --soundlib <path to sound-designer/scripts>

Music: synthesized here with numpy/scipy (pads, pulse, plucks, a lead motif).
Keynote format (ReelSpec): 120 BPM, a slow intro, 1 hit. Feed formats (EditSpec, "version": 2):
the tempo of the spec, a groove from the first beat, a build, and the hit on `sound.hitSegment`.
SFX, mix helpers and the master (-14 LUFS, -1 dBTP) come from the sound-designer skill
(soundlib.py, copied in vendor/). The cues come from the spec: the music follows the picture.

MUSIC_ENGINE=fluidsynth is reserved for the sampled-instrument score of the skill
(needs the fluidsynth binary and a GM sound bank). It is not implemented in the MVP.
"""
import argparse, json, os, sys
import numpy as np
from scipy import signal

ap = argparse.ArgumentParser()
ap.add_argument("--spec", required=True)
ap.add_argument("--out", required=True)
ap.add_argument("--soundlib", required=True, help="folder that holds soundlib.py")
ap.add_argument("--stems", help="folder for stem wavs (optional)")
args = ap.parse_args()
sys.path.insert(0, args.soundlib)
import soundlib as sl  # noqa: E402

SR = sl.SR
spec = json.load(open(args.spec))
EDIT = spec.get("version") == 2
if EDIT:
    # The same numbers as editLayout() in packages/reel-template/src/edit-spec.ts: a cut is the frame nearest to its beat.
    BEAT = 60.0 / float(spec["bpm"])
    at = lambda beats: round(beats * BEAT * 30) / 30.0
    nb, STARTS = 0, []
    for g in spec["segments"]:
        STARTS.append(at(nb))
        nb += int(g["beats"])
    END = at(nb)
    DUR = at(nb + int(spec["end"]["beats"]))
    HIT = STARTS[int(spec["sound"]["hitSegment"])]
    T = None
else:
    DUR = float(spec["durationSec"])
    T = spec["timeline"]
    HIT = float(spec["sound"]["hit"])
    BEAT = 0.5  # 120 BPM
N = int(DUR * SR)
rng = np.random.default_rng(7)


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def bus():
    return np.zeros((N, 2), np.float32)


def stereo(x, pan=0.0):
    return np.stack([x * np.sqrt((1 - pan) / 2), x * np.sqrt((1 + pan) / 2)], 1).astype(np.float32)


def env(n, a, r):
    e = np.ones(n)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    na, nr = min(na, n), min(nr, n)
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


def lp(x, cutoff):
    b, a = signal.butter(2, min(cutoff, SR * 0.45) / (SR / 2))
    return signal.lfilter(b, a, x)


def hp(x, cutoff):
    b, a = signal.butter(2, cutoff / (SR / 2), "high")
    return signal.lfilter(b, a, x)


def saw(f, n, detune=0.0):
    ph = f * (1 + detune) * np.arange(n) / SR
    return 2 * (ph - np.floor(ph + 0.5))


def pad(b, notes, start, length, a=0.3, r=0.6, bright=1200, gain=0.5):
    n = int(length * SR)
    x = np.zeros(n)
    for m in notes:
        for d in (-0.004, 0.0, 0.005):
            x += saw(hz(m), n, d)
    x = lp(x / (len(notes) * 3), bright) * env(n, a, r) * gain
    y = np.stack([x, np.roll(x, int(0.012 * SR))], 1).astype(np.float32)  # small delay = width
    sl.place(b, y, start)


def kick(b, start, gain=0.7):
    n = int(0.35 * SR)
    t = np.arange(n) / SR
    ph = 2 * np.pi * np.cumsum(48 + 110 * np.exp(-t * 35)) / SR
    x = np.sin(ph) * np.exp(-t * 9)
    x += 0.25 * hp(rng.standard_normal(n), 1500) * np.exp(-t * 90)  # a click, so a phone plays it
    sl.place(b, stereo(x * gain), start)


def tick(b, start, gain=0.12, pan=0.2):
    n = int(0.06 * SR)
    x = lp(hp(rng.standard_normal(n), 5000), 10000) * np.exp(-np.arange(n) / SR * 70)
    sl.place(b, stereo(x * gain, pan), start)


def pluck(b, m, start, gain=0.2, pan=0.0, length=0.6):
    n = int(length * SR)
    t = np.arange(n) / SR
    raw = saw(hz(m), n) + 0.5 * np.sin(2 * np.pi * hz(m + 12) * t)
    x = (lp(raw, 4500) * np.exp(-t * 14) + lp(raw, 500) * (1 - np.exp(-t * 14))) * np.exp(-t * 6)
    sl.place(b, stereo(x * gain, pan), start)


def bell(b, m, start, gain=0.2, pan=0.0, length=1.4):
    """Lead: a soft bell (sine partials). It lives over 400 Hz, so a phone speaker plays it."""
    n = int(length * SR)
    t = np.arange(n) / SR
    x = sum(a * np.sin(2 * np.pi * hz(m) * k * t) * np.exp(-t * d) for k, a, d in ((1, 1.0, 3.0), (2, 0.45, 4.5), (3.01, 0.2, 7.0), (4.2, 0.1, 9.0)))
    x *= np.minimum(1, t / 0.004)
    sl.place(b, stereo(x * gain, pan), start)


def crash(length=1.6):
    """Bright part of the hit (2-9 kHz): it keeps the hit loud on a phone speaker."""
    n = int(length * SR)
    t = np.arange(n) / SR
    x = lp(hp(rng.standard_normal(n), 2000), 9000) * np.exp(-t * 3.5) * np.minimum(1, t / 0.002)
    return np.stack([x, np.roll(x, 7)], 1).astype(np.float32)


# ---- Score. Key: A minor. Progression: Am - F - C - G. One bar = 4 beats = 2 s. ----
Am, F, C, G = [57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]
PROG = [Am, F, C, G]
MOTIF = [81, 84, 88, 86, 84, 83, 81, 76]  # A5 C6 E6 D6 C6 B5 A5 E5

pads, drums, plucks, lead = bus(), bus(), bus(), bus()

def groove(t0, t1, i0, level):
    """Bars of the progression from t0 to t1. `level` 0.55 = the light groove before the hit, 1 = the full groove."""
    t, i = t0, i0
    bar = 4 * BEAT
    while t < t1 - 1e-6:
        ln = min(bar, t1 - t)
        ch = PROG[i % 4]
        pad(pads, ch, t, ln + 0.1, a=0.04, r=0.35, bright=1100 + 900 * level, gain=0.62 * level)
        arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 24]
        for b in range(int(round(ln / BEAT))):
            tb = t + b * BEAT
            kick(drums, tb, 0.8 * level)
            tick(drums, tb + BEAT / 2, 0.15 * level, 0.25)
            if level > 0.9:
                tick(drums, tb + BEAT / 4, 0.06, -0.3)
                tick(drums, tb + 3 * BEAT / 4, 0.06, -0.3)
                pluck(plucks, arp[(2 * b + 1) % 4], tb + BEAT / 2, 0.17, -0.4)
            pluck(plucks, arp[(2 * b) % 4], tb, 0.17 * level, 0.4)
            if b % 2 == 0:
                bell(lead, MOTIF[(i * 2 + b // 2) % len(MOTIF)], tb, 0.2 * level, 0.0)
        t += ln; i += 1
    return i


sfx = bus()
if EDIT:
    # A light groove from the first beat (a feed gives no time for an intro), a riser, the hit, the full groove, one end chord.
    i = groove(0.0, HIT - min(2 * BEAT, HIT * 0.4), 0, 0.55)
    groove(HIT, END, i, 1.0)
    pad(pads, [45, 57, 60, 64, 71], END, DUR - END, a=0.02, r=min(2.0, DUR - END - 0.1), bright=1700, gain=0.6)
    bell(lead, 81, END, 0.22)
    sl.place(sfx, sl.impact(1.5, weight=0.4, bright=0.9), 0.0, -12)                        # the hook: a sound in frame 0
    sl.end_at(sfx, sl.riser(min(2.6, max(0.6, HIT - 0.4))), HIT - 0.25, -19)               # build: ends before the breath
    sl.place(sfx, sl.impact(3.0, weight=0.6, bright=1.4), HIT, -2)                         # THE hit
    sl.place(sfx, crash(), HIT, -9)
    sl.place(sfx, sl.sub_drop(2.0), HIT, -17)
    for c in STARTS[1:]:
        if abs(c - HIT) > 1e-6:
            tick(drums, c, 0.42, 0.0)                                                       # a small accent on each cut
    sl.place(sfx, sl.impact(2.0, weight=0.4, bright=0.7), END, -14)
    sl.place(sfx, sl.shimmer(min(3.0, DUR - END)), END, -15)
else:
    # Intro (0 -> name): a low drone. The first sound is in the first 0.2 s (feeds are scrolled).
    pad(pads, [45, 52], 0.0, T["name"] + 0.5, a=0.15, r=0.8, bright=500, gain=0.55)
    bell(lead, 81, 0.1, 0.16, -0.2)
    bell(lead, 88, 0.1 + 2 * BEAT, 0.12, 0.2)

    # Name -> statement: the chords start, half-bar each.
    t, i = T["name"], 0
    while t < T["statement"] - 1e-6:
        ln = min(2.0, T["statement"] - t)
        pad(pads, PROG[i % 2], t, ln + 0.15, a=0.25, r=0.5, bright=1100, gain=0.5)
        bell(lead, MOTIF[i % len(MOTIF)], t, 0.15, 0.25 if i % 2 else -0.25)
        t += ln; i += 1

    # Statement -> hit: a pulse and a brighter chord. The build stays under full level.
    nb = int(round((HIT - T["statement"]) / BEAT))
    pad(pads, C, T["statement"], HIT - T["statement"] - 0.2, a=0.2, r=0.3, bright=1500, gain=0.42)
    for k in range(nb):
        tk = T["statement"] + k * BEAT
        if tk < HIT - 0.45:
            kick(drums, tk, 0.42)
            tick(drums, tk + 0.25, 0.1)
            bell(lead, MOTIF[k % len(MOTIF)], tk, 0.11, 0.3 if k % 2 else -0.3, 0.8)

    # Hit -> end card: the full groove.
    t, i = HIT, 0
    while t < T["end"] - 1e-6:
        ln = min(2.0, T["end"] - t)
        ch = PROG[i % 4]
        pad(pads, ch, t, ln + 0.1, a=0.04, r=0.35, bright=2000, gain=0.62)
        arp = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[1] + 24]
        for b in range(int(round(ln / BEAT))):
            tb = t + b * BEAT
            kick(drums, tb, 0.8)
            tick(drums, tb + 0.25, 0.15, 0.25)
            tick(drums, tb + 0.125, 0.06, -0.3)
            tick(drums, tb + 0.375, 0.06, -0.3)
            pluck(plucks, arp[(2 * b) % 4], tb, 0.17, 0.4)
            pluck(plucks, arp[(2 * b + 1) % 4], tb + 0.25, 0.17, -0.4)
            if b % 2 == 0:
                bell(lead, MOTIF[(i * 2 + b // 2) % len(MOTIF)], tb, 0.2, 0.0)
        t += ln; i += 1

    # End card: one long chord.
    pad(pads, [45, 57, 60, 64, 71], T["end"], DUR - T["end"], a=0.02, r=min(2.0, DUR - T["end"] - 0.1), bright=1700, gain=0.6)
    bell(lead, 81, T["end"], 0.22)
    bell(lead, 88, T["end"] + BEAT, 0.14, 0.2)

    # ---- SFX on the cues (sound-designer skill, section 2) ----
    sl.place(sfx, sl.impact(2.0, weight=0.5, bright=0.8), T["name"], -13)                 # soft hit: the name
    sl.place(sfx, sl.shimmer(3.0), T["name"], -20)
    sl.place(sfx, sl.whoosh(0.6), T["statement"] - 0.6 * 0.55, -18)                        # cut: whoosh peaks on the cut
    sl.end_at(sfx, sl.riser(min(2.6, HIT - T["statement"] - 0.3)), HIT - 0.25, -20)        # build: ends before the breath
    sl.place(sfx, sl.impact(3.0, weight=0.6, bright=1.4), HIT, -2)                         # THE hit
    sl.place(sfx, crash(), HIT, -9)
    sl.place(sfx, sl.sub_drop(2.0), HIT, -17)
    sl.end_at(sfx, sl.reverse_swell(1.0), T["desktop"], -20)
    sl.place(sfx, sl.whoosh(0.6, 500, 6000, (0.6, -0.6)), T["desktop"] - 0.6 * 0.55, -18)
    sl.place(sfx, sl.impact(2.0, weight=0.4, bright=0.7), T["end"], -14)
    sl.place(sfx, sl.shimmer(min(3.0, DUR - T["end"])), T["end"], -15)

# ---- Mix and master (skill section 4: the order matters) ----
stems = {"pads": hp(pads, 110), "drums": drums, "plucks": hp(plucks, 150), "lead": hp(lead, 250)}
level_db = {"pads": -2, "drums": 0, "plucks": -1, "lead": 1}
music = bus()
for name, x in stems.items():
    y = (np.asarray(x, np.float32) * 10 ** (level_db[name] / 20)).astype(np.float32)
    stems[name] = y
    music += y
music = sl.room(music, size=0.7, wet=0.2)
music = sl.duck(music, sfx, depth_db=4)
sfx_wet = sl.room(sl.soft_clip(sfx, 9), size=0.5, wet=0.12)
sl.suck_out(music, HIT, 0.2, depth_db=7, fade=0.3)   # a breath, not a hole
sl.suck_out(sfx_wet, HIT, 0.2, depth_db=7, fade=0.3)
# The AAC encode of the MP4 raises the true peak by a few tenths of a dB (measured: -1.1 -> -0.8).
# The master leaves room, so the final video still passes the -1 dBTP check.
mix = sl.master(music + sfx_wet, lufs=-14.0, tp=-2.0)
nf = int(0.4 * SR)
mix[-nf:] *= np.linspace(1, 0, nf)[:, None]

if args.stems:
    os.makedirs(args.stems, exist_ok=True)
    for name, x in stems.items():
        sl.write(os.path.join(args.stems, f"{name}.wav"), x)
    sl.write(os.path.join(args.stems, "sfx.wav"), sfx_wet)
os.makedirs(os.path.dirname(os.path.abspath(args.out)), exist_ok=True)
sl.write(args.out, mix)
cuts = STARTS[1:] + [END] if EDIT else [T["name"], T["statement"], T["desktop"], T["end"]]
print(json.dumps({"out": os.path.abspath(args.out), "hits": [HIT], "cues": cuts, "engine": "numpy"}))
