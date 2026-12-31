"""Chapter 04 mix: narration + star-field BGM (BPM 72, C major / a minor) + synced theory demos.

usage: python tools/make_mix_ch04.py --chapter ch04
Output: build/ch04/mix.wav (48k stereo 16-bit, 180 s). Fully synthesised, no samples.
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


rng = np.random.default_rng(20261231)
tt = np.arange(N) / SR

# ------------------------------------------------------------------ narration
mix = np.zeros(N + SR * 12, dtype=np.float64)
for l in TL["lines"]:
    a = decode(os.path.join(CFG["audio_dir"], l["id"] + ".mp3"))
    s = tsec(l["t0"])
    e = min(len(mix), s + len(a))
    mix[s:e] += a[:e - s]

# ------------------------------------------------------------------ BGM (BPM 72, C major, warm cosmic)
BPM = 72.0
BEAT = 60.0 / BPM
BAR = BEAT * 4
CHORDS = [
    [130.81, 196.00, 261.63, 329.63],   # C  (C3 G3 C4 E4)
    [110.00, 164.81, 220.00, 261.63],   # Am (A2 E3 A3 C4)
    [87.31, 130.81, 174.61, 220.00],    # F  (F2 C3 F3 A3)
    [98.00, 146.83, 196.00, 246.94],    # G  (G2 D3 G3 B3)
]
CHORD_BARS = 2
n_bars = int(np.ceil(DUR / BAR)) + 2
bgm = np.zeros((N, 2), dtype=np.float64)

# --- pad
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
        g = 0.050 if i < 3 else 0.034
        w = np.zeros(n)
        for det in (-0.0018, 0.0018):
            ph = rng.uniform(0, 6.283)
            w += np.sin(2 * np.pi * f * (1 + det) * t + ph)
            w += 0.14 * np.sin(2 * np.pi * 2 * f * (1 + det) * t + ph * 1.3)
            w += 0.04 * np.sin(2 * np.pi * 3 * f * (1 + det) * t + ph * 0.7)
        lfo = 0.82 + 0.18 * np.sin(2 * np.pi * (0.035 + 0.011 * i) * t + i * 1.3)
        bgm[s:e, 0] += w * env * lfo * g
        bgm[s:e, 1] += np.roll(w, 23) * env * lfo * g


def pluck(f, t, amp, decay=4.2):
    env = np.clip(t / 0.006, 0, 1) * np.exp(-t * decay)
    return (np.sin(2 * np.pi * f * t)
            + 0.30 * np.sin(2 * np.pi * 2.0 * f * t) * np.exp(-t * 2.2)
            + 0.08 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t * 5.5)) * env * amp


# --- gentle star arpeggio (half-beat)
step = BEAT / 2
for k in range(int(DUR / step)):
    ts = k * step
    ch = CHORDS[(int(ts / BAR) // CHORD_BARS) % len(CHORDS)]
    pat = [0, 2, 1, 3, 2, 1, 3, 2]
    note = ch[pat[k % 8]] * 2
    n = tsec(1.1)
    s = tsec(ts)
    if s >= N:
        break
    e = min(N, s + n)
    t = np.arange(e - s) / SR
    w = pluck(note, t, 0.032 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.026 * ts + k)))
    pan = 0.34 if k % 2 == 0 else 0.66
    bgm[s:e, 0] += w * (1 - pan) * 1.9
    bgm[s:e, 1] += w * pan * 1.9

# --- low drone pulse on beats 1 & 3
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
        w = (np.sin(2 * np.pi * root * t) + 0.22 * np.sin(2 * np.pi * 2 * root * t)) * env * 0.062
        bgm[s:e, 0] += w
        bgm[s:e, 1] += w * 0.92

# --- star-field shimmer: sparse high twinkles from the C major pentatonic + octave pad noise
tw_f = [1046.50, 1174.66, 1318.51, 1567.98, 1760.00, 2093.00, 2349.32, 2637.02]
for k in range(int(DUR * 1.15)):
    ts = rng.uniform(0, DUR)
    f = tw_f[rng.integers(0, len(tw_f))] * (1 + rng.uniform(-0.002, 0.002))
    gain = rng.uniform(0.006, 0.018)
    pan = rng.uniform(0.15, 0.85)
    s = tsec(ts)
    if s >= N:
        continue
    n = min(tsec(2.2), N - s)
    t = np.arange(n) / SR
    env = np.clip(t / 0.01, 0, 1) * np.exp(-t * rng.uniform(2.2, 4.2))
    w = (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2.76 * f * t) * np.exp(-t * 6.0)) * env * gain
    bgm[s:s + n, 0] += w * (1 - pan) * 1.7
    bgm[s:s + n, 1] += w * pan * 1.7

# --- very soft noise "air" bed (high-passed, slowly breathing)
NR = 6000
nr = int(DUR * NR) + NR
air = rng.normal(0, 1, nr)
kern = np.hanning(31)
kern /= kern.sum()
air = np.convolve(air, kern, mode="same")
air = air - np.convolve(air, np.hanning(201) / np.hanning(201).sum(), mode="same")
air = air / (np.abs(air).max() + 1e-9)
tsr = np.arange(nr) / NR
breath = 0.55 + 0.45 * np.sin(2 * np.pi * tsr / 9.3 + 0.4)
airL = np.interp(tt, tsr, air * np.clip(breath, 0, 1))
air2 = rng.normal(0, 1, nr)
air2 = np.convolve(air2, kern, mode="same")
air2 = air2 - np.convolve(air2, np.hanning(201) / np.hanning(201).sum(), mode="same")
air2 = air2 / (np.abs(air2).max() + 1e-9)
breath2 = 0.55 + 0.45 * np.sin(2 * np.pi * tsr / 9.3 + 2.0)
airR = np.interp(tt, tsr, air2 * np.clip(breath2, 0, 1))
bgm[:, 0] += airL * 0.026
bgm[:, 1] += airR * 0.026


# ------------------------------------------------------------------ section dynamics + ducking
def env_pts(pts):
    return np.interp(tt, np.array([p[0] for p in pts]), np.array([p[1] for p in pts]))


sec = env_pts([(0, 0.55), (11, 0.70), (57, 0.76), (115, 0.80), (134, 0.82), (165, 0.88), (178, 0.86), (180, 0.2)])
duck = np.ones(N)
DUCKS = [
    # music steps back while "colour is not absolute"
    (L["s08-4"]["t0"] - 0.1, L["s08-4"]["t1"] + 0.1, 0.42),
]
for a, b, lvl in DUCKS:
    duck *= lvl + (1 - lvl) * (1 - np.clip((tt - a) / 0.45, 0, 1) * np.clip((b - tt) / 0.55, 0, 1))
bgm *= (sec * duck)[:, None] * 0.72


# ------------------------------------------------------------------ instrument helpers
def m_pluck(f, t0, dur=1.1, gain=0.09, decay=4.2, pan=0.5):
    s = tsec(t0)
    if s < 0 or s >= N:
        return
    n = min(tsec(dur), N - s)
    t = np.arange(n) / SR
    w = pluck(f, t, gain, decay)
    bgm[s:s + n, 0] += w * (1 - pan) * 1.6
    bgm[s:s + n, 1] += w * pan * 1.6


def m_bell(f, t0, gain=0.075, decay=2.6, dur=2.8, pan=0.5):
    s = tsec(t0)
    if s < 0 or s >= N:
        return
    n = min(tsec(dur), N - s)
    t = np.arange(n) / SR
    env = np.clip(t / 0.008, 0, 1) * np.exp(-t * decay)
    w = np.zeros(n)
    for mult, amp in ((1.0, 1.0), (2.0, 0.28), (2.76, 0.14), (5.4, 0.05)):
        w += amp * np.sin(2 * np.pi * f * mult * t) * np.exp(-t * decay * (0.6 + 0.3 * mult))
    w *= env * gain
    bgm[s:s + n, 0] += w * (1 - pan) * 1.6
    bgm[s:s + n, 1] += w * pan * 1.6


def m_tone(f, t0, dur=0.8, gain=0.085, attack=0.025, rel=0.12, harm=0.2, pan=0.5, decay=None):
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


NOTE = {
    "c2": 65.41, "d2": 73.42, "e2": 82.41, "f2": 87.31, "g2": 98.00, "a2": 110.00, "b2": 123.47,
    "c3": 130.81, "d3": 146.83, "e3": 164.81, "f3": 174.61, "g3": 196.00, "a3": 220.00, "b3": 246.94,
    "c4": 261.63, "cs4": 277.18, "d4": 293.66, "e4": 329.63, "f4": 349.23, "fs4": 369.99,
    "g4": 392.00, "a4": 440.00, "b4": 493.88,
    "c5": 523.25, "d5": 587.33, "e5": 659.25, "f5": 698.46, "g5": 783.99, "a5": 880.00, "b5": 987.77, "c6": 1046.50,
}

# ------------------------------------------------------------------ scene 1 : star-field opens
A1 = L["s01-1"]
m_bell(NOTE["c4"], A1["t0"] + 0.15, 0.065, 1.5, 4.0)
m_bell(NOTE["g4"], A1["t0"] + 0.30, 0.050, 1.7, 3.6)
m_tone(NOTE["c2"], 0.2, 8.5, 0.045, 1.8, 2.0, 0.25)

# ------------------------------------------------------------------ scene 2 : mode = stars round a centre
A2, B2, C2 = L["s02-1"], L["s02-2"], L["s02-3"]
for i, nm in enumerate(["c4", "d4", "e4", "f4", "g4", "a4", "b4"]):
    m_pluck(NOTE[nm], A2["t0"] + 0.55 + i * 0.34, 0.8, 0.062)
m_tone(NOTE["c4"], B2["t0"] + 0.25, 2.8, 0.075, 0.06, 0.6, 0.22, 0.5, 0.9)
m_tone(NOTE["c4"], B2["t0"] + 0.25, 2.8, 0.04, 0.06, 0.6, 0.22, 0.42, 0.9)

# ------------------------------------------------------------------ scene 3 : scale / key / tonality
A3, B3, C3, D3 = L["s03-1"], L["s03-2"], L["s03-3"], L["s03-4"]
# C major scale up (c1 -> c2)
for i, nm in enumerate(["c4", "d4", "e4", "f4", "g4", "a4", "b4", "c5"]):
    m_pluck(NOTE[nm], A3["t0"] + 0.40 + i * 0.19, 0.9, 0.078)
# a minor scale up (a -> a1)
for i, nm in enumerate(["a3", "b3", "c4", "d4", "e4", "f4", "g4", "a4"]):
    m_pluck(NOTE[nm], B3["t0"] + 0.40 + i * 0.19, 0.9, 0.072)
# example double bell
m_bell(NOTE["c5"], D3["t0"] + 0.30, 0.060, 2.2, 2.6)
m_bell(NOTE["a4"], D3["t0"] + 0.44, 0.052, 2.4, 2.4)

# ------------------------------------------------------------------ scene 4 : seven degrees
A4, B4, C4, D4 = L["s04-1"], L["s04-2"], L["s04-3"], L["s04-4"]
for i, nm in enumerate(["c4", "d4", "e4", "f4", "g4", "a4", "b4"]):
    m_pluck(NOTE[nm], A4["t0"] + 0.35 + i * 0.26, 1.1, 0.085)
# support chord c1 + g1 + f1
m_tone(NOTE["c4"], D4["t0"] + 0.55, 2.4, 0.062, 0.05, 0.5, 0.25, 0.46, 1.0)
m_tone(NOTE["g4"], D4["t0"] + 0.55, 2.4, 0.050, 0.05, 0.5, 0.25, 0.56, 1.0)
m_tone(NOTE["f4"], D4["t0"] + 0.95, 2.0, 0.048, 0.05, 0.5, 0.25, 0.38, 1.1)

# ------------------------------------------------------------------ scene 5 : stable / unstable
A5, B5 = L["s05-1"], L["s05-2"]
for i, nm in enumerate(["c4", "e4", "g4"]):
    m_tone(NOTE[nm], A5["t0"] + 0.42 + i * 0.42, 2.0, 0.070, 0.04, 0.4, 0.22, 0.46 + 0.04 * i, 0.9)
# four resolutions (d2->c2, f2->e2, a1->g1, b1->c2) : each 0.5s
for i, (a, b) in enumerate([("d5", "c5"), ("f5", "e5"), ("a4", "g4"), ("b4", "c5")]):
    t0 = B5["t0"] + 0.40 + i * 0.52
    m_tone(NOTE[a], t0, 0.20, 0.070, 0.015, 0.06, 0.22, 0.44, 2.0)
    m_tone(NOTE[b], t0 + 0.24, 0.30, 0.075, 0.02, 0.10, 0.20, 0.56, 1.4)

# ------------------------------------------------------------------ scene 6 : primary / secondary
A6, B6, C6 = L["s06-1"], L["s06-2"], L["s06-3"]
for i, nm in enumerate(["c3", "f3", "g3"]):
    m_tone(NOTE[nm], A6["t0"] + 0.40 + i * 0.46, 1.5, 0.080, 0.03, 0.25, 0.35, 0.5, 1.2)
m_tone(NOTE["f4"], B6["t0"] + 0.20, 0.55, 0.068, 0.02, 0.14, 0.28, 0.60, 1.2)
m_tone(NOTE["e4"], B6["t0"] + 0.95, 0.75, 0.060, 0.035, 0.20, 0.20, 0.42, 1.0)

# ------------------------------------------------------------------ scene 7 : melody + bass (A / B)
MEL = ["e4", "g4", "a4", "g4", "e4", "d4"]
A7, B7, C7 = L["s07-1"], L["s07-2"], L["s07-3"]
# single voice statement
for i, nm in enumerate(MEL):
    m_pluck(NOTE[nm], A7["t0"] + 0.35 + i * 0.42, 0.9, 0.080)
# A : melody + bass C-G-C
for i, nm in enumerate(MEL):
    m_pluck(NOTE[nm], B7["t0"] + 0.35 + i * 0.36, 0.9, 0.078, 4.2, 0.58)
for i, nm in enumerate(["c3", "g2", "c3"]):
    m_tone(NOTE[nm], B7["t0"] + 0.30 + i * 0.34, 0.9, 0.085, 0.03, 0.2, 0.4, 0.42, 1.0)
for i, nm in enumerate(["g3", "e4"]):
    m_tone(NOTE[nm], B7["t0"] + 0.42 + i * 0.34, 0.8, 0.040, 0.04, 0.2, 0.2, 0.62, 1.2)
# B : same melody + bass A-E-A
for i, nm in enumerate(MEL):
    m_pluck(NOTE[nm], C7["t0"] + 0.35 + i * 0.36, 0.9, 0.078, 4.2, 0.58)
for i, nm in enumerate(["a2", "e3", "a2"]):
    m_tone(NOTE[nm], C7["t0"] + 0.25 + i * 0.34, 0.9, 0.085, 0.03, 0.2, 0.4, 0.42, 1.0)
for i, nm in enumerate(["e4", "c5"]):
    m_tone(NOTE[nm], C7["t0"] + 0.37 + i * 0.34, 0.8, 0.040, 0.04, 0.2, 0.2, 0.62, 1.2)

# ------------------------------------------------------------------ scene 8 : three colour phrases
A8, B8, C8, D8, E8 = L["s08-1"], L["s08-2"], L["s08-3"], L["s08-4"], L["s08-5"]
# major : bright rising (c1 e1 g1 c2)
for i, nm in enumerate(["c4", "e4", "g4", "c5"]):
    m_bell(NOTE[nm], B8["t0"] + 0.42 + i * 0.40, 0.070, 2.0, 2.2, 0.44 + 0.04 * i)
# minor : soft falling (a1 g1 e1 d1 -> a)
for i, nm in enumerate(["a4", "g4", "e4", "d4"]):
    m_tone(NOTE[nm], B8["t0"] + 2.30 + i * 0.40, 0.62, 0.062, 0.05, 0.22, 0.18, 0.58 - 0.03 * i, 1.4)
# pentatonic : d1 e1 g1 a1 c2
for i, nm in enumerate(["d4", "e4", "g4", "a4", "c5"]):
    m_pluck(NOTE[nm], C8["t0"] + 0.42 + i * 0.38, 1.0, 0.076, 3.6, 0.46 + 0.03 * i)

# ------------------------------------------------------------------ scene 9 : closing arpeggio
A9 = L["s09-1"]
for i, nm in enumerate(["c4", "e4", "g4", "c5"]):
    m_bell(NOTE[nm], A9["t0"] + 0.30 + i * 0.24, 0.070, 1.9, 4.0, 0.42 + 0.05 * i)
m_tone(NOTE["c3"], A9["t0"] + 0.28, 3.0, 0.070, 0.4, 1.4, 0.3, 0.5, 0.6)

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
for t0 in range(0, 180, 15):
    seg = out[t0 * SR:(t0 + 15) * SR]
    print(f"  {t0:3d}-{t0 + 15:3d}s rms {np.sqrt((seg ** 2).mean()):.4f} peak {np.abs(seg).max():.3f}")
pcm = np.clip(out * 32767.0, -32768, 32767).astype(np.int16)
path = CFG["mix"]
os.makedirs(os.path.dirname(path), exist_ok=True)
with wave.open(path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("wrote", path, os.path.getsize(path) // 1024, "KB")
