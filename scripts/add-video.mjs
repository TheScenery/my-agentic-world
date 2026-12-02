#!/usr/bin/env node
// 一键收录本地视频：npm run add:video -- <文件> <slug> "标题" [--prompt "..."] [--tags a,b] [--model "..."]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const argv = process.argv.slice(2);
const files = [];
const flags = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith('--')) {
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith('--')) {
      flags[key] = next;
      i++;
    } else flags[key] = true;
  } else files.push(a);
}

const [src, slug, ...titleParts] = files;
if (!src || !slug || !titleParts.length) {
  console.log(`
用法: npm run add:video -- <视频文件> <slug> "标题" [选项]

选项:
  --prompt "生成用的 prompt"
  --tags 人物,日常
  --model "Bailian · Video Generate"
  --tool "bl video generate"
  --date YYYY-MM-DD        # 默认今天

示例:
  npm run add:video -- ~/Downloads/clip.mp4 reading-afternoon "读书的午后" \\
    --prompt "一个人正在读书，固定镜头" --tags 人物,日常
`);
  process.exit(1);
}

if (!fs.existsSync(src)) {
  console.error(`✖ 找不到文件：${src}`);
  process.exit(1);
}
if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.error(`✖ slug 不合法："${slug}"，只能用小写字母、数字和短横线。`);
  process.exit(1);
}

const dir = path.join('public', 'works', 'videos', slug);
const metaPath = path.join(dir, 'meta.json');
if (fs.existsSync(metaPath)) {
  console.error(`✖ 已存在：${metaPath}\n  换个 slug，或直接编辑已有的 meta.json。`);
  process.exit(1);
}
fs.mkdirSync(dir, { recursive: true });

const probe = JSON.parse(
  execFileSync(
    'ffprobe',
    ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', src],
    { encoding: 'utf8' },
  ),
);
const vstream = probe.streams.find((s) => s.codec_type === 'video');
if (!vstream) {
  console.error('✖ 这个文件里没有视频流。');
  process.exit(1);
}
const duration = Number(probe.format.duration || 0);
const mm = Math.floor(duration / 60);
const ss = Math.round(duration % 60);
const durationLabel = `${mm}:${String(ss).padStart(2, '0')}`;

// 无损重封装 + moov 前置（保证网页可边下边播）
execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', src, '-c', 'copy', '-movflags', '+faststart', '-y', path.join(dir, 'clip.mp4')]);

// 取中间帧做封面
let poster = null;
try {
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-ss', String(Math.max(0, duration / 2)), '-i', src, '-frames:v', '1', '-q:v', '2', '-y', path.join(dir, 'poster.jpg')]);
  poster = 'poster.jpg';
} catch {
  console.warn('! 封面抽取失败，先不加封面。');
}

const meta = {
  title: titleParts.join(' ').trim(),
  description: '',
  date: flags.date || new Date().toISOString().slice(0, 10),
  tags: flags.tags ? String(flags.tags).split(',').map((t) => t.trim()).filter(Boolean) : [],
  video: 'clip.mp4',
  duration: durationLabel,
};
if (poster) {
  meta.cover = poster;
  meta.poster = poster;
  meta.coverAlt = meta.title;
}
if (flags.prompt) meta.prompt = String(flags.prompt);
if (flags.model) meta.model = String(flags.model);
if (flags.tool) meta.tool = String(flags.tool);
fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n');

console.log(`
✔ 已收录 public/works/videos/${slug}/
   ${vstream.width}×${vstream.height} · ${durationLabel} · ${vstream.codec_name}
   ${Math.round(Number(probe.format.size || 0) / 1024)} KB

下一步:
  1. 编辑 ${metaPath} 补 description / coverAlt / tags
  2. npm run dev 预览
`);
