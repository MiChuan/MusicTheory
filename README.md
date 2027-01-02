# MusicTheory

**李重光《音乐理论基础》程序化教学短片 · Procedural teaching films for Li Chongguang's _Music Theory Fundamentals_**

[![License](https://img.shields.io/badge/license-MITNC--1.0-orange.svg)](LICENSE)
[![Three.js](https://img.shields.io/badge/Three.js-r169-000000.svg)](https://threejs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522-339933.svg)](package.json)

中文 | [English](#english)

---

## 目录

- [项目简介](#项目简介)
- [课程进度](#课程进度)
- [交付清单](#交付清单)
- [特性](#特性)
- [各章视觉体系](#各章视觉体系)
- [仓库结构](#仓库结构)
- [环境要求](#环境要求)
- [快速开始](#快速开始)
- [重建与导出](#重建与导出)
- [质量校验](#质量校验)
- [设计文档](#设计文档)
- [路线图](#路线图)
- [贡献](#贡献)
- [安全](#安全)
- [许可证](#许可证)
- [教材引用与免责声明](#教材引用与免责声明)
- [致谢](#致谢)
- [English](#english)

## 项目简介

本仓库按李重光《音乐理论基础》的章节顺序，逐章制作 **180 秒解说影片** 与 **8K 课程海报**。第一章、第二章依据 1962 年版（ISBN 9787103003466）；自第三章起依据 **《音乐理论基础（第二版）》**（人民音乐出版社 2022-10，ISBN 9787103063514），记谱符号与音名标注统一遵循 **中国音乐家协会通行规范**（见 [docs/notation-standard.md](docs/notation-standard.md)）。

目前已完成第一至第七章：**14 集 180 秒影片 + 14 张海报**（第三章拆上下集，第五、六、七章各拆上中下三集），另含 4 张 4K 母版。第一至四章海报为 16:9 8K（7680×4320），第五至七章九张为 4:3 8K（7680×5760，适配视频号封面）。

- **画面 100% 由代码生成**：天空、海面、草地、光柱、光阶、乐谱符号等全部由 Three.js / WebGL 着色器、DOM/SVG 排版绘制；不加载任何外部 3D 模型、贴图、HDRI、音乐符号字体或音频素材。
- **声音全部可复现**：旁白由 edge-tts 生成，配乐、提示音与听辨示例由 numpy 合成，全部脚本可在本地重建。
- **只提交源码**：影片、海报、逐帧缓存、TTS 音频、ffmpeg 二进制等大文件被 `.gitignore` 排除，仓库只跟踪代码、配置与文档。

> 演示视频与海报不随仓库分发。请按[重建与导出](#重建与导出)在本地生成，或查看仓库 Releases（如有发布）。

## 课程进度

| 章 | 教材内容 | 时长 | 成片规格 | 海报 | 分镜脚本 | 状态 |
|---|---|---|---|---|---|---|
| 第一章 | 音及音高（4 节） | 180 s | 1080p30 · H.264 + AAC | 8K 7680×4320 | [docs/ch01/storyboard.md](docs/ch01/storyboard.md) | ✅ 已交付 |
| 第二章 | 音律（5 节） | 180 s | 4K 母版 + 1080p 发布版 | 8K 7680×4320 | [docs/ch02/storyboard.md](docs/ch02/storyboard.md) | ✅ 已交付 |
| 第三章 · 上集 | 记谱法 第 1–4 节（音符与休止符 / 五线谱 / 写法 / 谱号） | 180 s | 4K 母版 + 1080p 发布版 | 8K 7680×4320 | [docs/ch03/storyboard.md](docs/ch03/storyboard.md) | ✅ 已交付 |
| 第三章 · 下集 | 记谱法 第 5–8 节（增长音值 / 变音记号 / 省略记号 / 演奏法的记号） | 180 s | 4K 母版 + 1080p 发布版 | 8K 7680×4320 | [docs/ch03/storyboard.md](docs/ch03/storyboard.md) | ✅ 已交付 |
| 第四章 | 调式总论（4 节：调式 音阶 调 调性 / 调式音级及其特性 / 多声部音乐中的调式关系 / 调式的多样性及其表现意义） | 180 s | 4K 母版 + 1080p 发布版 | 8K 7680×4320 | [docs/ch04/storyboard.md](docs/ch04/storyboard.md) + [设计包](docs/ch04/page-script.json) | ✅ 已交付 |
| 第五章 · 上集 | 以五声音阶为基础的各种调式 第 1–3 节（五声调式 / 同主音调 五种五声调式的特征 / 五声调式音级的特性） | 180 s | 1080p30 · H.264 + AAC | 4:3 8K 7680×5760 | [docs/ch05a/storyboard.md](docs/ch05a/storyboard.md) | ✅ 已交付 |
| 第五章 · 中集 | 第 4–6 节（六声调式 / 七声调式 / 阶名与音级标记） | 180 s | 1080p30 · H.264 + AAC | 4:3 8K 7680×5760 | [docs/ch05b/storyboard.md](docs/ch05b/storyboard.md) | ✅ 已交付 |
| 第五章 · 下集 | 第 7–9 节（同宫系统各调 / 升降号调 调的五度循环 / 应用及其表现特性） | 180 s | 1080p30 · H.264 + AAC | 4:3 8K 7680×5760 | [docs/ch05c/storyboard.md](docs/ch05c/storyboard.md) | ✅ 已交付 |
| 第六章 · 上集 | 大调式和小调式 第 1–3 节（大调式 / 小调式 / 大小调式音级的标记和名称） | 180 s | 1080p30 · H.264 + AAC | 4:3 8K 7680×5760 | [docs/ch06a/storyboard.md](docs/ch06a/storyboard.md) | ✅ 已交付 |
| 第六章 · 中集 | 第 4–6 节（大小调式音级的特性 / 大调各调 关系大小调 小调各调 / 同主音大小调 大小调的比较） | 180 s | 1080p30 · H.264 + AAC | 4:3 8K 7680×5760 | [docs/ch06b/storyboard.md](docs/ch06b/storyboard.md) | ✅ 已交付 |
| 第六章 · 下集 | 第 7–9 节（各类大小调的应用及其表现特性 / 特种自然大小调 / 作品中调的明确法） | 180 s | 1080p30 · H.264 + AAC | 4:3 8K 7680×5760 | [docs/ch06c/storyboard.md](docs/ch06c/storyboard.md) | ✅ 已交付 |
| 第七章 · 上集 | 音程 第 1–4 节（音程 旋律音程 和声音程 / 音程的级数和音数 / 自然音程和变化音程 / 单音程与复音程） | 180 s | 1080p30 · H.264 + AAC | 4:3 8K 7680×5760 | [docs/ch07a/storyboard.md](docs/ch07a/storyboard.md) | ✅ 已交付 |
| 第七章 · 中集 | 第 5–8 节（音程的转位 / 构成和识别音程的方法 / 等音程 / 协和音程与不协和音程） | 180 s | 1080p30 · H.264 + AAC | 4:3 8K 7680×5760 | [docs/ch07b/storyboard.md](docs/ch07b/storyboard.md) | ✅ 已交付 |
| 第七章 · 下集 | 第 9–12 节（稳定音程与不稳定音程 / 调式中的音程 / 不协和音程的解决 / 音程在音乐中的应用及其表现特性） | 180 s | 1080p30 · H.264 + AAC | 4:3 8K 7680×5760 | [docs/ch07c/storyboard.md](docs/ch07c/storyboard.md) | ✅ 已交付 |
| 第八章起 | 和弦…… | 180 s / 章 | 计划沿用 | — | — | ⏳ 规划中 |

## 交付清单

以下文件由 `tools/` 脚本在本地生成，**均被 `.gitignore` 排除，不随仓库分发**；文件名与规格可用于复现后核对。

| 成片（`dist/`） | 规格 | 大小 |
|---|---|---|
| `ch01_180s_1080p30.mp4` | 1920×1080 | 250 MB |
| `ch02_180s_2160p30.mp4` / `ch02_180s_1080p30.mp4` | 4K 母版 / 1080p | 1014 MB / 207 MB |
| `ch03a_180s_2160p30.mp4` / `ch03a_180s_1080p30.mp4` | 4K 母版 / 1080p | 287 MB / 52 MB |
| `ch03b_180s_2160p30.mp4` / `ch03b_180s_1080p30.mp4` | 4K 母版 / 1080p | 281 MB / 51 MB |
| `ch04_180s_2160p30.mp4` / `ch04_180s_1080p30.mp4` | 4K 母版 / 1080p | 306 MB / 55 MB |
| `ch05a_180s_1080p30.mp4` | 1920×1080 | 114 MB |
| `ch05b_180s_1080p30.mp4` | 1920×1080 | 88 MB |
| `ch05c_180s_1080p30.mp4` | 1920×1080 | 116 MB |
| `ch06a_180s_1080p30.mp4` | 1920×1080 | 48.5 MB |
| `ch06b_180s_1080p30.mp4` | 1920×1080 | 36.6 MB |
| `ch06c_180s_1080p30.mp4` | 1920×1080 | 54.4 MB |
| `ch07a_180s_1080p30.mp4` | 1920×1080 | 59.3 MB |
| `ch07b_180s_1080p30.mp4` | 1920×1080 | 65.4 MB |
| `ch07c_180s_1080p30.mp4` | 1920×1080 | 55.9 MB |

统一编码：180.00 s / 5400 帧 / 30 fps / H.264 High `yuv420p(tv, bt709)` + AAC 224 kbps 48 kHz stereo，faststart。

海报位于 `assets/poster/`，每集四档：`<章>_poster.png`（8K 源）、`_4k.png`（3840×2160 或 3840×2880）、`_8k.jpg`、`_web.jpg`（2560 宽）。共 14 套，其中第五至七章九套为 4:3（7680×5760）。

## 特性

- **纯代码画面**：程序化天空、太阳、草地、海面、粒子与光柱；文字与乐谱符号走 DOM/SVG 层，不烘进 WebGL 纹理，8K 下依然锐利。
- **自绘乐谱符号库**：`site/shared/notation.js` 以 SVG `<path>` 手绘谱号、符头、符干、符尾、七种休止符、变音记号、连音/延音弧线、延长记号、断音/保持音、琶音/滑音、八度虚线、斜线等约 30 个字形，不使用任何音乐符号字体；`site/shared/notation-standard.json` 是记法与音名的唯一数据源（音组上标/下标、线位编码、读法表）。
- **共享海景舞台**：`site/shared/ocean.js` 提供落日天空、涌浪海面、浪花沙滩、海雾粒子与海鸥，`site/shared/stage3.js` 提供统一的调色、bloom、颗粒与暗角，两集共用。
- **共享星野舞台**：`site/shared/space.js` 提供程序化星穹（银河带 + 星云）、三级星点（远 / 亮 / 暖）与近景星尘；`stage3.js` 新增 `uWarm` 调色开关，ch04 用冷调星空。
- **共享白昼海面**：`site/shared/sea.js` 用同一套水面着色器做「同一片海三段旅程」——`dawn` 晨光碧海、`shallow` 正午浅海（焦散纹）、`deep` 深蓝海面；`site/shared/deck.js` 是从第四章抽出的通用页面引擎（页面文字 / spotlight / 字幕 / 片尾卡），`site/shared/gfx.js` 是 SVG 小工具。
- **共享雪山舞台**：`site/shared/snow.js` 用同一座程序化雪山（高度场 + 雪 / 岩顶点色 + 远脊剪影 + 飘雪 + 星点 / 极光帘）做「同一座雪山三段海拔」——`dawn` 山脚晨雾、`noon` 山腰正午、`aurora` 峰顶星暮极光；`site/shared/snowkit.js` 提供雪阶（全宽带 / 半音窄档 / 增二度宽档）、音级柱、音符胶囊行与十五调环等 SVG 小工具。
- **共享九寨沟舞台**：`site/shared/jiuzhai.js` 用同一片程序化九寨沟做「同一片九寨沟，三处水景」——`pools` 五彩池晨雾（五级钙化彩池 + 秋林）、`falls` 诺日朗瀑布正午（三段水帘着色器 + 钙化崖壁 + 水雾粒子）、`mirror` 镜海暮色（倒影与细波纹）；`site/shared/intervalkit.js` 提供音程尺（八级 / 十二格半音）、音符胶囊行、音程光点与弧线等 SVG 小工具。
- **五声调式记法标准**：`docs/notation-standard.md §16` 规定五声阶名（宫商角徵羽）、四偏音（清角 / 变徵 / 变宫 / 闰）、六声七声构成、调名（`C 宫调式`）、五声调式音级标记与 TTS 读音（徵 zhǐ、角 jué 等），机器可读表在 `notation-standard.json` 的 `wusheng`。
- **音程记法标准**：`docs/notation-standard.md §18` 规定音程名称与两音写法（`大三度`、`C—E`、`C♯—E`）、十四种自然音程（半音 / 全音数与类别）、变化音程、转位（`9 − 原级数`、性质成对互换）、等音程、协和三档（极完全 / 完全 / 不完全）与不协和、稳定音程与调式中的音程、解决（增扩大 / 减缩小）；机器可读表在 `notation-standard.json` 的 `intervals`。
- **大小调式记法标准**：`docs/notation-standard.md §17` 规定六种大小调式（自然 / 和声 / 旋律 × 大 / 小）、15 大调与 15 关系小调调号表、关系大小调与同主音大小调、特种自然大小调（利底亚 / 混合利底亚 / 多利亚 / 弗里几亚 / 洛克里亚，及伊奥尼亚、爱奥利亚）、调的明确法四步；机器可读表在 `notation-standard.json` 的 `majorMinor`。
- **课程设计包先行**：第四章起按 `ai-course-generation` 的课程设计法则手写 `course-outline.json` / `page-script.json` / `voiceover.md`，`tools/check_course.py` 做 P0 规则校验，`tools/course_to_voice.py` 把页面脚本的 `text` 动作派生为 TTS 旁白与 spotlight 时间表。
- **先声后画**：旁白先用 TTS 合成并测量时长，回填 `timeline.json` 后再驱动画面；所有画面是时间 `t` 的纯函数（`window.__seek(t)`），任意一帧可单独重渲。
- **断点续渲**：`render_frames.py` 跳过已存在的帧，可按帧区间重渲受影响的片段。
- **多章复用**：`tools/chcfg.py` 集中管理各章路径与段落锚点，所有工具默认处理 `ch01`，用 `--chapter` 切换章节。
- **可复现的声音**：配乐为加法合成与包络（BPM、和声进行、提示音、A/B 听辨均在脚本中定义）。
- **可验证**：每章分镜含验收清单（时长、帧数、字幕对齐、符号几何、时值对齐等），`tools/shot.py` 可单帧抽检。

## 各章视觉体系

| 章 | 视觉世界 | 核心母题 |
|---|---|---|
| 第一章 音及音高 | 深空冰原 · 荧光绿线稿 | 发光弦驻波、噪声粒子云、光轴列、九层八度塔、钢琴卷帘 |
| 第二章 音律 | 晴空草原 · 暖金日光 | 12 级光阶、分音列与五度环（23.46 音分缺口）、4:5:6 光三角、24 级石阶 |
| 第三章 记谱法（上下集） | 黄昏海岸 · 落日金橙 | 乐谱光板（SVG 谱面）、七级时值阶梯与休止符台阶、第三线高亮与符干方向对照、四谱号同线异读、半音格（变音记号）、八度虚线/长休止/震音/反复、演奏法图鉴 |
| 第四章 调式总论 | 靛蓝星野 · 琥珀主星 | 主星与星座环、C/a 两条音阶阶梯、七音级半圆（Ⅰ–Ⅶ 衬线罗马数字 + 名称）、支撑三角与「倾向→解决」引力弧、稳定 / 正音级两行点阵、旋律 / 低音双轨 A/B、三组色彩星座、收束星带 |
| 第五章 五声调式（上中下三集） | 同一片海三段旅程：晨光碧海 → 正午浅海 → 深蓝海面 | 五颗礁石与五声环（宫—角唯一大三度）、五度相生链收进八度、五种调式轮转主音、同主音五迷你五角环、上 / 下五度支撑弧；六声 / 七声三行七点光带（清乐 · 雅乐 · 燕乐，偏音珊瑚橙）、九个阶名轴；环礁泊位（同宫系统）、升号弧、十五格调的五度循环、三色彩波形 |
| 第六章 大小调式（上中下三集） | 同一座雪山三段海拔：山脚晨雾 → 山腰正午 → 峰顶星暮极光 | 向阳 / 背阴双坡、六阶雪梯（全宽带 · 半音窄档 · 增二度弧）、上下行胶囊行、七根音级石柱、十五格大 / 小调五度环、关系大小调双行连音、同主音双行三处降号、大小调对照表、七条白键山脊与七种调式格、明确调性三步卡 |
| 第七章 音程（上中下三集） | 同一片九寨沟三处水景：五彩池晨雾 → 诺日朗瀑布正午 → 镜海暮色 | 两枚水滴与距离弧、旋律 / 和声双栏、八级音梯与十二格半音梯、十四枚自然音程光点、变化音程双梯、单复音程上下梯；镜面转位尺、八级与性质配对卡、构成与识别步骤卡、等音程双尺、三同心水环、不协和锯齿浪；七级度数轴（稳定 / 不稳定）、大调音程阶梯、自然 / 和声小调双行、解决两组水滴（增扩大 / 减缩小）、级进 / 跳进弧、三条波纹、和弦预览光柱 |

## 仓库结构

```
.
├─ README.md · LICENSE · package.json
├─ CONTRIBUTING.md · CODE_OF_CONDUCT.md · SECURITY.md
├─ docs/
│  ├─ ch01/storyboard.md        第一章锁定分镜（逐句旁白 / 时间码 / 画面指令 / 音符数据）
│  ├─ ch02/storyboard.md        第二章锁定分镜 + 实施记录
│  ├─ ch03/storyboard.md        第三章上下两集分镜 v2（第二版 + 协会规范口径）+ 实施记录
│  ├─ ch04/storyboard.md        第四章分镜（9 页）+ 实施记录
│  ├─ ch04/course-outline.json  第四章课程大纲（9 页 slide，skill 格式）
│  ├─ ch04/page-script.json     第四章页面脚本（1000×562.5 元素 + actions）
│  ├─ ch04/voiceover.md         第四章口播稿（与 page-script text 逐字一致）
│  ├─ ch05a|b|c/                第五章上中下三集：storyboard.md + course-outline.json + page-script.json + voiceover.md
│  ├─ ch06a|b|c/                第六章上中下三集：storyboard.md + course-outline.json + page-script.json + voiceover.md
│  ├─ ch07a|b|c/                第七章上中下三集：storyboard.md + course-outline.json + page-script.json + voiceover.md
│  └─ notation-standard.md      记谱与符号标准（全系列统一；§15 调式音级与调名、§16 五声阶名 / 偏音 / 调名 / 音级标记、TTS 读音表）
├─ script/
│  ├─ voice.json                第一章旁白稿（26 句）
│  ├─ ch02/voice.json           第二章旁白稿（30 句）
│  ├─ ch03a/voice.json          第三章上集旁白稿（27 句）
│  ├─ ch03b/voice.json          第三章下集旁白稿（27 句）
│  ├─ ch04/voice.json           第四章旁白稿（28 句，由 course_to_voice.py 派生）
│  ├─ ch05a/voice.json          第五章上集旁白稿（25 句）
│  ├─ ch05b/voice.json          第五章中集旁白稿（26 句）
│  ├─ ch05c/voice.json          第五章下集旁白稿（27 句）
│  ├─ ch06a/voice.json          第六章上集旁白稿（30 句）
│  ├─ ch06b/voice.json          第六章中集旁白稿（31 句）
│  ├─ ch06c/voice.json          第六章下集旁白稿（33 句）
│  ├─ ch07a/voice.json          第七章上集旁白稿（30 句）
│  ├─ ch07b/voice.json          第七章中集旁白稿（29 句）
│  └─ ch07c/voice.json          第七章下集旁白稿（30 句）
├─ site/                        可交互的 Three.js 影片工程
│  ├─ index.html · css/ · js/   第一章成片（?render=1 进入逐帧导出模式）
│  ├─ poster.html               第一章 8K 海报
│  ├─ ch02/                     第二章成片与海报（结构同上，自带暖色舞台）
│  ├─ ch03a/ · ch03b/           第三章上下集成片与海报（黄昏海岸 + 乐谱光板）
│  ├─ ch04/                     第四章成片与海报（靛蓝星野 + 七音级半圆；页面由 page-script.json 驱动）
│  ├─ ch05a/ · ch05b/ · ch05c/  第五章上中下三集成片与海报（晨海 / 浅海 / 深蓝海；五声环 · 七点光带 · 十五格五度环）
│  ├─ ch06a/ · ch06b/ · ch06c/  第六章上中下三集成片与海报（晨雾 / 正午 / 极光；雪阶 · 十五调环 · 七条山脊）
│  ├─ ch07a/ · ch07b/ · ch07c/  第七章上中下三集成片与海报（五彩池 / 瀑布 / 镜海；音程尺 · 水环 · 解决图）
│  ├─ shared/                   共享模块：notation.js（符号库）· notation-standard.json · ocean.js · space.js（星野）· sea.js（白昼海面）· snow.js（雪山）· snowkit.js（雪景 SVG 工具）· jiuzhai.js（九寨沟三水景）· intervalkit.js（音程 SVG 工具）· gfx.js · deck.js（页面引擎）· stage3.js · kit.js
│  └─ vendor/                   three@0.169 + examples 后期通道（本地副本）
└─ tools/                       全流程脚本
   ├─ chcfg.py                  多章路径 / 段落锚点配置
   ├─ make_audio.py             edge-tts 逐句合成并测量时长
   ├─ build_timeline.py         在固定段落窗口内排布旁白，生成 timeline.json
   ├─ make_mix.py               ch01 混音（旁白 + 合成配乐）
   ├─ make_mix_ch02.py          ch02 混音（含两处 A/B 听辨）
   ├─ make_mix_ch03.py          ch03a / ch03b 混音（海浪床 + 随谱面触发的示范音）
   ├─ make_mix_ch04.py          ch04 混音（星野环境声 + 音阶 / 解决 / A-B 低音 / 三段色彩乐句）
   ├─ make_mix_ch05.py          ch05a/b/c 混音（五声化和声 + 海涌噪声床 + 三集示范音）
   ├─ make_mix_ch06.py          ch06a/b/c 混音（C 大调 / a 小调主题 + 山风噪声床 + 六种音阶 / 特种调式 / 明确法示范音）
   ├─ make_mix_ch07.py          ch07a/b/c 混音（C–Am–F–G 主题 + 溪流噪声床 + 音程「先分后合」示范音）
   ├─ gen_ch05_packages.py      第五章三集设计包的手写内容源（生成 docs/ch05a|b|c/*.json 与 voiceover.md）
   ├─ gen_ch06_packages.py      第六章三集设计包的手写内容源（生成 docs/ch06a|b|c/*.json 与 voiceover.md）
   ├─ gen_ch07_packages.py      第七章三集设计包的手写内容源（生成 docs/ch07a|b|c/*.json 与 voiceover.md）
   ├─ check_course.py           课程设计包 P0 规则校验（--chapter ch04|ch05a|ch05b|ch05c|ch06a|ch06b|ch06c|ch07a|ch07b|ch07c）
   ├─ course_to_voice.py        从 page-script 派生 voice.json 与 focus.json（ch05 阶名读音替换、ch06 调名去空格、ch07 两音读「C 到 E」）
   ├─ localserve.py             渲染工具进程内临时静态服务（shot / poster / render_frames 自动调用，无需常驻 http.server）
   ├─ render_frames.py          Playwright + 逐帧截图（断点续渲；--workers 多进程 / --fmt / --q / --w / --from / --to）
   ├─ build_video.py            ffmpeg 编码（ch01、ch05a/b/c、ch06a/b/c、ch07a/b/c 1080p；ch02、ch03a、ch03b、ch04 4K 母版 + 1080p）
   ├─ poster.py                 8K 海报单帧输出（16:9 7680×4320，或第五至七章 4:3 7680×5760）
   └─ shot.py                   单帧抽检
```

生成物目录（均在 `.gitignore` 中）：`dist/`（成片）、`assets/`（TTS 音频、海报及各尺寸）、`build/`（逐帧缓存、混音 wav、日志）。

## 环境要求

- **操作系统**：当前渲染管线在 Windows 10/11 上验证（PowerShell / Git Bash）。macOS 与 Linux 可运行大部分脚本，但需把 `tools/*.py` 中的 `FFMPEG` 指向系统 `ffmpeg`（见下文）。
- **Python 3.11+**（已在 3.13 验证）：`edge-tts`、`playwright`、`numpy`、`imageio-ffmpeg`
- **Node.js ≥ 22**（仅用于重新获取 three 依赖；`site/vendor/` 已入库，可直接使用）
- **Microsoft Edge**：Playwright 以 `channel="msedge"` 启动，无需另外下载 Chromium
- **GPU**：支持 WebGL2 的显卡（已在 NVIDIA RTX 4060 Laptop，ANGLE D3D11 验证）
- **网络**：首次构建旁白时需要访问 edge-tts 服务；渲染与后期全部离线

`tools/*.py` 默认调用 `tools/ffmpeg.exe`（被 `.gitignore` 忽略），可用 `imageio-ffmpeg` 自带的二进制填入：

```bash
python -m pip install edge-tts playwright numpy imageio-ffmpeg
python -c "import imageio_ffmpeg, shutil; shutil.copy(imageio_ffmpeg.get_ffmpeg_exe(), 'tools/ffmpeg.exe')"
# macOS / Linux: 把 ffmpeg 可执行文件放到 tools/ffmpeg.exe，或将脚本中 FFMPEG 改为系统路径
```

## 快速开始

```bash
git clone https://github.com/MiChuan/MusicTheory.git
cd MusicTheory
python -m pip install edge-tts playwright numpy imageio-ffmpeg
# 可选：重新拉取 three 依赖（site/vendor 已内置）
npm install
```

启动本地静态服务并预览（另开一个终端保持运行）：

```bash
python -m http.server 8123 --bind 127.0.0.1 --directory .
```

上面的常驻服务仅供浏览器交互预览；`render_frames.py` / `shot.py` / `poster.py` 会通过 `tools/localserve.py` 在各自进程内自起临时端口的静态服务，不需要它常驻。

| 页面 | 地址 |
|---|---|
| 第一章互动预览 | `http://127.0.0.1:8123/site/index.html` |
| 第二章互动预览 | `http://127.0.0.1:8123/site/ch02/index.html` |
| 第三章上集预览 | `http://127.0.0.1:8123/site/ch03a/index.html` |
| 第三章下集预览 | `http://127.0.0.1:8123/site/ch03b/index.html` |
| 第四章预览 | `http://127.0.0.1:8123/site/ch04/index.html` |
| 第五章上集预览 | `http://127.0.0.1:8123/site/ch05a/index.html` |
| 第五章中集预览 | `http://127.0.0.1:8123/site/ch05b/index.html` |
| 第五章下集预览 | `http://127.0.0.1:8123/site/ch05c/index.html` |
| 第六章上集预览 | `http://127.0.0.1:8123/site/ch06a/index.html` |
| 第六章中集预览 | `http://127.0.0.1:8123/site/ch06b/index.html` |
| 第六章下集预览 | `http://127.0.0.1:8123/site/ch06c/index.html` |
| 第七章上集预览 | `http://127.0.0.1:8123/site/ch07a/index.html` |
| 第七章中集预览 | `http://127.0.0.1:8123/site/ch07b/index.html` |
| 第七章下集预览 | `http://127.0.0.1:8123/site/ch07c/index.html` |

预览模式：`空格` 播放/暂停，`←` / `→` 快退/快进 5 秒。链接后加 `?render=1` 进入逐帧导出模式（`window.__seek(t)`，供 `render_frames.py` / `shot.py` 使用）；加 `?render=1&w=3840` 以 4K 离屏尺寸渲染。

## 重建与导出

流程固定为「旁白 → 时间轴 → 混音 → 逐帧 → 成片 → 海报」，各步可单独重跑。

### 第一章（1080p）

```bash
python tools/make_audio.py                      # 26 句旁白 → assets/audio/narration/
python tools/build_timeline.py                  # → site/data/timeline.json
python tools/make_mix.py                        # → build/mix.wav
python tools/render_frames.py                   # 5400 帧 PNG → build/frames/
python tools/build_video.py                     # → dist/ch01_180s_1080p30.mp4
python tools/poster.py --w 7680 --h 4320        # → assets/poster/ch01_poster.png
```

### 第二章（4K 母版 + 1080p 发布版）

```bash
python tools/make_audio.py --chapter ch02              # 30 句旁白 → assets/audio/ch02/narration/
python tools/build_timeline.py --chapter ch02          # → site/ch02/data/timeline.json
python tools/make_mix_ch02.py                          # → build/ch02/mix.wav
python tools/render_frames.py --chapter ch02 --fmt jpg --q 98 --w 3840   # 5400 帧 → build/ch02/frames/
python tools/build_video.py --chapter ch02 --preset medium --crf 17      # → dist/ch02_180s_2160p30.mp4 + 1080p
python tools/poster.py --chapter ch02 --w 7680 --h 4320                  # → assets/poster/ch02_poster.png
```

- 4K 逐帧使用 JPEG q98（实测 0.14 s/帧，5400 帧约 13 分钟、约 15 GB）；同分辨率 PNG 约 2.1 s/帧。JPEG 源在编码时用 `scale=in_range=full:out_range=tv:out_color_matrix=bt709` 转为 bt709 电视范围 yuv420p，避免全范围输出在部分播放器偏灰。
- 编码 4K + 1080p 约 9 分钟（libx264 `medium`、CRF 17）。
### 第三章（上下两集，各 4K 母版 + 1080p 发布版）

```bash
for CH in ch03a ch03b; do
  python tools/make_audio.py --chapter $CH         # 27 句旁白 → assets/audio/$CH/narration/
  python tools/build_timeline.py --chapter $CH     # → site/$CH/data/timeline.json
  python tools/make_mix_ch03.py --chapter $CH      # → build/$CH/mix.wav（海浪 + 配乐 + 示范音）
  python tools/render_frames.py --chapter $CH --fmt jpg --q 98 --w 3840   # 5400 帧 → build/$CH/frames/
  python tools/build_video.py --chapter $CH --preset medium --crf 17      # → dist/${CH}_180s_2160p30.mp4 + 1080p
  python tools/poster.py --chapter $CH --w 7680 --h 4320                  # → assets/poster/${CH}_poster.png
done
```

- 第三章实测：单集 5400 帧约 11 分钟（0.12 s/帧，JPEG q98，约 9.2 GB）；海浪与乐谱光板叠加后仍保持这一速度。
- 声音设计：BPM 72、F 大调分解和弦与 pad，叠加程序化海浪噪声床；随画面触发的示范音全部按 `timeline.json` 时间排布（时值七级阶梯、九条线位、四种谱号同线异音、附点/延音线/延长记号、半音格升降、调号与临时记号、8va、震音、反复、连音/断音/保持音/琶音/滑音）。
- 符号与读法一律取自 `site/shared/notation.js`，其内嵌数据与 `site/shared/notation-standard.json` 保持一致（可用 Node 导入比对，见[质量校验](#质量校验)）。
### 第四章（调式总论，4K 母版 + 1080p 发布版）

```bash
python tools/check_course.py --chapter ch04        # 设计包 P0 校验（0 error）
python tools/course_to_voice.py --chapter ch04     # page-script → script/ch04/voice.json + site/ch04/data/focus.json
python tools/make_audio.py --chapter ch04          # 28 句旁白 → assets/audio/ch04/narration/
python tools/build_timeline.py --chapter ch04      # → site/ch04/data/timeline.json
python tools/make_mix_ch04.py --chapter ch04       # → build/ch04/mix.wav（星野配乐 + 示范音）
python tools/render_frames.py --chapter ch04 --fmt jpg --q 98 --w 3840   # 5400 帧 → build/ch04/frames/
python tools/build_video.py --chapter ch04 --preset medium --crf 17      # → dist/ch04_180s_2160p30.mp4 + 1080p
python tools/poster.py --chapter ch04 --w 7680 --h 4320                  # → assets/poster/ch04_poster.png
```

- 第四章实测：5400 帧 16.5 分钟（0.18 s/帧，JPEG q98，9.25 GB）；旁白 28 句实测 142.35s，各段尾余量 1.1–6.7 s；编码 7.8 分钟 → 4K 母版 320.0 MB、1080p 57.2 MB；8K 海报单帧 12.2 s（24.3 MB）。
- 页面文字直接读取 `site/ch04/data/page-script.json`（1000×562.5 设计坐标 ×1.92），spotlight 转为非目标文字压暗 52% + 目标左侧光条；舞台为 `space.js` 星野 + SVG 星图（主星环、七音级半圆、引力弧、两行点阵、双轨、三组星座、收束星带）。
- 声音：BPM 72、C–Am–F–G 循环 + 随机高音闪粒 + 高通星风床；七音星座、两套音阶、七音级、稳定和弦与四组解决、低音 C–F–G、旋律 A/B 双低音、大调/小调/五声三段色彩乐句、收尾主和弦琶音全部按 `timeline.json` 触发。
### 第五章（上中下三集，各 1080p 成片 + 4:3 8K 海报）

```bash
python tools/check_course.py --chapter ch05a     # 三集各跑一遍（ch05a / ch05b / ch05c，均 PASS）
python tools/course_to_voice.py --chapter ch05a  # page-script → script/ch05a/voice.json + site/ch05a/data/focus.json
python tools/make_audio.py --chapter ch05a       # 25 / 26 / 27 句旁白 → assets/audio/ch05X/narration/
python tools/build_timeline.py --chapter ch05a   # → site/ch05X/data/timeline.json
python tools/make_mix_ch05.py --chapter ch05a    # → build/ch05X/mix.wav
python tools/render_frames.py --chapter ch05a --fmt jpg --q 98 --w 1920   # 5400 帧 → build/ch05X/frames/
python tools/build_video.py --chapter ch05a --preset medium --crf 17      # → dist/ch05X_180s_1080p30.mp4
python tools/poster.py --chapter ch05a --w 7680 --h 5760                  # → assets/poster/ch05X_poster.png（4:3）
```

- 第五章实测：1080p 逐帧 0.05 s/帧（5400 帧约 4.2 分钟/集，JPEG q98），编码约 1.5 分钟/集；4:3 8K 海报单帧约 9 s。
- 页面：三集共用 `site/shared/deck.js`；舞台为 `sea.js` 海面（`dawn` / `shallow` / `deep`）+ 每集 SVG 阶名 / 音级图（`show.js`）。
- 声音：BPM 72、C 宫五声化和声（C–Am–Dm–G）+ 海涌噪声床；五度相生链、五声音阶、五种调式、同主音省宫音、六声 / 七声三组、九个阶名、五度循环 15 宫音全部按 `timeline.json` 触发。
### 第六章（上中下三集，各 1080p 成片 + 4:3 8K 海报）

```bash
python tools/check_course.py --chapter ch06a     # 三集各跑一遍（ch06a / ch06b / ch06c，均 PASS）
python tools/course_to_voice.py --chapter ch06a  # page-script → script/ch06a/voice.json + site/ch06a/data/focus.json
python tools/make_audio.py --chapter ch06a       # 30 / 31 / 33 句旁白 → assets/audio/ch06X/narration/
python tools/build_timeline.py --chapter ch06a   # → site/ch06X/data/timeline.json
python tools/make_mix_ch06.py --chapter ch06a    # → build/ch06X/mix.wav
python tools/render_frames.py --chapter ch06a --fmt jpg --q 98 --w 1920 --workers 2   # 5400 帧
python tools/build_video.py --chapter ch06a --preset medium --crf 17                  # → dist/ch06X_180s_1080p30.mp4
python tools/poster.py --chapter ch06a --w 7680 --h 5760                              # → assets/poster/ch06X_poster.png（4:3）
```

- 第六章实测：1080p 逐帧 JPEG q98、双进程约 0.06 s/帧（5400 帧约 6 分钟/集）；编码约 1.5 分钟/集；4:3 8K 海报单帧约 9 s。
- 页面：三集共用 `site/shared/deck.js`；舞台为 `site/shared/snow.js`（`dawn` / `noon` / `aurora`）+ 每集 SVG（`site/shared/snowkit.js`：雪阶 / 胶囊行 / 十五调环 / 卡片）。
- 声音：BPM 72，C 大调与 a 小调用同一组音做主题循环（C–Am–F–G）+ 山风噪声床；六种大小调音阶、关系 / 同主音对照、五种特种调式、明确法短例全部按 `timeline.json` 触发。
### 第七章（上中下三集，各 1080p 成片 + 4:3 8K 海报）

```bash
python tools/check_course.py --chapter ch07a     # 三集各跑一遍（ch07a / ch07b / ch07c，均 PASS）
python tools/course_to_voice.py --chapter ch07a  # page-script → script/ch07a/voice.json + site/ch07a/data/focus.json
python tools/make_audio.py --chapter ch07a       # 30 / 29 / 30 句旁白 → assets/audio/ch07X/narration/
python tools/build_timeline.py --chapter ch07a   # → site/ch07X/data/timeline.json
python tools/make_mix_ch07.py --chapter ch07a    # → build/ch07X/mix.wav
python tools/render_frames.py --chapter ch07a --fmt jpg --q 98 --w 1920 --workers 2   # 5400 帧
python tools/build_video.py --chapter ch07a --preset medium --crf 17                  # → dist/ch07X_180s_1080p30.mp4
python tools/poster.py --chapter ch07a --w 7680 --h 5760                              # → assets/poster/ch07X_poster.png（4:3）
```

- 第七章实测：1080p 逐帧 JPEG q98、双进程约 0.06 s/帧（5400 帧约 2.9 分钟/集）；编码约 1.3 分钟/集；4:3 8K 海报单帧约 11 s。
- 页面：三集共用 `site/shared/deck.js`；舞台为 `site/shared/jiuzhai.js`（`pools` / `falls` / `mirror`）+ 每集 SVG（`site/shared/intervalkit.js`：音程尺 / 胶囊行 / 光点 / 弧线 / 卡片）。
- 声音：BPM 72，C–Am–F–G 主题循环 + 溪流噪声床；每个音程示范一律「先分后合」（根音、冠音先后，再同时），十四种自然音程、变化音程、转位、等音程、协和三类、解决、级进 / 跳进全部按 `timeline.json` 触发。
- 第八章等后续章节共用 `chcfg.py` 的配置（`--chapter ch08` …）。

### 单帧抽检与海报预览

```bash
python tools/shot.py "33,75,150" --chapter ch02            # 截 1920×1080 到 build/ch02/shots/
python tools/shot.py "33" --chapter ch02 --w 3840          # 4K 单帧
python tools/poster.py --chapter ch02 --w 1920 --h 1080 --out build/ch02/poster_preview.png
```

## 质量校验

- **逐帧完整性**：`render_frames.py` 会跳过已存在的帧；重渲受影响区段前先删除对应区间文件。导出前可检查帧数是否为 5400 且无空文件。
- **成片规格**：`ffmpeg -i <mp4>` 核对 180.00 s、分辨率、帧率、`yuv420p(tv, bt709)` 与音频流。
- **内容验收**：每章分镜末尾的「验收清单」列有时长误差、字幕对齐、乐理数据读数、符号几何与听感示例等人工检查项。
- **记法标准一致性**：`docs/notation-standard.md`、`site/shared/notation-standard.json` 与 `notation.js` 三处一致；音名（c¹ / F₂）、变音记号前置写法（♯g¹）与线位换算（G 谱号 g¹→第二线、F 谱号 f→第四线、C 谱号 c¹→第三/四线）均按协会规范。
- **音画对齐**：听辨示例与提示音均以 `timeline.json` 的时间戳排布；混音后用 `ffmpeg -f f32le` 解码检查峰值与区间响度。

本项目暂无自动化单元测试；欢迎补充截图比对或时间轴校验脚本（见 [CONTRIBUTING.md](CONTRIBUTING.md)）。

## 设计文档

- 第一章分镜：[docs/ch01/storyboard.md](docs/ch01/storyboard.md)
- 第二章分镜与实施记录：[docs/ch02/storyboard.md](docs/ch02/storyboard.md)
- 第三章分镜（上下两集，定稿 v2）：[docs/ch03/storyboard.md](docs/ch03/storyboard.md)
- 第四章分镜与课程设计包：[docs/ch04/storyboard.md](docs/ch04/storyboard.md) · [course-outline.json](docs/ch04/course-outline.json) · [page-script.json](docs/ch04/page-script.json) · [voiceover.md](docs/ch04/voiceover.md)
- 第五章三集分镜与课程设计包：[上集](docs/ch05a/storyboard.md) · [中集](docs/ch05b/storyboard.md) · [下集](docs/ch05c/storyboard.md)（各含 course-outline / page-script / voiceover）
- 第六章三集分镜与课程设计包：[上集](docs/ch06a/storyboard.md) · [中集](docs/ch06b/storyboard.md) · [下集](docs/ch06c/storyboard.md)（各含 course-outline / page-script / voiceover）
- 第七章三集分镜与课程设计包：[上集](docs/ch07a/storyboard.md) · [中集](docs/ch07b/storyboard.md) · [下集](docs/ch07c/storyboard.md)（各含 course-outline / page-script / voiceover）
- 记谱与符号标准（全系列统一）：[docs/notation-standard.md](docs/notation-standard.md)

## 路线图

- [x] 第一章 音及音高 · 180 s · 1080p + 8K 海报
- [x] 第二章 音律 · 180 s · 4K 母版 + 1080p + 8K 海报 · 两处 A/B 听辨
- [x] 第三章 记谱法 · 上/下集各 180 s · 4K 母版 + 1080p + 每集一张 8K 海报 · 自绘 SVG 谱面符号库
- [x] 第四章 调式总论 · 180 s · 4K 母版 + 1080p + 8K 海报 · 课程设计包（大纲 / 页面脚本 / 口播稿）+ 星野舞台
- [x] 第五章 以五声音阶为基础的各种调式 · 上中下三集各 180 s · 1080p 成片 + 每集 4:3 8K 海报 · 白昼海面舞台 · 五声阶名标准 §16
- [x] 第六章 大调式和小调式 作品中调的明确法 · 上中下三集各 180 s · 1080p 成片 + 每集 4:3 8K 海报 · 雪山三段海拔舞台 · 大小调标准 §17
- [x] 第七章 音程 · 上中下三集各 180 s · 1080p 成片 + 每集 4:3 8K 海报 · 九寨沟三水景舞台 · 音程标准 §18
- [ ] 教材书页核对：第三至七章部分正文措辞、第二版具体页码与例曲；第五章第六节音级标记写法、第八节 15 个宫系统列法；第六章自然小调 Ⅶ 别名、特种自然大小调范围与明确法条目顺序；第七章变化音程措辞、复音程命名上限、纯四度协和归类、等音程例证、调式中音程列举范围与解决规则（各章分镜 §4 已标注待核对，不影响成片结构）
- [ ] 第八章及以后（和弦、音程的转位应用……）
- [ ] 可选：抽帧比对与时间轴校验自动化

## 贡献

欢迎提 Issue 与 Pull Request。开始之前请阅读：

- [CONTRIBUTING.md](CONTRIBUTING.md) — 开发流程、编码约定与 PR 检查清单
- [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) — 社区行为准则（Contributor Covenant 2.1）
- [SECURITY.md](SECURITY.md) — 漏洞报告方式与范围

参与贡献即表示同意按本仓库 [LICENSE](LICENSE) 授权。

## 安全

请勿在公开 Issue 中提交漏洞细节，报告方式见 [SECURITY.md](SECURITY.md)。

## 许可证

本仓库采用项目版权人自定义的 **MIT + NO CLAUDE License (MITNC-1.0)**，SPDX 标识符为 `LicenseRef-MITNC-1.0`，见 [LICENSE](LICENSE)。

- **版权人**：CodeAnt（`Copyright (c) 2026 CodeAnt`）。
- 该许可基于 MIT，并附带「NO CLAUDE EXCLUSION」等附加条款，**不是 OSI 认可的标准开源许可**，GitHub 的许可识别不会自动匹配；请在引用时以 `LICENSE` 全文为准。
- `package.json` 的 `license` 字段写作 `SEE LICENSE IN LICENSE`，指向本文件。
- 若你希望项目采用 OSI 认可的许可以便更广泛复用，可考虑 Apache-2.0（Google 推荐的开源许可）或 MIT，需由版权人决定并替换 `LICENSE`。

第三方依赖与其许可：three.js（MIT）、Playwright（Apache-2.0）、NumPy（BSD-3-Clause）、imageio-ffmpeg 与 ffmpeg（以各自发行版为准）、edge-tts（以该包元数据为准，并需遵守 Microsoft Edge 在线 TTS 服务条款）。使用本仓库生成的旁白与影片时，请自行遵守相应服务条款。

## 教材引用与免责声明

- 本项目是围绕李重光《音乐理论基础》（人民音乐出版社，ISBN 9787103003466；2022 年第二版 ISBN 9787103063514）制作的**独立学习与教学演示作品**，与作者、人民音乐出版社无任何隶属、合作或授权关系。
- 教材中的体系、术语、定义与谱例思路来自原书，其著作权归作者与出版社所有。本仓库只包含自行编写的分镜、程序化画面代码、合成音频代码与 TTS 旁白，**不包含教材原文扫描件、原书插图或原谱例图像**。
- 影片内容为教学演绎，可能存在简化或与某一印次不一致之处；学习与考试请以纸质教材为准。
- 若版权方认为本项目不妥，请通过仓库 Issue 或 GitHub 联系维护者，我们会及时调整或移除相关内容。

## 致谢

- [Three.js](https://threejs.org/) — WebGL 渲染与后期通道
- [Playwright](https://playwright.dev/) — 无头浏览器逐帧截图
- [FFmpeg](https://ffmpeg.org/) — 编码与转码
- [NumPy](https://numpy.org/) — 合成音频与数值计算
- [edge-tts](https://github.com/rany2/edge-tts) — 旁白语音合成
- 李重光《音乐理论基础》——课程内容依据

## English

**MusicTheory** turns chapters of Li Chongguang's _Music Theory Fundamentals_ (People's Music Publishing House, ISBN 9787103003466) into 180-second narrated films and 8K course posters. Every visual is generated in code with Three.js, WebGL shaders, DOM/SVG typography and procedural audio — no external models, textures, HDRI, musical-symbol fonts or audio samples are used. Narration is synthesised with edge-tts; music, cues and A/B tuning comparisons are synthesised with NumPy.

- **Status**: Chapters 1–7 are delivered — 14 narrated 180-second episodes and 14 posters in total (Ch.1, Ch.2, Ch.3 ×2, Ch.4, Ch.5 ×3, Ch.6 ×3, Ch.7 ×3), plus four 4K masters. Chapters 5–7 ship as three 1080p episodes each with 4:3 8K posters (7680×5760) and shared stages (daytime sea / three-altitude snow mountain / three waters of Jiuzhaigou); their terms are specified in `docs/notation-standard.md` §16, §17 and §18. Chapter 3 onwards follows the 2022 second edition (ISBN 9787103063514) and the notation conventions in `docs/notation-standard.md` (incl. §15 mode degrees Ⅰ–Ⅶ). Chapters 4–7 are driven by course design packages (`course-outline.json` / `page-script.json` / `voiceover.md`). Rendered media are intentionally gitignored — see the deliverables table above for the file list and rebuild them locally with the scripts in `tools/`.
- **Tech stack**: Three.js r169 (vendored), plain HTML/CSS/JS, Python 3.11+, Playwright + Edge (headless), FFmpeg, NumPy, edge-tts.
- **Quick start**: install Python dependencies, place a bundled ffmpeg at `tools/ffmpeg.exe` (see 环境要求), serve the repository root on port 8123, then run the pipeline for a chapter (`--chapter ch02`, etc.).
- **Docs**: see `docs/ch01`–`docs/ch07c` for shot-by-shot storyboards, data tables, acceptance checklists and implementation notes, plus `docs/notation-standard.md` (§15 mode degrees, §16 pentatonic terms, §17 major/minor forms, key signatures and modes, §18 intervals).
- **Contributing / Conduct / Security / License**: see [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [SECURITY.md](SECURITY.md) and [LICENSE](LICENSE) (custom MITNC-1.0 licence, copyright © 2026 CodeAnt; not OSI-approved).
- **Textbook notice**: an independent educational project, not affiliated with or endorsed by the author or the publisher. Textbook terminology and structure are credited to the original work; no scanned pages or original figures are redistributed.
