"""Grab still frames from the render-mode page for inspection.

usage: python tools/shot.py "t1,t2,..." [outdir]
"""
import os
import sys
import time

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


def main():
    times = [float(x) for x in sys.argv[1].split(",")]
    outdir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "build", "shots")
    os.makedirs(outdir, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel="msedge", headless=True, args=ARGS)
        page = browser.new_page(viewport={"width": 1920, "height": 1080}, device_scale_factor=1)
        errs = []
        page.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        page.goto(URL, wait_until="load")
        try:
            page.wait_for_function("window.__ready === true", timeout=30000)
        except Exception as e:  # noqa: BLE001
            print("NOT READY:", e)
            for line in errs[:30]:
                print("  ", line)
            browser.close()
            sys.exit(1)
        gl = page.evaluate(
            "() => { const c = document.createElement('canvas'); const g = c.getContext('webgl2');"
            " if (!g) return 'no webgl2'; const d = g.getExtension('WEBGL_debug_renderer_info');"
            " return d ? g.getParameter(d.UNMASKED_RENDERER_WEBGL) : 'unknown'; }"
        )
        print("GL:", gl)
        for t in times:
            t0 = time.time()
            page.evaluate("(t) => window.__seek(t)", t)
            page.wait_for_timeout(30)
            path = os.path.join(outdir, "t_%06.2f.png" % t)
            page.screenshot(path=path, type="png")
            print("shot %.2f  %.0f ms -> %s" % (t, (time.time() - t0) * 1000, path))
        for line in errs[:30]:
            print("LOG:", line)
        browser.close()


if __name__ == "__main__":
    main()
