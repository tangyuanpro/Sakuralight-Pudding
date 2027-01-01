# Sakuralight-Pudding 旗舰主题移植详细规划 — 路线 A（像素级细节对齐 · 极致轻量版）

> **定位**：`themes/sakuralight-pudding/` 是 PuddingCMS 的**旗舰默认主题**。采用 **路线 A（Clean-Room 现代 CSS + 原生 Vanilla JS + Pongo2）**，不拷贝任何 WordPress 原版 GPL 代码与 jQuery 依赖，但在**版式比例、配色质感、悬浮导航、波浪动效、交替卡片、故障标题、文章精装、友链旋转、飘落樱花、换肤抽屉**等每一处视觉细节上做到高度一致。

---

## 1. 性能预算与工程铁律

| 指标 | 硬预算 | 实现原则 |
| :--- | :--- | :--- |
| 样式表 `assets/sakuralight-pudding.css` | **< 12 KB gzip** | 单文件 CSS Custom Properties + 现代 Grid/Flex + `@keyframes` |
| 脚本 `assets/sakuralight-pudding.js` | **< 8 KB gzip** | 零依赖 Vanilla ES2020、事件委托、`defer` 加载、支持 PJAX 重初始化 |
| 图标体系 | **0 外部 CDN** | 精简内联 SVG（单色 `currentColor`，杜绝 FontAwesome 全量字体） |
| 动效帧率 | **60 fps GPU 合成** | 仅动画 `transform` / `opacity`；严格遵循 `prefers-reduced-motion` |
| 图片与 CLS | **CLS ≈ 0** | 全部封面容器锁定 `aspect-ratio`，图片强制 `loading="lazy" decoding="async"` |
| 字体策略 | **不阻塞首屏** | 默认系统中文优化字体栈；可选外链字体（如霞鹜文楷）强制 `font-display: swap` |
| PJAX 切换 | **< 30 ms 服务端渲染** | `is_pjax` 仅吐出 `<title>` 与 `#pjax-container` 片段 |

---

## 2. 精确视觉令牌（Design Tokens）

```css
:root {
  /* 主题强调色（支持后台默认值 + 右下角实时换肤） */
  --sl-accent: #FF6B9D;            /* 樱花粉默认；预设：#FE9600 经典橙 | #38BDF8 天空蓝 | #10B981 薄荷绿 | #8B5CF6 紫罗兰 */
  --sl-accent-soft: color-mix(in srgb, var(--sl-accent) 12%, transparent);
  --sl-accent-glow: color-mix(in srgb, var(--sl-accent) 32%, transparent);

  /* 明亮模式层级 */
  --sl-bg: #F5F7FA;
  --sl-surface: #FFFFFF;
  --sl-surface-glass: rgba(255, 255, 255, 0.80);
  --sl-text: #333333;
  --sl-text-secondary: #505050;
  --sl-text-muted: #888888;
  --sl-border: #E6E6E6;

  /* 标志性柔和漫反射阴影 */
  --sl-shadow-card: 0 1px 20px -6px rgba(0, 0, 0, 0.32);
  --sl-shadow-hover: 0 6px 28px -6px rgba(0, 0, 0, 0.38);
  --sl-shadow-header: 0 1px 40px -8px rgba(0, 0, 0, 0.30);

  /* 几何与玻璃拟态参数（由 theme.yaml range 滑块实时驱动） */
  --sl-radius: 12px;               /* 4px – 24px */
  --sl-blur: 14px;                 /* 0px – 24px */
  --sl-home-max: 840px;            /* Sakuralight-Pudding 经典黄金阅读宽度 */
  --sl-post-max: 800px;
  --sl-toc-width: 230px;
  --sl-header-h: 68px;
}

html[data-theme="dark"] {
  --sl-bg: #181C27;
  --sl-surface: #222634;
  --sl-surface-glass: rgba(24, 28, 39, 0.82);
  --sl-text: #E2E5EC;
  --sl-text-secondary: #B8C0CE;
  --sl-text-muted: #7F899B;
  --sl-border: rgba(255, 255, 255, 0.08);
  --sl-shadow-card: 0 4px 22px -6px rgba(0, 0, 0, 0.55);
  --sl-shadow-hover: 0 10px 32px -6px rgba(0, 0, 0, 0.65);
}

/* 暗黑模式图片柔和降亮（Sakuralight-Pudding 标志细节） */
html[data-theme="dark"] img:not(.no-dim) {
  filter: brightness(0.82);
  transition: filter 0.3s ease;
}
html[data-theme="dark"] img:not(.no-dim):hover {
  filter: brightness(0.96);
}

/* 4 种背景纹理（由右下角换肤抽屉实时切换 body[data-pattern]） */
body[data-pattern="dots"] {
  background-image: radial-gradient(color-mix(in srgb, var(--sl-text) 10%, transparent) 1px, transparent 1px);
  background-size: 20px 20px;
}
body[data-pattern="grid"] {
  background-image:
    linear-gradient(to right, color-mix(in srgb, var(--sl-text) 6%, transparent) 1px, transparent 1px),
    linear-gradient(to bottom, color-mix(in srgb, var(--sl-text) 6%, transparent) 1px, transparent 1px);
  background-size: 24px 24px;
}
body[data-pattern="paper"] {
  background-color: #FBF8F1;
}
html[data-theme="dark"] body[data-pattern="paper"] {
  background-color: #1D1A18;
}
```

