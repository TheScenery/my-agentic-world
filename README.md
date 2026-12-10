# MY AGENTIC WORLD

一个个人的 agentic portal，用来展示我和模型一起造出来的东西：**影像 / 动态 / 小游戏 / 小工具**。

没有后台，没有数据库，没有 CMS。一件作品就是一个文件夹，丢进 `public/works/` 就会被自动收录、归档、排版。

首页首屏是门户同名先导片《AGENTIC WORLD》——由 `happyhorse-1.1-t2v` 生成。自动静音播放一次，停在最后挥手画面；右上角可开声音，停住后变成「重播」。

## 快速开始

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # 输出到 dist/
```

## 添加一件作品

```bash
npm run new image tidal-memory "潮汐记忆"
```

然后按提示把素材放进对应文件夹，编辑 `meta.json` 即可。

也可以直接开一个新工具：

```bash
npm run new tool json-lens "JSON 放大镜"
```

如果已经有一段现成的视频，一条命令就能收录（自动重封装、抽封面、读时长）：

```bash
npm run add:video -- ~/Downloads/clip.mp4 reading-afternoon "读书的午后" \
  --prompt "一个人正在读书，固定镜头" --tags 人物,日常 \
  --model "happyhorse-1.1-t2v" --tool "bl video generate"
```

### 目录约定

```
public/works/
├── images/<slug>/
│   ├── meta.json
│   └── 01.jpg, 02.png ...        # 一组图
├── videos/<slug>/
│   ├── meta.json
│   ├── clip.mp4
│   └── poster.jpg
├── games/<slug>/
│   ├── meta.json
│   ├── index.html                # 游戏入口
│   └── cover.svg
└── tools/<slug>/
    ├── meta.json
    ├── index.html                # 工具入口（纯前端，独立运行）
    └── cover.svg
```

`<slug>` 用小写字母、数字和短横线，会成为详情页 URL：

- 影像：`/images/<slug>/`
- 动态：`/videos/<slug>/`
- 小游戏：`/games/<slug>/`（全屏游玩在 `/play/<slug>/`）
- 小工具：`/tools/<slug>/`（全屏使用在 `/tools/<slug>/run/`）

### 写一个小工具

工具和游戏一样，是 `public/works/tools/<slug>/` 里的一个独立页面：

- 入口默认是 `index.html`，纯 HTML / CSS / 原生 JS，不需要打包步骤
- 不依赖后端；需要保存状态就用 `localStorage`
- 不加载网络字体或必须联网的脚本，保证打开即用
- 详情页会内嵌这个页面，同时在 `/tools/<slug>/run/` 提供全屏运行
- 放一张 `cover.svg` / `cover.jpg` 作为卡片封面

### 作品详情页

每件作品都会自动生成一个详情页，用来交代它的出处：

- 大图 / 播放器 / 内嵌可玩游戏或可用的网页工具
- **模型 Model**、**工具 Tool**（例如 `bl video generate`）
- 自定义生成参数（`params`：分辨率、帧率、时长、镜头……）
- **Prompt**，支持一键复制
- 同频道的更多作品，以及上一件 / 下一件
- 指向 `/works.json` 的机器可读索引

### meta.json 字段

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | ✅ | 作品名 |
| `date` | ✅ | `YYYY-MM-DD`，用于排序 |
| `description` | | 一两句话介绍，展示在卡片和灯箱里 |
| `tags` | | 字符串数组，用于筛选 |
| `cover` | | 封面文件名；不填时自动取第一张图 / 视频封面 |
| `coverAlt` | | 封面替代文本 |
| `prompt` | | 生成用的 prompt，展示在详情页 |
| `model` | | 使用的模型，例如 `Seedream 4.0`、`Bailian · Video Generate` |
| `tool` | | 生成工具 / 命令，例如 `bl video generate`、`FFmpeg` |
| `params` | | 自定义参数对象，键值对会原样展示，例如 `{ "分辨率": "1920×1080" }` |
| `featured` | | 视频设为 `true` 会成为首页首屏影片（静音播一次、停在最后一帧 + 声音/重播） |

按类型追加：

- **影像**：`files`（可选，指定顺序；默认文件夹内全部图片）
- **动态**：`video`、`poster`、`duration`（如 `"0:10"`）
- **小游戏 / 小工具**：`entry`（默认 `index.html`）

示例：

```json
{
  "title": "潮汐记忆",
  "tool": "Node · SVG 程序化生成",
  "params": { "画布": "1600×1200", "组图": "3 张" },
  "description": "三幅一组。潮水退去后留在滩涂上的纹路……",
  "date": "2026-11-28",
  "tags": ["生成艺术", "系列"],
  "cover": "01.svg",
  "files": ["01.svg", "02.svg", "03.svg"],
  "prompt": "luminous deposits of acid green and deep teal ...",
  "model": "Seedream 4.0"
}
```

## 部署到 Vercel

1. 把仓库推到 GitHub。
2. Vercel → **Add New Project** → 选择仓库 → Framework 会自动识别为 Astro → **Deploy**。
3. 之后每次 `git push` 自动部署。

也可以在本地直接：

```bash
npx vercel
```

可选环境变量：

- `SITE_URL`：正式域名，用于 canonical / OG 链接（Vercel 上会自动使用部署域名）。

## 机器可读

`/works.json` 会输出完整的作品索引（标题、详情页 URL、日期、标签、封面、模型、工具、参数、prompt、文件地址等），方便其他 agent 或工具读取这个门户。

## 关于示例内容

`public/works/` 里早期的示例作品是**程序生成的占位素材**：

- 图片：`node scripts/make-demo-art.mjs`（SVG 生成艺术 + ffmpeg 分形）
- 视频：`bash scripts/make-demo-video.sh`（ffmpeg 滤镜）

换真实作品时，直接删除对应文件夹，或用 `npm run new` 新建即可。生成脚本可以保留作为参考，也可以一起删掉。

## 技术栈

- [Astro](https://astro.build) 静态站点，零客户端框架
- 原生 CSS / 少量原生 JS（灯箱、视频预览、拖拽横向浏览、Aurora 首屏）
- 工具分区：每个工具是一个独立的纯前端 `index.html`，无构建、无后端、可直接在 iframe 或新标签页运行
- 文件即内容，构建时扫描 `public/works/**/meta.json`
- 部署：Vercel（静态输出，无需服务端）

---

由人类策展，由智能体建造。
