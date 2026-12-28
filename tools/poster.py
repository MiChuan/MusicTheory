"""Render the 8K course poster (site/poster.html) and optionally downscale for web."""
import argparse
import os
import sys
import time

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARGS = ["--no-proxy-server", "--ignore-gpu-blocklist", "--enable-gpu-rasterization",
        "--use-gl=angle", "--use-angle=d3d11", "--force-device-scale-factor=1",
        "--hide-scrollbars", "--disable-lcd-text", "--font-render-hinting=none"]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--w", type=int, default=7680)
    ap.add_argument("--h", type=int, default=4320)
    ap.add_argument("--out", default=os.path.join(ROOT, "assets", "poster", "ch01_poster.png"))
    a = ap.parse_args()
    os.makedirs(os.path.dirname(a.out), exist_ok=True)
    url = "http://127.0.0.1:8123/site/poster.html?w=%d&h=%d" % (a.w, a.h)
    with sync_playwright() as p:
        b = p.chromium.launch(channel="msedge", headless=True, args=ARGS)
        pg = b.new_page(viewport={"width": a.w, "height": a.h}, device_scale_factor=1)
        logs = []
        pg.on("console", lambda m: logs.append(m.type + ": " + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: logs.append("pageerror: " + str(e)))
        pg.goto(url, wait_until="load")
        try:
            pg.wait_for_function("window.__ready === true", timeout=120000)
        except Exception as e:  # noqa: BLE001
            print("NOT READY", e)
            for l in logs[:20]:
                print(" ", l)
            b.close()
            sys.exit(1)
        t0 = time.time()
        pg.wait_for_timeout(600)
        pg.screenshot(path=a.out, type="png")
        print("poster %dx%d -> %s  (%.1fs)" % (a.w, a.h, a.out, time.time() - t0))
        for l in logs[:10]:
            print("LOG:", l)
        b.close()


if __name__ == "__main__":
    main()
