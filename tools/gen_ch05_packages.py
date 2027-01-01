# -*- coding: utf-8 -*-
"""Hand-written Chapter 05 design packages (ch05a / ch05b / ch05c) -> docs/<ch>/.

Runs once to emit course-outline.json, page-script.json and voiceover.md in the
ai-course-generation format (no OpenMAIC). Content is written by hand here; the
script only lays it out and checks paragraph widths / table heights.
"""
import json
import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

INK = "#eaf7f6"
ACC = "#7fe3d0"
SUB = "#d8eef0"
WARM = "#ffe0b8"
CORAL = "#ffb199"
DIM = "rgba(216,238,240,0.72)"

H = {
    16: [46, 70, 94, 118, 142],
    18: [49, 76, 103, 130, 157],
    20: [52, 82, 112, 142, 172],
    24: [58, 94, 130, 166, 202],
    32: [70, 118, 166, 214, 262],
    36: [76, 130, 184, 238, 292],
}
CPS = 4.3


def mk_text(eid, left, top, width, fs, color, paras, strong=False):
    if isinstance(paras, str):
        paras = [paras]
    cpl = (width - 20.0) / fs
    for p in paras:
        if len(p) > cpl + 1e-6:
            raise SystemExit("paragraph too long for %s: %d > %.1f (%s)" % (eid, len(p), cpl, p))
    h = H[fs][len(paras) - 1]
    body = "".join(
        '<p style="font-size:%dpx;color:%s;">%s</p>' % (fs, color, ("<strong>" + p + "</strong>") if strong else p)
        for p in paras
    )
    return {"id": eid, "type": "text", "left": left, "top": top, "width": width, "height": h, "html": body}


def SP(target):
    return {"type": "action", "name": "spotlight", "params": {"elementId": target}}


def TX(s):
    return {"type": "text", "content": s}


def build_page(kind, d):
    """Return (elements, actions)."""
    els = []
    acts = []
    lines = d["lines"]  # list of (target|None, speech)
    p = d.get("prefix", "s")
    for a in lines:
        if a[0]:
            acts.append(SP(a[0]))
        acts.append(TX(a[1]))
    if kind == "open":
        els.append(mk_text(p + "_kicker", 60, 96, 300, 16, ACC, d["kicker"]))
        els.append(mk_text(p + "_title", 60, 150, 540, 36, INK, d["title"], True))
        els.append(mk_text(p + "_sub", 60, 244, 760, 24, SUB, d["sub"]))
        els.append(mk_text(p + "_hint", 60, 318, 760, 18, WARM, d["hint"]))
    elif kind == "body":
        els.append(mk_text(p + "_title", 60, 56, 420, 32, INK, d["title"], True))
        y = 134
        for i, r in enumerate(d["rows"]):
            col = ACC if i % 2 == 0 else SUB
            els.append(mk_text("%s_r%d" % (p, i + 1), 60, y, 880, 20, col, r[1] if isinstance(r, tuple) else r))
            y += 52
        if d.get("note"):
            els.append(mk_text(p + "_note", 60, y + 16, 880, 16, DIM, d["note"]))
    elif kind == "recap":
        els.append(mk_text(p + "_title", 60, 70, 420, 32, INK, d["title"], True))
        els.append(mk_text(p + "_l1", 60, 158, 880, 20, SUB, d["l1"]))
        els.append(mk_text(p + "_l2", 60, 214, 880, 20, SUB, d["l2"]))
        els.append(mk_text(p + "_l3", 60, 270, 880, 20, SUB, d["l3"]))
        if d.get("note"):
            els.append(mk_text(p + "_note", 60, 340, 880, 16, DIM, d["note"]))
        els.append(mk_text(p + "_next", 60, 402, 720, 24, ACC, d["next"], True))
    elif kind == "next":
        els.append(mk_text(p + "_title", 60, 70, 420, 32, INK, d["title"], True))
        els.append(mk_text(p + "_l1", 60, 156, 860, 24, SUB, d["l1"]))
        els.append(mk_text(p + "_l2", 60, 222, 860, 24, SUB, d["l2"]))
        els.append(mk_text(p + "_l3", 60, 292, 860, 20, WARM, d["l3"]))
        if d.get("note"):
            els.append(mk_text(p + "_note", 60, 360, 880, 16, DIM, d["note"]))
    else:
        raise SystemExit("bad kind " + kind)
    return els, acts


