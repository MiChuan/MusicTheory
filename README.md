# MusicTheory

Learn Music Theory from AI.

按李重光《音乐理论基础》（人民音乐出版社，ISBN 9787103003466）逐章制作程序化教学短片与课程封面。
**全部画面由代码实时生成**：不加载任何外部 3D 模型、贴图、HDRI 或音频素材；配乐与音效为纯代码合成；
旁白用 edge-tts 生成。文件体积较大的 mp4 / mp3 / png / ffmpeg 均不进版本库，可按下方命令本地重建。

## 第一章 音及音高 · 180 秒解说影片 + 8K 课程海报

| 文件 | 说明 |
|---|---|
| `dist/ch01_180s_1080p30.mp4` | 成片：180s / 1920×1080 / 30fps（5400 帧）/ H.264 + AAC / faststart |
| `assets/poster/ch01_poster.png` | 课程海报：7680×4320（16:9，8K 原生渲染） |
| `assets/poster/ch01_poster_web.jpg` | 海报网络版：2560×1440 |
| `docs/ch01/storyboard.md` | 锁定版分镜脚本（逐句旁白 / 时间码 / 画面指令 / 音符数据） |

- **视觉语法**：音＝发光弦驻波；乐音/噪音＝规则驻波 vs 粒子云；乐音体系／音列／音级＝点云→圆柱→光轴；音的分组＝九层八度塔（c¹ 261.6Hz / a¹ 440Hz）；音域音区＝钢琴卷帘 + 三色温区间带。
- **范围**：严格第一章四节；音律、等音、半音全音属第二章。
- **工程**：`script/voice.json`、`site/`、`tools/{make_audio,build_timeline,make_mix,render_frames,build_video,poster,shot}.py`。

## 第二章 音律 · 180 秒解说影片 + 8K 课程海报

| 文件 | 说明 |
|---|---|
| `dist/ch02_180s_2160p30.mp4` | 4K 母版：180s / 3840×2160 / 30fps（5400 帧）/ H.264 High@5.2 + AAC 224k / faststart |
| `dist/ch02_180s_1080p30.mp4` | 1080p 发布版（由母版 Lanczos 转码） |
| `assets/poster/ch02_poster.png` | 课程海报：7680×4320（16:9，8K 原生渲染）；另出 `_4k.png`、`_8k.jpg`、`_web.jpg` |
| `docs/ch02/storyboard.md` | 锁定版分镜脚本（7 段 30 句，含三种律制数据表与分音列） |

### 七段结构（180 s）

| 段落 | 时间 | 内容要点 |
|---|---|---|
| 01 开场 · 破晓 | 0:00–0:08 | 由第一章深空冷色经日出转入晴空草地；设问「一个八度为什么是十二份」 |
| 02 十二平均律 | 0:08–0:48 | 12 级光阶；半音 2^(1/12)≈1.0595；E–F、B–C 为半音；收束成 12 格光环 |
| 03 复合音 + 五度相生律 | 0:48–1:28 | 基音/泛音/分音列 1–16 → 第 3 分音 3:2；12 根光柱围成五度环，缺口约 23.46 音分 |
| 04 纯律 | 1:28–1:58 | 第 5 分音 5:4；do/mi/sol 光柱 4:5:6；三束光交叠，换调错位（幽灵三角） |
| 05 半音 · 全音 | 1:58–2:35 | 24 级石阶；自然半音/全音（实线桥）与变化半音/全音（竖向光柱、跨级桥） |
| 06 等音 | 2:35–2:53 | ♯C/♭D：十二平均律里重合，五度相生律里是两个高度 |
| 07 收束 | 2:53–3:00 | 三种律制图形同框；片尾卡「下一章 · 记谱法」 |

### 声音设计

- 旁白 30 句、实测语音 138.8 s，时间轴由 `build_timeline.py` 回填到 7 个固定窗口。
- 配乐：BPM 82，Cmaj7–Am7–Fmaj7–G6 循环；木质拨弦琶音 + 暖 pad + 软低音 + 空气噪声床，全部 numpy 合成。
- 两处干净 A/B 听辨（旁白留白处，伴奏自动让位）：五度相生律 702 音分 vs 平均律 700 音分（83.6 s）；纯律大三度 386 音分 vs 平均律 400 音分（113.2 s）。
- 提示音与画面同一时刻：02 段七个自然音级、03 段光柱依次升起、04 段 4:5:6 大三和弦、05/06 段落点。

### 多章工程约定

- `tools/chcfg.py` 集中定义各章路径与段落锚点；所有工具默认 `ch01`，加 `--chapter ch02` 指向第二章。
- `site/ch02/` 复用 `site/vendor/`（three 与后期通道）和 `site/js/util.js`；第二章自带 `stage.js`（暖色后期）与 `objects.js`（天空/太阳/草地/光柱/光阶/石阶等程序化物体）。
- 4K 逐帧渲染使用 JPEG q98 帧（约 0.14 s/帧，5400 帧约 13 分钟），最终由 H.264 CRF17 编码。

### 重建流程（第二章）

```bash
python tools/make_audio.py --chapter ch02       # 30 句旁白 → assets/audio/ch02/narration
python tools/build_timeline.py --chapter ch02   # → site/ch02/data/timeline.json
python tools/make_mix_ch02.py                   # 配乐+提示音+A/B → build/ch02/mix.wav
python -m http.server 8123 --bind 127.0.0.1 --directory .   # 另开终端常驻
python tools/render_frames.py --chapter ch02 --fmt jpg --q 98 --w 3840
python tools/build_video.py --chapter ch02      # → dist/ch02_180s_2160p30.mp4 + 1080p
python tools/poster.py --chapter ch02 --w 7680 --h 4320
```

单帧抽检：`python tools/shot.py "33,75,150" --chapter ch02`；海报预览可加 `--w 1920 --h 1080 --out build/ch02/poster_preview.png`。

### 通用说明

- **时间基准**：先声后画。画面全部是 `t` 的纯函数（`window.__seek(t)`），任何一帧可单独重渲；`render_frames.py` 可断点续渲。
- **中文排版**走 DOM 层，不烘进 WebGL 纹理；三维标注用投影定位的 DOM 标签，8K 下依然锐利。
- 第一章：`python tools/make_audio.py`（无参数）→ `build_timeline.py` → `make_mix.py` → `render_frames.py` → `build_video.py` → `poster.py`；输出 1080p 成片与 `ch01` 海报。
