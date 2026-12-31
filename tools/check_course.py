"""Validate the hand-written Chapter 04 course design against the ai-course-generation rules.

usage: python tools/check_course.py [--chapter ch04]

Files checked (all hand-written, no OpenMAIC involved):
  docs/<ch>/course-outline.json   skill outline: courseTitle / languageDirective / outlines[]
  docs/<ch>/page-script.json      slide elements (1000x562.5) + actions (teacher monologue / spotlight)
  docs/<ch>/voiceover.md          teacher voice-over, must match page-script text actions verbatim
"""
import argparse
import json
import math
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

CANVAS_W, CANVAS_H = 1000.0, 562.5
MARGIN = 50.0
CONTENT_BOTTOM = 495.0
FONT_SIZES = [14, 16, 18, 20, 24, 28, 32, 36]
HEIGHT_TABLE = {
    14: [43, 64, 85, 106, 127],
    16: [46, 70, 94, 118, 142],
    18: [49, 76, 103, 130, 157],
    20: [52, 82, 112, 142, 172],
    24: [58, 94, 130, 166, 202],
    28: [64, 106, 148, 190, 232],
    32: [70, 118, 166, 214, 262],
    36: [76, 130, 184, 238, 292],
}
CPS = 4.3  # estimated speech rate (chars per second)
FORBIDDEN_SPEECH = ["\\", "$", "^", "_", "{", "}", "Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ", "Ⅴ", "Ⅵ", "Ⅶ", "♯", "♭", "♮", "×", "→", "（", "）", "(", ")", "上一节课", "上回"]

errors = []
warns = []


def err(msg):
    errors.append(msg)


def warn(msg):
    warns.append(msg)


def strip_html(html):
    s = re.sub(r"<[^>]+>", "", html)
    return s.replace("&nbsp;", " ")


def check_outline(outline, ps):
    for k in ("languageDirective", "courseTitle", "outlines"):
        if k not in outline:
            err("outline: missing %s" % k)
            return
    title = outline["courseTitle"]
    if len(title) > 30:
        err("outline: courseTitle longer than 30 chars")
    if "课程" in title or re.match(r"^[\d一二三四五六七八九十]+[、.．\s]", title):
        err("outline: courseTitle must be a bare noun phrase (no numbering, no 「课程」)")
    for ch in "\"'“”‘’":
        if ch in title:
            err("outline: courseTitle must not contain quotes")
    sents = [x for x in outline["languageDirective"].split("。") if x.strip()]
    if not (2 <= len(sents) <= 5):
        err("outline: languageDirective should be 2-5 sentences, got %d" % len(sents))
    outs = outline["outlines"]
    ids = [o.get("id") for o in outs]
    if ids != ["scene_%d" % (i + 1) for i in range(len(outs))]:
        err("outline: scene ids must be scene_1..scene_N in order, got %s" % ids)
    if [o.get("order") for o in outs] != list(range(1, len(outs) + 1)):
        err("outline: order must be 1..N")
    total = 0
    for o in outs:
        for k in ("id", "type", "title", "description", "keyPoints", "order"):
            if not o.get(k):
                err("outline %s: missing %s" % (o.get("id"), k))
        if o["type"] != "slide":
            err("outline %s: linear 180s film uses type=slide only (got %s)" % (o["id"], o["type"]))
        kp = o.get("keyPoints", [])
        if not (3 <= len(kp) <= 5):
            err("outline %s: keyPoints must be 3-5 propositions, got %d" % (o["id"], len(kp)))
        for p in kp:
            if len(p) < 8:
                err("outline %s: keyPoint too short (%s)" % (o["id"], p))
        d = o.get("estimatedDuration")
        if not isinstance(d, (int, float)) or d <= 0:
            err("outline %s: estimatedDuration missing" % o["id"])
        else:
            total += d
        if o["type"] == "slide" and not o.get("design"):
            err("outline %s: slide needs a design brief" % o["id"])
    if abs(total - 180.0) > 0.01:
        err("outline: estimatedDuration sum must be 180s, got %s" % total)
    # cross-check with page-script
    ps_scenes = ps.get("scenes", [])
    if len(ps_scenes) != len(outs):
        err("page-script: scene count %d != outline %d" % (len(ps_scenes), len(outs)))
        return
    for o, s in zip(outs, ps_scenes):
        if o["id"] != s["id"]:
            err("page-script: id mismatch %s vs %s" % (o["id"], s["id"]))
        if abs(float(o["estimatedDuration"]) - float(s["duration"])) > 0.01:
            err("%s: duration outline %s != page-script %s" % (o["id"], o["estimatedDuration"], s["duration"]))


