"""Render the 8K course poster for a chapter and optionally downscale for web.

usage: python tools/poster.py [--chapter ch02] [--w 7680] [--h 4320] [--out path]
"""
import argparse
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chcfg import get  # noqa: E402
import localserve  # noqa: E402

ARGS = ["--no-proxy-server", "--ignore-gpu-blocklist", "--enable-gpu-rasterization",
        "--use-gl=angle", "--use-angle=d3d11", "--force-device-scale-factor=1",
        "--hide-scrollbars", "--disable-lcd-text", "--font-render-hinting=none"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--chapter", default="ch01")
    ap.add_argument("--w", type=int, default=7680)
    ap.add_argument("--h", type=int, default=4320)
    ap.add_argument("--out", default="")
    a = ap.parse_args()
    cfg = get(a.chapter)
    out = a.out or cfg["poster_out"]
    os.makedirs(os.path.dirname(out), exist_ok=True)
    _srv, _origin = localserve.start()
    url = localserve.rewrite(cfg["poster_url"], _origin) + "?w=%d&h=%d" % (a.w, a.h)
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge", headless=True, args=ARGS)
        pg = b.new_page(viewport={"width": a.w, "height": a.h}, device_scale_factor=1)
        logs = []
        pg.on("console", lambda m: logs.append(m.type + ": " + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: logs.append("pageerror: " + str(e)))
        pg.goto(url, wait_until="load")
        try:
            pg.wait_for_function("window.__ready === true", timeout=180000)
        except Exception as e:  # noqa: BLE001
            print("NOT READY", e)
            for l in logs[:20]:
                print(" ", l)
            b.close()
            sys.exit(1)
        t0 = time.time()
        pg.wait_for_timeout(700)
        pg.screenshot(path=out, type="png")
        print("poster %dx%d -> %s  (%.1fs)" % (a.w, a.h, out, time.time() - t0))
        for l in logs[:10]:
            print("LOG:", l)
        b.close()


if __name__ == "__main__":
    main()