---

## 3. 全站细节结构与交互规范

### 3.1 悬浮玻璃顶栏（`.site-header`）与实时搜索弹窗
- **高度与形态**：默认 `68px`；支持 `theme.yaml` 选择 **`bar`（通栏磨砂）** 或 **`capsule`（圆角悬浮胶囊，距离顶部 12px、两侧留白、`border-radius: 999px`）**。
- **滚动态切换**：
  - 首页首屏顶部（`scrollY < 80`）：完全透明，文字白色并附轻微 `text-shadow: 0 1px 4px rgba(0,0,0,.35)`。
  - 滚动超过 `80px` 及所有内页：切为 `var(--sl-surface-glass)` + `backdrop-filter: blur(var(--sl-blur))` + `var(--sl-shadow-header)`，文字回归主题色。
- **双段式日式品牌标（`.site-branding`）**：支持 `brand_prefix` + 高亮徽章 `brand_suffix`（如 `[Sakura]` 淡粉底块 + `Blog` 文字），悬停时前缀轻微弹跳/背景反转。
- **导航动效**：动态渲染 `menu("primary")`，每个菜单项底部预留 `3px` `--sl-accent` 下划线，悬停从中心向两侧平滑展开（`transform: scaleX(0) -> scaleX(1)`）。
- **单级下拉子菜单**：磨砂卡片圆角 `10px`，淡入上移 `8px -> 0`，带柔和阴影。
- **实时搜索弹窗（`.search-modal`）**：
  - 触发方式：顶栏放大镜图标或按键盘 `/` 键（输入焦点不在文本框时）；`ESC` 或点击遮罩关闭。
  - 全屏半透明磨砂遮罩 + 居中胶囊输入框，输入 `250ms` 防抖调用 `/api/v1/public/contents?keyword=...&page_size=8`，即时呈现带标题、日期、摘要的卡片结果（点击走 PJAX 直达）。

### 3.2 首页全屏沉浸封面（`.headertop`）
- **尺寸**：桌面 `height: 100vh; min-height: 560px`（`cover_height` 可配 `100vh` 或 `72vh`），移动端 `min-height: 460px`。
- **背景模式**（`depends_on` 联动）：
  - `image`：单张高清封面图（`background-size: cover; background-position: center`）。
  - `random_api`：调用配置的图片 API URL，并渲染**左下角/右下角「下一张封面」小圆钮**刷新背景。
  - `video`：静音自动循环 `<video autoplay muted loop playsinline>`，保留静态海报 `poster` 防首帧黑屏，并在控制条提供暂停/静音开关。
- **4 种封面纹理滤镜**（`hero_filter`）：`none` / `dot`（细点阵半透遮罩）/ `grid`（十字网格）/ `dim`（暗化 `rgba(0,0,0,.32)` 提升白字可读性）。
- **居中主体（`.focusinfo`）**（二选一，由 `hero_center_mode` 切换）：
  1. **`bold`（纯净白色大标题，兼容原值 `glitch`）**：纯净 `#FFFFFF` 发光标题与柔和投影，悬停轻柔微浮与纯白光晕（不使用粉/蓝双色偏移伪元素）。
  2. **`avatar`（经典圆形头像）**：`130px` 圆形头像，白边 `4px` + 柔光投影，悬停 `transform: rotate(360deg)`（`0.65s ease`）。
- **毛玻璃签名条（`.header-info`）**：
  - 居中圆角 `12px` 磨砂条，顶部带**三角形小箭头**（指向标题/头像），内部包含一行诗意标语 `hero_subtitle` 与一组圆形社交图标按钮（`social_links` repeater，悬停变主题色微放大）。
