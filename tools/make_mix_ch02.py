"""Chapter 02 mix: narration + warm code-synthesised BGM + bells + two clean A/B tests.

Output: build/ch02/mix.wav (48k stereo 16-bit, 180 s)
No samples: everything is additive / decaying sines and envelopes.
"""
import json
import os
import subprocess
import sys
import wave

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chcfg import get  # noqa: E402

CFG = get("ch02")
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


mix = np.zeros(N + SR * 6, dtype=np.float64)  # mono-ish bus (narration + fx)

# ------------------------------------------------------------------ narration
for l in TL["lines"]:
    a = decode(os.path.join(CFG["audio_dir"], l["id"] + ".mp3"))
    s = tsec(l["t0"])
    e = min(N, s + len(a))
    mix[s:e] += a[:e - s]

# ------------------------------------------------------------------ BGM
rng = np.random.default_rng(20261229)
tt = np.arange(N) / SR
bgm = np.zeros((N, 2), dtype=np.float64)

BPM = 82.0
BEAT = 60.0 / BPM
BAR = BEAT * 4
CHORDS = [
    [130.81, 164.81, 196.00, 246.94, 329.63],   # Cmaj7 (C3 E3 G3 B3 E4)
    [110.00, 164.81, 196.00, 261.63, 329.63],   # Am7  (A2 E3 G3 C4 E4)
    [87.31, 130.81, 164.81, 220.00, 261.63],    # Fmaj7
    [98.00, 146.83, 196.00, 246.94, 293.66],    # G6
]
CHORD_BARS = 2
n_bars = int(np.ceil(DUR / BAR)) + 2

