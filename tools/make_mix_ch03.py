"""Chapter 03 mix (ch03a / ch03b): narration + dusk-coast BGM + sea surf bed + synced notation demos.

usage: python tools/make_mix_ch03.py --chapter ch03a|ch03b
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


rng = np.random.default_rng(20261230)
tt = np.arange(N) / SR

# ------------------------------------------------------------------ narration
mix = np.zeros(N + SR * 6, dtype=np.float64)
for l in TL["lines"]:
    a = decode(os.path.join(CFG["audio_dir"], l["id"] + ".mp3"))
    s = tsec(l["t0"])
    e = min(N, s + len(a))
    mix[s:e] += a[:e - s]

# ------------------------------------------------------------------ BGM (BPM 72, F major, mellow)
BPM = 72.0
BEAT = 60.0 / BPM
BAR = BEAT * 4
CHORDS = [
    [174.61, 220.00, 261.63, 329.63],   # Fmaj7 (F3 A3 C4 E4)
    [146.83, 174.61, 220.00, 261.63],   # Dm7
    [116.54, 146.83, 174.61, 220.00],   # Bbmaj7
    [130.81, 164.81, 196.00, 220.00],   # C6
]
CHORD_BARS = 2
n_bars = int(np.ceil(DUR / BAR)) + 2

bgm = np.zeros((N, 2), dtype=np.float64)

# --- pad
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
    env = np.clip(t / 1.6, 0, 1) * np.clip((seg_len + 1.5 - t) / 1.7, 0, 1)
    env = env ** 1.35
    for i, f in enumerate(ch):
        g = 0.052 if i < 3 else 0.034
        w = np.zeros(n)
        for det in (-0.0016, 0.0016):
            ph = rng.uniform(0, 6.283)
            w += np.sin(2 * np.pi * f * (1 + det) * t + ph)
            w += 0.15 * np.sin(2 * np.pi * 2 * f * (1 + det) * t + ph * 1.3)
            w += 0.045 * np.sin(2 * np.pi * 3 * f * (1 + det) * t + ph * 0.7)
        lfo = 0.82 + 0.18 * np.sin(2 * np.pi * (0.04 + 0.012 * i) * t + i * 1.3)
        bgm[s:e, 0] += w * env * lfo * g
        bgm[s:e, 1] += np.roll(w, 17) * env * lfo * g


def pluck(f, t, amp, decay=4.4):
    env = np.clip(t / 0.006, 0, 1) * np.exp(-t * decay)
    return (np.sin(2 * np.pi * f * t)
            + 0.30 * np.sin(2 * np.pi * 2.0 * f * t) * np.exp(-t * 2.2)
            + 0.08 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-t * 5.5)) * env * amp


# --- gentle arpeggio
step = BEAT / 2
for k in range(int(DUR / step)):
    ts = k * step
    ch = CHORDS[(int(ts / BAR) // CHORD_BARS) % len(CHORDS)]
    pat = [0, 2, 1, 3, 2, 1, 3, 2]
    note = ch[pat[k % 8]] * 2
    n = tsec(1.0)
    s = tsec(ts)
    if s >= N:
        break
    e = min(N, s + n)
    t = np.arange(e - s) / SR
    w = pluck(note, t, 0.040 * (0.7 + 0.3 * np.sin(2 * np.pi * 0.028 * ts + k)))
    pan = 0.36 if k % 2 == 0 else 0.64
    bgm[s:e, 0] += w * (1 - pan) * 1.9
    bgm[s:e, 1] += w * pan * 1.9

# --- bass pulse on beats 1 & 3
for b in range(n_bars):
    ch = CHORDS[(b // CHORD_BARS) % len(CHORDS)]
    root = ch[0] * 0.5
    for off in (0.0, BEAT * 2):
        s = tsec(b * BAR + off)
        if s >= N:
            break
        n = tsec(1.4)
        e = min(N, s + n)
        t = np.arange(e - s) / SR
        env = np.clip(t / 0.025, 0, 1) * np.exp(-t * 2.0)
        w = (np.sin(2 * np.pi * root * t) + 0.22 * np.sin(2 * np.pi * 2 * root * t)) * env * 0.070
        bgm[s:e, 0] += w
        bgm[s:e, 1] += w * 0.92

# --- sea surf bed: low-rate filtered noise, swells, stereo decorrelated
NR = 6000
nr = int(DUR * NR) + NR
surf = rng.normal(0, 1, nr)
kern = np.hanning(49)
kern /= kern.sum()
surf = np.convolve(surf, kern, mode="same")
surf = np.convolve(surf, np.hanning(19) / np.hanning(19).sum(), mode="same")
surf = surf / (np.abs(surf).max() + 1e-9)
tsr = np.arange(nr) / NR
swell = 0.30 + 0.22 * np.sin(2 * np.pi * tsr / 8.5 + 0.4) + 0.14 * np.sin(2 * np.pi * tsr / 5.3 + 1.9)
surfL = np.interp(tt, tsr, surf * np.clip(swell, 0, 1))
surf2 = rng.normal(0, 1, nr)
surf2 = np.convolve(surf2, kern, mode="same")
surf2 = np.convolve(surf2, np.hanning(19) / np.hanning(19).sum(), mode="same")
surf2 = surf2 / (np.abs(surf2).max() + 1e-9)
swell2 = 0.30 + 0.22 * np.sin(2 * np.pi * tsr / 8.5 + 2.2) + 0.14 * np.sin(2 * np.pi * tsr / 5.3 + 0.6)
surfR = np.interp(tt, tsr, surf2 * np.clip(swell2, 0, 1))
bgm[:, 0] += surfL * 0.048
bgm[:, 1] += surfR * 0.048

# ------------------------------------------------------------------ section dynamics + ducking
def env_pts(pts):
    xs = np.array([p[0] for p in pts])
    ys = np.array([p[1] for p in pts])
    return np.interp(tt, xs, ys)


sec = env_pts([(0, 0.55), (8, 0.72), (48, 0.78), (88, 0.88), (140, 0.78), (172, 0.92), (179, 0.9), (180, 0.2)])
duck = np.ones(N)
DUCKS = []
if CHAPTER == "ch03a":
    # rests demo: dip music to underline "休止符"
    DUCKS = [(L["s04f"]["t0"] + 0.1, L["s04f"]["t1"] - 0.1, 0.35)]
else:
    # long rest demo
    DUCKS = [(L["s04d"]["t0"] + 1.0, L["s04d"]["t1"] - 0.4, 0.12)]
for a, b, lvl in DUCKS:
    duck *= lvl + (1 - lvl) * (1 - np.clip((tt - a) / 0.35, 0, 1) * np.clip((b - tt) / 0.45, 0, 1))
bgm *= (sec * duck)[:, None] * 0.74


# ------------------------------------------------------------------ instrument helpers (write into stereo bgm bus)
def m_pluck(f, t0, dur=1.1, gain=0.09, decay=4.2, pan=0.5):
    s = tsec(t0)
    if s < 0 or s >= N:
        return
    n = min(tsec(dur), N - s)
    t = np.arange(n) / SR
    w = pluck(f, t, gain, decay)
    bgm[s:s + n, 0] += w * (1 - pan) * 1.6
    bgm[s:s + n, 1] += w * pan * 1.6


def m_bell(f, t0, gain=0.075, decay=2.6, dur=2.6, pan=0.5):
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


def m_sweep(f1, f2, t0, dur=0.9, gain=0.08, pan=0.5):
    s = tsec(t0)
    if s < 0 or s >= N:
        return
    n = min(tsec(dur), N - s)
    t = np.arange(n) / SR
    u = t / dur
    f = f1 * (f2 / f1) ** u
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = np.clip(t / 0.04, 0, 1) * np.clip((dur - t) / 0.15, 0, 1)
    w = (np.sin(ph) + 0.18 * np.sin(2 * ph)) * env * gain
    bgm[s:s + n, 0] += w * (1 - pan) * 1.5
    bgm[s:s + n, 1] += w * pan * 1.5


NOTE = {
    "c3": 130.81, "d3": 146.83, "e3": 164.81, "f3": 174.61, "g3": 196.00, "a3": 220.00, "b3": 246.94,
    "c4": 261.63, "cs4": 277.18, "d4": 293.66, "ds4": 311.13, "e4": 329.63, "f4": 349.23, "fs4": 369.99,
    "g4": 392.00, "gs4": 415.30, "a4": 440.00, "as4": 466.16, "b4": 493.88,
    "c5": 523.25, "cs5": 554.37, "d5": 587.33, "ds5": 622.25, "e5": 659.25, "f5": 698.46, "fs5": 739.99,
    "g5": 783.99, "gs5": 830.61, "a5": 880.00, "as5": 932.33, "b5": 987.77, "c6": 1046.50,
    "b2": 123.47,
}

if CHAPTER == "ch03a":
    # 02d: seven duration steps light up one by one (ascending F-major-ish plucks)
    D, E = L["s02d"], L["s02e"]
    t0 = D["t0"] + 1.0
    stp = max(0.3, min(0.62, (E["t0"] - t0) / 7.2))
    for i, f in enumerate([NOTE["g4"], NOTE["a4"], NOTE["b4"], NOTE["c5"], NOTE["d5"], NOTE["e5"], NOTE["f5"]]):
        m_pluck(f, t0 + i * stp + 0.04, 0.9, 0.085 if i < 4 else 0.07)
    # 02f: whole = 2 halves (C4 bell then two E4 halves)
    F = L["s02f"]
    mid = F["t0"] + (F["t1"] - F["t0"]) * 0.55
    m_bell(NOTE["c4"], F["t0"] + 0.35, 0.07, 1.6, 3.4)
    m_pluck(NOTE["e4"], F["t0"] + 0.95, 1.4, 0.075)
    m_pluck(NOTE["e4"], F["t0"] + 1.6, 1.4, 0.07)
    m_bell(NOTE["g4"], mid, 0.06, 2.2, 2.2)
    m_tone(NOTE["g4"], mid + 0.62, 0.36, 0.05, 0.02, 0.1, 0.25)
    # 03b: nine staff positions rise (e4..f5)
    B3, C3 = L["s03b"], L["s03c"]
    t0 = B3["t0"] + 0.3
    stp = max(0.28, min(0.6, (C3["t0"] - t0 - 0.3) / 9))
    for i, nm in enumerate(["e4", "f4", "g4", "a4", "b4", "c5", "d5", "e5", "f5"]):
        m_pluck(NOTE[nm], t0 + i * stp + 0.05, 0.8, 0.07)
    # 03c: ledger notes (c4, a3, a5) as they appear
    Cc = L["s03c"]
    for i, nm in enumerate(["c4", "a3", "a5"]):
        m_pluck(NOTE[nm], Cc["t0"] + 0.45 + i * 0.85, 1.0, 0.075)
    # 04b: hollow / solid + flags (short plucks as they reveal)
    B4 = L["s04b"]
    tb = B4["t0"] + 0.35
    sb = max(0.28, min(0.62, (B4["t1"] - tb - 0.5) / 6))
    for i, nm in enumerate(["b4", "a4", "g4", "f4", "e4", "d4"]):
        m_pluck(NOTE[nm], tb + i * sb + 0.05, 1.0, 0.07)
    # 04g two voices: upper arpeggio and lower drone
    G4 = L["s04g"]
    for i, nm in enumerate(["d5", "e5", "f5", "g5"]):
        m_pluck(NOTE[nm], G4["t0"] + 0.4 + i * 0.34, 1.0, 0.06, 4.2, 0.62)
    for i, nm in enumerate(["f3"]):
        m_tone(NOTE[nm], G4["t0"] + 0.35, 2.2, 0.045, 0.08, 0.4, 0.25, 0.35, 1.2)
    # 05e: same staff line, four clefs -> four pitches g4 / B2 / A3 / F3
    E5 = L["s05e"]
    start5 = E5["t0"] + 0.35
    segl = (E5["t1"] - 0.25 - start5) / 4.0
    for i, nm in enumerate(["g4", "b2", "a3", "f3"]):
        m_pluck(NOTE[nm], start5 + i * segl + 0.04, 1.5, 0.085)
    # 06 closing chime
    A6 = L["s06a"]
    m_bell(NOTE["f4"], A6["t0"] + 0.1, 0.07, 2.0, 3.2)
    m_bell(NOTE["a4"], A6["t0"] + 0.24, 0.055, 2.2, 3.0)
    m_bell(NOTE["c5"], A6["t0"] + 0.38, 0.05, 2.4, 2.8)
else:
    # 02b single dot: short note then dotted-quarter length
    B2, C2, D2, F2 = L["s02b"], L["s02c"], L["s02d"], L["s02f"]
    m_pluck(NOTE["g4"], B2["t0"] + 0.45, 0.7, 0.085)
    m_pluck(NOTE["g4"], B2["t0"] + 1.35, 0.833 * 1.5 + 0.3, 0.085, 2.2)
    # 02c double dot: dotted-quarter + dotted-eighth feel (1.75 beats)
    m_pluck(NOTE["a4"], C2["t0"] + 0.75, 0.833 * 1.75 + 0.2, 0.085, 2.0)
    m_bell(NOTE["a4"], C2["t0"] + 1.55, 0.045, 3.0, 1.8)
    # 02d tie: one continuous tone of 2 beats
    m_tone(NOTE["b4"], D2["t0"] + 0.8, BEAT * 2.0, 0.075, 0.03, 0.22, 0.22, 0.5, 1.6)
    # 02f fermata: held tone with slow release
    m_tone(NOTE["c5"], F2["t0"] + 0.8, 3.0, 0.07, 0.04, 0.5, 0.2, 0.5, 1.0)
    # 03b-d ruler steps
    B3, C3, D3 = L["s03b"], L["s03c"], L["s03d"]
    m_pluck(NOTE["d5"], B3["t0"] + 0.3, 0.8, 0.07)
    m_pluck(NOTE["ds5"], B3["t0"] + 1.05, 0.9, 0.08)
    m_pluck(NOTE["cs5"], B3["t0"] + (B3["t1"] - B3["t0"]) * 0.66, 0.9, 0.08)
    m_pluck(NOTE["e5"], C3["t0"] + 0.95, 0.9, 0.08)
    m_pluck(NOTE["c5"], C3["t0"] + (C3["t1"] - C3["t0"]) * 0.62, 0.9, 0.08)
    m_pluck(NOTE["ds5"], D3["t0"] + 0.3, 0.8, 0.075)
    m_pluck(NOTE["d5"], D3["t0"] + (D3["t1"] - D3["t0"]) * 0.58, 0.95, 0.085)
    # 03e key signature notes f2 / c2 / g2 (raised) then f2 after barline
    E3 = L["s03e"]
    for i, nm in enumerate(["fs5", "cs5", "gs5"]):
        m_pluck(NOTE[nm], E3["t0"] + 1.6 + i * 0.34, 1.0, 0.07)
    m_pluck(NOTE["fs5"], E3["t0"] + 2.95, 1.0, 0.075)
    # 03f accidental: g4 -> g#4 -> g#4 -> g4
    F3 = L["s03f"]
    tn = F3["t0"] + 0.3
    m_pluck(NOTE["g4"], tn + 0.1, 0.9, 0.08)
    m_pluck(NOTE["gs4"], tn + 0.65, 0.9, 0.085)
    m_pluck(NOTE["gs4"], tn + 1.1, 0.9, 0.08)
    m_pluck(NOTE["g4"], tn + 2.5, 0.9, 0.085)
    # 04b 8va: g4 a4 b4 then an octave higher
    B4 = L["s04b"]
    midB = B4["t0"] + (B4["t1"] - B4["t0"]) * 0.52
    for i, nm in enumerate(["g4", "a4", "b4"]):
        m_pluck(NOTE[nm], B4["t0"] + 0.5 + i * 0.33, 0.8, 0.07)
    for i, nm in enumerate(["g5", "a5", "b5"]):
        m_pluck(NOTE[nm], midB + 0.15 + i * 0.33, 0.8, 0.06)
    # 04c repeat octave: single g4 then g5 then g3
    C4 = L["s04c"]
    midC = C4["t0"] + (C4["t1"] - C4["t0"]) * 0.52
    m_pluck(NOTE["g4"], C4["t0"] + 0.6, 1.0, 0.08)
    m_pluck(NOTE["g5"], C4["t0"] + 1.05, 1.0, 0.05)
    m_pluck(NOTE["g3"], midC + 0.2, 1.2, 0.08)
    # 04e tremolo: repeated notes at 8th / 16th / 32nd spacing
    E4 = L["s04e"]
    for j, (dt, cnt) in enumerate(((0.417, 4), (0.208, 7), (0.104, 11))):
        t_start = E4["t0"] + 0.8 + j * 1.05
        for i in range(cnt):
            m_pluck(NOTE["a4"], t_start + i * dt, 0.35, 0.06 * (1.0 - 0.15 * j), 7.5)
    # 04f repeats: motif twice (pattern), then two bars twice, then section
    F4 = L["s04f"]
    p1 = F4["t0"] + 0.25
    for rep in range(2):
        for i, nm in enumerate(["g4", "a4", "b4"]):
            m_pluck(NOTE[nm], p1 + rep * 0.95 + i * 0.24, 0.6, 0.06)
    p2 = F4["t0"] + 2.85
    for rep in range(2):
        for i, nm in enumerate(["g4", "b4", "a4", "g4"]):
            m_pluck(NOTE[nm], p2 + rep * 1.1 + i * 0.22, 0.6, 0.055)
    p3 = F4["t0"] + 5.6
    for rep in range(2):
        for i, nm in enumerate(["a4", "b4", "c5", "b4"]):
            m_pluck(NOTE[nm], p3 + rep * 1.15 + i * 0.22, 0.6, 0.055)
    # 05b slur vs staccato
    B5 = L["s05b"]
    midB5 = B5["t0"] + (B5["t1"] - B5["t0"]) * 0.52
    m_tone(NOTE["g4"], B5["t0"] + 0.5, 0.40, 0.07, 0.03, 0.12, 0.2, 0.45)
    m_tone(NOTE["b4"], B5["t0"] + 0.92, 0.42, 0.07, 0.03, 0.14, 0.2, 0.55)
    m_tone(NOTE["g4"], midB5 + 0.1, 0.10, 0.075, 0.015, 0.08, 0.2, 0.45, 6.0)
    m_tone(NOTE["g4"], midB5 + 0.34, 0.10, 0.075, 0.015, 0.08, 0.2, 0.45, 6.0)
    # 05c staccato three kinds
    C5 = L["s05c"]
    m_tone(NOTE["a4"], C5["t0"] + 0.55, 0.12, 0.08, 0.012, 0.07, 0.15, 0.45, 7.0)
    m_tone(NOTE["a4"], C5["t0"] + 1.35, 0.06, 0.08, 0.01, 0.05, 0.15, 0.45, 9.0)
    m_tone(NOTE["a4"], C5["t0"] + 2.15, 0.16, 0.07, 0.02, 0.1, 0.15, 0.45, 5.0)
    m_tone(NOTE["b4"], C5["t0"] + 2.40, 0.16, 0.07, 0.02, 0.1, 0.15, 0.55, 5.0)
    # 05d tenuto vs tenuto + dot
    D5 = L["s05d"]
    m_tone(NOTE["a4"], D5["t0"] + 0.55, 0.78, 0.075, 0.03, 0.12, 0.2, 0.45, 2.0)
    m_tone(NOTE["a4"], D5["t0"] + 2.0, 0.55, 0.07, 0.02, 0.12, 0.2, 0.45, 2.4)
    m_tone(NOTE["a4"], D5["t0"] + 2.72, 0.34, 0.055, 0.02, 0.1, 0.2, 0.55, 3.0)
    # 05e arpeggio (rising roll) + glissando sweep
    E5 = L["s05e"]
    for i, nm in enumerate(["c4", "e4", "g4", "c5"]):
        m_pluck(NOTE[nm], E5["t0"] + 0.55 + i * 0.085, 1.4, 0.075)
    m_sweep(NOTE["g4"], NOTE["g5"], E5["t0"] + (E5["t1"] - E5["t0"]) * 0.5 + 0.1, 0.95, 0.075)
    # 06 closing chime
    A6 = L["s06a"]
    m_bell(NOTE["f4"], A6["t0"] + 0.1, 0.07, 2.0, 3.2)
    m_bell(NOTE["c5"], A6["t0"] + 0.26, 0.055, 2.2, 3.0)
    m_bell(NOTE["a4"], A6["t0"] + 0.42, 0.05, 2.4, 2.8)

# ------------------------------------------------------------------ master
out = np.zeros((N, 2), dtype=np.float64)
out += bgm
out[:, 0] += mix[:N]
out[:, 1] += mix[:N]

fi = np.clip(tt / 0.8, 0, 1)
fo = np.clip((DUR - tt) / 1.2, 0, 1)
out *= np.minimum(fi, fo)[:, None]
peak = np.abs(out).max()
if peak > 0.94:
    out *= 0.94 / peak
rms = np.sqrt((out ** 2).mean())
print(f"[{CHAPTER}] peak {np.abs(out).max():.3f} rms {rms:.4f}")
for t0 in range(0, 180, 15):
    seg = out[t0 * SR:(t0 + 15) * SR]
    print(f"  {t0:3d}-{t0 + 15:3d}s rms {np.sqrt((seg ** 2).mean()):.4f} peak {np.abs(seg).max():.3f}")
# check narration intelligibility windows vs bgm (ratio)
pcm = np.clip(out * 32767.0, -32768, 32767).astype(np.int16)
path = CFG["mix"]
os.makedirs(os.path.dirname(path), exist_ok=True)
with wave.open(path, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("wrote", path, os.path.getsize(path) // 1024, "KB")