- **底部双层动态波浪 SVG（`.banner-wave`）**：
  - 两层错位半透 SVG 波浪路径贴合封面底边，填充色绑定 `var(--sl-bg)` 与页面背景无缝融合。
  - 分别使用 `18s` / `11s` 反向无限 `translate3d(-50%, 0, 0)` 平移动画；暗黑模式自动切换为深色波浪色。
- **下滑引导箭头**：居中底部轻柔 `bounce` 动画的 `⌄` 图标，点击平滑滚动至 `#content`。

### 3.3 首页内容区（`max-width: var(--sl-home-max)` ≈ `840px`）
1. **通知 / 最新回忆条（`.notice`）**：
   - 圆角 `10px`、`1px dashed var(--sl-border)` 虚线框、前置小喇叭/星光图标。
   - 若 `memoir` 插件启用，优先展示 `plugin_data("memoir.recent", 1)`（点击进回忆页）；否则显示 `theme_opt("notice_text")`，两者皆空则完全隐藏。
2. **`START:DASH!!` 三列聚焦卡片（`.top-feature`）**：
   - 栏目头：`1px dashed var(--sl-border)` 底线 + 小图标 + 标题。
   - 三列 `grid-template-columns: repeat(3, 1fr); gap: 14px`（移动端横滑或单列）。
   - 每张卡锁定 `aspect-ratio: 16/10`、圆角 `var(--sl-radius)`、隐藏溢出：
     - 平时：高清封面图。
     - 悬停：图片微放大 `1.06x` + 暗色半透幕帘显现 + **标题从左滑入居中、副标题从右滑入居中**（Sakuralight-Pudding 极具辨识度的交互细节）。
3. **`Discovery` 左右交替图文文章流（`.post-list-thumb`）**：
   - 桌面端每张卡片固定高度约 `280px–300px`，`display: grid; grid-template-columns: 55% 45%`，圆角 `var(--sl-radius)`，阴影 `var(--sl-shadow-card)`。
   - **标志性交替镜像**：
     - 偶数篇：图在左（`55%`），文在右（`45%`），**文字右对齐**；
     - 奇数篇：文在左（`45%`），图在右（`55%`），**文字左对齐**；
     - `< 768px` 移动端统一折为上下竖卡（`aspect-ratio: 16/10` 封面在上，文字左对齐在下）。
   - **卡片信息层次**：
     - 顶部日期行（时钟图标 + `发布于 YYYY-MM-DD`，置顶文章带强调色角标）。
     - 加粗标题（`1.18rem`，最多 2 行截断，悬停变 `--sl-accent`）。
     - 数据胶囊行（有对应插件时显示）：阅读量（`engagement.stats`）、点赞数、评论数（`comments.count`）、分类标签。
     - 3 行摘要（`-webkit-line-clamp: 3`）。
     - 底部 `···` 省略装饰按钮，悬停变为强调色右移。
   - **封面悬停动效**：`transform: scale(1.08)`，曲线 `cubic-bezier(0.25, 0.8, 0.25, 1)`、`0.55s`。
   - **AJAX「加载更多」按钮（`.pagination-more`）**：
     - 胶囊形描边按钮（`border-radius: 999px`），悬停填满 `--sl-accent` 并微亮投影；点击请求 `/api/v1/public/contents?type=post&page=N&page_size=10`，加载期间文字变为旋转 SVG + `Loading...`，完成后按**奇偶交替顺序**无缝追加并自动重绑图片懒加载。

### 3.4 文章详情页（`templates/post.html`）
1. **宽幅封面头图（`.pattern-center-blank`）**：
   - 全宽 `height: 400px`（移动端 `280px`），封面图居中裁剪 + 底部深色渐变遮罩。
   - 左下/居中文字层：文章标题、副标题（`post.Meta.subtitle`）、小圆头像作者名、发布时间、`reading_minutes` 分钟阅读、阅读量/点赞数。
   - 无封面图时优雅退化为干净的居中白底标题区，不出现空黑框。
2. **AI 导读卡片（`.ai-summary-card`）**：
   - 仅当 `plugin_data("ai_summary.get", post.ID)` 有数据时渲染。
   - 淡粉/强调色极细边框 + 左上角微光图标 + 标注模型名，圆角 `10px`。
3. **正文 + 右侧粘性 TOC 双栏**：
   - 主体宽度 `var(--sl-post-max)`（`800px`）居中，宽屏（`>= 1240px`）右侧悬浮 `230px` 粘性目录栏（`position: sticky; top: 92px`）。
   - **TOC 细节**：左侧 `2px` 浅灰轨道线，当前阅读章节通过 `IntersectionObserver` 动态高亮为 `--sl-accent` 并滑动/亮起左侧指示条；H2/H3/H4 逐级缩进 `12px`。
