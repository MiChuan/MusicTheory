"""Grab still frames from the render-mode page for inspection.

usage: python tools/shot.py "t1,t2,..." [outdir] [--chapter ch02] [--w 1920]
"""
import argparse
import os
import sys
import time

from playwright.sync_api import sync_playwright

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chcfg import get  # noqa: E402
import localserve  # noqa: E402

ARGS = [
    "--no-proxy-server",
    "--ignore-gpu-blocklist",
    "--use-gl=angle",
    "--use-angle=d3d11",
    "--force-device-scale-factor=1",
    "--hide-scrollbars",
]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("times")
    ap.add_argument("outdir", nargs="?", default=None)
    ap.add_argument("--chapter", default="ch01")
    ap.add_argument("--w", type=int, default=1920)
    ap.add_argument("--q", default="")
    a = ap.parse_args()
    cfg = get(a.chapter)
    times = [float(x) for x in a.times.split(",")]
    outdir = a.outdir or os.path.join(cfg["build"], "shots")
    os.makedirs(outdir, exist_ok=True)
    vw = a.w
    vh = round(vw * 9 / 16)
    srv, _origin = localserve.start()
    url = localserve.rewrite(cfg["url"], _origin) + "?render=1&w=%d" % vw + ("&" + a.q if a.q else "")
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge", headless=True, args=ARGS)
        page = browser.new_page(viewport={"width": vw, "height": vh}, device_scale_factor=1)
        errs = []
        page.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        page.goto(url, wait_until="load")
        try:
            page.wait_for_function("window.__ready === true", timeout=40000)
        except Exception as e:  # noqa: BLE001
            print("NOT READY:", e)
            for line in errs[:30]:
                print("  ", line, flush=True)
            browser.close()
            sys.exit(1)
        gl = page.evaluate(
            "() => { const c = document.createElement('canvas'); const g = c.getContext('webgl2');"
            " if (!g) return 'no webgl2'; const d = g.getExtension('WEBGL_debug_renderer_info');"
            " return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'; }"
        )
        print("GL:", gl, flush=True)
        for t in times:
            t0 = time.time()
            page.evaluate("(t) => window.__seek(t)", t)
            page.wait_for_timeout(30)
            path = os.path.join(outdir, "t_%06.2f.png" % t)
            page.screenshot(path=path, type="png")
            print("shot %.2f  %.0f ms -> %s" % (t, (time.time() - t0) * 1000, path), flush=True)
        for line in errs[:30]:
            print("LOG:", line)
        browser.close()
    srv.shutdown()


if __name__ == "__main__":
    main()
