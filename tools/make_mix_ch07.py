"""Chapter 07 mix (ch07a / ch07b / ch07c): narration + C-major / a-minor stream BGM + synced interval demos.

usage: python tools/make_mix_ch07.py --chapter ch07a|ch07b|ch07c
Output: build/<ch>/mix.wav (48k stereo 16-bit, 180 s). Fully synthesised, no samples.
"""
import json
import os
import subprocess
import sys
import wave

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chcfg import get, from_argv  # noqa: E402

ARGS = sys.argv[1:]
CHAPTER = from_argv(ARGS)
CFG = get(CHAPTER)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FFMPEG = os.path.join(ROOT, "tools", "ffmpeg.exe")
SR = 48000
DUR = 180.0
N = int(SR * DUR)

TL = json.load(open(CFG["timeline_out"], encoding="utf-8"))
L = {l["id"]: l for l in TL["lines"]}


def tsec(t):
    return int(round(t * SR))


def decode(path):
    raw = subprocess.run(
        [FFMPEG, "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


rng = np.random.default_rng(20260707)
tt = np.arange(N) / SR

# ------------------------------------------------------------------ narration
mix = np.zeros(N + SR * 12, dtype=np.float64)
for l in TL["lines"]:
    a = decode(os.path.join(CFG["audio_dir"], l["id"] + ".mp3"))
    s = tsec(l["t0"])
    e = min(len(mix), s + len(a))
    mix[s:e] += a[:e - s]

# ------------------------------------------------------------------ BGM (BPM 72, C major / a minor)
BPM = 72.0
BEAT = 60.0 / BPM
BAR = BEAT * 4
CHORDS = [
    [130.81, 196.00, 261.63, 329.63],   # C  : C G C E
    [110.00, 164.81, 220.00, 261.63],   # Am : A E A C
    [87.31, 174.61, 220.00, 261.63],    # F  : F F A C
    [98.00, 146.83, 196.00, 246.94],    # G  : G D G B
]
CHORD_BARS = 2
n_bars = int(np.ceil(DUR / BAR)) + 2
bgm = np.zeros((N, 2), dtype=np.float64)

for b in range(0, n_bars, CHORD_BARS):
    seg_start = b * BAR
    seg_len = BAR * CHORD_BARS
    ch = CHORDS[(b // CHORD_BARS) % len(CHORDS)]
    s = max(0, tsec(seg_start - 0.3))
    e = min(N, tsec(seg_start + seg_len + 1.8))
    n = e - s
    if n <= 0:
        continue
    t = (np.arange(n) + (s - tsec(seg_start - 0.3))) / SR
    env = np.clip(t / 1.8, 0, 1) * np.clip((seg_len + 1.7 - t) / 1.9, 0, 1)
    env = env ** 1.35
    for i, f in enumerate(ch):
        g = 0.048 if i < 3 else 0.032
        w = np.zeros(n)
        for det in (-0.0016, 0.0016):
            ph = rng.uniform(0, 6.283)
            w += np.sin(2 * np.pi * f * (1 + det) * t + ph)
            w += 0.13 * np.sin(2 * np.pi * 2 * f * (1 + det) * t + ph * 1.3)
            w += 0.04 * np.sin(2 * np.pi * 3 * f * (1 + det) * t + ph * 0.7)
        lfo = 0.82 + 0.18 * np.sin(2 * np.pi * (0.036 + 0.011 * i) * t + i * 1.3)
        bgm[s:e, 0] += w * env * lfo * g
        bgm[s:e, 1] += np.roll(w, 19) * env * lfo * g


def pluck(f, t, amp, decay=4.2):
    env = np.clip(t / 0.006, 0, 1) * np.exp(-t * decay)
    return (np.sin(2 * np.pi * f * t)
            + 0.28 * np.sin(2 * np.pi * 2.0 * f * t) * np.exp(-t * 2.2)
            + 0.08 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t * 5.5)) * env * amp


# --- arpeggio (half-beat)
STEP = BEAT / 2
for k in range(int(DUR / STEP)):
    ts = k * STEP
    ch = CHORDS[(int(ts / BAR) // CHORD_BARS) % len(CHORDS)]
    pat = [0, 2, 1, 3, 2, 1, 3, 2]
    note = ch[pat[k % 8]] * 2
    n = tsec(1.1)
    s = tsec(ts)
    if s >= N:
        break
    e = min(N, s + n)
    t = np.arange(e - s) / SR
    w = pluck(note, t, 0.026 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.026 * ts + k)))
    pan = 0.34 if k % 2 == 0 else 0.66
    bgm[s:e, 0] += w * (1 - pan) * 1.9
    bgm[s:e, 1] += w * pan * 1.9

# --- low pulse on beats 1 & 3
for b in range(n_bars):
    ch = CHORDS[(b // CHORD_BARS) % len(CHORDS)]
    root = ch[0] * 0.5
    for off in (0.0, BEAT * 2):
        s = tsec(b * BAR + off)
        if s >= N:
            break
        n = tsec(1.5)
        e = min(N, s + n)
        t = np.arange(e - s) / SR
        env = np.clip(t / 0.03, 0, 1) * np.exp(-t * 1.9)
        w = (np.sin(2 * np.pi * root * t) + 0.22 * np.sin(2 * np.pi * 2 * root * t)) * env * 0.056
        bgm[s:e, 0] += w
        bgm[s:e, 1] += w * 0.92

# --- water bed: stream noise (band-limited) with gentle surges + sparse drips
NR = 6000
nr = int(DUR * NR) + NR
kern = np.hanning(25)
kern /= kern.sum()
kern2 = np.hanning(121)
kern2 /= kern2.sum()
tsr = np.arange(nr) / NR
for chn, phs in ((0, 0.3), (1, 2.4)):
    raw = rng.normal(0, 1, nr)
    src = np.convolve(raw, kern, mode="same")
    src = np.convolve(src, kern2, mode="same")      # keep the lows, drop the hiss
    src = src / (np.abs(src).max() + 1e-9)
    surge = 0.34 + 0.22 * np.sin(2 * np.pi * tsr / 9.7 + phs) + 0.14 * np.sin(2 * np.pi * tsr / 4.3 + phs * 1.6)
    bgm[:, chn] += np.interp(tt, tsr, src * np.clip(surge, 0, 1)) * (0.055 if CHAPTER != "ch07c" else 0.045)
    # thin ripple layer
    rip = rng.normal(0, 1, nr)
    rip = np.convolve(rip, kern, mode="same")
    rip = rip / (np.abs(rip).max() + 1e-9)
    bgm[:, chn] += np.interp(tt, tsr, rip * (0.45 + 0.55 * np.sin(2 * np.pi * tsr / 6.3 + phs * 2.2))) * 0.022

# --- water drops (sparse, bright)
drops = [523.25, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51]
for _ in range(int(DUR * 0.55)):
    ts = rng.uniform(0, DUR)
    f = drops[rng.integers(0, len(drops))] * (1 + rng.uniform(-0.004, 0.004))
    gain = rng.uniform(0.004, 0.011)
    pan = rng.uniform(0.15, 0.85)
    s0 = tsec(ts)
    if s0 >= N:
        continue
    n = min(tsec(1.6), N - s0)
    t = np.arange(n) / SR
    env = np.clip(t / 0.004, 0, 1) * np.exp(-t * rng.uniform(5.5, 9.0))
    w = (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 1.5 * t) * np.exp(-t * 9)) * env * gain
    bgm[s0:s0 + n, 0] += w * (1 - pan) * 1.7
    bgm[s0:s0 + n, 1] += w * pan * 1.7

# ------------------------------------------------------------------ section dynamics
def env_pts(pts):
    return np.interp(tt, np.array([p[0] for p in pts]), np.array([p[1] for p in pts]))


sec = env_pts([(0, 0.58), (8, 0.70), (60, 0.76), (120, 0.78), (150, 0.84), (176, 0.80), (180, 0.2)])
bgm *= sec[:, None] * 0.72


# ------------------------------------------------------------------ instruments
def m_pluck(f, t0, dur=1.1, gain=0.09, decay=4.2, pan=0.5):
    s = tsec(t0)
    if s < 0 or s >= N:
        return
    n = min(tsec(dur), N - s)
    t = np.arange(n) / SR
    w = pluck(f, t, gain, decay)
    bgm[s:s + n, 0] += w * (1 - pan) * 1.6
    bgm[s:s + n, 1] += w * pan * 1.6


def m_bell(f, t0, gain=0.075, decay=2.4, dur=2.6, pan=0.5):
    s = tsec(t0)
    if s < 0 or s >= N:
        return
    n = min(tsec(dur), N - s)
    t = np.arange(n) / SR
    env = np.clip(t / 0.008, 0, 1) * np.exp(-t * decay)
    w = np.zeros(n)
    for mult, amp in ((1.0, 1.0), (2.0, 0.26), (2.76, 0.12), (5.4, 0.04)):
        w += amp * np.sin(2 * np.pi * f * mult * t) * np.exp(-t * decay * (0.6 + 0.3 * mult))
    w *= env * gain
    bgm[s:s + n, 0] += w * (1 - pan) * 1.6
    bgm[s:s + n, 1] += w * pan * 1.6


def m_tone(f, t0, dur=0.8, gain=0.08, attack=0.025, rel=0.12, harm=0.2, pan=0.5, decay=None):
    s = tsec(t0)
    if s < 0 or s >= N:
        return
    n = min(tsec(dur + rel), N - s)
    t = np.arange(n) / SR
    env = np.clip(t / attack, 0, 1) * np.clip((dur - t) / rel, 0, 1)
    if decay:
        env = env * np.exp(-t * decay)
    w = (np.sin(2 * np.pi * f * t) + harm * np.sin(2 * np.pi * 2 * f * t) + 0.4 * harm * np.sin(2 * np.pi * 3 * f * t)) * env * gain
    bgm[s:s + n, 0] += w * (1 - pan) * 1.5
    bgm[s:s + n, 1] += w * pan * 1.5


def run(notes, t0, step, gain=0.075, dur=0.9, decay=4.2, pan=0.5):
    for i, nm in enumerate(notes):
        m_pluck(NOTE[nm], t0 + i * step, dur, gain, decay, pan)


def chord(notes, t0, gain=0.06, dur=1.6, pan=0.5):
    for i, nm in enumerate(notes):
        m_bell(NOTE[nm], t0 + i * 0.06, gain, 1.8, dur, pan + (i - 1) * 0.06)


NOTE = {
    "c2": 65.41, "d2": 73.42, "e2": 82.41, "f2": 87.31, "g2": 98.00, "a2": 110.00, "b2": 123.47,
    "c3": 130.81, "cs3": 138.59, "d3": 146.83, "ds3": 155.56, "e3": 164.81, "f3": 174.61, "fs3": 185.00, "g3": 196.00, "gs3": 207.65, "a3": 220.00, "as3": 233.08, "b3": 246.94,
    "c4": 261.63, "cs4": 277.18, "d4": 293.66, "ds4": 311.13, "e4": 329.63, "f4": 349.23, "fs4": 369.99, "g4": 392.00, "gs4": 415.30, "a4": 440.00, "as4": 466.16, "b4": 493.88,
    "c5": 523.25, "cs5": 554.37, "d5": 587.33, "ds5": 622.25, "e5": 659.25, "f5": 698.46, "fs5": 739.99, "g5": 783.99, "gs5": 830.61, "a5": 880.00, "as5": 932.33, "b5": 987.77, "c6": 1046.50,
}

# ------------------------------------------------------------------ episode cues
def iv(semis, t0, gain=0.058, root=261.63, gap=0.13):
    """interval demo: play root then top, then both together (先分后合)."""
    f2 = root * (2.0 ** (semis / 12.0))
    m_bell(root, t0, gain * 0.85, 2.2, 1.4, 0.42)
    m_bell(f2, t0 + gap, gain * 0.85, 2.2, 1.4, 0.58)
    m_bell(root, t0 + gap * 2 + 0.04, gain * 0.72, 1.6, 2.2, 0.42)
    m_bell(f2, t0 + gap * 2 + 0.04, gain * 0.72, 1.6, 2.2, 0.58)


NAT = [
    (0, "c4"), (1, "c4"), (2, "c4"), (3, "c4"), (4, "c4"), (5, "c4"), (6, "f4"),
    (6, "b3"), (7, "c4"), (8, "c4"), (9, "c4"), (10, "c4"), (11, "c4"), (12, "c4")
]

if CHAPTER == "ch07a":
    m_bell(NOTE["c4"], L["s01-1"]["t0"] + 0.2, 0.058, 1.6, 3.6, 0.42)
    m_bell(NOTE["g4"], L["s01-1"]["t0"] + 0.42, 0.050, 1.8, 3.4, 0.58)
    # p2 melodic (C -> E), harmonic (C + E), directions
    m_pluck(NOTE["c4"], L["s02-1"]["t0"] + 0.15, 1.0, 0.058, 4.0, 0.44)
    m_pluck(NOTE["e4"], L["s02-1"]["t0"] + 0.34, 1.0, 0.058, 4.0, 0.56)
    m_bell(NOTE["c4"], L["s02-2"]["t0"] + 0.15, 0.052, 1.8, 2.8, 0.42)
    m_bell(NOTE["e4"], L["s02-2"]["t0"] + 0.15, 0.050, 1.8, 2.8, 0.58)
    m_pluck(NOTE["c4"], L["s02-3"]["t0"] + 0.15, 0.8, 0.050, 4.4, 0.5)
    m_pluck(NOTE["e4"], L["s02-3"]["t0"] + 0.34, 0.8, 0.050, 4.4, 0.5)
    m_pluck(NOTE["e4"], L["s02-3"]["t0"] + 0.60, 0.8, 0.050, 4.4, 0.5)
    m_pluck(NOTE["c4"], L["s02-3"]["t0"] + 0.80, 0.8, 0.050, 4.4, 0.5)
    m_pluck(NOTE["c4"], L["s02-3"]["t0"] + 1.10, 0.8, 0.048, 4.4, 0.5)
    m_pluck(NOTE["c4"], L["s02-3"]["t0"] + 1.30, 0.8, 0.048, 4.4, 0.5)
    m_bell(NOTE["c4"], L["s02-4"]["t0"] + 0.15, 0.052, 1.8, 2.8, 0.42)
    m_bell(NOTE["e4"], L["s02-4"]["t0"] + 0.15, 0.050, 1.8, 2.8, 0.58)
    # p3 degrees: C D E counting, then E highlight
    run(["c4", "d4", "e4"], L["s03-2"]["t0"] + 0.10, 0.26, 0.058)
    m_bell(NOTE["e4"], L["s03-2"]["t0"] + 0.95, 0.046, 2.0, 2.6, 0.55)
    # p4 tone number: C-E both together, half steps counted
    m_bell(NOTE["c4"], L["s04-3"]["t0"] + 0.12, 0.052, 1.6, 2.6, 0.42)
    m_bell(NOTE["e4"], L["s04-3"]["t0"] + 0.12, 0.050, 1.6, 2.6, 0.58)
    for k in range(4):
        m_pluck(NOTE["c4"] * (2.0 ** (k / 12.0)) if k else NOTE["c4"], L["s04-3"]["t0"] + 1.35 + k * 0.17, 0.5, 0.040, 5.0, 0.5)
    # p5 the fourteen natural intervals
    for k in range(6):
        iv(NAT[k][0], L["s05-2"]["t0"] + 0.15 + k * 0.30, 0.050, NOTE[NAT[k][1]])
    for k in range(6, 12):
        iv(NAT[k][0], L["s05-3"]["t0"] + 0.15 + (k - 6) * 0.30, 0.050, NOTE[NAT[k][1]])
    for k in range(12, 14):
        iv(NAT[k][0] if k == 13 else 6, L["s05-4"]["t0"] + 0.15 + (k - 12) * 0.46, 0.054, NOTE[NAT[k][1]] if k == 13 else NOTE["f4"])
    # p6 chromatic: C-D# (3 semis), C-Fb (4 semis = E pitch)
    iv(3, L["s06-3"]["t0"] + 0.12, 0.050, NOTE["c4"])
    iv(4, L["s06-4"]["t0"] + 0.12, 0.050, NOTE["c4"])
    # p7 simple vs compound: C-G (7), C-d2 (14)
    iv(7, L["s07-1"]["t0"] + 0.12, 0.052, NOTE["c4"])
    iv(14, L["s07-2"]["t0"] + 0.12, 0.052, NOTE["c4"])
    # p8 recap
    run(["c4", "e4", "g4", "c5"], L["s08-1"]["t0"] + 0.25, 0.22, 0.056)
    run(["c4", "e4", "g4"], L["s08-2"]["t0"] + 0.20, 0.22, 0.050, 0.9, 4.2, 0.58)

elif CHAPTER == "ch07b":
    m_bell(NOTE["c4"], L["s01-1"]["t0"] + 0.2, 0.056, 1.6, 3.6, 0.42)
    m_bell(NOTE["g4"], L["s01-1"]["t0"] + 0.42, 0.048, 1.8, 3.4, 0.58)
    # p2 inversion: C-E then E-C
    iv(4, L["s02-3"]["t0"] + 0.10, 0.050, NOTE["c4"])
    iv(4, L["s02-3"]["t0"] + 1.20, 0.050, NOTE["e4"])
    # p3 inversion pairs: 0/12, 2/11, 4/9, 5/7
    for k, (a, b) in enumerate([(0, 12), (2, 11), (4, 9), (5, 7)]):
        iv(a, L["s03-1"]["t0"] + 0.12 + k * 0.62, 0.048, NOTE["c4"], 0.10)
        iv(b, L["s03-1"]["t0"] + 0.42 + k * 0.62, 0.044, NOTE["c4"], 0.10)
    m_bell(NOTE["c4"], L["s03-2"]["t0"] + 0.15, 0.046, 1.8, 2.4, 0.44)
    m_bell(NOTE["c5"], L["s03-2"]["t0"] + 0.15, 0.044, 1.8, 2.4, 0.56)
    # p4 build: D-E (2 semis) then D-Eb (1 semi)
    iv(2, L["s04-3"]["t0"] + 0.12, 0.050, NOTE["d4"])
    iv(1, L["s04-4"]["t0"] + 0.12, 0.050, NOTE["d4"])
    # p5 identify C-E
    iv(4, L["s05-3"]["t0"] + 0.12, 0.050, NOTE["c4"])
    # p6 enharmonic: C#-E twice (same sound, different spelling)
    iv(3, L["s06-2"]["t0"] + 0.12, 0.050, NOTE["cs4"])
    iv(3, L["s06-2"]["t0"] + 0.95, 0.048, NOTE["cs4"])
    # p7 consonant: P8, P5, M3, m6
    iv(12, L["s07-2"]["t0"] + 0.12, 0.050, NOTE["c4"])
    iv(7, L["s07-3"]["t0"] + 0.12, 0.050, NOTE["c4"])
    iv(4, L["s07-4"]["t0"] + 0.12, 0.048, NOTE["c4"])
    iv(8, L["s07-4"]["t0"] + 0.95, 0.048, NOTE["e4"])
    # p8 dissonant: M2, M7, tritone up / down
    iv(2, L["s08-2"]["t0"] + 0.12, 0.048, NOTE["c4"])
    iv(11, L["s08-2"]["t0"] + 0.72, 0.048, NOTE["c4"])
    iv(6, L["s08-3"]["t0"] + 0.12, 0.050, NOTE["f4"])
    iv(6, L["s08-3"]["t0"] + 0.90, 0.050, NOTE["b3"])
    # p9 recap
    m_bell(NOTE["c4"], L["s09-1"]["t0"] + 0.2, 0.046, 2.0, 3.0, 0.42)
    m_bell(NOTE["e4"], L["s09-1"]["t0"] + 0.36, 0.044, 2.0, 3.0, 0.55)
    m_bell(NOTE["c5"], L["s09-2"]["t0"] + 0.2, 0.044, 2.0, 3.0, 0.58)

else:  # ch07c
    m_bell(NOTE["c4"], L["s01-1"]["t0"] + 0.2, 0.056, 1.6, 3.6, 0.42)
    m_bell(NOTE["a4"], L["s01-1"]["t0"] + 0.44, 0.048, 1.8, 3.4, 0.58)
    # p2 stable intervals, then C-A (consonant but unstable) resolving A -> G
    iv(4, L["s02-1"]["t0"] + 0.12, 0.050, NOTE["c4"])
    iv(7, L["s02-1"]["t0"] + 0.85, 0.050, NOTE["c4"])
    iv(3, L["s02-1"]["t0"] + 1.58, 0.048, NOTE["e4"])
    iv(9, L["s02-3"]["t0"] + 0.12, 0.050, NOTE["c4"])
    m_bell(NOTE["a4"], L["s02-4"]["t0"] + 0.15, 0.048, 2.0, 2.4, 0.56)
    m_bell(NOTE["g4"], L["s02-4"]["t0"] + 0.42, 0.052, 1.8, 3.0, 0.56)
    # p3 C major intervals above the tonic
    for k, sems in enumerate([2, 4, 5, 7, 9, 11, 12]):
        iv(sems, L["s03-1"]["t0"] + 0.12 + k * 0.42, 0.046, NOTE["c4"], 0.10)
    # p4 a minor: F-G natural (2 semis), F-G# augmented second (3 semis)
    iv(2, L["s04-1"]["t0"] + 0.12, 0.048, NOTE["f4"])
    iv(3, L["s04-2"]["t0"] + 0.12, 0.050, NOTE["f4"])
    # p5 resolution
    iv(6, L["s05-2"]["t0"] + 0.12, 0.050, NOTE["f4"])
    iv(8, L["s05-2"]["t0"] + 1.05, 0.050, NOTE["e4"])
    iv(6, L["s05-3"]["t0"] + 0.12, 0.050, NOTE["b3"])
    iv(4, L["s05-3"]["t0"] + 1.05, 0.050, NOTE["c4"])
    # p6 step vs leap
    run(["c4", "d4", "e4"], L["s06-1"]["t0"] + 0.12, 0.22, 0.052)
    m_bell(NOTE["c4"], L["s06-2"]["t0"] + 0.12, 0.048, 1.8, 2.4, 0.42)
    m_bell(NOTE["g4"], L["s06-2"]["t0"] + 0.30, 0.046, 1.8, 2.4, 0.58)
    # p7 consonant fifth vs tritone
    iv(7, L["s07-1"]["t0"] + 0.12, 0.048, NOTE["c4"])
    iv(2, L["s07-2"]["t0"] + 0.12, 0.046, NOTE["c4"])
    iv(6, L["s07-3"]["t0"] + 0.12, 0.050, NOTE["f4"])
    # p8 recap, p9 chord preview
    run(["c4", "e4", "g4", "c5"], L["s08-1"]["t0"] + 0.22, 0.22, 0.054)
    chord(["c4", "e4", "g4"], L["s09-1"]["t0"] + 0.18, 0.048, 2.0)

# ------------------------------------------------------------------ master
out = np.zeros((N, 2), dtype=np.float64)
out += bgm
out[:, 0] += mix[:N]
out[:, 1] += mix[:N]

fi = np.clip(tt / 0.8, 0, 1)
fo = np.clip((DUR - tt) / 1.4, 0, 1)
out *= np.minimum(fi, fo)[:, None]
peak = np.abs(out).max()
if peak > 0.94:
    out *= 0.94 / peak
rms = np.sqrt((out ** 2).mean())
print(f"[{CHAPTER}] peak {np.abs(out).max():.3f} rms {rms:.4f}")
for t0 in range(0, 180, 30):
    seg = out[t0 * SR:(t0 + 30) * SR]
    print(f"  {t0:3d}-{t0 + 30:3d}s rms {np.sqrt((seg ** 2).mean()):.4f} peak {np.abs(seg).max():.3f}")
pcm = np.clip(out * 32767.0, -32768, 32767).astype(np.int16)
path = CFG["mix"]
os.makedirs(os.path.dirname(path), exist_ok=True)
with wave.open(path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("wrote", path, os.path.getsize(path) // 1024, "KB")
