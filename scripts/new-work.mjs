#!/usr/bin/env node
// 新增一件作品：npm run new <image|video|game> <slug> "标题"
import fs from 'node:fs';
import path from 'node:path';

const KIND_MAP = { image: 'images', video: 'videos', game: 'games', tool: 'tools' };
const [rawKind, slug, ...titleParts] = process.argv.slice(2);
const kind = KIND_MAP[rawKind];

if (!kind || !slug || titleParts.length === 0) {
  console.log(`
用法: npm run new <类型> <slug> "标题"

  类型   image | video | game | tool
  slug   小写字母、数字和短横线，会成为 URL，例如 tidal-memory
  标题   作品名，可以带空格

示例:
  npm run new image tidal-memory "潮汐记忆"
  npm run new video acid-drift "酸色漂移"
  npm run new game lumen "光契 LUMEN"
  npm run new tool prompt-bench "提示词拼装台"
`);
  process.exit(1);
}

if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error(`✖ slug 不合法："${slug}"，只能用小写字母、数字和短横线。`);
  process.exit(1);
}

const title = titleParts.join(' ').trim();
const dir = path.join('public', 'works', kind, slug);
const metaPath = path.join(dir, 'meta.json');

if (fs.existsSync(metaPath)) {
  console.error(`✖ 已存在：${metaPath}\n  换个 slug，或直接编辑已有的 meta.json。`);
  process.exit(1);
}

fs.mkdirSync(dir, { recursive: true });

const meta = {
  title,
  description: '',
  date: new Date().toISOString().slice(0, 10),
  tags: [],
};
if (kind === 'games' || kind === 'tools') meta.entry = 'index.html';

fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n');

if ((kind === 'games' || kind === 'tools') && !fs.existsSync(path.join(dir, 'index.html'))) {
  fs.writeFileSync(
    path.join(dir, 'index.html'),
    `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title}</title>
<style>
  html, body { margin: 0; height: 100%; background: #050506; color: #f5f5f7; }
  body { display: grid; place-items: center; font-family: ui-monospace, monospace; }
</style>
</head>
<body>
  <p>${kind === 'tools' ? 'TOOL' : 'GAME'} · ${title}</p>
</body>
</html>
`,
  );
}

const hints = {
  images: '把图片放进这个文件夹（jpg / png / webp / avif / svg），第一张会自动成为封面。',
  videos: '放入一个 mp4 / webm 视频，以及一张同名封面图（如 poster.jpg）。',
  games: '编辑 index.html 写你的游戏；入口文件在 meta.json 的 entry 里配置。',
  tools: '编辑 index.html 写你的工具；入口文件在 meta.json 的 entry 里配置。',
};

console.log(`
✔ 已创建 public/works/${kind}/${slug}/

下一步:
  1. ${hints[kind]}
  2. 编辑 meta.json：description / tags / date，可选 prompt / model
  3. npm run dev 预览 → http://localhost:4321
`);
