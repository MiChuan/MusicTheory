"""Generate narration mp3 per line with edge-tts, then measure durations.

Outputs:
  assets/audio/narration/<id>.mp3
  site/data/voice.json   [{id, seg, text, tts, dur}]
"""
import asyncio
import json
import os
import re
import subprocess
import sys

import edge_tts

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE_JSON = os.path.join(ROOT, "script", "voice.json")
OUT_DIR = os.path.join(ROOT, "assets", "audio", "narration")
SITE_DATA = os.path.join(ROOT, "site", "data")
FFMPEG = os.path.join(ROOT, "tools", "ffmpeg.exe")

FORCE = "--force" in sys.argv


def probe_duration(path: str) -> float:
    out = subprocess.run(
        [FFMPEG, "-hide_banner", "-i", path],
        capture_output=True, text=True, encoding="utf-8", errors="ignore",
    ).stderr
    m = re.search(r"Duration: (\d+):(\d+):(\d+\.\d+)", out)
    if not m:
        raise RuntimeError("cannot parse duration: " + path)
    h, mi, s = m.groups()
    return int(h) * 3600 + int(mi) * 60 + float(s)


async def synth(text: str, voice: str, rate: str, out_path: str, retries: int = 6):
    last = None
    for attempt in range(retries):
        try:
            comm = edge_tts.Communicate(text, voice, rate=rate)
            nbytes = 0
            with open(out_path, "wb") as f:
                async for chunk in comm.stream():
                    if chunk["type"] == "audio":
                        f.write(chunk["data"])
                        nbytes += len(chunk["data"])
            if nbytes < 2000:
                raise RuntimeError("empty audio")
            return
        except Exception as e:  # noqa: BLE001
            last = e
            wait = 2.0 * (attempt + 1)
            print(f"  retry {attempt + 1}/{retries} in {wait:.0f}s: {type(e).__name__}", flush=True)
            await asyncio.sleep(wait)
    raise RuntimeError(f"tts failed for {out_path}: {last}")


async def main() -> None:
    cfg = json.load(open(VOICE_JSON, encoding="utf-8"))
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(SITE_DATA, exist_ok=True)
    result = []
    for line in cfg["lines"]:
        lid = line["id"]
        mp3 = os.path.join(OUT_DIR, lid + ".mp3")
        speak = line.get("tts") or line["text"]
        if FORCE or not os.path.exists(mp3) or os.path.getsize(mp3) < 2000:
            await synth(speak, cfg["voice"], cfg.get("rate", "+0%"), mp3)
            print("synth", lid, flush=True)
            await asyncio.sleep(0.8)
        dur = probe_duration(mp3)
        item = {
            "id": lid,
            "seg": line["seg"],
            "text": line["text"],
            "tts": speak,
            "dur": round(dur, 3),
        }
        result.append(item)
        print(f"{lid}  {dur:6.2f}s  {len(line['text'])}字  {line['text'][:22]}", flush=True)
    total = sum(r["dur"] for r in result)
    print(f"TOTAL speech {total:.2f}s, {len(result)} lines")
    with open(os.path.join(SITE_DATA, "voice.json"), "w", encoding="utf-8") as f:
        json.dump(result, f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    asyncio.run(main())
