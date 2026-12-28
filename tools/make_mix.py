"""Mix narration + code-generated BGM/pings into build/mix.wav (48k stereo 16-bit).

BGM is synthesised from scratch (additive sines, envelopes, filtered noise) - no samples.
"""
import json
import os
import subprocess
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FFMPEG = os.path.join(ROOT, "tools", "ffmpeg.exe")
SR = 48000
DUR = 180.0
N = int(SR * DUR)

TL = json.load(open(os.path.join(ROOT, "site", "data", "timeline.json"), encoding="utf-8"))
L = {l["id"]: l for l in TL["lines"]}


def decode(path):
    raw = subprocess.run(
        [FFMPEG, "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def tsec(t):
    return int(round(t * SR))


mix = np.zeros((N, 2), dtype=np.float64)

# ------------------------------------------------------------------ narration
for l in TL["lines"]:
    a = decode(os.path.join(ROOT, "assets", "audio", "narration", l["id"] + ".mp3"))
    s = tsec(l["t0"])
    e = min(N, s + len(a))
    mix[s:e, 0] += a[:e - s] * 1.0
    mix[s:e, 1] += a[:e - s] * 1.0

# ------------------------------------------------------------------ BGM
rng = np.random.default_rng(20261228)
tt = np.arange(N) / SR
bgm = np.zeros((N, 2), dtype=np.float64)

BPM = 72.0
BEAT = 60.0 / BPM
BAR = BEAT * 4

CHORDS = [
    [130.81, 164.81, 196.00, 246.94, 329.63],   # Cmaj7 add9-ish
    [110.00, 164.81, 196.00, 246.94, 329.63],   # Am9 (no 3rd jump)
    [87.31, 130.81, 164.81, 220.00, 329.63],    # Fmaj7
    [98.00, 146.83, 196.00, 246.94, 329.63],    # G6/9
]
CHORD_BARS = 4
section_bars = CHORD_BARS * 4
n_bars = int(np.ceil(DUR / BAR)) + 1

# pad chords
for b in range(n_bars):
    bar_t = b * BAR
    ch = CHORDS[(b // CHORD_BARS) % len(CHORDS)]
    seg_len = BAR * CHORD_BARS
    seg_start = (b // CHORD_BARS) * seg_len
    if b % CHORD_BARS != 0:
        continue
    s0 = tsec(seg_start - 0.3)
    s = max(0, s0)
    e = min(N, tsec(seg_start + seg_len + 2.2))
    n = e - s
    if n <= 0:
        continue
    t = (np.arange(n) + (s - s0)) / SR
    env = np.clip(t / 1.6, 0, 1) * np.clip((seg_len + 2.0 - t) / 2.0, 0, 1)
    env = env ** 1.4
    for i, f in enumerate(ch):
        g = 0.055 if i < 4 else 0.022
        for det in (-0.0016, 0.0016):
            ph = rng.uniform(0, 6.28)
            w = np.sin(2 * np.pi * f * (1 + det) * t + ph)
            w += 0.22 * np.sin(2 * np.pi * 2 * f * (1 + det) * t + ph * 1.7)
            w += 0.07 * np.sin(2 * np.pi * 3 * f * (1 + det) * t + ph * 0.4)
            lfo = 0.78 + 0.22 * np.sin(2 * np.pi * (0.05 + 0.017 * i) * t + i)
            bgm[s:e, 0] += w * env * lfo * g * 0.9
            bgm[s:e, 1] += w * env * lfo * g * 0.9

# drone
dr = 0.5 + 0.5 * np.sin(2 * np.pi * 0.06 * tt)
bgm[:, 0] += np.sin(2 * np.pi * 65.41 * tt) * dr * 0.035
bgm[:, 1] += np.sin(2 * np.pi * 65.41 * tt + 1.0) * dr * 0.035
bgm[:, 0] += np.sin(2 * np.pi * 98.0 * tt) * 0.014
bgm[:, 1] += np.sin(2 * np.pi * 98.0 * tt + 0.7) * 0.014

# soft bar pulse
for b in range(n_bars):
    tb = b * BAR
    s = tsec(tb)
    n = tsec(0.9)
    if s >= N:
        break
    e = min(N, s + n)
    t = np.arange(e - s) / SR
    kick = np.sin(2 * np.pi * (52 - 12 * t) * t) * np.exp(-t * 7.5) * 0.055
    bgm[s:e, 0] += kick
    bgm[s:e, 1] += kick

# arpeggio on 8th notes, only in bars after 4
step = BEAT / 2
steps = int(DUR / step)
for k in range(int(4 * 4 * 2), steps):
    ts = k * step
    b = int(ts / BAR)
    ch = CHORDS[(b // CHORD_BARS) % len(CHORDS)]
    note = ch[(k * 3 + b) % len(ch)] * (2 if (k % 4) < 2 else 4)
    if note > 2400:
        note /= 2
    n = tsec(0.75)
    s = tsec(ts)
    if s >= N:
        break
    e = min(N, s + n)
    t = np.arange(e - s) / SR
    env = np.clip(t / 0.006, 0, 1) * np.exp(-t * 5.2)
    w = np.sin(2 * np.pi * note * t) + 0.3 * np.sin(2 * np.pi * note * 2 * t) + 0.12 * np.sin(2 * np.pi * note * 3 * t)
    pan = 0.35 if k % 2 == 0 else 0.65
    g = 0.028 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.035 * ts))
    bgm[s:e, 0] += w * env * g * (1 - pan)
    bgm[s:e, 1] += w * env * g * pan

# section dynamic: duck a little during seg 02 (narration dense) and lift in 04/05
def sec_env(t):
    pts = [(0, 0.0), (1.2, 0.75), (10, 0.7), (52, 0.62), (87, 0.78), (132, 0.82), (167, 0.78), (179.2, 0.7), (180, 0.0)]
    xs = np.array([p[0] for p in pts])
    ys = np.array([p[1] for p in pts])
    return np.interp(t, xs, ys)


bgm *= sec_env(tt)[:, None] * 0.72


# ------------------------------------------------------------------ pings (real C-major scale frequencies)
def bell(freq, t0, gain=0.13, decay=3.0, dur=2.4):
    s = tsec(t0)
    n = min(tsec(dur), N - s)
    if n <= 0:
        return
    t = np.arange(n) / SR
    env = np.clip(t / 0.008, 0, 1) * np.exp(-t * decay)
    w = np.zeros(n)
    for mult, amp in ((1.0, 1.0), (2.0, 0.32), (2.76, 0.18), (5.4, 0.07)):
        w += amp * np.sin(2 * np.pi * freq * mult * t) * np.exp(-t * decay * (0.6 + 0.35 * mult))
    w *= env * gain
    mix[s:s + n, 0] += w * 0.85
    mix[s:s + n, 1] += w * 1.0


SCALE = [261.63, 293.66, 329.63, 349.23, 392.00, 440.00, 493.88]
D = L["s03d"]
dur_d = D["t1"] - D["t0"]
for i in range(7):
    st = D["t0"] + 0.25 + i * min(0.55, (dur_d * 0.33) / 7.0)
    bell(SCALE[i], st, gain=0.11, decay=3.2, dur=2.0)
E = L["s04e"]
mid = E["t0"] + (E["t1"] - E["t0"]) * 0.44
bell(261.63, E["t0"] + 0.22, gain=0.15, decay=2.6, dur=2.6)
bell(440.00, mid + 0.05, gain=0.15, decay=2.6, dur=2.6)

# ------------------------------------------------------------------ mix + master
out = mix + bgm
# gentle fade in/out
fi = np.clip(tt / 0.35, 0, 1)
fo = np.clip((DUR - tt) / 0.9, 0, 1)
out *= np.minimum(fi, fo)[:, None]
peak = np.abs(out).max()
if peak > 0.97:
    out *= 0.97 / peak
print("peak", round(float(np.abs(out).max()), 3), "rms", round(float(np.sqrt((out ** 2).mean())), 4))

pcm = np.clip(out * 32767.0, -32768, 32767).astype(np.int16)
path = os.path.join(ROOT, "build", "mix.wav")
os.makedirs(os.path.dirname(path), exist_ok=True)
with wave.open(path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("wrote", path, os.path.getsize(path) // 1024, "KB")