def parse_elements(scene):
    ids = set()
    rects = []
    for el in scene.get("elements", []):
        eid = el.get("id") or "(no id)"
        if not el.get("id"):
            err("%s: element without id" % scene["id"])
        if eid in ids:
            err("%s: duplicate element id %s" % (scene["id"], eid))
        ids.add(eid)
        l, t, w, h = el.get("left"), el.get("top"), el.get("width"), el.get("height")
        if None in (l, t, w, h):
            err("%s/%s: missing geometry" % (scene["id"], eid))
            continue
        if l < MARGIN - 0.01 or t < MARGIN - 0.01 or l + w > CANVAS_W - MARGIN + 0.01:
            err("%s/%s: outside horizontal margin (50..950): %.1f..%.1f" % (scene["id"], eid, l, l + w))
        if t + h > CONTENT_BOTTOM + 0.01:
            err("%s/%s: bottom %.1f exceeds content bottom %.0f (subtitle zone)" % (scene["id"], eid, t + h, CONTENT_BOTTOM))
        rects.append((eid, l, t, w, h))
        if el["type"] == "text":
            check_text(scene["id"], el)
        elif el["type"] == "shape":
            pass
        else:
            err("%s/%s: unknown element type %s" % (scene["id"], eid, el["type"]))
    # overlap check
    for i in range(len(rects)):
        a = rects[i]
        for j in range(i + 1, len(rects)):
            b = rects[j]
            ox = min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1])
            oy = min(a[2] + a[4], b[2] + b[4]) - max(a[2], b[2])
            if ox > 0.5 and oy > 0.5:
                err("%s: elements overlap %s / %s (%.1f x %.1f px)" % (scene["id"], a[0], b[0], ox, oy))
    stage = scene.get("stage") or {}
    targets = set(stage.get("targets") or [])
    return ids, targets


def check_text(sid, el):
    html = el.get("html") or ""
    if "<p" not in html:
        err("%s/%s: text html must use <p> paragraphs" % (sid, el["id"]))
        return
    sizes = [int(x) for x in re.findall(r"font-size:\s*(\d+)px", html)]
    if not sizes:
        err("%s/%s: text html needs an inline font-size" % (sid, el["id"]))
        return
    fs = max(sizes)
    if fs not in FONT_SIZES:
        err("%s/%s: font-size %d not in 14/16/18/20/24/28/32/36" % (sid, el["id"], fs))
        return
    w, h = el["width"], el["height"]
    cpl = (w - 20) / fs
    paras = [strip_html(p) for p in re.findall(r"<p[^>]*>(.*?)</p>", html, flags=re.S)]
    lines = 0
    for p in paras:
        chars = len(p)
        if chars == 0:
            continue
        ratio = chars / cpl
        if ratio > 1.0001:
            err("%s/%s: paragraph %d chars exceed one line (%.0f%% of %.1f cpl) - would wrap and overflow table" % (sid, el["id"], chars, ratio * 100, cpl))
        elif ratio > 0.75:
            warn("%s/%s: long line %.0f%% of cpl (>75%%)" % (sid, el["id"], ratio * 100))
        lines += max(1, math.ceil(chars / cpl))
    if lines <= 0:
        return
    if lines > 5:
        err("%s/%s: %d lines exceed the height table (max 5)" % (sid, el["id"], lines))
        return
    need = HEIGHT_TABLE[fs][lines - 1]
    if h < need - 0.01:
        err("%s/%s: height %.0f < table height %d (%dpx x %d line)" % (sid, el["id"], h, need, fs, lines))