def emit(ch, title, lang, ep_label, tag, pages):
    os.makedirs(os.path.join(ROOT, "docs", ch), exist_ok=True)
    scene_objs = []
    outlines = []
    vo = ["# 第五章 %s · 口播稿（教师独白）" % ep_label, "",
          "> 与 `docs/%s/page-script.json` 中每页的 `text` 动作**逐字一致**；共 %d 页。" % (ch, len(pages)),
          "> 配音：晓晓 `zh-CN-XiaoxiaoNeural`，rate `+0%`。口播不出现罗马数字、升降号、调名符号与公式；",
          "> 阶名按「纸（徵）/ 决（角）」代读，唱名按「哆来咪索拉」代读（仅 TTS，字幕与屏幕保持原文）。", ""]
    total_chars = 0
    total_dur = 0
    for i, pg in enumerate(pages):
        sid = "scene_%d" % (i + 1)
        seg = "%02d" % (i + 1)
        els, acts = build_page(pg["kind"], pg)
        texts = [a["content"] for a in acts if a["type"] == "text"]
        chars = sum(len(t.replace(" ", "")) for t in texts)
        total_chars += chars
        total_dur += pg["dur"]
        budget = pg["dur"] - 1.6 - 0.45 * max(0, len(texts) - 1)
        est = chars / CPS
        flag = "OVER" if est > budget else ("tight" if est > budget * 0.93 else "ok")
        print("  %s %-5s %2ds  %d lines  %3d chars  est %5.1fs  budget %5.1fs  %s" % (ch, seg, pg["dur"], len(texts), chars, est, budget, flag))
        if est > budget:
            raise SystemExit("speech over budget in %s %s" % (ch, seg))
        scene_objs.append({
            "id": sid, "order": i + 1, "segment": seg, "title": pg["title"], "duration": pg["dur"],
            "elements": els,
            "stage": {"type": pg.get("stype", "svg+three"), "desc": pg["stage"], "targets": pg["targets"]},
            "actions": acts,
        })
        outlines.append({
            "id": sid, "type": "slide", "title": pg["title"], "description": pg["desc"],
            "keyPoints": pg["kp"], "order": i + 1, "estimatedDuration": pg["dur"], "design": pg["design"],
        })
        vo.append("## %s · %s（%ds · 第 %d 页 · %d 句 / %d 字）" % (sid, pg["title"], pg["dur"], i + 1, len(texts), chars))
        vo.extend(["- " + t for t in texts])
        vo.append("")
    vo.append("---")
    vo.append("")
    vo.append("全片口播合计 **%d 字**（按 4.3 字/秒约 %.1f 秒语音，留白约 %.1f 秒）。" % (total_chars, total_chars / CPS, total_dur - total_chars / CPS))
    assert abs(total_dur - 180) < 1e-6, total_dur

    outline = {"languageDirective": lang, "courseTitle": title, "outlines": outlines}
    ps = {
        "schema": "musictheory.%s.page-script/1" % ch,
        "courseTitle": title,
        "canvas": {"w": 1000, "h": 562.5, "margin": 50},
        "zones": {"hudBottom": 44, "subtitleTop": 500, "contentBottomMax": 495,
                  "note": "页面元素一律落在 50–950 × 50–495；500–562.5 留给影片字幕条；HUD 在 0–44。渲染时 ×1.92 映射到 1920×1080。"},
        "tokens": {"ink": INK, "accent": ACC, "sub": SUB, "note": DIM, "warm": WARM},
        "stageNote": "stage 是影片的 3D/SVG 视觉层，不属于 slide 文本元素；spotlight 的 elementId 可指向 elements 或 stage.targets。",
        "scenes": scene_objs,
    }
    with open(os.path.join(ROOT, "docs", ch, "course-outline.json"), "w", encoding="utf-8") as f:
        json.dump(outline, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(os.path.join(ROOT, "docs", ch, "page-script.json"), "w", encoding="utf-8") as f:
        json.dump(ps, f, ensure_ascii=False, indent=2)
        f.write("\n")
    with open(os.path.join(ROOT, "docs", ch, "voiceover.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(vo) + "\n")
    print("%s: %d pages, %d chars, total %ds -> docs/%s/" % (ch, len(pages), total_chars, total_dur, ch))


LANG = ("用简体中文讲授，术语沿用教材与国内通行乐理（五声调式、五声音阶、阶名、正音、偏音、六声调式、七声调式、清乐、雅乐、燕乐、同宫系统、同主音调、调的五度循环等）。"
        "阶名（宫商角徵羽）与偏音名称只以汉字出现，罗马数字音级标记、升降号与谱例只在页面出现，口播改读「第一级」「清角」「C 宫调式」等。"
        "海景为讲解比喻，不引入航海术语；口播为教师独白，不出现学生台词或舞台提示。")


# =====================================================================================
# 上集 ch05a — 第 1–3 节
# =====================================================================================
A = [
    dict(kind="open", dur=10, prefix="s1", title="五声调式",
         kicker="第五章 · 上集", sub="五个音，也能写出一条河", hint="五声音阶 · 五种调式 · 音级特性",
         desc="以海面五颗礁石（五声）开场，提出本章主题：五个音怎样构成调式；报路线。",
         kp=["五个音可以构成完整的调式体系，是中国民族音乐的基础",
              "本章分三集：五声调式、六声与七声、同宫系统与五度循环",
              "上集依次讲五声音阶的由来、五种五声调式、同主音调与音级特性",
              "海面与礁石为讲解比喻，用来说明音列与主音的关系"],
         design="全屏碧海晨光；左列文字（章号 16 / 标题 36 / 副标 24 / 关键词行 18），右侧海面上五颗礁石排成弧线，最大的一颗发光。",
         stage="晨光海面：五颗发光礁石沿弧线排开，最左一颗最大最亮，海面有缓慢波光与白浪",
         targets=["s1_ring"],
         lines=[("s1_ring", "你好。五个音，也能写出一整条河。"), ("s1_hint", "这一集，看五声调式。")]),
    dict(kind="body", dur=26, prefix="s2", title="五声音阶",
         rows=["按纯五度，连生五次", "五个音收进一个八度", "由低到高：宫 商 角 徵 羽", "唱名：do re mi sol la"],
         note=["阶名与唱名一一对应：宫=do，商=re，角=mi，徵=sol，羽=la"],
         desc="从宫音出发按纯五度连续相生五音，再收进一个八度，得到五声音阶与五个阶名。",
         kp=["五声音阶由宫音起按纯五度相生五次，再收进一个八度得到",
              "五个音由低到高称宫、商、角、徵、羽，合称阶名",
              "阶名与首调唱名对应：宫 do、商 re、角 mi、徵 sol、羽 la",
              "五声音阶内不出现 fa 与 si"],
         design="左文右图：左侧标题与四行要点（纯五度链 → 收进八度 → 阶名 → 唱名）；右侧五根光柱按纯五度排开后收拢成五个阶名的弧。",
         stage="五度相生链：五根光柱按纯五度向右上升起，随后收拢成一八度内的五颗星，依次亮出宫商角徵羽",
         targets=["s2_fifths", "s2_scale"],
         lines=[("s2_fifths", "从宫音起，连续向上生出五个纯五度，就得到五个音。"),
                ("s2_scale", "把这五个音收进同一个八度，就是五声音阶。"),
                ("s2_scale", "它们叫宫、商、角、徵、羽，唱名是 do、re、mi、sol、la。"),
                ("s2_note", "阶名读准了，后面的调式就好认了。")]),
    dict(kind="body", dur=24, prefix="s3", title="五个音的台阶",
         rows=["宫 — 商　大二度", "商 — 角　大二度", "角 — 徵　小三度", "徵 — 羽　大二度", "羽 — 宫　小三度"],
         note=["没有半音、没有三整音；宫—角为唯一大三度"],
         desc="五声音阶相邻音程只有大二度与小三度，没有半音与三整音；宫与角之间是唯一的大三度。",
         kp=["五声音阶相邻两音只有大二度与小三度",
              "没有半音、也没有三整音，所以五声旋律听来平和",
              "宫与角构成唯一的大三度，是识别宫音的特征音程",
              "小三度在五声调式中按级进计"],
         design="左文右图：左侧标题与五行音程表；右侧五颗星围成环，环上标出大二度／小三度，宫与角之间连一道发光的大三度弧。",
         stage="五声环：五颗星围成一圈，宫—角一条金色大三度弧高亮，其余四段标大二度／小三度",
         targets=["s3_ring", "s3_big3"],
         lines=[("s3_ring", "相邻两音之间，只有大二度和小三度。"),
                ("s3_ring", "没有半音，也没有三整音，所以听起来平和。"),
                ("s3_big3", "宫到角的大三度，是五声调式里唯一的大三度。")]),
    dict(kind="body", dur=28, prefix="s4", title="五种五声调式",
         rows=["宫调式　以宫为主音", "商调式　以商为主音", "角调式　以角为主音", "徵调式　以徵为主音", "羽调式　以羽为主音"],
         note=["以 C 为宫：C 宫 · D 商 · E 角 · G 徵 · A 羽"],
         desc="五声正音都可以作主音，由此得到宫、商、角、徵、羽五种五声调式；同一组音换主音就换调式。",
         kp=["五声正音中的任何一个音都能作主音",
              "以哪个音为主音，就叫哪个调式：宫、商、角、徵、羽共五种",
              "以 C 为宫时五种调式分别是 C 宫、D 商、E 角、G 徵、A 羽",
              "五种调式的音完全相同，只是主音不同"],
         design="左文右图：左侧标题与五行调式表；右侧五颗星的光环轮转，依次由不同的一颗成为主音并亮起。",
         stage="海面五颗礁石围成环，主星依次在宫商角徵羽之间轮转点亮，中央浮出调名（C 宫 · D 商 · E 角 · G 徵 · A 羽）",
         targets=["s4_five"],
         lines=[("s4_five", "五声音阶里，每个音都能当主音。"),
                ("s4_five", "以哪个音为主音，就叫哪种调式。"),
                ("s4_five", "宫、商、角、徵、羽，一共五种五声调式。"),
                ("s4_note", "都以 C 为宫：C 宫、D 商、E 角、G 徵、A 羽。")]),
    dict(kind="body", dur=26, prefix="s5", title="同主音调",
         rows=["主音相同，宫音不同", "五种调式各用一组音", "调号不同，色彩也不同"],
         note=["以 C 为主音：C 宫 · C 商 · C 角 · C 徵 · C 羽"],
         desc="同主音调指主音相同、宫音不同的五种调式；它们各自属于不同的宫系统，音阶与调号都不同。",
         kp=["同主音调是主音相同、宫音不同的五种五声调式",
              "由于宫音不同，五种同主音调各用一组不同的音",
              "同主音调的调号不同，色彩也不同",
              "以 C 为主音时有 C 宫、C 商、C 角、C 徵、C 羽五种"],
         design="左文右图：左侧标题与三行要点；右侧固定一颗主星 C，周围五组五边形礁石圈依次亮起，每组圈上发光的那一点（宫音）位置不同。",
         stage="同主音：中央主星固定为 C，五组五角礁环依次点亮，每组被点亮为宫音的一角位置各不相同",
         targets=["s5_same"],
         lines=[("s5_same", "主音相同、宫音不同的五种调式，叫同主音调。"),
                ("s5_same", "都拿 C 当主音，宫音却各不相同。"),
                ("s5_same", "宫音不同，调号不同，色彩也不同。")]),
    dict(kind="body", dur=28, prefix="s6", title="五声调式的音级",
         rows=["主音：最稳定", "四、五级：支撑主音，较稳定", "其余音级：不稳定，趋向稳定音", "多声部：看和声配置"],
         note=["小三度也算级进，这是五声旋律的特点"],
         desc="五声调式的音级特性：主音最稳定，四、五级支撑主音；多声部中稳定与否取决于和声配置；小三度按级进计。",
         kp=["单声部中主音最稳定，四、五级音与主音成四、五度关系，对主音有支撑",
              "其余音级不稳定，常向稳定音进行",
              "多声部音乐中，哪个音稳定要看和声配置",
              "五声调式中小三度按级进计，是旋律的基本步幅"],
         design="左文右图：左侧标题与四行要点；右侧五声环上主音加发光环，四、五级向主音连支撑弧，环上小三度段标「级进」。",
         stage="五声环：主星加外环脉动，四、五级向主音连支撑弧；羽—宫、角—徵两段小三度标「级进」",
         targets=["s6_support"],
         lines=[("s6_support", "五声调式里，主音最稳定。"),
                ("s6_support", "四、五级音从上下支撑主音，也较稳定。"),
                ("s6_support", "其余的音不稳定，常向稳定音进行。"),
                ("s6_support", "多声部里，哪个音稳定，还要看和声怎么配。"),
                ("s6_note", "小三度也算级进，这是五声旋律的特点。")]),
    dict(kind="recap", dur=20, prefix="s7", title="记住三句话",
         l1="五声：宫 商 角 徵 羽，只有大二度和小三度",
         l2="五种调式：谁当主音，就是哪种调式",
         l3="音级稳定：看主音，也看和声", note="阶名读音：徵 zhǐ · 角 jué",
         next="下一集 · 偏音与六声七声",
         desc="用三句话收束上集，并预告中集的偏音、六声与七声。",
         kp=["五声音阶由宫商角徵羽构成，相邻只有大二度与小三度",
              "五种五声调式的区别只在谁当主音",
              "音级的稳定既看主音也看和声",
              "下一集讲偏音、六声调式与七声调式"],
         design="三行要点自上而下依次亮起；下方一行预告；海面五颗星连成一条弧海带。",
         stage="五颗星连成一条起伏的潮线，海面渐亮，为下一集的偏音礁石留出画面",
         targets=["s7_l1", "s7_l2"],
         lines=[("s7_l1", "五声：宫、商、角、徵、羽，只有大二度和小三度。"),
                ("s7_l2", "五种调式，只看谁当主音。")]),
    dict(kind="next", dur=18, prefix="s8", title="下一集",
         l1="偏音：清角 · 变徵 · 变宫 · 闰",
         l2="六声调式 · 七声调式", l3="阶名与音级标记",
         note="在五声的缝隙里，再放进两块新礁石",
         desc="预告中集内容：四个偏音、六声与七声调式、九个阶名与音级标记。",
         kp=["四个偏音是清角、变徵、变宫、闰",
              "在五声基础上加一个偏音得六声调式，加两个得七声调式",
              "中集将给出九个阶名及其音级标记",
              "本页为片中预告，片尾卡与下一集呼应"],
         design="左侧标题与三行预告清单；海面出现两块新礁石的剪影（清角与变宫的位置），片尾卡淡入「下一集 · 六声与七声」。",
         stage="海面远处浮出两块新礁影子（角—徵之间、羽—宫之间），片尾卡淡入",
         targets=["s8_next"],
         lines=[("s8_next", "下一集，加进偏音，看六声和七声调式。"),
                ("s8_next", "再认一认阶名和它们的标记。")]),
]

# =====================================================================================
# 中集 ch05b — 第 4–6 节
# =====================================================================================
B = [
    dict(kind="open", dur=8, prefix="s1", title="偏音",
         kicker="第五章 · 中集", sub="五个音之外，再加两个音", hint="六声调式 · 七声调式 · 阶名与标记",
         desc="以海面两块新礁石引出偏音：在五声之间再放进新音，得到六声与七声。",
         kp=["偏音是在五声正音之外加入的音，共四个",
              "中集依次讲六声调式、七声调式、九个阶名与音级标记",
              "海面新礁石是偏音的比喻",
              "本集承接上集五声音阶，为下集同宫系统做准备"],
         design="全屏正午浅海；左列文字（章号 16 / 标题 36 / 副标 24 / 关键词行 18），右侧浅滩上两块新礁石亮起。",
         stage="正午浅海：水下礁盘上五颗老礁石之间，两块新礁（清角、变宫位置）缓缓亮起",
         targets=["s1_pian"],
         lines=[("s1_pian", "你好。五个音之外，还能加音。"), ("s1_pian", "看六声与七声。")]),
    dict(kind="body", dur=28, prefix="s2", title="六声调式",
         rows=["五声 ＋ 清角 → 五种", "五声 ＋ 变宫 → 五种", "合计：十种六声调式"],
         note=["偏音只作辅助与色彩，不能当主音"],
         desc="在五声调式基础上加一个偏音（清角或变宫）得到六声调式，共十种。",
         kp=["六声调式是在五声调式基础上加入一个偏音而成",
              "加清角得五种，加变宫得五种，共十种",
              "偏音只起辅助与色彩作用，不能作主音",
              "六声调式仍保持五声的基本味道"],
         design="左文右图：左侧标题与三行要点；右侧浅滩上五颗老礁＋一块新礁的组合图，新礁以珊瑚橙标识，分「加清角」「加变宫」两行。",
         stage="浅海礁盘：五颗青绿老礁，两块珊瑚橙新礁分别标注「清角」「变宫」，下方两行计数（5 + 5 = 10）",
         targets=["s2_six"],
         lines=[("s2_six", "在五声调式上，加一个偏音，就是六声调式。"),
                ("s2_six", "加清角，得到五种；加变宫，也得到五种。"),
                ("s2_six", "合起来，一共十种六声调式。"),
                ("s2_note", "偏音只起辅助和色彩作用，不能当主音。")]),
    dict(kind="body", dur=24, prefix="s3", title="两块新礁石",
         rows=["清角 = 角音上方小二度", "变宫 = 宫音下方小二度", "以 C 为宫：清角 F，变宫 B"],
         note=["清角嵌在角与徵之间；变宫嵌在羽与宫之间"],
         desc="清角位于角音上方小二度、嵌在角与徵之间；变宫位于宫音下方小二度、嵌在羽与宫之间。",
         kp=["清角是角音上方小二度，位置在角与徵之间",
              "变宫是宫音下方小二度，位置在羽与宫之间",
              "偏音嵌进五声的小三度缝隙里，补成六声",
              "以 C 为宫时清角是 F，变宫是 B"],
         design="左文右图：左侧标题与三行要点；右侧把五声环画出两条「缝」，两块新礁分别嵌进角—徵、羽—宫之间。",
         stage="五声环上角—徵、羽—宫两段亮出缝隙，两块新礁嵌入并标注清角、变宫",
         targets=["s3_pos"],
         lines=[("s3_pos", "清角在角音上方小二度，填进角和徵之间。"),
                ("s3_pos", "变宫在宫音下方小二度，填进羽和宫之间。"),
                ("s3_pos", "所以六声调式，听起来仍是五声的味道。")]),
    dict(kind="body", dur=26, prefix="s4", title="七声调式",
         rows=["五声 ＋ 两个偏音", "清乐 · 雅乐 · 燕乐", "每类五种，共十五种"],
         note=["偏音四个：清角 · 变徵 · 变宫 · 闰"],
         desc="在五声基础上加两个偏音得七声调式；按所加偏音分为清乐、雅乐、燕乐三类，共十五种。",
         kp=["七声调式是五声加两个偏音而成",
              "按所加偏音不同分成清乐、雅乐、燕乐三类",
              "每类各五种，共十五种七声调式",
              "四个偏音是清角、变徵、变宫、闰"],
         design="左文右图：左侧标题与三行要点；右侧礁盘上四条缝，两个位置亮起不同组合（三类各一行小环）。",
         stage="浅海礁盘上五颗老礁加两块新礁，三条小环分别对应清乐、雅乐、燕乐的组合",
         targets=["s4_seven"],
         lines=[("s4_seven", "加两个偏音，就是七声调式。"),
                ("s4_seven", "按照所加偏音的不同，分成三类。"),
                ("s4_seven", "清乐、雅乐、燕乐，每一类各五种。"),
                ("s4_seven", "合起来，一共十五种七声调式。")]),
    dict(kind="body", dur=32, prefix="s5", title="三类七声",
         rows=["清乐：清角 ＋ 变宫（最常用）", "雅乐：变徵 ＋ 变宫", "燕乐：清角 ＋ 闰"],
         note=["以 C 为宫：清乐 F、B　雅乐 F♯、B　燕乐 F、B♭"],
         desc="三类七声的偏音组合：清乐用清角与变宫，雅乐用变徵与变宫，燕乐用清角与闰；以 C 为宫差别只在第四级与第七级。",
         kp=["清乐＝清角＋变宫，是最常用的七声",
              "雅乐＝变徵＋变宫，变徵比徵音低半音",
              "燕乐＝清角＋闰，闰比宫音低一个大二度",
              "以 C 为宫时，三类七声只差在第四级与第七级"],
         design="左文右图：左侧标题与三行组合；右侧三条并排的七点光带（清乐／雅乐／燕乐），第四、第七个点用珊瑚橙标出偏音。",
         stage="三条并排七点光带：清乐（F B）、雅乐（F♯ B）、燕乐（F B♭），偏音两点珊瑚橙高亮",
         targets=["s5_three"],
         lines=[("s5_three", "清乐，加清角和变宫，也是最常用的七声。"),
                ("s5_three", "雅乐，加变徵和变宫，变徵比徵音低半音。"),
                ("s5_three", "燕乐，加清角和闰，闰比宫音低一个大二度。"),
                ("s5_three", "以 C 为宫，三类只差在第四级和第七级。")]),
    dict(kind="body", dur=28, prefix="s6", title="九个阶名",
         rows=["正音：宫 商 角 徵 羽", "偏音：清角 变徵 变宫 闰", "标记按音级：Ⅰ宫 Ⅳ清角 ♯Ⅳ变徵 ♭Ⅶ闰"],
         note=["以 C 为宫：C D E F G A B；偏音 F♯ 与 B♭"],
         desc="五声正音加四个偏音共九个阶名；各阶名按调式音级有固定标记。",
         kp=["正音五个：宫、商、角、徵、羽",
              "偏音四个：清角、变徵、变宫、闰，共九个阶名",
              "阶名按调式音级标记：宫 Ⅰ、清角 Ⅳ、变徵 ♯Ⅳ、闰 ♭Ⅶ、变宫 Ⅶ",
              "以 C 为宫时九个音是 C D E F F♯ G A B♭ B"],
         design="左文右图：左侧标题与三行要点；右侧九颗星按音级排开，五颗正音青绿、四颗偏音珊瑚橙，每颗下方标罗马数字。",
         stage="九星阶名图：自左到右按音级排 Ⅰ–Ⅶ（含 ♯Ⅳ、♭Ⅶ），正音青绿、偏音珊瑚橙，下方写阶名",
         targets=["s6_names"],
         lines=[("s6_names", "宫、商、角、徵、羽，叫正音。"),
                ("s6_names", "清角、变徵、变宫、闰，叫偏音，一共四个。"),
                ("s6_names", "它们各有音级标记，按调式音级来写。"),
                ("s6_names", "正音是骨架，偏音是色彩。")]),
    dict(kind="recap", dur=22, prefix="s7", title="记住三句话",
         l1="六声 ＝ 五声 ＋ 1 个偏音", l2="七声 ＝ 五声 ＋ 2 个偏音",
         l3="清乐 · 雅乐 · 燕乐，各五种", note="偏音：清角 · 变徵 · 变宫 · 闰",
         next="下一集 · 同宫系统与五度循环",
         desc="收束中集：六声、七声与偏音组合，预告下集同宫系统与五度循环。",
         kp=["六声是五声加一个偏音，七声是五声加两个偏音",
              "七声分三类：清乐、雅乐、燕乐，各五种",
              "偏音只有四个名称：清角、变徵、变宫、闰",
              "下一集讲同宫系统各调与调的五度循环"],
         design="三行要点依次亮起，下方预告行；浅海礁盘渐深，过渡到深海色调。",
         stage="浅海过渡到深海：礁盘下沉，远处出现环礁轮廓，片尾卡淡入「下一集 · 同宫系统与五度循环」",
         targets=["s7_l1", "s7_l3"],
         lines=[("s7_l1", "六声加一个偏音，七声加两个偏音。"),
                ("s7_l3", "清乐、雅乐、燕乐，偏音各不相同。"),
                ("s7_note", "记住这四个名字：清角、变徵、变宫、闰。")]),
    dict(kind="next", dur=12, prefix="s8", title="下一集",
         l1="同宫系统各调", l2="调的五度循环", l3="五声调式的应用与表现特性",
         note="同一个宫音，五个调式，一个圈",
         desc="预告下集内容：同宫系统、升降号调与五度循环、应用与表现特性。",
         kp=["下一集讲同宫系统各调：宫音相同的五个调式",
              "调的五度循环把十五个宫系统排成一圈",
              "最后讲五声调式的应用与表现特性",
              "本页为片中预告，与下集片头呼应"],
         design="左侧标题与三行预告；深海背景中一条环礁亮起，片尾卡淡入「下一集 · 同宫系统与五度循环」。",
         stage="深海环礁亮起，环礁上五个泊位与远处的五度环，片尾卡淡入",
         targets=["s8_next"],
         lines=[("s8_next", "下一集，看同宫系统的五个调。"), ("s8_next", "还有调的五度循环。")]),
]

# =====================================================================================
# 下集 ch05c — 第 7–9 节
# =====================================================================================
C = [
    dict(kind="open", dur=8, prefix="s1", title="同宫与五度",
         kicker="第五章 · 下集", sub="一个宫音，五个调", hint="同宫系统 · 调的五度循环 · 应用",
         desc="以深海环礁开场：一个宫音生出五个调，十五个宫系统排成五度环。",
         kp=["同宫系统是宫音相同、主音不同的五个调式",
              "下集讲同宫系统、升降号调与五度循环、应用与表现特性",
              "十五个宫系统围成调的五度循环",
              "深海环礁与五度环是讲解比喻"],
         design="全屏深海蓝洞；左列文字（章号 16 / 标题 36 / 副标 24 / 关键词行 18），右侧环礁上五个泊位与一圈光环。",
         stage="深海蓝洞：环礁上五个泊位亮起，外圈十五个刻度围成五度环",
         targets=["s1_ring"],
         lines=[("s1_ring", "你好。一个宫音，五个调。"), ("s1_ring", "看同宫与五度循环。")]),
    dict(kind="body", dur=28, prefix="s2", title="同宫系统",
         rows=["宫音相同的五种调式", "C 宫系统：C 宫 D 商 E 角 G 徵 A 羽", "同一组音，主音不同", "五个调式共用一个宫音"],
         note=["同宫系统：音列相同、调号相同"],
         desc="宫音相同的五个调式合称同宫系统；以 C 为宫的五个调式是 C 宫、D 商、E 角、G 徵、A 羽。",
         kp=["宫音相同的五个调式合称同宫系统",
              "C 宫系统的五个调是 C 宫、D 商、E 角、G 徵、A 羽",
              "同宫系统各调音列相同、主音不同",
              "同一宫系统的各调调号相同"],
         design="左文右图：左侧标题与四行要点；右侧环礁一圈五个泊位（C 宫、D 商、E 角、G 徵、A 羽），中间标宫音 C，五个泊位依次点亮。",
         stage="环礁五泊位：中央标宫音 C，五个泊位 C 宫 / D 商 / E 角 / G 徵 / A 羽 依次亮起并以潮线相连",
         targets=["s2_samegong"],
         lines=[("s2_samegong", "宫音相同的五种调式，合起来叫同宫系统。"),
                ("s2_samegong", "以 C 为宫：C 宫、D 商、E 角、G 徵、A 羽。"),
                ("s2_samegong", "它们用同一组音，只是主音各不相同。"),
                ("s2_samegong", "五个调式，共用一个宫音。")]),
    dict(kind="body", dur=24, prefix="s3", title="同宫的关系",
         rows=["宫音：相同", "音列：相同 → 调号相同", "主音：不同 → 调式不同"],
         note=["同宫系统调号相同；同主音调调号不同"],
         desc="同宫系统各调宫音、音列与调号相同，主音与调式不同；与同主音调正好相反。",
         kp=["同宫系统各调宫音相同、音列相同，所以调号相同",
              "它们的差别在主音不同、调式不同",
              "同主音调则主音相同、宫音不同，所以调号不同",
              "两组概念必须分清"],
         design="左文右图：左侧标题与三行关系；右侧两栏对照（同宫系统／同主音调），分别标出「同」与「不同」的两格。",
         stage="环礁上两栏对照：同宫系统（宫音同·调号同·主音异）／同主音调（主音同·宫音异·调号异）",
         targets=["s3_rel"],
         lines=[("s3_rel", "同宫系统各调，宫音相同，音列也相同。"),
                ("s3_rel", "所以调号相同，只是主音不同。"),
                ("s3_rel", "这和同主音调正好相反。"),
                ("s3_rel", "一个同宫，一个同主音，别弄混。")]),
    dict(kind="body", dur=30, prefix="s4", title="升号调",
         rows=["G 宫 1♯　D 宫 2♯　A 宫 3♯", "E 宫 4♯　B 宫 5♯", "F♯ 宫 6♯　C♯ 宫 7♯"],
         note=["宫音上行五度 → 加一个升号；一个宫系统共用一个调号"],
         desc="宫音每上行一个纯五度，宫系统就多一个升号：从 G 宫到 C♯ 宫共七个升号宫系统。",
         kp=["宫音上行纯五度，宫系统多一个升号",
              "七个升号宫系统：G 宫、D 宫、A 宫、E 宫、B 宫、F♯ 宫、C♯ 宫",
              "一个宫系统内的五个调式共用一个调号",
              "五声调式的调号由宫音决定"],
         design="左文右图：左侧标题与三行升号表；右侧环礁上七个泊位沿顺时针依次亮起，每个泊位旁标 1♯–7♯。",
         stage="环礁七泊位顺时针依次亮起，标注 G 宫 1♯ 至 C♯ 宫 7♯",
         targets=["s4_sharp"],
         lines=[("s4_sharp", "以宫音为准，向上走纯五度，就多一个升号。"),
                ("s4_sharp", "G 宫一个升号，D 宫两个，A 宫三个。"),
                ("s4_sharp", "再往上：E 宫四个，B 宫五个，升 F 宫六个，升 C 宫七个。"),
                ("s4_sharp", "每个宫系统里，五个调式共用同一个调号。")]),
    dict(kind="body", dur=30, prefix="s5", title="调的五度循环",
         rows=["向上五度 → 升号 ＋1", "向下五度 → 降号 ＋1", "十五个宫系统围成一圈"],
         note=["升号：G D A E B F♯ C♯", "降号：F B♭ E♭ A♭ D♭ G♭ C♭"],
         desc="把十五个宫系统按纯五度排成一圈，就是调的五度循环：上行加升号、下行加降号，正上方是 C 宫。",
         kp=["调的五度循环把十五个宫系统按纯五度排成一圈",
              "向上五度增加一个升号，向下五度增加一个降号",
              "正上方是不带升降号的 C 宫",
              "右侧九个宫系统也可读出升号：G、D、A、E、B、F♯、C♯",
              "环上相邻两宫相差一个纯五度"],
         design="左文右图：左侧标题与三行要点；右侧完整十五格钟面（C 宫在顶，右侧 7 升、左侧 7 降），底部标两行升降号顺序。",
         stage="十五格五度环：C 宫在正上方，顺时针 G D A E B F♯ C♯、逆时针 F B♭ E♭ A♭ D♭ G♭ C♭，逐格点亮",
         targets=["s5_circle"],
         lines=[("s5_circle", "把调按纯五度排成一个圈，就是调的五度循环。"),
                ("s5_circle", "向右，升号一个个加上去；向左，降号一个个加上去。"),
                ("s5_circle", "一共十五个宫系统，转一圈，回到 C。"),
                ("s5_circle", "降号那一边：F、降 B、降 E、降 A、降 D、降 G、降 C。")]),
    dict(kind="body", dur=30, prefix="s6", title="怎么听，怎么用",
         rows=["徵调式、宫调式：明亮、开朗", "羽调式：柔美、深沉", "商调式、角调式：较少见"],
         note=["偏音多作润饰、经过、辅助，让五声更丰富"],
         desc="五声调式的表现特性：徵调式与宫调式明快，羽调式柔美深沉，商、角调式较少见；偏音起润饰作用。",
         kp=["徵调式与宫调式通常明亮开朗，最为常用",
              "羽调式柔美深沉；商调式与角调式相对少见",
              "偏音多作润饰、经过、辅助，使五声旋律更丰富",
              "调式选择体现民族风格"],
         design="左文右图：左侧标题与三行特性；右侧三个色彩光团（宫徵暖白、羽深青、商角暗蓝）配短波形带。",
         stage="深海三个光团：宫徵暖白、羽深青、商角暗蓝，各配一段波形光带",
         targets=["s6_color", "s6_note"],
         lines=[("s6_color", "五声调式里，徵调式和宫调式最明快。"),
                ("s6_color", "羽调式柔和、深沉；商调式和角调式用得少。"),
                ("s6_note", "偏音常用来润饰旋律，让五声更丰富。"),
                ("s6_note", "民族风格，就藏在这些选择里。")]),
    dict(kind="recap", dur=20, prefix="s7", title="记住三句话",
         l1="同宫系统：宫音相同，调号相同", l2="五度循环：上行加升号，下行加降号",
         l3="五声调式：谁当主音，就是哪种调式", note="宫音定调号：15 个宫系统 × 5 个调式",
         next="下一章 · 大调式和小调式",
         desc="收束全章：同宫系统、五度循环与五声调式的主音原则，预告下一章。",
         kp=["同宫系统的各调宫音相同、调号相同",
              "五度循环中上行加升号、下行加降号",
              "五声调式的区别在谁当主音",
              "下一章进入大调式和小调式"],
         design="三行要点依次亮起，下方预告行；五度环收拢成一条光带，片尾卡淡入「下一章 · 大调式和小调式」。",
         stage="十五格五度环收拢成深海一条光环，片尾卡淡入",
         targets=["s7_l1", "s7_l2"],
         lines=[("s7_l1", "宫音相同、调号相同，是同宫系统。"),
                ("s7_l2", "宫音上行加升号，下行加降号，围成五度圈。"),
                ("s7_l3", "五声调式，只看谁当主音。")]),
    dict(kind="next", dur=10, prefix="s8", title="下一章",
         l1="大调式 · 小调式", l2="作品中调的明确法", l3="从五声，走进七声的大世界",
         note="第六章 · 大调式和小调式",
         desc="预告第六章：大调式和小调式及作品中调的明确法。",
         kp=["下一章讲大调式与小调式",
              "同时讲作品中调的明确法",
              "从五声走向七声的大小调体系",
              "本页为全章收尾预告"],
         design="左侧标题与三行预告；深海渐亮，片尾卡淡入「下一章 · 大调式和小调式」。",
         stage="深海渐亮、片尾卡淡入，结束全章",
         targets=["s8_next"],
         lines=[("s8_next", "下一章，大调式和小调式。"), ("s8_next", "从五声，走进七声的大世界。")]),
]

print("== ch05a ==")
emit("ch05a", "五声调式：五声音阶、五种调式与音级特性", LANG, "上集", "a", A)
print("== ch05b ==")
emit("ch05b", "偏音与六声七声调式：阶名与标记", LANG, "中集", "b", B)
print("== ch05c ==")
emit("ch05c", "同宫系统与五度循环：五声调式的应用", LANG, "下集", "c", C)
