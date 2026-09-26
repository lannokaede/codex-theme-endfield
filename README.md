# ChatGPT · Endfield Enhancement

<div align="center">

<table>
  <tr><th width="50%">Valley Yellow · 信号黄</th><th width="50%">Wuling Cyan · 武陵青</th></tr>
  <tr>
    <td><a href="docs/assets/enhanced-layer-demo.svg"><img src="docs/assets/valley-yellow-compact.svg" width="100%" alt="Valley Yellow 浅色界面示意：信号黄强调色、等高线与终末地水印"></a></td>
    <td><a href="docs/assets/wuling-cyan-demo.svg"><img src="docs/assets/wuling-cyan-compact.svg" width="100%" alt="Wuling Cyan 浅色界面示意：武陵青强调色、等高线与终末地水印"></a></td>
  </tr>
</table>

<sub>点击预览查看完整矢量大图 · 界面示意，非客户端截图</sub>

**把纸墨工业感带进 ChatGPT Windows 客户端。**

动态等高线 · 工业交互 · ENDFIELD 水印 · 启动动效 · 任务状态提示

[![Windows](https://img.shields.io/badge/platform-Windows%20only-171916?style=flat-square&logo=windows&logoColor=fff500)](https://github.com/lannokaede/codex-theme-endfield)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-14d0d0?style=flat-square&logo=node.js&logoColor=101110)](https://nodejs.org/)
[![Status](https://img.shields.io/badge/status-enhancement%20layer%20only-fff500?style=flat-square&labelColor=171916&color=fff500)](https://github.com/lannokaede/codex-theme-endfield)
[![License](https://img.shields.io/badge/license-MIT-101110?style=flat-square)](LICENSE)

<sub>非官方同人项目 · 不修改 ChatGPT 安装包 · 不读取对话正文与鉴权数据</sub>

</div>

> [!IMPORTANT]
> 当前公开可用的是**增强层**。直接注入/持久化方案仍在开发中，包括修改 `app.asar`、替换 preload 或注册 MSIX 修改包，暂不作为安装方式发布。

## 这是什么

这是一个面向 Windows 的 ChatGPT 客户端视觉增强层。它借鉴 [ymh0000123/dsh-theme-endfield](https://github.com/ymh0000123/dsh-theme-endfield) 的纸墨、信号色和工业制图语言，在不改写官方安装目录的前提下，通过本地 loopback CDP 启动宿主把样式与交互注入到当前客户端。

它更像是一套“运行时外壳”，不是重新打包的 ChatGPT，也不是官方插件。ChatGPT 更新后，内部 DOM 或调试能力可能变化；启动器会做兼容探针，无法确认时自动停止增强并保留原客户端可用。

## 安装后的界面

上方并排展示 Valley Yellow（信号黄）与 Wuling Cyan（武陵青）的浅色矢量界面示意，并非客户端实机截图。两图使用相同布局：纸灰与墨色构成阅读层次，主题强调色标记操作，等高线和 ENDFIELD INDUSTRIES 水印退入右侧留白。点击任一预览可查看完整大图，窄屏下也可放大查看细节；实际布局以安装后的客户端为准。

真实可交互预览：打开 [`preview/enhanced.html`](preview/enhanced.html)，可切换明暗、打开设置面板并模拟任务完成提示。

## 快速开始

### 需要

- Windows 10/11
- Node.js 20 或更高版本
- 当前用户已安装 ChatGPT 桌面客户端
- Edge 或 Chrome（用于可视化主题启动台）

### 安装增强层

```powershell
npm install
npm run enhanced:doctor
npm run enhanced:install
```

安装器只写入 `%LOCALAPPDATA%\codex-theme-endfield`，并创建 **ChatGPT Endfield** 快捷方式。已有配置会保留；由本项目创建的旧 **Codex Endfield** 快捷方式会在目标确认无误后安全迁移。

新版 ChatGPT 使用 Windows 应用包身份启动；请更新并重装增强层后再使用快捷方式。旧启动器直接运行 `ChatGPT.exe`，在 `26.924` 上可能使客户端启动阶段失败。

首次使用前，请从系统托盘完全退出 ChatGPT，再从快捷方式启动。启动台可以选择配色、圆角、水印和动效：

- **保存并启动 ChatGPT**：保存设置并启动增强客户端；
- **仅保存**：只保存设置，不启动客户端；
- **下次直接启动**：以后跳过启动台；
- **ChatGPT Endfield 主题设置**：始终重新打开设置面板。

也可以直接使用命令行启动：

```powershell
npm run enhanced:launch
```

桌面和开始菜单快捷方式使用无控制台入口，不会留下 PowerShell 终端。启动成功后，启动台与面板服务自动退出，增强宿主继续隐藏运行；命令行启动时可以自行关闭终端。ChatGPT 完全退出后，增强宿主也会自动结束。日志位于 `%LOCALAPPDATA%\codex-theme-endfield\enhanced-host-error.log`。

## 视觉与交互

| 模块 | 体验 |
| --- | --- |
| 动态等高线 | Marching Squares Canvas，24 FPS，滚动或页面隐藏时暂停 |
| 工业背景 | 低对比度 ENDFIELD 几何徽记、定位十字、刻度线与纸张网格 |
| 控件反馈 | hover / active / focus、选择色、光标、滚动条和菜单开合反馈 |
| 启动板 | 黑色工业加载板、进度轨与擦除退场 |
| 任务状态 | `任务完成`、`任务失败`、`任务中止` 状态大字，默认结束提示 3 秒 |
| 设置面板 | `Ctrl+Shift+E` 呼出，支持键盘导航、Esc 关闭和实时预览 |
| 动效降级 | `prefers-reduced-motion` 下停止循环动画与冲击缩放，保留静态提示 |

可在设置面板中切换两套增强配色：

| 配色 | 强调色 | 适合 |
| --- | --- | --- |
| Valley Yellow | `#fff500` | 纸灰底 + 墨色文字 + 信号黄 |
| Wuling Cyan | `#14d0d0` | 纸灰底 + 墨色文字 + 武陵青 |

## 运行方式与边界

```text
ChatGPT Endfield 启动台
          │
          ├─ 保存经过 schema 校验的本地配置
          └─ 启动增强宿主（127.0.0.1 随机端口）
                         │
                         └─ CDP 注入 CSS / JS → ChatGPT 渲染进程
```

- 不修改 `app.asar`、MSIX 安装目录或 `~/.codex/config.toml`；不需要管理员权限。
- 只监听 loopback 调试端口；不把对话正文、Cookie、localStorage 或鉴权信息写入日志和配置。
- 背景装饰只挂载到主聊天区域，不覆盖宠物、语音、辅助窗口或正文交互。
- 关闭增强宿主后，增强样式会随客户端渲染进程消失；这是增强层设计，不是持久化补丁。
- 直接注入/持久化路线仍在开发和兼容性验证中，相关命令仅供开发测试，不建议在日常客户端上运行。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `npm run enhanced:doctor` | 检查 Node、ChatGPT 安装、运行状态和注入前置条件 |
| `npm run enhanced:install` | 安装或升级增强层与快捷方式 |
| `npm run enhanced:launch` | 直接启动增强版 ChatGPT |
| `npm run enhanced:uninstall` | 删除本项目创建的增强层文件和快捷方式 |
| `npm run build` | 确定性构建 `dist/enhanced-runtime.js` |
| `npm run check` | 构建漂移、运行时、脚本和测试检查 |
| `npm test` | 运行 Node 测试套件 |

## 故障排查

### 快捷方式只闪一下 PowerShell

先确认 ChatGPT 已完全退出，再运行：

```powershell
npm run enhanced:doctor
npm run enhanced:launch
```

如果客户端已经在运行，启动器不会自动结束它，而是安全退出并提示重新启动。具体错误查看 `%LOCALAPPDATA%\codex-theme-endfield\enhanced-host-error.log`。

### 水印和等高线消失

增强宿主必须和 ChatGPT 进程同时存在。关闭启动宿主或通过任务管理器结束它，注入的样式会消失；请重新使用 **ChatGPT Endfield** 快捷方式启动。

### 更新 ChatGPT 后不兼容

已针对 Windows `26.924.2738.0` 更新主内容区颜色、输入框表层圆角及会话背景挂载位置。两套配色的明暗模式、窗口宽度和会话切换已通过隔离 Chromium 回归测试；这不代表所有客户端页面均已实机验证。更新源码后重新运行 `npm run enhanced:install`，再完全退出客户端并从「ChatGPT Endfield」启动即可加载新版增强层，原设置会保留。

先运行 `npm run enhanced:doctor`。如果版本探针无法确认主内容区域，增强层会停止注入，不会修改原客户端。请把版本号与日志一并提交到 Issue。

## 开发与验证

```bash
npm test
npm run build
npm run check
npm audit --omit=dev
```

测试覆盖配置 schema、任务事件去重、状态映射、运行时构建、增强脚本、背景范围和 Windows 安装脚本。真实兼容目标随 ChatGPT Windows 版本更新，未知版本不保证任务状态大字可用。

## 项目结构

```text
runtime/       注入到 ChatGPT 的增强运行时
src/           配置、归档和启动逻辑
scripts/       Windows 安装、启动、检查与构建脚本
preview/       独立浏览器预览
docs/assets/   README 演示图等文档资源
dist/          确定性生成的运行时产物
test/          Node 与浏览器 fixture 测试
```

## Markdown 排版约定

仓库 README 使用几条简单但稳定的排版规则，方便在 GitHub 和本地编辑器中阅读：

- 首屏只放一句定位、演示图和状态徽章，先让读者知道“是什么、能不能用”；
- 功能用表格表达，命令用代码块表达，风险用 GitHub 的 `NOTE` / `IMPORTANT` callout 表达；
- 安装、运行机制、故障排查和开发验证分开，避免把免责声明埋在安装步骤中；
- 截图或 SVG 使用仓库内相对路径，避免外链失效；
- 每个公开行为都写清楚边界：系统、版本、权限、数据访问和失败时的回退方式。

## English summary

An unofficial Windows-only interactive enhancement layer for the ChatGPT desktop client, inspired by the paper-and-industrial visual language of Endfield. It injects CSS/JS through a loopback-only CDP host without modifying the installed MSIX package. Direct ASAR/preload/MSIX patching is still experimental and is not an available installation path. The project does not read conversation content or authentication data.

## 许可与署名

视觉配色、交互方向和部分算法参考 [ymh0000123/dsh-theme-endfield](https://github.com/ymh0000123/dsh-theme-endfield)，并按上游 MIT License 保留署名。精确来源与许可信息见 [`NOTICE.md`](NOTICE.md) 和 [`LICENSE`](LICENSE)。

本项目是非官方同人项目，与 OpenAI、Hypergryph、GRYPHLINE 没有隶属、赞助或授权关系；不使用官方游戏图片素材。
