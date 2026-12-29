"""Lay out narration lines inside fixed 180 s segment windows.

usage: python tools/build_timeline.py [--chapter ch02]

Reads  site/.../voice.json  (id, seg, text, dur)
Writes site/.../timeline.json
"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chcfg import get, from_argv  # noqa: E402

ARGS = sys.argv[1:]
CHAPTER = from_argv(ARGS)
CFG = get(CHAPTER)

FPS = 30
TOTAL = 180.0
SEGMENTS = CFG["segments"]
LEAD_IN = CFG["lead_in"]
LEAD_OUT_MIN = 0.8


def main() -> None:
    voice = json.load(open(CFG["voice_out"], encoding="utf-8"))
    by_seg = {}
    for v in voice:
        by_seg.setdefault(v["seg"], []).append(v)

    lines = []
    warnings = []
    for sid, t0, t1 in SEGMENTS:
        items = by_seg.get(sid, [])
        window = t1 - t0
        lead_in = LEAD_IN.get(sid, 0.7)
        lead_out = LEAD_OUT_MIN
        gap = 0.45
        speech = sum(i["dur"] for i in items)
        gaps = gap * max(0, len(items) - 1)
        need = lead_in + speech + gaps + lead_out
        if need > window:
            # squeeze gaps first, then lead-in, then lead-out
            over = need - window
            if len(items) > 1:
                gap = max(0.18, gap - over / (len(items) - 1))
            gaps = gap * max(0, len(items) - 1)
            need = lead_in + speech + gaps + lead_out
        if need > window:
            lead_in = max(0.25, lead_in - (need - window))
            need = lead_in + speech + gaps + lead_out
        if need > window + 1e-6:
            warnings.append(f"seg {sid} overflow {need - window:.2f}s")

        cur = t0 + lead_in
        for i, it in enumerate(items):
            d = it["dur"]
            lines.append({
                "id": it["id"],
                "seg": sid,
                "t0": round(cur, 3),
                "t1": round(cur + d, 3),
                "text": it["text"],
            })
            cur += d + (gap if i < len(items) - 1 else 0.0)
        slack = t1 - (lines[-1]["t1"] if items else t0)
        print(f"seg {sid}: window {window:5.1f}s  speech {speech:5.1f}s  "
              f"gap {gap:.2f}  lead_in {lead_in:.2f}  tail slack {slack:5.1f}s")

    data = {
        "fps": FPS,
        "duration": TOTAL,
        "segments": [{"id": s, "t0": a, "t1": b} for s, a, b in SEGMENTS],
        "lines": lines,
    }
    with open(CFG["timeline_out"], "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    print("lines:", len(lines), "last end:", lines[-1]["t1"], f"[{CHAPTER}]")
    for w in warnings:
        print("WARN", w)
    if warnings:
        sys.exit(1)


if __name__ == "__main__":
    main()
