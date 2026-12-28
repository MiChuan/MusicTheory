"""Encode build/frames/%05d.png + build/mix.wav into the final mp4, then export web poster sizes."""
import os
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FFMPEG = os.path.join(ROOT, "tools", "ffmpeg.exe")
OUT = os.path.join(ROOT, "dist")
os.makedirs(OUT, exist_ok=True)


def run(cmd):
    print(" ".join(cmd[:8]), "...")
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="ignore")
    if r.returncode != 0:
        print(r.stderr[-2000:])
        sys.exit(1)
    return r


def main():
    mp4 = os.path.join(OUT, "ch01_180s_1080p30.mp4")
    run([
        FFMPEG, "-y",
        "-framerate", "30", "-i", os.path.join(ROOT, "build", "frames", "%05d.png"),
        "-i", os.path.join(ROOT, "build", "mix.wav"),
        "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p",
        "-profile:v", "high", "-level", "4.2", "-r", "30",
        "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709",
        "-c:a", "aac", "-b:a", "200k", "-ar", "48000",
        "-movflags", "+faststart", "-shortest", mp4,
    ])
    print("video ->", mp4, round(os.path.getsize(mp4) / 1e6, 1), "MB")
    # probe
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", mp4], capture_output=True, text=True,
                       encoding="utf-8", errors="ignore")
    for line in r.stderr.splitlines():
        if "Duration" in line or "Stream" in line:
            print("  ", line.strip())


if __name__ == "__main__":
    main()
