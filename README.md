# MusicTheory

Learn Music Theory from AI.

## 第一章 音及音高 · 180 秒解说影片 + 8K 课程海报

按李重光《音乐理论基础》（人民音乐出版社，ISBN 9787103003466）第一章「音及音高」制作的
程序化教学短片与课程封面。**全部画面由代码实时生成**：不加载任何外部 3D 模型、贴图、HDRI 或音频素材；
配乐与音效为纯代码合成（加法合成 + 包络），旁白用 edge-tts 生成。

### 交付物

| 文件 | 说明 |
|---|---|
| `dist/ch01_180s_1080p30.mp4` | 成片：180s / 1920×1080 / 30fps（5400 帧）/ H.264 + AAC / faststart |
| `assets/poster/ch01_poster.png` | 课程海报：7680×4320（16:9，8K 原生渲染） |
| `assets/poster/ch01_poster_web.jpg` | 海报网络版：2560×1440 |
| `docs/ch01/storyboard.md` | 锁定版分镜脚本（逐句旁白 / 时间码 / 画面指令 / 音符数据） |

### 工程结构

```
script/voice.json           26 句旁白（含 TTS 读音修正字段）
assets/audio/narration/     逐句 TTS mp3
site/                       可交互的 Three.js 影片工程（?render=1 为逐帧导出模式）
  index.html · css/ · js/{stage,objects,show,main}.js
  poster.html · css/poster.css · js/poster.js    8K 海报构图
  data/timeline.json        唯一时间轴（由旁白实测时长回填）
  vendor/three              three@0.169 本地副本（含 examples 后期通道）
tools/
  make_audio.py   edge-tts 逐句合成 + 时长测量
  build_timeline.py  在 6 个固定段落窗口内排布旁白
  make_mix.py    旁白 + 代码合成配乐/提示音 → build/mix.wav
  render_frames.py   Playwright(Edge headless, ANGLE D3D11) 逐帧截图，可断点续渲
  build_video.py  ffmpeg 合成 mp4
  poster.py       8K 海报单帧输出
```

### 重建流程

```bash
python tools/make_audio.py            # 取旁白（已有缓存则跳过）
python tools/build_timeline.py        # 生成 site/data/timeline.json
python -m http.server 8123 --bind 127.0.0.1 --directory .   # 另开终端常驻
python tools/render_frames.py         # 5400 帧 → build/frames/
python tools/make_mix.py              # 混音 → build/mix.wav
python tools/build_video.py           # 出片 → dist/
python tools/poster.py --w 7680 --h 4320
```

### 设计要点

- **视觉语法**：音＝发光弦驻波；乐音/噪音＝规则驻波 vs 粒子云；乐音体系／音列／音级＝点云→圆柱→光轴；
  音的分组＝九层八度塔（c 列与 a 列高亮，c¹ 261.6Hz / a¹ 440Hz）；音域音区＝钢琴卷帘 + 三色温区间带。
- **时间基准**：先声后画。旁白实测时长回填 `timeline.json`，画面全部是 `t` 的纯函数（`window.__seek(t)`），
  所以任何一帧都可单独重渲。
- **中文排版**走 DOM 层，不烘进 WebGL 纹理；三维标注用投影定位的 DOM 标签，保证 8K 下依然锐利。
- **范围**：严格第一章四节；音律、等音、半音全音属第二章，本片不出现（片尾仅作下一章预告）。
