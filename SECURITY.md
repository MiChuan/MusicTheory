# 安全策略 · Security Policy

## 支持的版本

本仓库只跟踪源码，不发布二进制包。安全修复只针对 `main` 分支的最新提交。

| 版本 | 是否维护 |
|---|---|
| `main`（最新提交） | ✅ |
| 历史提交 / fork | ❌ |

## 报告漏洞

**请不要在公开 Issue、PR 或讨论中披露漏洞细节。**

请优先使用 GitHub 的私密漏洞报告：

1. 打开本仓库的 **Security** 页签 → **Report a vulnerability**（若仓库启用了 Private vulnerability reporting）；
2. 若该入口不可用，请通过 GitHub 联系维护者 [@MiChuan](https://github.com/MiChuan)，先约定私密渠道再提交细节。

报告中请尽量包含：

- 受影响的文件、脚本或页面，以及 commit（如可确定）；
- 复现步骤与影响说明（例如命令注入、任意文件写入、路径穿越、XSS、信息泄露等）；
- 你认为可行的修复方向（可选）。

## 处理流程

- 这是个人维护的教学项目，**不提供 SLA**；维护者会在方便时尽快确认与修复（通常 7 天内回复）。
- 确认后会尽快在 `main` 修复，并在提交信息或 Release Notes 中致谢（如你愿意署名）。
- 在修复发布前，请不要公开细节。

## 范围

**在范围内**

- `tools/*.py`：命令行参数处理、子进程调用（`subprocess`）、文件读写路径、ffmpeg / Playwright 调用方式；
- `site/` 下的前端代码与静态资源：数据文件（`timeline.json`、`voice.json`）的加载与渲染、DOM 注入风险；
- 仓库配置与脚本导致的意外文件泄露（例如忽略规则遗漏、误提交大文件或凭据）。

**不在范围内**

- 第三方服务与依赖本身（Microsoft Edge / Edge 在线 TTS 服务、Playwright、FFmpeg、three.js、NumPy 等）——请向对应上游报告；
- 生成产物（`dist/`、`assets/`、`build/`）的内容问题；
- 需要物理接触、社工或钓鱼的“攻击”；
- 仅影响你自己本机环境的配置问题（例如缺少 Edge、未安装 Python 依赖）。

## 安全提示

- 本仓库不包含也不应包含任何凭据、令牌或私有音频；若你误提交了凭据，请立即在对应服务吊销并清理 git 历史。
- 只从本仓库或官方来源（npm、PyPI、Edge/FFmpeg 官方发行）获取依赖；运行 `make_audio.py` 时会调用 edge-tts 在线服务，请自行评估网络与隐私要求。
- 处理来自不可信来源的 `script/*.json`、`site/**/data/*.json` 时请注意其内容会被渲染进 DOM（字幕与标签走 `innerHTML`）。