4. **精致 Markdown 排版（`.entry-content`）**：
   - 段落行距 `1.85`、字距 `0.02em`；H2 左侧 `4px` 圆角强调色竖条 / 轻微底线装饰；引用块柔和灰底 + 左侧圆角引号条；表格圆角隔行浅色；行内代码淡粉底。
   - **macOS 风格代码块**：JS 自动在每个 `<pre>` 顶部注入轻量标题条（红黄绿三枚 `10px` 圆点 + 自动识别语言标签 + 右侧「复制」按钮，点击后变为 `✓ 已复制`）。
   - **原生轻量图片灯箱**：点击正文任意图片打开全屏磨砂遮罩居中放大，支持再次点击或 `ESC` 关闭。
5. **文末互动区**：
   - **操作栏**：AJAX 点赞圆钮（仅 `post-engagement` 启用时显示，点击触发心形缩放微动画）+ **打赏二维码弹窗按钮**（悬停或点击展示支付宝/微信二维码，由 `theme.yaml` 配置）。
   - **版权声明卡（`.post-copyright`）**：圆角虚线/淡色底卡，含作者、文章链接、CC 协议说明。
   - **带封面上下篇双卡（`.post-squares`）**：两列等宽横幅（`height: 150px`），背景为对应文章封面（`brightness(0.45)`，悬停提亮并微放大 `1.06x`），叠加 `PREVIOUS` / `NEXT` 小标签与标题。
   - **`{{ slot("post_after") }}`**：无缝承接 `memoir` 后记卡片与 `comments` 嵌套评论区。

### 3.5 专属内页与 CPT 模板
- **`page-links.html`（友链页）**：
  - 顶部居中展示页头与说明，分组渲染 `plugin_data("links.groups")`。
  - 3 列卡片（移动端 1–2 列）：圆角 `var(--sl-radius)`，左侧 `64px` 圆形头像，右侧站点名（悬停从左展开强调色底线）+ 单行简介。
  - **经典动效**：悬停卡片时头像 **`transform: rotate(360deg)`**，卡片轻微上浮 `translateY(-4px)`。
- **`page-archives.html`（时间轴归档）**：
  - 年/月折叠节点 + 左侧 `2px` 虚线时间轴与圆形 `--sl-accent` 节点点，点击年份可平滑展开/折叠。
- **`page-bangumi.html`（追番页）**：
  - 顶部状态筛选 Tab（在看 / 已看 / 想看），响应式海报网格（`aspect-ratio: 3/4`），底部悬浮半透名称与 `--sl-accent` 进度条（如 `8 / 12`）。
- **`page-about.html`（关于页）**：居中简介卡 + 头像 + 社交按钮 + 正文。
- **`archive-memoir.html` & `single-memoir.html`（回忆/说说页）**：
  - 时间轴气泡流布局，每条带时间戳、圆形头像、`mood` 心情标签胶囊、正文与配图九宫格/大图灯箱预览。
- **`archive.html` & `404.html`**：简洁分类/标签/搜索结果网格与可爱极简 404 页（返回首页 / 打开搜索）。

### 3.6 标志性轻量微动效
1. **Canvas 2D 飘落樱花**（默认可开关，`< 60` 行原生 JS）：
   - 最多同时渲染 `20` 片半透粉白樱花瓣（正弦微摆 + 慢速旋转），不遮挡点击（`pointer-events: none`）。
   - 标签页切后台（`visibilitychange`）自动暂停 RAF 省电；系统开启 `prefers-reduced-motion` 自动禁用。
2. **右下角悬浮工具条（`.floating-tools`）**：
   - **圆环进度回顶按钮**：`42px` 圆形按钮，外圈 SVG `stroke-dashoffset` 实时显示页面阅读进度，滚动超过 `240px` 淡入。
   - **外观换肤抽屉（`.skin-drawer`）**：点击齿轮/调色盘图标展开磨砂小面板：
     - 昼夜模式切换（☀️ / 🌙）
     - 5 枚主题色圆点（樱花粉 / 经典橙 / 天空蓝 / 薄荷绿 / 紫罗兰）
     - 4 种背景纹理（纯色 / 点阵 / 网格 / 暖纸）
     - 樱花飘落开关
     - 全部选择写入 `localStorage`（并在 `<head>` 内联 5 行极短初始化脚本，防止首屏闪烁 FOUC）。
3. **页脚慢速旋转樱花标**：
   - 页脚居中一枚 `20px` 内联 SVG 樱花，`animation: spin 12s linear infinite`，下方配自定义页脚文案与 `{{ slot("footer_end") }}`。

