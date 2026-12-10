# AGENTS.md — 给未来的智能体

这个仓库是一个个人 agentic portal：展示 AI 生成的影像、动态、小游戏，以及可以直接在浏览器里用的小工具。
**最重要的约定：内容即文件夹。** 不要引入 CMS、数据库或后台。

## 结构

```
public/works/<images|videos|games|tools>/<slug>/
  meta.json          # 唯一的内容元数据
  ...assets          # 图片 / 视频 / 游戏 / 工具文件
src/lib/works.ts      # 内容扫描 + 校验 + 排序 + 统计
src/pages/            # 频道页 + [kind]/[slug] 详情页 + play/[slug] + works.json
src/styles/global.css # 设计系统（唯一的样式文件）
src/components/       # SiteHeader / SiteFooter / Ticker
scripts/new-work.mjs  # 新增作品脚手架
scripts/make-demo-*   # 示例素材生成（可删除）
```

## 添加作品

优先使用脚手架：

```bash
npm run new <image|video|game|tool> <slug> "标题"
```

已经有一段本地视频时，用一键收录（复制、faststart 重封装、抽中间帧、读时长、写 meta）：

```bash
npm run add:video -- <文件> <slug> "标题" [--prompt "..."] [--tags a,b]
```

其他类型放素材、补 `meta.json`。字段定义见 `README.md`。

## 详情页

每件作品自动生成 `/images/<slug>/`、`/videos/<slug>/`、`/games/<slug>/`、`/tools/<slug>/` 详情页，
展示媒体、模型 / 工具 / params / prompt（可复制）、同频道推荐和上下件导航。
游戏全屏在 `/play/<slug>/`，工具全屏在 `/tools/<slug>/run/`。

**卡片必须链接到 `work.url`**，不要再用弹窗作为主要浏览路径；`.url` 由 `src/lib/works.ts` 统一生成。

## 首屏影片

首页首屏会取第一条 `featured: true` 的视频作为背景影片：

- 必须静音自动播放、`playsinline`；**播一次后停在最后一帧**，不循环
- 结束后按钮变成「↻ 重播」，点击从头带声音重播
- 尊重 `prefers-reduced-motion`（不自动播放，停在 poster）
- 右上角声音开关切换 `video.muted`
- 页面滚出视口时暂停，回来再播

没有 featured 视频时回退到原来的 Aurora canvas。
新增与 AI 出处相关的字段时，同步：`meta.json` → `works.ts` → 详情页 → README。
`src/lib/works.ts` 会严格校验：缺 `title` / `date`、文件名不存在、日期格式错误都会让构建失败并打印具体路径。

- 图片扩展名：`jpg jpeg png webp avif gif svg`
- 视频扩展名：`mp4 webm m4v mov`（浏览器兼容性最好的是 mp4 / h264）
- 游戏入口默认 `index.html`，会被嵌在 `/play/<slug>/` 的全屏 iframe 里；工具同理，全屏地址是 `/tools/<slug>/run/`

## 工具分区

- 一个工具就是一个独立的 `public/works/tools/<slug>/index.html`，纯 HTML / CSS / 原生 JS，无需构建
- 不依赖后端；需要持久化就用 `localStorage`，不要上传数据
- 不加载网络字体或必须联网的脚本，保证 iframe 内和全屏模式下都能直接使用
- `meta.json` 的 `entry` 指定入口文件，默认 `index.html`
- 详情页 `/tools/<slug>/` 内嵌工具，`/tools/<slug>/run/` 提供带顶栏的全屏运行页
- 放一张封面图（`cover.svg` / `cover.jpg` 等）用于频道卡片

## 设计系统

- 深色底 `#050506`，主文字 `#f5f5f7`
- 品牌色板取自先导片：酸性绿 `#d8ff4f`、薄荷 `#7cf5c8`、天蓝 `#7cc9ff`、紫 `#a78bfa`、暖金 `#ffd27a`
- `--candy` 渐变只用于少量强调（悬停标题、CTA、播放按钮、logo 点），大面积仍保持黑与白
- 页面背景有一层很淡的紫/蓝/金环境光（`body::before`），保持先导片的「同一宇宙」氛围
- 字体：SF Pro / 系统中文字体；不加载网络字体
- 大字号、紧字距、大留白；玻璃质感（backdrop-filter）用于导航和浮层
- 圆角：卡片 22px，大面板 30px；发丝线 `rgba(255,255,255,.08)`
- 动效：`cubic-bezier(.22,1,.36,1)`；`[data-reveal]` 用 IntersectionObserver 进场
- 必须尊重 `prefers-reduced-motion`（含 animation-delay 置 0）
- 中英混排：中文标题 + 等宽字体英文小标签

## 代码约定

- 只用 Astro + 原生 CSS/JS，不引入 UI 框架（React/Vue）和 CSS 框架，保持零客户端依赖
- 页面脚本写在 `.astro` 的 `<script>` 里；不要跨页面共享状态
- 新增交互要同时检查键盘操作与移动端
- 改 `meta.json` 契约时，必须同步 `src/lib/works.ts`、`README.md`、`scripts/new-work.mjs`

## 验证

```bash
npm run build      # 必须通过
npm run dev        # 本地预览
```

构建会扫描全部作品；任何内容错误都会在这里暴露。
