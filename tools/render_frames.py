"""Render frames of the 180 s film to build/frames/%05d.png (resumable).

usage: python tools/render_frames.py [--from 0] [--to 5400] [--fmt png] [--workers 1]
"""
import argparse
import os
import sys
import time
from concurrent.futures import ProcessPoolExecutor

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "http://127.0.0.1:8123/site/index.html?render=1"
ARGS = [
    "--no-proxy-server",
    "--ignore-gpu-blocklist",
    "--enable-gpu-rasterization",
    "--use-gl=angle",
    "--use-angle=d3d11",
    "--force-device-scale-factor=1",
    "--hide-scrollbars",
    "--disable-lcd-text",
    "--font-render-hinting=none",
]


def work(job):
    f0, f1, fmt, fps = job
    outdir = os.path.join(ROOT, "build", "frames")
    os.makedirs(outdir, exist_ok=True)
    ext = "jpg" if fmt == "jpg" else "png"
    t_start = time.time()
    done = 0
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge", headless=True, args=ARGS)
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        page.goto(URL, wait_until="load")
        page.wait_for_function("window.__ready === true", timeout=60000)
        for f in range(f0, f1):
            path = os.path.join(outdir, "%05d.%s" % (f, ext))
            if os.path.exists(path) and os.path.getsize(path) > 1000:
                continue
            page.evaluate("(t) => window.__seek(t)", f / fps)
            kw = {"path": path, "type": "jpeg", "quality": 96} if fmt == "jpg" else {"path": path, "type": "png"}
            page.screenshot(**kw)
            done += 1
            if done % 100 == 0:
                el = time.time() - t_start
                print("  [%d] frame %d  %.2f s/frame  eta %.1f min" % (f0, f, el / done, (f1 - f) * el / done / 60), flush=True)
        browser.close()
    return done, time.time() - t_start


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--from", dest="f0", type=int, default=0)
    ap.add_argument("--to", dest="f1", type=int, default=5400)
    ap.add_argument("--fmt", default="png")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--workers", type=int, default=1)
    a = ap.parse_args()
    n = a.workers
    if n <= 1:
        jobs = [(a.f0, a.f1, a.fmt, a.fps)]
    else:
        total = a.f1 - a.f0
        step = (total + n - 1) // n
        jobs = [(a.f0 + i * step, min(a.f1, a.f0 + (i + 1) * step), a.fmt, a.fps) for i in range(n)]
        jobs = [j for j in jobs if j[0] < j[1]]
    t0 = time.time()
    with ProcessPoolExecutor(max_workers=n) as ex:
        res = list(ex.map(work, jobs))
    print("rendered", sum(r[0] for r in res), "frames in %.1f min" % ((time.time() - t0) / 60))


if __name__ == "__main__":
    main()
