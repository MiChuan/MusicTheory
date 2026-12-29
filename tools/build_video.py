"""Encode rendered frames + mix into the final mp4(s).

usage: python tools/build_video.py [--chapter ch02] [--preset medium] [--crf 17]

ch01 -> dist/ch01_180s_1080p30.mp4
ch02 -> dist/ch02_180s_2160p30.mp4 (master) + dist/ch02_180s_1080p30.mp4 (downscale)
"""
import argparse
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chcfg import get  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FFMPEG = os.path.join(ROOT, "tools", "ffmpeg.exe")


def run(cmd):
    print(" ".join(cmd[:10]), "...")
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="ignore")
    if r.returncode != 0:
        print(r.stderr[-3000:])
        sys.exit(1)
    return r


def probe(mp4):
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", mp4], capture_output=True, text=True,
                       encoding="utf-8", errors="ignore")
    for line in r.stderr.splitlines():
        if "Duration" in line or "Stream" in line:
            print("  ", line.strip())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--chapter", default="ch01")
    ap.add_argument("--preset", default="")
    ap.add_argument("--crf", default="")
    a = ap.parse_args()
    cfg = get(a.chapter)
    os.makedirs(os.path.join(ROOT, "dist"), exist_ok=True)

    fdir = cfg["frames"]
    ext = "jpg" if os.path.exists(os.path.join(fdir, "00000.jpg")) else "png"
    pattern = os.path.join(fdir, "%05d." + ext)
    out = cfg["out"]
    w, h = cfg["out_w"], cfg["out_h"]
    preset = a.preset or ("medium" if a.chapter == "ch02" else "slow")
    crf = a.crf or ("17" if a.chapter == "ch02" else "16")
    level = "5.2" if h >= 2160 else "4.2"
    vf = ""
    if ext == "jpg":
        # JPEG frames are full-range RGB: convert to broadcast range bt709 yuv420p
        vf = ["-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p"]
    run([
        FFMPEG, "-y",
        "-framerate", "30", "-i", pattern,
        "-i", cfg["mix"],
        *vf,
        "-c:v", "libx264", "-preset", preset, "-crf", crf, "-pix_fmt", "yuv420p",
        "-profile:v", "high", "-level", level, "-r", "30",
        "-color_range", "tv",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
        "-c:a", "aac", "-b:a", "224k", "-ar", "48000",
        "-movflags", "+faststart", "-shortest", out,
    ])
    print("video ->", out, round(os.path.getsize(out) / 1e6, 1), "MB")
    probe(out)

    if cfg.get("out_1080"):
        out2 = cfg["out_1080"]
        run([
            FFMPEG, "-y", "-i", out,
            "-vf", "scale=1920:1080:flags=lanczos,format=yuv420p",
            "-c:v", "libx264", "-preset", preset, "-crf", crf, "-pix_fmt", "yuv420p",
            "-profile:v", "high", "-level", "4.2", "-r", "30",
            "-color_range", "tv",
            "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
            "-c:a", "copy",
            "-movflags", "+faststart", out2,
        ])
        print("video ->", out2, round(os.path.getsize(out2) / 1e6, 1), "MB")
        probe(out2)


if __name__ == "__main__":
    main()
