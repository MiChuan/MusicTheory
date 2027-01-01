"""Chapter 05 mix (ch05a / ch05b / ch05c): narration + pentatonic sea BGM + synced theory demos.

usage: python tools/make_mix_ch05.py --chapter ch05a|ch05b|ch05c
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


rng = np.random.default_rng(20260101)
tt = np.arange(N) / SR

# ------------------------------------------------------------------ narration
mix = np.zeros(N + SR * 12, dtype=np.float64)
for l in TL["lines"]:
    a = decode(os.path.join(CFG["audio_dir"], l["id"] + ".mp3"))
    s = tsec(l["t0"])
    e = min(len(mix), s + len(a))
    mix[s:e] += a[:e - s]

# ------------------------------------------------------------------ BGM (BPM 72, C gong pentatonic)
BPM = 72.0
BEAT = 60.0 / BPM
BAR = BEAT * 4
CHORDS = [
    [130.81, 196.00, 261.63, 329.63],   # C  : 宫 徵 宫 角
    [110.00, 164.81, 220.00, 261.63],   # Am : 羽 角 羽 宫
    [146.83, 220.00, 293.66, 329.63],   # Dm : 商 羽 商 角
    [98.00, 146.83, 196.00, 220.00],    # G  : 徵 商 徵 羽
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


# --- gentle pentatonic arpeggio (half-beat)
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
    w = pluck(note, t, 0.030 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.026 * ts + k)))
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
        w = (np.sin(2 * np.pi * root * t) + 0.22 * np.sin(2 * np.pi * 2 * root * t)) * env * 0.060
        bgm[s:e, 0] += w
        bgm[s:e, 1] += w * 0.92

# --- sea bed: low-passed noise with slow swell, stereo decorrelated
NR = 6000
nr = int(DUR * NR) + NR
kern = np.hanning(49)
kern /= kern.sum()
tsr = np.arange(nr) / NR
for chn, phs in ((0, 0.4), (1, 2.1)):
    sea = rng.normal(0, 1, nr)
    sea = np.convolve(sea, kern, mode="same")
    sea = np.convolve(sea, np.hanning(17) / np.hanning(17).sum(), mode="same")
    sea = sea / (np.abs(sea).max() + 1e-9)
    swell = 0.32 + 0.24 * np.sin(2 * np.pi * tsr / 9.2 + phs) + 0.14 * np.sin(2 * np.pi * tsr / 5.7 + phs * 1.7)
    bgm[:, chn] += np.interp(tt, tsr, sea * np.clip(swell, 0, 1)) * 0.042

# --- light glints (pentatonic, high, sparse)
gl_f = [1046.50, 1174.66, 1318.51, 1567.98, 1760.00, 2093.00]
for _ in range(int(DUR * 0.85)):
    ts = rng.uniform(0, DUR)
    f = gl_f[rng.integers(0, len(gl_f))] * (1 + rng.uniform(-0.002, 0.002))
    gain = rng.uniform(0.004, 0.011)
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


# ------------------------------------------------------------------ section dynamics + ducking
def env_pts(pts):
    return np.interp(tt, np.array([p[0] for p in pts]), np.array([p[1] for p in pts]))


sec = env_pts([(0, 0.55), (8, 0.70), (60, 0.76), (118, 0.78), (150, 0.84), (176, 0.82), (180, 0.2)])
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


NOTE = {
    "c3": 130.81, "d3": 146.83, "e3": 164.81, "f3": 174.61, "fs3": 185.00, "g3": 196.00, "a3": 220.00, "as3": 233.08, "b3": 246.94,
    "c4": 261.63, "cs4": 277.18, "d4": 293.66, "e4": 329.63, "f4": 349.23, "fs4": 369.99,
    "ds4": 311.13, "g4": 392.00, "gs4": 415.30, "a4": 440.00, "as4": 466.16, "b4": 493.88, "ds5": 622.25, "gs5": 830.61, "cs3": 138.59, "fs3": 185.00,
    "c5": 523.25, "d5": 587.33, "e5": 659.25, "f5": 698.46, "fs5": 739.99, "g5": 783.99, "a5": 880.00, "b5": 987.77, "c6": 1046.50,
    "g2": 98.00, "a2": 110.00, "gs3": 207.65, "ds3": 155.56, "as3x": 233.08,
}

# ------------------------------------------------------------------ episode cues
if CHAPTER == "ch05a":
    A1 = L["s01-1"]
    m_bell(NOTE["c4"], A1["t0"] + 0.15, 0.062, 1.5, 4.0)
    m_bell(NOTE["g4"], A1["t0"] + 0.30, 0.048, 1.7, 3.6)
    # p2: chain of fifths C G D A E, then pentatonic scale C D E G A
    A2, B2, C2 = L["s02-1"], L["s02-2"], L["s02-3"]
    run(["c4", "g4", "d5", "a5", "e5"], A2["t0"] + 0.35, 0.42, 0.070)
    run(["c4", "d4", "e4", "g4", "a4"], C2["t0"] + 0.25, 0.22, 0.072)
    # p3: pentatonic scale then major third 宫—角
    A3, D3 = L["s03-1"], L["s03-3"]
    run(["c4", "d4", "e4", "g4", "a4"], A3["t0"] + 0.25, 0.22, 0.070)
    m_bell(NOTE["c4"], D3["t0"] + 0.25, 0.070, 1.4, 3.2, 0.42)
    m_bell(NOTE["e4"], D3["t0"] + 0.25, 0.066, 1.4, 3.2, 0.58)
    # p4: five modes on the same five notes
    A4 = L["s04-1"]
    modes = [["c4", "d4", "e4", "g4", "a4", "c5"], ["d4", "e4", "g4", "a4", "c5", "d5"], ["e4", "g4", "a4", "c5", "d5", "e5"],
             ["g4", "a4", "c5", "d5", "e5", "g5"], ["a4", "c5", "d5", "e5", "g5", "a5"]]
    for k, mm in enumerate(modes):
        t0 = A4["t0"] + 0.5 + k * 1.35
        for i, nm in enumerate(mm):
            m_pluck(NOTE[nm], t0 + i * 0.15, 0.7, 0.070 if i == 0 else 0.055)
    # p5: same tonic C, five modes (five short dyads)
    A5 = L["s05-1"]
    # 宫音 of each C-tonic mode: C宫->C, C商->B♭, C角->A♭, C徵->F, C羽->E♭
    for k, nm in enumerate(["c4", "as3", "gs3", "f4", "ds3"]):
        t0 = A5["t0"] + 0.5 + k * 0.5
        m_pluck(NOTE[nm], t0, 0.9, 0.072, 4.0, 0.44 + 0.03 * k)
        m_tone(NOTE["c4"], t0 + 0.02, 0.5, 0.040, 0.03, 0.25, 0.2, 0.58, 1.6)
    # p6: tonic long, upper/lower fifth pair, minor third by step
    A6 = L["s06-1"]
    m_tone(NOTE["c4"], A6["t0"] + 0.1, 2.2, 0.070, 0.05, 0.5, 0.22, 0.50, 0.8)
    m_tone(NOTE["g4"], A6["t0"] + 0.9, 1.4, 0.056, 0.05, 0.4, 0.2, 0.60, 0.9)
    m_tone(NOTE["g3"], A6["t0"] + 1.1, 1.4, 0.058, 0.05, 0.4, 0.25, 0.40, 0.9)
    m_tone(NOTE["e4"], A6["t0"] + 4.2, 0.9, 0.050, 0.04, 0.3, 0.18, 0.56, 1.2)
    # p7: recap arpeggio
    A7 = L["s07-1"]
    run(["c4", "d4", "e4", "g4", "a4", "c5"], A7["t0"] + 0.35, 0.26, 0.070)
    # p8: seven-note preview with two pian (F, B)
    A8 = L["s08-1"]
    run(["c4", "d4", "e4", "f4", "g4", "a4", "b4", "c5"], A8["t0"] + 0.30, 0.22, 0.062)

elif CHAPTER == "ch05b":
    A1 = L["s01-1"]
    run(["c4", "d4", "e4", "f4", "g4", "a4", "b4"], A1["t0"] + 0.30, 0.17, 0.060)
    # p2: six-note clusters
    S2, T2 = L["s02-2"], L["s02-3"]
    run(["c4", "d4", "e4", "f4", "g4", "a4"], S2["t0"] + 0.10, 0.17, 0.068)
    run(["c4", "d4", "e4", "g4", "a4", "b4"], S2["t0"] + 1.50, 0.17, 0.068)
    m_bell(NOTE["c5"], T2["t0"] + 0.2, 0.060, 2.0, 2.4)
    # p3: 清角 F, 变宫 B
    A3, B3 = L["s03-1"], L["s03-2"]
    m_pluck(NOTE["f4"], A3["t0"] + 0.9, 1.0, 0.078, 3.8, 0.58)
    m_pluck(NOTE["b3"], B3["t0"] + 0.3, 1.0, 0.078, 3.8, 0.42)
    run(["e4", "g4"], A3["t0"] + 0.3, 0.2, 0.056)
    # p4: three classes quick runs
    C4, D4 = L["s04-3"], L["s04-4"]
    for k, mm in enumerate([["c4", "d4", "e4", "f4", "g4", "a4", "b4"],
                            ["c4", "d4", "e4", "fs4", "g4", "a4", "b4"],
                            ["c4", "d4", "e4", "f4", "g4", "a4", "as3"]]):
        run(mm, C4["t0"] + 0.1 + k * 0.45, 0.10, 0.058)
    m_bell(NOTE["c5"], D4["t0"] + 0.1, 0.060, 2.0, 2.4)
    # p5: 清乐 / 雅乐 / 燕乐 full runs
    A5, B5, C5, D5 = L["s05-1"], L["s05-2"], L["s05-3"], L["s05-4"]
    run(["c4", "d4", "e4", "f4", "g4", "a4", "b4", "c5"], A5["t0"] + 0.2, 0.15, 0.070)
    run(["c4", "d4", "e4", "fs4", "g4", "a4", "b4", "c5"], B5["t0"] + 0.2, 0.15, 0.070)
    run(["c4", "d4", "e4", "f4", "g4", "a4", "as3", "c5"], C5["t0"] + 0.2, 0.15, 0.070)
    m_tone(NOTE["c4"], D5["t0"] + 0.1, 2.0, 0.058, 0.06, 0.5, 0.2, 0.5, 0.8)
    # p6: 正音 then four 偏音
    A6, B6, C6 = L["s06-1"], L["s06-2"], L["s06-3"]
    run(["c4", "d4", "e4", "g4", "a4"], A6["t0"] + 0.2, 0.16, 0.068)
    for i, nm in enumerate(["f4", "fs4", "b3", "as3"]):
        m_pluck(NOTE[nm], B6["t0"] + 0.2 + i * 0.32, 1.0, 0.072, 3.6, 0.42 + 0.05 * i)
    run(["c4", "d4", "e4", "f4", "g4", "a4", "b4", "c5"], C6["t0"] + 0.2, 0.13, 0.060)
    # p7: recap bells
    A7, B7 = L["s07-1"], L["s07-3"]
    run(["c4", "d4", "e4", "g4"], A7["t0"] + 0.3, 0.22, 0.062)
    for i, nm in enumerate(["f4", "fs4", "b3", "as3"]):
        m_bell(NOTE[nm], B7["t0"] + 0.15 + i * 0.22, 0.058, 2.2, 2.4, 0.42 + 0.05 * i)
    # p8: preview ring
    A8 = L["s08-1"]
    run(["c4", "d4", "e4", "g4", "a4", "c5", "g4", "c5"], A8["t0"] + 0.2, 0.16, 0.062)

else:  # ch05c
    A1 = L["s01-1"]
    m_bell(NOTE["c4"], A1["t0"] + 0.15, 0.062, 1.5, 4.0)
    m_bell(NOTE["g4"], A1["t0"] + 0.30, 0.048, 1.7, 3.6)
    # p2: five modes of C gong system (berths light every 0.34 s)
    A2 = L["s02-1"]
    for k, mm in enumerate([["c4", "d4", "e4", "g4"], ["d4", "e4", "g4", "a4"], ["e4", "g4", "a4", "c5"],
                            ["g4", "a4", "c5", "d5"], ["a4", "c5", "d5", "e5"]]):
        t0 = A2["t0"] + 0.2 + k * 0.34
        for i, nm in enumerate(mm):
            m_pluck(NOTE[nm], t0 + i * 0.085, 0.7, 0.068)
    # p3: same-gong vs same-tonic
    A3 = L["s03-1"]
    run(["c4", "d4", "e4", "g4", "a4"], A3["t0"] + 0.2, 0.15, 0.066)
    m_bell(NOTE["c4"], A3["t0"] + 1.6, 0.058, 1.9, 2.4, 0.42)
    m_bell(NOTE["a4"], A3["t0"] + 1.75, 0.050, 1.9, 2.4, 0.58)
    # p4: seven sharp keys (G D A E B F# C#)
    A4 = L["s04-1"]
    for k, nm in enumerate(["g4", "d5", "a5", "e5", "b5", "fs5", "cs4"]):
        m_pluck(NOTE[nm], A4["t0"] + 0.2 + k * 0.38, 1.0, 0.068, 3.8, 0.42 + 0.02 * k)
    # p5: circle — C, sharp side, flat side
    A5, B5, D5 = L["s05-1"], L["s05-2"], L["s05-4"]
    m_bell(NOTE["c4"], A5["t0"] + 0.15, 0.060, 1.8, 3.0)
    for k, nm in enumerate(["g4", "d5", "a5", "e5", "b5", "fs5", "cs4"]):
        m_pluck(NOTE[nm], B5["t0"] + 0.15 + k * 0.28, 1.0, 0.064, 4.0, 0.60)
    for k, nm in enumerate(["f4", "as3", "ds4", "gs3", "cs4", "fs3", "b3"]):
        m_pluck(NOTE[nm], D5["t0"] + 0.2 + k * 0.30, 1.0, 0.064, 4.0, 0.40)
    # p6: three colour phrases
    A6, B6, C6 = L["s06-1"], L["s06-2"], L["s06-3"]
    run(["c4", "e4", "g4", "c5"], A6["t0"] + 0.2, 0.16, 0.072)          # 宫·徵 bright
    m_tone(NOTE["a3"], A6["t0"] + 1.9, 1.2, 0.062, 0.06, 0.4, 0.2, 0.58, 0.9)
    m_tone(NOTE["e4"], A6["t0"] + 2.05, 1.2, 0.055, 0.06, 0.4, 0.2, 0.46, 0.9)
    m_tone(NOTE["c5"], A6["t0"] + 2.2, 1.2, 0.045, 0.06, 0.4, 0.2, 0.54, 0.9)
    run(["d4", "e4", "d4"], B6["t0"] + 1.1, 0.3, 0.050, 1.0, 3.0, 0.5)    # 商·角 sparse
    # p7: recap halo — low fifths
    A7 = L["s07-1"]
    for i, nm in enumerate(["c3", "g3", "d4", "a4", "e4"]):
        m_bell(NOTE[nm], A7["t0"] + 0.25 + i * 0.24, 0.055, 2.0, 3.0, 0.40 + 0.05 * i)
    # p8: next chapter hint — major triad, then minor triad
    A8 = L["s08-1"]
    for i, nm in enumerate(["c4", "e4", "g4"]):
        m_bell(NOTE[nm], A8["t0"] + 0.15 + i * 0.2, 0.060, 2.0, 3.2, 0.44 + 0.04 * i)
    for i, nm in enumerate(["a3", "c4", "e4"]):
        m_bell(NOTE[nm], A8["t0"] + 1.25 + i * 0.2, 0.054, 2.0, 3.2, 0.44 + 0.04 * i)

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
