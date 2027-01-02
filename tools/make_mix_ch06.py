"""Chapter 06 mix (ch06a / ch06b / ch06c): narration + C-major / a-minor snow BGM + synced theory demos.

usage: python tools/make_mix_ch06.py --chapter ch06a|ch06b|ch06c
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


rng = np.random.default_rng(20260102)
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

# --- wind bed: low-passed noise with slow gusting + light high hiss
NR = 6000
nr = int(DUR * NR) + NR
kern = np.hanning(49)
kern /= kern.sum()
kern2 = np.hanning(13)
kern2 /= kern2.sum()
tsr = np.arange(nr) / NR
for chn, phs in ((0, 0.4), (1, 2.1)):
    wind = rng.normal(0, 1, nr)
    wind = np.convolve(wind, kern, mode="same")
    wind = wind / (np.abs(wind).max() + 1e-9)
    gust = 0.30 + 0.26 * np.sin(2 * np.pi * tsr / 11.3 + phs) + 0.16 * np.sin(2 * np.pi * tsr / 6.1 + phs * 1.7)
    bgm[:, chn] += np.interp(tt, tsr, wind * np.clip(gust, 0, 1)) * (0.036 if CHAPTER != "ch06c" else 0.040)
    hiss = rng.normal(0, 1, nr)
    hiss = np.convolve(hiss, kern2, mode="same")
    hiss = hiss / (np.abs(hiss).max() + 1e-9)
    bgm[:, chn] += np.interp(tt, tsr, hiss * (0.5 + 0.5 * np.sin(2 * np.pi * tsr / 8.7 + phs))) * 0.010

# --- ice glints (high, sparse)
gl_f = [1046.50, 1174.66, 1318.51, 1567.98, 1760.00, 2093.00, 2349.32]
for _ in range(int(DUR * 0.75)):
    ts = rng.uniform(0, DUR)
    f = gl_f[rng.integers(0, len(gl_f))] * (1 + rng.uniform(-0.002, 0.002))
    gain = rng.uniform(0.003, 0.009)
    pan = rng.uniform(0.15, 0.85)
    s = tsec(ts)
    if s >= N:
        continue
    n = min(tsec(2.0), N - s)
    t = np.arange(n) / SR
    env = np.clip(t / 0.01, 0, 1) * np.exp(-t * rng.uniform(2.4, 4.4))
    w = np.sin(2 * np.pi * f * t) * env * gain
    bgm[s:s + n, 0] += w * (1 - pan) * 1.7
    bgm[s:s + n, 1] += w * pan * 1.7


# ------------------------------------------------------------------ section dynamics
def env_pts(pts):
    return np.interp(tt, np.array([p[0] for p in pts]), np.array([p[1] for p in pts]))


sec = env_pts([(0, 0.55), (8, 0.68), (60, 0.74), (120, 0.76), (150, 0.82), (176, 0.80), (180, 0.2)])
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
if CHAPTER == "ch06a":
    A1 = L["s01-1"]
    m_bell(NOTE["c4"], A1["t0"] + 0.15, 0.062, 1.5, 4.0)
    m_bell(NOTE["g4"], A1["t0"] + 0.30, 0.048, 1.7, 3.6)
    # p2: C major scale, then major third C-E
    run(["c4", "d4", "e4", "f4", "g4", "a4", "b4", "c5"], L["s02-1"]["t0"] + 0.30, 0.30, 0.066)
    m_bell(NOTE["c4"], L["s02-3"]["t0"] + 0.2, 0.058, 1.5, 3.0, 0.42)
    m_bell(NOTE["e4"], L["s02-3"]["t0"] + 0.2, 0.054, 1.5, 3.0, 0.58)
    # p3: C harmonic major (A♭), then augmented second A♭-B
    run(["c4", "d4", "e4", "f4", "g4", "gs4", "b4", "c5"], L["s03-1"]["t0"] + 0.25, 0.26, 0.064)
    m_bell(NOTE["gs4"], L["s03-2"]["t0"] + 0.15, 0.052, 1.6, 2.8, 0.42)
    m_bell(NOTE["b4"], L["s03-2"]["t0"] + 0.27, 0.050, 1.6, 2.8, 0.58)
    # p4: C melodic major descending (A♭, B♭)
    run(["c5", "as4", "gs4", "g4", "f4", "e4", "d4", "c4"], L["s04-2"]["t0"] + 0.15, 0.24, 0.064)
    # p5: a natural minor, then minor third A-C
    run(["a3", "b3", "c4", "d4", "e4", "f4", "g4", "a4"], L["s05-1"]["t0"] + 0.30, 0.28, 0.066)
    m_bell(NOTE["a3"], L["s05-3"]["t0"] + 0.2, 0.058, 1.5, 3.0, 0.42)
    m_bell(NOTE["c4"], L["s05-3"]["t0"] + 0.2, 0.054, 1.5, 3.0, 0.58)
    # p6: a harmonic minor (G♯), leading tone resolution G♯-A
    run(["a3", "b3", "c4", "d4", "e4", "f4", "gs4", "a4"], L["s06-1"]["t0"] + 0.25, 0.26, 0.064)
    m_bell(NOTE["gs4"], L["s06-2"]["t0"] + 0.15, 0.050, 2.0, 2.4, 0.44)
    m_bell(NOTE["a4"], L["s06-2"]["t0"] + 0.42, 0.058, 1.8, 2.8, 0.56)
    # p7: a melodic minor up (F♯, G♯), then down (natural)
    run(["a3", "b3", "c4", "d4", "e4", "fs4", "gs4", "a4"], L["s07-1"]["t0"] + 0.15, 0.22, 0.062)
    run(["a4", "g4", "f4", "e4", "d4", "c4", "b3", "a3"], L["s07-2"]["t0"] + 0.15, 0.20, 0.058)
    # p8: I - IV - V chords under the seven names
    chord(["c4", "e4", "g4"], L["s08-1"]["t0"] + 0.2, 0.050, 1.6)
    chord(["f3", "a3", "c4"], L["s08-2"]["t0"] + 0.2, 0.050, 1.6, 0.44)
    chord(["g3", "b3", "d4"], L["s08-4"]["t0"] + 0.2, 0.050, 1.8, 0.56)
    # p9: gentle recap arpeggio
    run(["c4", "e4", "g4", "c5"], L["s09-1"]["t0"] + 0.3, 0.24, 0.060)
    run(["a3", "c4", "e4", "a4"], L["s09-2"]["t0"] + 0.2, 0.22, 0.056, 0.9, 4.2, 0.58)

elif CHAPTER == "ch06b":
    A1 = L["s01-1"]
    m_bell(NOTE["c4"], A1["t0"] + 0.15, 0.060, 1.5, 4.0)
    m_bell(NOTE["g4"], A1["t0"] + 0.30, 0.046, 1.7, 3.6)
    # p2: stable triad, then leading-tone resolution B-C
    chord(["c4", "e4", "g4"], L["s02-1"]["t0"] + 0.15, 0.050, 1.8)
    m_bell(NOTE["b4"], L["s02-4"]["t0"] + 0.25, 0.046, 2.0, 2.6, 0.44)
    m_bell(NOTE["c5"], L["s02-4"]["t0"] + 0.52, 0.054, 1.8, 3.0, 0.56)
    # p3: fifths around the circle (sharps then flats)
    for k, nm in enumerate(["g4", "d5", "a5", "e5", "b5", "a5", "cs5"]):
        m_pluck(NOTE[nm], L["s03-2"]["t0"] + 0.15 + k * 0.20, 0.9, 0.060, 4.0, 0.60)
    for k, nm in enumerate(["f4", "as3", "ds4", "gs3", "cs4", "fs3", "b3"]):
        m_pluck(NOTE[nm], L["s03-3"]["t0"] + 0.15 + k * 0.20, 0.9, 0.060, 4.0, 0.40)
    # p4: C major up, minor third C-A, a minor up
    run(["c4", "d4", "e4", "f4", "g4", "a4", "b4", "c5"], L["s04-2"]["t0"] + 0.15, 0.22, 0.062)
    m_bell(NOTE["a3"], L["s04-3"]["t0"] + 0.15, 0.052, 1.6, 2.6, 0.42)
    m_bell(NOTE["c4"], L["s04-3"]["t0"] + 0.15, 0.050, 1.6, 2.6, 0.58)
    run(["a3", "b3", "c4", "d4", "e4", "f4", "g4", "a4"], L["s04-4"]["t0"] + 0.15, 0.20, 0.058)
    # p5: a minor, e minor, d minor
    run(["a3", "b3", "c4", "d4", "e4", "f4", "g4", "a4"], L["s05-1"]["t0"] + 0.15, 0.19, 0.056)
    run(["e4", "fs4", "g4", "a4", "b4", "c5", "d5", "e5"], L["s05-2"]["t0"] + 0.15, 0.19, 0.056)
    run(["d4", "e4", "f4", "g4", "a4", "as4", "c5", "d5"], L["s05-3"]["t0"] + 0.15, 0.19, 0.056)
    # p6: C major triad, then c minor triad
    chord(["c4", "e4", "g4"], L["s06-1"]["t0"] + 0.15, 0.050, 1.8)
    chord(["c4", "ds4", "g4"], L["s06-3"]["t0"] + 0.15, 0.050, 1.8, 0.46)
    run(["c4", "ds4", "g4", "as4"], L["s06-4"]["t0"] + 0.15, 0.22, 0.056)
    # p7: major vs minor third, sixth/seventh, triads
    m_bell(NOTE["c4"], L["s07-1"]["t0"] + 0.15, 0.050, 1.6, 2.4, 0.42)
    m_bell(NOTE["e4"], L["s07-1"]["t0"] + 0.15, 0.048, 1.6, 2.4, 0.58)
    m_bell(NOTE["c4"], L["s07-1"]["t0"] + 1.35, 0.050, 1.6, 2.4, 0.42)
    m_bell(NOTE["ds4"], L["s07-1"]["t0"] + 1.35, 0.048, 1.6, 2.4, 0.58)
    m_bell(NOTE["a4"], L["s07-2"]["t0"] + 0.15, 0.046, 1.8, 2.4, 0.42)
    m_bell(NOTE["as4"], L["s07-2"]["t0"] + 0.45, 0.046, 1.8, 2.4, 0.58)
    chord(["c4", "e4", "g4"], L["s07-3"]["t0"] + 0.15, 0.050, 1.6)
    chord(["c4", "ds4", "g4"], L["s07-3"]["t0"] + 1.65, 0.050, 1.6, 0.46)
    # p8: swift circuit of fifths
    for k, nm in enumerate(["c4", "g4", "d5", "a4", "e5", "b4", "fs4", "c5"]):
        m_pluck(NOTE[nm], L["s08-2"]["t0"] + 0.15 + k * 0.16, 0.7, 0.052, 4.2, 0.5)
    # p9: next hint
    chord(["c4", "e4", "g4"], L["s09-1"]["t0"] + 0.2, 0.046, 1.8)
    chord(["a3", "c4", "e4"], L["s09-2"]["t0"] + 0.2, 0.044, 1.8, 0.56)

else:  # ch06c
    A1 = L["s01-1"]
    m_bell(NOTE["c4"], A1["t0"] + 0.15, 0.058, 1.5, 4.0)
    m_bell(NOTE["g4"], A1["t0"] + 0.30, 0.046, 1.7, 3.6)
    # p2: four colour phrases
    run(["c4", "e4", "g4", "c5"], L["s02-1"]["t0"] + 0.2, 0.18, 0.064)
    run(["a3", "c4", "e4", "a4"], L["s02-2"]["t0"] + 0.2, 0.18, 0.060, 0.9, 4.2, 0.44)
    run(["a3", "c4", "e4", "gs4", "a4"], L["s02-3"]["t0"] + 0.2, 0.16, 0.060, 0.9, 4.2, 0.56)
    run(["a3", "b3", "c4", "d4", "e4", "fs4", "gs4", "a4"], L["s02-4"]["t0"] + 0.1, 0.13, 0.056)
    run(["a4", "g4", "f4", "e4", "d4", "c4", "b3", "a3"], L["s02-4"]["t0"] + 1.25, 0.13, 0.052)
    # p3: F Lydian, G Mixolydian
    run(["f4", "g4", "a4", "b4", "c5", "d5", "e5", "f5"], L["s03-3"]["t0"] + 0.1, 0.16, 0.060)
    run(["g4", "a4", "b4", "c5", "d5", "e5", "f5", "g5"], L["s03-3"]["t0"] + 1.55, 0.16, 0.060, 0.9, 4.2, 0.6)
    # p4: D Dorian, E Phrygian, B Locrian
    run(["d4", "e4", "f4", "g4", "a4", "b4", "c5", "d5"], L["s04-1"]["t0"] + 0.15, 0.15, 0.060)
    run(["e4", "f4", "g4", "a4", "b4", "c5", "d5", "e5"], L["s04-2"]["t0"] + 0.15, 0.15, 0.058, 0.9, 4.2, 0.44)
    run(["b3", "c4", "d4", "e4", "f4", "g4", "a4", "b4"], L["s04-3"]["t0"] + 0.15, 0.15, 0.058, 0.9, 4.2, 0.6)
    # p5: seven white-key modes, one tonic bell each (C D E F G A B)
    for k, base in enumerate(["c", "d", "e", "f", "g", "a", "b"]):
        nm = base + "4" if base != "b" else "b3"
        m_pluck(NOTE[nm], L["s05-1"]["t0"] + 0.15 + k * 0.36, 1.0, 0.056, 4.0, 0.4 + 0.03 * k)
    m_tone(NOTE["c4"], L["s05-4"]["t0"] + 0.1, 1.6, 0.050, 0.06, 0.5, 0.2, 0.5, 0.8)
    # p6: G major and e minor candidates
    run(["g4", "a4", "b4", "c5", "d5", "e5", "fs5", "g5"], L["s06-2"]["t0"] + 0.1, 0.16, 0.058)
    run(["e4", "fs4", "g4", "a4", "b4", "c5", "d5", "e5"], L["s06-2"]["t0"] + 2.1, 0.16, 0.056, 0.9, 4.2, 0.56)
    # p7: leading tone D#-E, then G major and E minor chords
    m_bell(NOTE["ds5"], L["s07-1"]["t0"] + 0.2, 0.050, 2.0, 2.4, 0.44)
    m_bell(NOTE["e5"], L["s07-1"]["t0"] + 0.5, 0.056, 1.8, 3.0, 0.56)
    chord(["g3", "b3", "d4"], L["s07-3"]["t0"] + 0.2, 0.050, 1.8)
    chord(["e3", "g3", "b3"], L["s07-3"]["t0"] + 1.7, 0.050, 1.8, 0.46)
    # p8: G major cadence, then e harmonic minor cadence
    chord(["g3", "b3", "d4"], L["s08-2"]["t0"] + 0.15, 0.050, 1.8)
    m_bell(NOTE["d4"], L["s08-3"]["t0"] + 0.1, 0.046, 2.0, 2.6, 0.5)
    m_bell(NOTE["g4"], L["s08-3"]["t0"] + 0.32, 0.054, 1.8, 3.2, 0.5)
    m_bell(NOTE["ds4"], L["s08-4"]["t0"] + 0.15, 0.048, 2.0, 2.4, 0.42)
    m_bell(NOTE["e4"], L["s08-4"]["t0"] + 0.45, 0.054, 1.8, 3.0, 0.56)
    chord(["e3", "g3", "b3"], L["s08-4"]["t0"] + 0.95, 0.046, 1.8, 0.5)
    # p9: closing fifths and a C-E third (next chapter: intervals)
    for k, nm in enumerate(["c4", "g4", "d5", "a4"]):
        m_bell(NOTE[nm], L["s09-1"]["t0"] + 0.2 + k * 0.22, 0.050, 2.0, 3.0, 0.42 + 0.05 * k)
    m_bell(NOTE["c4"], L["s09-3"]["t0"] + 0.25, 0.050, 1.8, 3.0, 0.42)
    m_bell(NOTE["e4"], L["s09-3"]["t0"] + 0.55, 0.048, 1.8, 3.0, 0.58)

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
