# 贡献指南 · Contributing

感谢你对本项目的关注！本项目按李重光《音乐理论基础》章节制作程序化教学短片与海报，欢迎纠错、改进画面、补充工具脚本或参与后续章节。

## 开始之前

- 参与本项目即表示你同意遵守 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。
- 较大的改动（新章节、新的视觉体系、重构工具链）请先开 Issue 说明目标与方案，避免重复劳动。
- 小修小补（错字、旁白读法、文档、样式）可以直接提 Pull Request。

## 开发环境

```bash
git clone https://github.com/MiChuan/MusicTheory.git
cd MusicTheory
python -m pip install edge-tts playwright numpy imageio-ffmpeg
python -c "import imageio_ffmpeg, shutil; shutil.copy(imageio_ffmpeg.get_ffmpeg_exe(), 'tools/ffmpeg.exe')"
npm install                                   # 可选：仅用于重取 three
python -m http.server 8123 --bind 127.0.0.1 --directory .
```

- 需要 Python 3.11+、Node.js ≥ 22（可选）、Microsoft Edge、支持 WebGL2 的显卡。
- 当前管线在 Windows 上验证；在 macOS/Linux 上开发时，请把 `tools/*.py` 的 `FFMPEG` 指向系统 ffmpeg（或建同名软链），并不要提交该路径修改不一致的 PR。

## 项目硬约束（请务必遵守）

1. **画面 100% 由代码生成**：不引入外部 3D 模型、贴图、HDRI、音频素材或音乐符号字体。乐谱符号应通过 `site/shared/notation.js`（SVG path）或等效代码绘制。
2. **不提交大文件**：`*.mp4`、`*.mp3`、`*.wav`、`*.png`、`*.jpg`、`build/`、`dist/`、`assets/`、`tools/ffmpeg*.exe` 已在 `.gitignore` 排除；不要使用 `git add -f`。截图和演示视频请通过 Issue/PR 描述中的外部链接提供。
3. **中文与符号排版走 DOM/SVG 层**：不要把中文或乐谱符号烘进 WebGL 纹理。
4. **确定性渲染**：场景必须是时间 `t` 的纯函数（`window.__seek(t)` 驱动）。不要在动画里使用 `Math.random()`、`Date.now()` 或未固定种子的随机数；随机量必须使用带固定种子的伪随机数，否则断点续渲与多次导出会不一致。
5. **先声后画**：旁白先合成、测量时长，再回填 `timeline.json`；不要在画面代码里写死旁白时长。
6. **多章复用**：新章节在 `tools/chcfg.py` 中注册；所有工具必须支持 `--chapter`，且默认行为保持为 `ch01` 不变。
7. **教材口径**：内容以李重光《音乐理论基础》对应印次为准。涉及与某一印次不一致的争议点，请在 PR 中注明页码或拍页；不要复制原书扫描图、原书插图或原谱例图像进入仓库。
8. **旁白读法**：`♯`、`♭`、`♮`、`×` 等符号只上屏，旁白稿写成「升 C」「降 D」「还原」；需要修正 TTS 读法时使用 `tts` 覆盖字段，不要改动 `text`（字幕）本身。

## 提交与 Pull Request

- 提交信息沿用 [Conventional Commits](https://www.conventionalcommits.org/) 风格：
  - `feat(ch03): ...` 新章节 / 新功能
  - `fix(ch02): ...` 缺陷修复
  - `docs: ...` 文档、分镜、README
  - `refactor(tools): ...` 工具链重构
  - `chore: ...` 依赖、配置
- 一个 PR 只做一件事；PR 描述请写清：改了什么、为什么、如何验证（命令或时间点）、以及是否影响已交付章节。
- 不提交任何密钥、令牌、个人路径或无关的临时文件。

## 本地检查清单（提交前）

```bash
# 语法检查
python -c "import ast, glob; [ast.parse(open(f, encoding='utf-8').read()) for f in glob.glob('tools/*.py')]; print('py ok')"
node --check site/js/show.js site/js/objects.js site/ch02/js/show.js site/ch02/js/objects.js

# 分镜/时间轴是否溢出（无参数时只重写 ch01 的 timeline，不产生副作用）
python tools/build_timeline.py --chapter ch02

# 关键帧与符号核对（预览服务器需已启动）
python tools/shot.py "33,75,150" --chapter ch02
python tools/shot.py "100" --chapter ch02 --w 3840
```

- 涉及成片时，请核对 `ffmpeg -i <mp4>` 输出的 180.00 s、分辨率、帧率、`yuv420p(tv, bt709)` 与音频流，并按 `docs/ch0x/storyboard.md` 的「验收清单」逐项自检。
- 涉及乐谱符号时，请按第三章分镜 4. 节的「符号几何」逐项核对（线距、符头落点、符干方向、符尾朝向、附点落位、谱号基准线、8va 范围、反复记号位置）。

## 许可证与贡献授权

- 本项目采用 `LICENSE` 中的 **MIT + NO CLAUDE License (MITNC-1.0)**（`LicenseRef-MITNC-1.0`）。提交 PR 即表示你同意按该许可授权你的贡献；也意味着贡献内容必须可由你合法授权（不要复制许可不兼容的第三方代码）。
- 新增第三方依赖时，请同步更新 `README.md` 的「许可证」小节，并确保其许可不与本项目冲突。
- 本项目无 CLA（贡献者许可协议）要求。

## 问题反馈

- 普通问题、错字、画面建议：直接开 Issue，附章节、时间点（或分镜段落号）与现象描述。
- 安全相关：请按 [SECURITY.md](SECURITY.md) 私下报告，不要开公开 Issue。
