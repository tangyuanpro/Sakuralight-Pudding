# Sakuralight-Pudding

[English](README.md) | 简体中文

专为 **[PuddingCMS](https://github.com/<your-username>/PuddingCMS)** 打造的独立旗舰级 Pongo2 博客主题，在独立仓库中维护并以 **GNU General Public License v3.0 (GPL-3.0)** 协议开源。

## 特性

- **零外部依赖**：纯 Pongo2 模板、现代 CSS、零依赖原生 ES2020 JavaScript 与内联 `currentColor` SVG 图标（无 jQuery，无 FontAwesome CDN）。
- **三段式毛玻璃胶囊顶栏**：左侧悬浮品牌胶囊、中间导航与搜索胶囊（支持文章阅读时**滚动切换文章标题**），右侧圆形用户/管理头像胶囊。
- **全视口 Hero 首屏**：圆形旋转头像或醒目大字标题、带闪烁光标的打字机副标题、圆角方块社交图标、可选双层动态 SVG 波浪，以及固定模糊壁纸背景。
- **展示区与文章列表**：
  - `Display` 展示区包含实时统计与勋章胶囊（公告/随笔、运行天数、字数统计、文章数、友链数、最后更新）以及双列 Bento 展示卡片。
  - `Article` 文章区同时支持 **Sakuralight-Pudding 封面拼缝卡片**（`v3`，默认）与**经典 55/45 交错卡片**（`classic`），并支持 AJAX 加载更多。
- **文章阅读体验**：全宽封面横幅、AI 摘要插槽、桌面端吸顶目录 + 移动端折叠目录、带行号及一键复制的 macOS 风格代码块、图片灯箱、赞赏二维码浮层、毛玻璃元信息胶囊、全宽单张相邻文章卡片以及可折叠评论区。
- **三面板外观抽屉**：字体切换（`Sans`/`Serif`）、4 种背景纹理、明暗模式切换、5 组主题强调色板及樱花飘落特效（`localStorage` 持久化，防 FOUC 闪烁）。
- **PJAX 导航与多语言**：支持 `X-PJAX: true` 局部渲染并自动重新执行内联插件 `<script>`，内置 `zh-CN` / `en` / `ja` 三语词典，并在任意插件禁用时保持优雅降级。

## 安装

将本仓库克隆至你的 PuddingCMS `themes/` 目录：

```bash
git clone https://github.com/tangyuanpro/Sakuralight-Pudding.git themes/sakuralight-pudding
```

然后打开 **PuddingCMS 管理后台 → 主题**，启用 **Sakuralight-Pudding**。

## 配置（`theme.yaml`）

在管理后台以声明式表单提供 6 个分组配置选项卡：
1. **Hero（首屏）** —— 中心模式、标题、副标题、头像、高度、图片/随机 API/视频背景、滤镜、波浪、打字机效果。
2. **Appearance（外观）** —— 语言、顶栏样式（`capsule` / `bar`）、品牌分段文字、强调色、默认暗色模式、壁纸背景、卡片布局（`v3` / `classic`）、建站日期、圆角、毛玻璃模糊度、自定义字体。
3. **Featured（精选）** —— 统计胶囊开关、展示区标题、Bento 卡片列表、摘要开关。
4. **Post & Reading（文章与阅读）** —— 目录默认状态、macOS 代码块顶栏、灯箱、版权文案。
5. **Social & Donate（社交与赞赏）** —— 社交链接列表、支付宝/微信赞赏二维码浮层。
6. **Footer & Custom（页脚与自定义）** —— 页脚文案、ICP/徽章文本、旋转樱花徽标、自定义 CSS/JS。

## 可选插件兼容性

任意插件禁用时均可优雅降级：
- `memoir` —— 最新随笔公告胶囊、`/c/memoir` 气泡时间流、附言卡片。
- `comments` —— 评论计数胶囊与可折叠嵌套评论区。
- `post-engagement` —— 阅读量统计与圆形 AJAX 点赞按钮。
- `friend-links` —— 友链计数胶囊与 360° 头像旋转友链页（`/pages/links`）。
- `shortcodes` —— `[callout]`、`[spoiler]`、`[collapse]`、`[link-card]`、`[bili]`、`[music]`。
- `bangumi-media` & `ai-summary` —— 通过稳定的 `plugin_data(...)` 契约提供支持。

## 致谢与设计参考

**Sakuralight-Pudding** 的视觉风格、布局语言与交互体验参考自以下开源 WordPress 主题：

- **[Sakurairo](https://github.com/mirai-mamori/Sakurairo)**（作者：Fuukei）—— 视觉美学、首屏表现、导航布局、卡片节奏与个性化抽屉设计灵感。
- **[Sakura](https://github.com/mashirozx/Sakura)**（作者：Mashiro）—— 经典交错文章卡片与二次元风格博客设计脉络。

`Sakuralight-Pudding` 是面向 PuddingCMS 的独立净室（clean-room）实现，使用 Pongo2 模板、现代 CSS 与零依赖原生 JavaScript 从零编写，并遵循 **GNU GPL-3.0** 协议发布。

## 文档

- [`docs/THEME_PLAN.md`](docs/THEME_PLAN.md) —— 设计令牌、布局架构与性能说明。

## 开源协议

本主题遵循 **GNU General Public License v3.0 (GPL-3.0)** 协议，详见 [LICENSE](LICENSE)。

本主题与 **PuddingCMS** **分开**开发与分发，PuddingCMS 核心继续遵循 **MIT License**。