---

## 4. 响应式断点规划

| 断点 | 关键变化 |
| :--- | :--- |
| **`>= 1240px`** | 完整桌面体验：文章页右侧悬浮 `230px` 粘性 TOC；全幅 Hero 与 3 列焦点卡 |
| **`860px – 1239px`** | 文章页隐藏外置粘性 TOC，顶部折叠为可展开「本文目录」条 |
| **`768px – 859px`** | 首页 `START:DASH!!` 保持 3 列压缩间距；友链页 2 列；文章列表仍交替图文 |
| **`<= 767px`** | 导航收拢为汉堡抽屉菜单；首页文章卡统一竖排（封面在上、文字左对齐）；上下篇双卡上下堆叠；浮动工具栏缩至 `36px` |

---

## 5. 目录结构与 `theme.yaml` 分组 Schema

```text
themes/sakuralight-pudding/
├── theme.yaml
├── locales/
│   ├── zh-CN.yaml
│   ├── en.yaml
│   └── ja.yaml
├── templates/
│   ├── base.html
│   ├── index.html
│   ├── post.html
│   ├── page.html
│   ├── page-archives.html
│   ├── page-links.html
│   ├── page-bangumi.html
│   ├── page-about.html
│   ├── archive.html
│   ├── archive-memoir.html
│   ├── single-memoir.html
│   └── 404.html
└── assets/
    ├── sakuralight-pudding.css
    └── sakuralight-pudding.js
```

### `theme.yaml` 6 大分组配置 Tab
1. **`Hero`**：`hero_center_mode` (`glitch`|`avatar`)、`hero_title`、`hero_subtitle`、`hero_avatar` (`depends_on: avatar`)、`hero_cover_height` (`100vh`|`72vh`)、`hero_style` (`image`|`random_api`|`video`)、`hero_bg_image` (`depends_on: image`)、`hero_random_api` (`depends_on: random_api`)、`hero_video_url` (`depends_on: video`)、`hero_filter` (`none`|`dot`|`grid`|`dim`)、`notice_text`。
2. **`Appearance`**：`locale` (`zh-CN`|`en`|`ja`)、`header_style` (`bar`|`capsule`)、`brand_prefix`、`brand_suffix`、`accent_color` (`#FF6B9D`)、`default_dark`、`bg_pattern` (`plain`|`dots`|`grid`|`paper`)、`sakura_petals` (bool)、`card_radius` (`range` 4–24)、`glass_blur` (`range` 0–24)、`custom_font_url`。
3. **`Featured`**：`featured_title` (`START:DASH!!`)、`featured_cards` (`repeater`: `title`, `subtitle`, `image`, `url`)、`show_excerpt`。
4. **`Post & Reading`**：`show_toc_default`、`enable_code_mac_bar`、`enable_lightbox`、`show_copyright`、`copyright_text`。
5. **`Social & Donate`**：`social_links` (`repeater`: `label`, `url`, `icon`)、`donate_enabled`、`donate_alipay_qr` (`image`, `depends_on`)、`donate_wechat_qr` (`image`, `depends_on`)。
6. **`Footer & Custom`**：`footer_text`、`show_sakura_spin`、`custom_css`、`custom_js`。

---

## 6. M5 实机视觉验收清单

1. **自动化测试**：全 12 个模板渲染无报错、`X-PJAX: true` 局部输出、`zh-CN`/`en`/`ja` 三语切换、全部插件禁用时零错误且无空容器。
2. **体积验收**：gzip 后 `sakuralight-pudding.css < 12 KB`、`sakuralight-pudding.js < 8 KB`。
3. **浏览器实机对照**（Desktop `1440×900` + Mobile `390×844` + 亮/暗双模式）：
   - 顶栏透明→毛砂过渡、胶囊模式、中心展开下划线、下拉子菜单与 `/` 搜索弹窗。
   - 100vh Hero 故障标题/旋转头像、毛玻璃签名条、双层反向动态波浪 SVG 与暗黑模式无缝接缝。
   - `START:DASH!!` 左右滑入幕帘、`Discovery` 55/45 交替镜像图文卡、AJAX「加载更多」。
   - 文章宽幅头图、AI 导读框、粘性 TOC 滚动高亮、macOS 代码块复制、图片灯箱、点赞与带封面上下篇双卡。
   - 友链头像 360° 旋转、归档折叠时间轴、番剧进度条、回忆气泡流、樱花飘落与换肤抽屉无闪烁持久化。
   - 零控制台报错。