def check_actions(scene, ids, targets):
    acts = scene.get("actions") or []
    if not acts:
        err("%s: no actions" % scene["id"])
        return 0
    texts = []
    for i, a in enumerate(acts):
        if a.get("type") == "text":
            s = (a.get("content") or "").strip()
            if not s:
                err("%s: empty text action at %d" % (scene["id"], i))
            for tok in FORBIDDEN_SPEECH:
                if tok in s:
                    err("%s: text action %d contains non-readable token %r" % (scene["id"], i, tok))
            texts.append(s)
        elif a.get("type") == "action" and a.get("name") == "spotlight":
            eid = (a.get("params") or {}).get("elementId")
            if eid not in ids and eid not in targets:
                err("%s: spotlight target %r not in elements or stage.targets" % (scene["id"], eid))
        elif a.get("type") == "action" and a.get("name") == "discussion":
            err("%s: discussion is not used in a linear film" % scene["id"])
        else:
            err("%s: unsupported action %r" % (scene["id"], a))
    # first page greets exactly once
    alltext = "".join(texts)
    if scene["id"] == "scene_1":
        if "你好" not in alltext:
            err("scene_1: first page should greet the learner once (per skill rule)")
    elif "你好" in alltext:
        err("%s: greeting appears again outside scene_1" % scene["id"])
    # speech budget
    n = len(texts)
    chars = sum(len(t.replace(" ", "")) for t in texts)
    budget = scene["duration"] - 1.6 - 0.45 * max(0, n - 1)
    est = chars / CPS
    if est > budget + 0.01:
        err("%s: speech %.1fs (%.0f chars) exceeds %.1fs budget for %ss window" % (scene["id"], est, chars, budget, scene["duration"]))
    elif est > budget * 0.93:
        warn("%s: speech %.1fs close to %.1fs budget" % (scene["id"], est, budget))
    return chars


def check_voiceover(path, ps):
    if not os.path.exists(path):
        err("voiceover.md missing")
        return
    txt = open(path, encoding="utf-8").read()
    blocks = re.split(r"^## ", txt, flags=re.M)[1:]
    got = {}
    for b in blocks:
        sid = b.split(" ")[0].strip()
        lines = [ln[2:].strip() for ln in b.splitlines() if ln.startswith("- ")]
        got[sid] = lines
    for s in ps["scenes"]:
        want = [a["content"] for a in s["actions"] if a["type"] == "text"]
        if got.get(s["id"]) != want:
            err("voiceover.md: scene %s text does not match page-script (%d vs %d lines)" % (s["id"], len(got.get(s["id"], [])), len(want)))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--chapter", default="ch04")
    a = ap.parse_args()
    d = os.path.join(ROOT, "docs", a.chapter)
    outline = json.load(open(os.path.join(d, "course-outline.json"), encoding="utf-8"))
    ps = json.load(open(os.path.join(d, "page-script.json"), encoding="utf-8"))

    if ps.get("canvas", {}).get("w") != CANVAS_W or ps.get("canvas", {}).get("h") != CANVAS_H:
        err("page-script: canvas must be 1000 x 562.5")
    check_outline(outline, ps)

    total_chars = 0
    n_elem = 0
    n_act = 0
    dur = 0.0
    for s in ps["scenes"]:
        ids, targets = parse_elements(s)
        total_chars += check_actions(s, ids, targets)
        n_elem += len(s.get("elements", []))
        n_act += len(s.get("actions", []))
        dur += s["duration"]
    check_voiceover(os.path.join(d, "voiceover.md"), ps)

    print("chapter %s: %d scenes, %.0fs, %d elements, %d actions, %d spoken chars (~%.1fs speech)" % (
        a.chapter, len(ps["scenes"]), dur, n_elem, n_act, total_chars, total_chars / CPS))
    for w in warns:
        print("WARN  " + w)
    for e in errors:
        print("ERROR " + e)
    print("RESULT: %s (%d errors, %d warnings)" % ("PASS" if not errors else "FAIL", len(errors), len(warns)))
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
