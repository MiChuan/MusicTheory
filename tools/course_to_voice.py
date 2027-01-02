"""Derive script/<ch>/voice.json and site/<ch>/data/focus.json from docs/<ch>/page-script.json.

usage: python tools/course_to_voice.py --chapter ch04

The course design package (course-outline.json / page-script.json / voiceover.md) is the
single source of truth; this script bridges it to the film pipeline:
  script/<ch>/voice.json       narration lines for make_audio.py (id s<page>-<k>)
  site/<ch>/data/focus.json    narration line -> page + spotlight targets (used by show.js)
  site/<ch>/data/page-script.json  copy for the renderer (served next to timeline.json)
"""
import json
import os
import re
import shutil
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chcfg import get, from_argv  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = sys.argv[1:]
CHAPTER = from_argv(ARGS)
CFG = get(CHAPTER)

VOICE = "zh-CN-XiaoxiaoNeural"
RATE = "+0%"

# spoken-form tweaks for TTS only (the on-screen text stays untouched)
TTS_RULES = [
    (r"C\s*大调", "C大调"),
    (r"a\s*小调", "a小调"),
    (r"G\s*大调", "G大调"),
    (r"e\s*小调", "e小调"),
    (r"C\s*宫", "C宫"),
    (r"[\u3000\s]+", ""),
]


# Chapter 05 (五声性调式) reading rules: 徵 zhǐ, 角 jué; solfege as 哆来咪索拉
TTS_CH05 = [
    (r"徵", "纸"),
    (r"角", "决"),
    (r"do\s*[、,，]\s*re\s*[、,，]\s*mi\s*[、,，]\s*sol\s*[、,，]\s*la", "哆、来、咪、索、拉"),
    (r"do\s+re\s+mi\s+sol\s+la", "哆来咪索拉"),
]

# Chapter 06 (大小调式) reading rules: key names keep the letter and read 「大调 / 小调」
TTS_CH06 = [
    (r"([A-Ga-g])\s*(大调|小调)", r"\1\2"),
    (r"([A-G])\s*利底亚", r"\1利底亚"),
    (r"([A-G])\s*混合利底亚", r"\1混合利底亚"),
    (r"([A-G])\s*多利亚", r"\1多利亚"),
    (r"([A-G])\s*弗里几亚", r"\1弗里几亚"),
    (r"([A-G])\s*洛克里亚", r"\1洛克里亚"),
]



# Chapter 07 (音程) reading rules: 「C 到 E」 keep zh; interval names read as-is; em dash read as 到
TTS_CH07 = [
    (r"([A-Ga-g])\s*—\s*([A-Ga-g])", r"\1到\2"),
    (r"([A-Ga-g])\s*(到)\s*([A-Ga-g])", r"\1\2\3"),
]

def to_tts(text: str) -> str:
    out = text
    if CHAPTER.startswith("ch05"):
        for pat, rep in TTS_CH05:
            out = re.sub(pat, rep, out)
    if CHAPTER.startswith("ch06"):
        for pat, rep in TTS_CH06:
            out = re.sub(pat, rep, out)
    if CHAPTER.startswith("ch07"):
        for pat, rep in TTS_CH07:
            out = re.sub(pat, rep, out)
    for pat, rep in TTS_RULES:
        out = re.sub(pat, rep, out)
    return out


def main() -> None:
    src = os.path.join(ROOT, "docs", CHAPTER, "page-script.json")
    ps = json.load(open(src, encoding="utf-8"))
    data_dir = os.path.dirname(CFG["voice_out"])
    os.makedirs(data_dir, exist_ok=True)
    os.makedirs(os.path.dirname(CFG["voice_json"]), exist_ok=True)

    lines = []
    focus = {"pages": [], "lines": []}
    for sc in ps["scenes"]:
        page_no = sc["order"]
        pending = []
        k = 0
        for act in sc["actions"]:
            if act["type"] == "action":
                params = act.get("params", {})
                if act.get("name") == "spotlight" and params.get("elementId"):
                    pending.append(params["elementId"])
            elif act["type"] == "text":
                k += 1
                lid = "s%02d-%d" % (page_no, k)
                text = act["content"].strip()
                lines.append({
                    "id": lid,
                    "seg": sc["segment"],
                    "page": sc["id"],
                    "text": text,
                    "tts": to_tts(text),
                })
                focus["lines"].append({
                    "id": lid,
                    "page": sc["id"],
                    "pageNo": page_no,
                    "dur": sc["duration"],
                    "targets": pending,
                })
                pending = []
        focus["pages"].append({
            "id": sc["id"],
            "order": page_no,
            "segment": sc["segment"],
            "title": sc["title"],
            "duration": sc["duration"],
            "lines": ["s%02d-%d" % (page_no, i + 1) for i in range(k)],
        })

    with open(CFG["voice_json"], "w", encoding="utf-8") as f:
        json.dump({"voice": VOICE, "rate": RATE, "lines": lines}, f, ensure_ascii=False, indent=1)
    with open(os.path.join(data_dir, "focus.json"), "w", encoding="utf-8") as f:
        json.dump(focus, f, ensure_ascii=False, indent=1)
    shutil.copyfile(src, os.path.join(data_dir, "page-script.json"))

    total = sum(len(l["text"].replace(" ", "")) for l in lines)
    print("[%s] pages %d lines %d chars %d  (~%.1fs speech)" % (
        CHAPTER, len(focus["pages"]), len(lines), total, total / 4.3))
    for l in lines:
        print("  %s [%s] %2d字  %s | tts: %s" % (l["id"], l["seg"], len(l["text"]), l["text"], l["tts"]))


if __name__ == "__main__":
    main()
