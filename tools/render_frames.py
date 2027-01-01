"""Render frames of the 180 s film (resumable).

usage: python tools/render_frames.py [--chapter ch02] [--from 0] [--to 5400]
                                     [--fmt png] [--fps 30] [--workers 1] [--w 3840]

Frames go to <build>/%05d.png. Existing non-empty frames are skipped, so the
job can be resumed or partly re-rendered (delete the affected range first).
"""
import argparse
import os
import sys
import time
from concurrent.futures import ProcessPoolExecutor

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chcfg import get  # noqa: E402
import localserve  # noqa: E402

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

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def work(job):
    cfg, f0, f1, fmt, fps, vw, q = job
    vh = round(vw * 9 / 16)
    _srv, _origin = localserve.start()
    url = localserve.rewrite(cfg["url"], _origin) + "?render=1&w=%d" % vw
    outdir = cfg["frames"]
    os.makedirs(outdir, exist_ok=True)
    ext = "jpg" if fmt == "jpg" else "png"
    t_start = time.time()
    done = 0
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge", headless=True, args=ARGS)
        page = browser.new_page(viewport={"width": vw, "height": vh}, device_scale_factor=1)
        page.goto(url, wait_until="load")
        page.wait_for_function("window.__ready === true", timeout=120000)
        for f in range(f0, f1):
            path = os.path.join(outdir, "%05d.%s" % (f, ext))
            if os.path.exists(path) and os.path.getsize(path) > 1000:
                continue
            page.evaluate("(t) => window.__seek(t)", f / fps)
            kw = {"path": path, "type": "jpeg", "quality": q} if fmt == "jpg" else {"path": path, "type": "png"}
            page.screenshot(**kw)
            done += 1
            if done % 100 == 0:
                el = time.time() - t_start
                print("  [%d] frame %d  %.2f s/frame  eta %.1f min" % (f0, f, el / done, (f1 - f) * el / done / 60), flush=True)
        browser.close()
    return done, time.time() - t_start


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--chapter", default="ch01")
    ap.add_argument("--from", dest="f0", type=int, default=0)
    ap.add_argument("--to", dest="f1", type=int, default=5400)
    ap.add_argument("--fmt", default="png")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--workers", type=int, default=1)
    ap.add_argument("--w", type=int, default=0)
    ap.add_argument("--q", type=int, default=96)
    a = ap.parse_args()
    cfg = get(a.chapter)
    vw = a.w or (1920 if a.chapter == "ch01" else cfg.get("out_w", 1920))
    n = a.workers
    if n <= 1:
        jobs = [(cfg, a.f0, a.f1, a.fmt, a.fps, vw, a.q)]
    else:
        total = a.f1 - a.f0
        step = (total + n - 1) // n
        jobs = [(cfg, a.f0 + i * step, min(a.f1, a.f0 + (i + 1) * step), a.fmt, a.fps, vw, a.q) for i in range(n)]
        jobs = [j for j in jobs if j[1] < j[2]]
    t0 = time.time()
    if n <= 1:
        res = [work(jobs[0])]
    else:
        with ProcessPoolExecutor(max_workers=n) as ex:
            res = list(ex.map(work, jobs))
    print("rendered", sum(r[0] for r in res), "frames in %.1f min" % ((time.time() - t0) / 60))


if __name__ == "__main__":
    main()
