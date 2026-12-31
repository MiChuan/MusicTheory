"""Shared per-chapter path / timeline config for the tools in this folder.

Usage:
    from chcfg import get, from_argv
    cfg = get("ch02")

All paths returned by get() are absolute. ch01 defaults are unchanged.
"""
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

CHAPTERS = {
    "ch01": {
        "voice_json": "script/voice.json",
        "audio_dir": "assets/audio/narration",
        "voice_out": "site/data/voice.json",
        "timeline_out": "site/data/timeline.json",
        "build": "build",
        "mix": "build/mix.wav",
        "frames": "build/frames",
        "url": "http://127.0.0.1:8123/site/index.html",
        "poster_url": "http://127.0.0.1:8123/site/poster.html",
        "poster_out": "assets/poster/ch01_poster.png",
        "out": "dist/ch01_180s_1080p30.mp4",
        "out_w": 1920,
        "out_h": 1080,
        "segments": [
            ("01", 0.0, 10.0),
            ("02", 10.0, 52.0),
            ("03", 52.0, 87.0),
            ("04", 87.0, 132.0),
            ("05", 132.0, 167.0),
            ("06", 167.0, 180.0),
        ],
        "lead_in": {"01": 3.0, "02": 0.7, "03": 0.7, "04": 0.7, "05": 0.7, "06": 0.8},
    },
    "ch02": {
        "voice_json": "script/ch02/voice.json",
        "audio_dir": "assets/audio/ch02/narration",
        "voice_out": "site/ch02/data/voice.json",
        "timeline_out": "site/ch02/data/timeline.json",
        "build": "build/ch02",
        "mix": "build/ch02/mix.wav",
        "frames": "build/ch02/frames",
        "url": "http://127.0.0.1:8123/site/ch02/index.html",
        "poster_url": "http://127.0.0.1:8123/site/ch02/poster.html",
        "poster_out": "assets/poster/ch02_poster.png",
        "out": "dist/ch02_180s_2160p30.mp4",
        "out_1080": "dist/ch02_180s_1080p30.mp4",
        "out_w": 3840,
        "out_h": 2160,
        "segments": [
            ("01", 0.0, 8.0),
            ("02", 8.0, 48.0),
            ("03", 48.0, 88.0),
            ("04", 88.0, 118.0),
            ("05", 118.0, 155.0),
            ("06", 155.0, 173.0),
            ("07", 173.0, 180.0),
        ],
        "lead_in": {"01": 1.0, "02": 0.8, "03": 0.8, "04": 0.8, "05": 0.8, "06": 0.8, "07": 0.8},
    },
    "ch03a": {
        "voice_json": "script/ch03a/voice.json",
        "audio_dir": "assets/audio/ch03a/narration",
        "voice_out": "site/ch03a/data/voice.json",
        "timeline_out": "site/ch03a/data/timeline.json",
        "build": "build/ch03a",
        "mix": "build/ch03a/mix.wav",
        "frames": "build/ch03a/frames",
        "url": "http://127.0.0.1:8123/site/ch03a/index.html",
        "poster_url": "http://127.0.0.1:8123/site/ch03a/poster.html",
        "poster_out": "assets/poster/ch03a_poster.png",
        "out": "dist/ch03a_180s_2160p30.mp4",
        "out_1080": "dist/ch03a_180s_1080p30.mp4",
        "out_w": 3840,
        "out_h": 2160,
        "full": True,
        "segments": [
            ("01", 0.0, 8.0),
            ("02", 8.0, 52.0),
            ("03", 52.0, 82.0),
            ("04", 82.0, 130.0),
            ("05", 130.0, 168.0),
            ("06", 168.0, 180.0),
        ],
        "lead_in": {"01": 1.0, "02": 0.8, "03": 0.8, "04": 0.8, "05": 0.8, "06": 0.8},
    },
    "ch03b": {
        "voice_json": "script/ch03b/voice.json",
        "audio_dir": "assets/audio/ch03b/narration",
        "voice_out": "site/ch03b/data/voice.json",
        "timeline_out": "site/ch03b/data/timeline.json",
        "build": "build/ch03b",
        "mix": "build/ch03b/mix.wav",
        "frames": "build/ch03b/frames",
        "url": "http://127.0.0.1:8123/site/ch03b/index.html",
        "poster_url": "http://127.0.0.1:8123/site/ch03b/poster.html",
        "poster_out": "assets/poster/ch03b_poster.png",
        "out": "dist/ch03b_180s_2160p30.mp4",
        "out_1080": "dist/ch03b_180s_1080p30.mp4",
        "out_w": 3840,
        "out_h": 2160,
        "full": True,
        "segments": [
            ("01", 0.0, 8.0),
            ("02", 8.0, 48.0),
            ("03", 48.0, 88.0),
            ("04", 88.0, 140.0),
            ("05", 140.0, 172.0),
            ("06", 172.0, 180.0),
        ],
        "lead_in": {"01": 1.0, "02": 0.8, "03": 0.8, "04": 0.8, "05": 0.8, "06": 0.8},
    },
    "ch04": {
        "voice_json": "script/ch04/voice.json",
        "audio_dir": "assets/audio/ch04/narration",
        "voice_out": "site/ch04/data/voice.json",
        "timeline_out": "site/ch04/data/timeline.json",
        "build": "build/ch04",
        "mix": "build/ch04/mix.wav",
        "frames": "build/ch04/frames",
        "url": "http://127.0.0.1:8123/site/ch04/index.html",
        "poster_url": "http://127.0.0.1:8123/site/ch04/poster.html",
        "poster_out": "assets/poster/ch04_poster.png",
        "out": "dist/ch04_180s_2160p30.mp4",
        "out_1080": "dist/ch04_180s_1080p30.mp4",
        "out_w": 3840,
        "out_h": 2160,
        "full": True,
        "segments": [
            ("01", 0.0, 11.0),
            ("02", 11.0, 57.0),
            ("03", 57.0, 115.0),
            ("04", 115.0, 134.0),
            ("05", 134.0, 165.0),
            ("06", 165.0, 180.0),
        ],
        "lead_in": {"01": 1.0, "02": 0.8, "03": 0.8, "04": 0.8, "05": 0.8, "06": 0.8},
    },
}


def get(name="ch01"):
    if name not in CHAPTERS:
        raise SystemExit("unknown chapter: %s (known: %s)" % (name, ", ".join(CHAPTERS)))
    src = CHAPTERS[name]
    out = {}
    for k, v in src.items():
        if k in ("url", "poster_url", "segments", "lead_in"):
            out[k] = v
        elif isinstance(v, str):
            out[k] = os.path.join(ROOT, v)
        else:
            out[k] = v
    return out


def from_argv(argv, default="ch01"):
    """Remove '--chapter X' from argv (mutates) and return the chapter name."""
    if "--chapter" in argv:
        i = argv.index("--chapter")
        if i + 1 >= len(argv):
            raise SystemExit("--chapter needs a value")
        name = argv[i + 1]
        del argv[i:i + 2]
        return name
    return default