# --- warm pad
for b in range(0, n_bars, CHORD_BARS):
    seg_start = b * BAR
    seg_len = BAR * CHORD_BARS
    ch = CHORDS[(b // CHORD_BARS) % len(CHORDS)]
    s = max(0, tsec(seg_start - 0.25))
    e = min(N, tsec(seg_start + seg_len + 1.6))
    n = e - s
    if n <= 0:
        continue
    t = (np.arange(n) + (s - tsec(seg_start - 0.25))) / SR
    env = np.clip(t / 1.5, 0, 1) * np.clip((seg_len + 1.5 - t) / 1.6, 0, 1)
    env = env ** 1.35
    for i, f in enumerate(ch):
        g = 0.050 if i < 4 else 0.020
        w = np.zeros(n)
        for det in (-0.0018, 0.0018):
            ph = rng.uniform(0, 6.283)
            w += np.sin(2 * np.pi * f * (1 + det) * t + ph)
            w += 0.16 * np.sin(2 * np.pi * 2 * f * (1 + det) * t + ph * 1.3)
            w += 0.05 * np.sin(2 * np.pi * 3 * f * (1 + det) * t + ph * 0.7)
        lfo = 0.80 + 0.20 * np.sin(2 * np.pi * (0.045 + 0.013 * i) * t + i * 1.3)
        bgm[s:e, 0] += w * env * lfo * g
        bgm[s:e, 1] += np.roll(w, 13) * env * lfo * g

# --- warm pluck arpeggio (wooden / marimba-like)
def pluck(t, f, amp, decay=4.6):
    env = np.clip(t / 0.006, 0, 1) * np.exp(-t * decay)
    w = (np.sin(2 * np.pi * f * t)
         + 0.32 * np.sin(2 * np.pi * 2.0 * f * t) * np.exp(-t * 2.4)
         + 0.10 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t * 5.0))
    return w * env * amp


step = BEAT / 2
steps = int(DUR / step)
for k in range(steps):
    ts = k * step
    b = int(ts / BAR)
    ch = CHORDS[(b // CHORD_BARS) % len(CHORDS)]
    # sparse pattern: 8th-note arp with rests
    pat = [0, 2, 1, 3, 2, 4, 3, 1]
    idx = pat[k % 8]
    note = ch[idx % len(ch)] * 2  # one octave up
    if note > 1400:
        note *= 0.5
    n = tsec(0.9)
    s = tsec(ts)
    if s >= N:
        break
    e = min(N, s + n)
    t = np.arange(e - s) / SR
    w = pluck(t, note, 0.050 * (0.72 + 0.28 * np.sin(2 * np.pi * 0.03 * ts + k)))
    pan = 0.36 if k % 2 == 0 else 0.64
    bgm[s:e, 0] += w * (1 - pan) * 2.0
    bgm[s:e, 1] += w * pan * 2.0

# --- soft bass pulse on beats 1 and 3
for b in range(n_bars):
    ch = CHORDS[(b // CHORD_BARS) % len(CHORDS)]
    root = ch[0] * 0.5
    if root < 45:
        root *= 2
    for off in (0.0, BEAT * 2):
        ts = b * BAR + off
        s = tsec(ts)
        if s >= N:
            break
        n = tsec(1.3)
        e = min(N, s + n)
        t = np.arange(e - s) / SR
        env = np.clip(t / 0.02, 0, 1) * np.exp(-t * 2.2)
        w = (np.sin(2 * np.pi * root * t) + 0.25 * np.sin(2 * np.pi * 2 * root * t)) * env * 0.085
        bgm[s:e, 0] += w
        bgm[s:e, 1] += w * 0.92

# --- airy noise bed (very soft), high-passed
noise = rng.normal(0, 1, N)
# cheap high-pass by differencing
hp = np.diff(noise, prepend=0.0)
air_env = 0.35 + 0.25 * np.sin(2 * np.pi * 0.05 * tt)
bgm[:, 0] += hp * air_env * 0.0016
bgm[:, 1] += np.roll(hp, 31) * air_env * 0.0016


# --- section dynamics + A/B dips
def env_pts(pts):
    xs = np.array([p[0] for p in pts])
    ys = np.array([p[1] for p in pts])
    return np.interp(tt, xs, ys)


sec = env_pts([(0, 0.0), (1.4, 0.55), (8, 0.72), (48, 0.78), (52, 0.86), (88, 0.92),
               (92, 0.95), (118, 0.82), (125, 0.78), (155, 0.82), (173, 0.95), (178.5, 0.9), (180, 0.0)])
# dips for the two clean A/B tests and the opening
dip = np.ones(N)
for a, b in ((83.35, 86.85), (113.05, 118.0)):
    ramp = 0.18
    dip *= 1.0 - np.clip((tt - a) / ramp, 0, 1) * np.clip((b - tt) / ramp, 0, 1)
dip *= np.clip((tt - 0.0) / 1.2, 0, 1)
bgm *= (sec * dip)[:, None] * 0.72


# ------------------------------------------------------------------ fx helpers
def bell(freq, t0, gain=0.10, decay=3.0, dur=2.4):
    s = tsec(t0)
    n = min(tsec(dur), N - s)
    if n <= 0:
        return
    t = np.arange(n) / SR
    env = np.clip(t / 0.008, 0, 1) * np.exp(-t * decay)
    w = np.zeros(n)
    for mult, amp in ((1.0, 1.0), (2.0, 0.30), (2.76, 0.16), (5.4, 0.06)):
        w += amp * np.sin(2 * np.pi * freq * mult * t) * np.exp(-t * decay * (0.6 + 0.35 * mult))
    w *= env * gain
    mix[s:s + n] += w


def marimba(freq, t0, gain=0.08, dur=1.2):
    s = tsec(t0)
    n = min(tsec(dur), N - s)
    if n <= 0:
        return
    t = np.arange(n) / SR
    env = np.clip(t / 0.005, 0, 1) * np.exp(-t * 6.5)
    w = (np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t * 3)
         + 0.12 * np.sin(2 * np.pi * 4 * freq * t) * np.exp(-t * 7)) * env * gain
    mix[s:s + n] += w


def tone_pair(f1, f2, t0, dur=1.15, gain=0.15):
    """Two simultaneous pure tones (interval A/B): 30 ms attack, 180 ms release."""
    for f, pan in ((f1, 0.38), (f2, 0.62)):
        s = tsec(t0)
        n = tsec(dur)
        if s + n > len(mix):
            continue
        t = np.arange(n) / SR
        env = np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / 0.18, 0, 1)
        w = (np.sin(2 * np.pi * f * t) + 0.16 * np.sin(2 * np.pi * 2 * f * t)
             + 0.05 * np.sin(2 * np.pi * 3 * f * t)) * env * gain
        sl = slice(s, s + n)
        mix[sl] += w * (1.0 - pan * 0.5)
        # stereo placement done on the stereo bus below


# The pair helper writes into the mono bus; route it to stereo later (centre).
# ------------------------------------------------------------------ event bells (visual sync)
E = L["s02e"]; durE = E["t1"] - E["t0"]
SCALE = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88]
for i in range(7):
    marimba(SCALE[i], E["t0"] + 0.15 + i * 0.36, 0.075)
# 02b sweep: gentle rising arpeggio
B = L["s02b"]
for i, f in enumerate([392.0, 440.0, 493.88, 587.33, 659.25, 783.99]):
    marimba(f, B["t0"] + 0.35 + i * (B["t1"] - B["t0"]) * 0.12, 0.035, 1.0)
# 03d: first six fifth pillars rising
D = L["s03d"]
for i, f in enumerate([261.63, 392.0, 293.66, 440.0, 329.63, 493.88]):
    marimba(f, D["t0"] + 0.2 + i * min(0.62, (D["t1"] - D["t0"]) * 0.085), 0.06)
# 03e: remaining pillars (higher, softer)
E3 = L["s03e"]
for i, f in enumerate([587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66]):
    marimba(f, E3["t0"] + 0.05 + i * 0.34, 0.04, 0.9)
# 04c: major triad as the three pillars light (C4 E4 G4, 4:5:6)
C4 = L["s04c"]
for f, g in ((261.63, 0.075), (329.63, 0.065), (392.0, 0.06)):
    bell(f, C4["t0"] + 0.25, g, 2.0, 3.0)
# 05: soft marimba tick at each of the four definitions
for lid, f in (("s05b", 329.63), ("s05c", 293.66), ("s05d", 277.18), ("s05e", 311.13)):
    marimba(f, L[lid]["t0"] + 0.15, 0.055, 1.1)
# 06b merge chime / 06c split low
bell(523.25, L["s06b"]["t0"] + 0.3, 0.075, 2.6, 2.4)
bell(349.23, L["s06c"]["t0"] + 0.25, 0.065, 3.0, 2.2)
# 07 final
bell(523.25, L["s07a"]["t0"] + 0.05, 0.08, 2.2, 3.2)
bell(392.0, L["s07a"]["t0"] + 0.12, 0.05, 2.4, 3.0)

# ------------------------------------------------------------------ A/B tones (pure, no bed)
# place on stereo bus directly so panning is controlled
for f1, f2, t0, dur, gain in (
    (261.63, 261.63 * 1.5, 83.60, 1.15, 0.16),        # Pythagorean fifth 702 ct
    (261.63, 261.63 * (2 ** (7 / 12)), 84.95, 1.15, 0.16),  # 12-TET fifth 700 ct
    (261.63, 261.63 * 1.25, 113.25, 1.2, 0.16),       # just major third 386 ct
    (261.63, 261.63 * (2 ** (4 / 12)), 114.66, 1.2, 0.16),  # 12-TET major third 400 ct
):
    s = tsec(t0)
    n = tsec(dur)
    t = np.arange(n) / SR
    env = np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / 0.2, 0, 1)
    for f, pan in ((f1, 0.34), (f2, 0.66)):
        w = (np.sin(2 * np.pi * f * t) + 0.14 * np.sin(2 * np.pi * 2 * f * t)
             + 0.04 * np.sin(2 * np.pi * 3 * f * t)) * env * gain
        bgm[s:s + n, 0] += w * (1 - pan * 0.55)
        bgm[s:s + n, 1] += w * (0.55 + pan * 0.45)

# ------------------------------------------------------------------ master (mix is mono -> both channels)
out = np.zeros((N, 2), dtype=np.float64)
out[:, 0] += bgm[:, 0]
out[:, 1] += bgm[:, 1]
out[:, 0] += mix[:N] * 1.0
out[:, 1] += mix[:N] * 1.0

fi = np.clip(tt / 0.4, 0, 1)
fo = np.clip((DUR - tt) / 1.0, 0, 1)
out *= np.minimum(fi, fo)[:, None]
peak = np.abs(out).max()
if peak > 0.96:
    out *= 0.96 / peak
rms = np.sqrt((out ** 2).mean())
print("peak", round(float(np.abs(out).max()), 3), "rms", round(float(rms), 4))
for t0 in range(0, 180, 15):
    seg = out[t0 * SR:(t0 + 15) * SR]
    print(f"{t0:3d}-{t0+15:3d}s  rms {np.sqrt((seg ** 2).mean()):.4f}  peak {np.abs(seg).max():.3f}")

pcm = np.clip(out * 32767.0, -32768, 32767).astype(np.int16)
path = CFG["mix"]
os.makedirs(os.path.dirname(path), exist_ok=True)
with wave.open(path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("wrote", path, os.path.getsize(path) // 1024, "KB")
