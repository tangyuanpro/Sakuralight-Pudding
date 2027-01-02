# Sakuralight-Pudding 主题设计架构与性能规范（v3.1）

> **定位**：`themes/sakuralight-pudding/` 是面向 PuddingCMS 的独立旗舰级博客主题（**GNU GPL-3.0 独立仓库**，与 MIT 核心仓完全解耦）。基于纯 Pongo2 模板、现代 CSS Custom Properties 与零依赖原生 ES2020 JavaScript 构建，零 jQuery、零外部图标 CDN。

---

## 1. 性能预算与工程铁律

| 指标 | 硬预算 | 当前目标 |
| :--- | :--- | :--- |
| 样式表 `assets/sakuralight-pudding.css` | **< 24 KB gzip** | `~11–14 KB gzip`（含 Chroma One Dark 配色表与磨砂评论流） |
| 脚本 `assets/sakuralight-pudding.js` | **< 14 KB gzip** | `~8–10 KB gzip`（含 3 态主题、画廊灯箱、PJAX 生命周期） |
| 图标体系 | **0 外部 CDN** | 精简内联 `currentColor` SVG，社交图标统一抽取至 `partials/social-icons.html` |
| 代码高亮 | **0 前端 JS** | 后端 Goldmark + Chroma（MIT）输出语义 CSS class，主题提供 One Dark 配色 |
| 动效帧率 | **60 fps GPU 合成** | 仅动画 `transform` / `opacity`；移动端降低模糊半径；遵循 `prefers-reduced-motion` |
| PJAX 切换 | **局部渲染** | 支持 `AbortController`、顶部进度条、同页 `#hash` 防误重载及 `sl:pjax:*` 事件 |

---

## 2. 三层玻璃材质与视觉令牌

- **L0 全景壁纸幕（`.sl-page-bg`）**：全站固定高斯模糊壁纸（暗色 `opacity: 0.44` / 亮色 `opacity: 0.28`），在首页与文章页无断层延续。
- **L1 无框磨砂幕层（`.sl-home-veil` / `.sl-article-veil`）**：文章详情页直接铺展在全幅半透明磨砂幕层之上（无厚重套盒边框），仅目录、代码块、引用块与评论卡片呈现独立玻璃层次。
- **L2 悬浮交互胶囊（`.sl-pill`）**：三段式顶栏胶囊、浮动日期/热度标签与三块独立外观浮片采用高饱和度毛玻璃与冷白微高光描边。
- **三态明暗模式（默认 `auto`）**：支持 **浅色 / 跟随系统（`prefers-color-scheme`）/ 深色** 三态切换并持久化至 `localStorage`，`<head>` 内联防 FOUC 脚本实时解析。
- **高对比强调色派生**：`--sl-accent-ink: color-mix(in srgb, var(--sl-accent) 44%, #111827)` 保障浅色模式下导航激活态、标签及链接的可读对比度。

---

## 3. 核心界面模块

1. **三段式胶囊顶栏**：左侧品牌胶囊（支持 `brand_ruby` 注音与 `Sakura` / `light` 双段文字）、中间导航+搜索胶囊（支持中心展开 2px 指示线与文章页**滚动切换标题**）、右侧用户/后台圆形头像胶囊；亦兼容 `header_style="bar"` 全宽透明→磨砂过渡。
2. **全屏沉浸 Hero**：支持纯净大字标题 / 360° 旋转头像、细白环柔光、装饰引号打字机签名框、42×42 圆角方块社交图标、可选双层动态 SVG 波浪、视频与随机封面 API。
3. **Display 展示区**：左对齐统计与金属勋章胶囊（最新随笔/公告、香槟金运行天数、拉丝钛银字数、文章数、评论总数、古铜友链真实条数、上次更新）+ 双列 Bento 卡片（奇数末卡自动横跨整行，顶部 1px 镜面流光细线）。
4. **Article 文章流**：
   - `v3`（默认）：73% 封面（悬停 79%）、烟熏玻璃标题胶囊、低调 `摘要` 前缀；移动端保留精简分类/热度胶囊。
   - `classic`：55/45 左右交替镜像卡片，完整显示日期、置顶徽章与分类/热度胶囊。
   - AJAX「加载更多」与 SSR 结构完全一致，并按 `taxonomy_slug` 准确路由 `/category/` 与 `/tag/`。
5. **文章详情页**：400px 宽幅封面头图 + 单行/多行稳定强调色短饰条、AI 导读槽、吸顶目录、macOS 窗口代码块（Chroma 语法着色 + 对齐行号 + 图标复制及降级）、多图画廊灯箱（`←`/`→` + 页码 + 图注）、4 胶囊底部元信息栏（版权/作者/简介/真实更新时间）、独立隔离的 `post_after` 插槽与磨砂楼中楼评论流。
6. **归档与内页**：分类/标签/搜索/回忆录页均支持毛玻璃胶囊分页条；友链页 360° 头像旋转；番剧页状态筛选与进度条；关于页与 404 页统一玻璃质感。
7. **外观换肤浮片**：三块独立毛玻璃浮片（`A`/`B` 字体、2×2 背景纹理、`浅色`/`自动`/`深色` 三态切换）+ 底部独立纤细浮条（5 组强调色圆点 + 樱花飘落开关）。

---

## 4. `theme.yaml` 六大配置分组

1. **Hero**：`hero_center_mode`、`hero_title`、`hero_subtitle`、`hero_avatar`（全局可用）、`hero_cover_height`、`hero_style`、`hero_bg_image`、`hero_random_api`、`hero_video_url`、`hero_wave`、`hero_typed`、`hero_filter`、`notice_text`。
2. **Appearance**：`locale`、`header_style`、`brand_prefix`、`brand_connector`、`brand_suffix`、`brand_ruby`、`accent_color`、`color_mode`（`auto`/`light`/`dark`）、`bg_pattern`、`fixed_bg_backdrop`、`card_layout`（`v3`/`classic`）、`site_start_date`、`sakura_petals`、`card_radius`、`glass_blur`、`custom_font_url`。
3. **Featured**：`show_stat_capsules`、`featured_title`、`featured_cards`、`show_excerpt`。
4. **Post & Reading**：`show_toc_default`、`enable_code_mac_bar`、`enable_lightbox`、`show_copyright`、`copyright_text`、`author_bio`。
5. **Social & Donate**：`social_links`、`donate_enabled`、`donate_alipay_qr`、`donate_wechat_qr`。
6. **Footer & Custom**：`footer_text`、`icp_text`、`show_sakura_spin`、`custom_css`、`custom_js`。
