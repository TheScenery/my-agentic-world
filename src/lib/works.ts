import fs from 'node:fs';
import path from 'node:path';

export type Kind = 'images' | 'videos' | 'games' | 'tools';

export const KIND_ORDER: Kind[] = ['images', 'videos', 'games', 'tools'];

export const KIND_META: Record<Kind, { index: string; label: string; en: string; blurb: string }> = {
  images: { index: '01', label: '影像', en: 'IMAGES', blurb: '模型生成的图像与视觉实验，按时间归档。' },
  videos: { index: '02', label: '动态', en: 'MOTION', blurb: '短片、循环影像与生成式动画。' },
  games: { index: '03', label: '游乐', en: 'PLAYGROUND', blurb: '可以直接上手玩的小游戏，全部由模型编写。' },
  tools: { index: '04', label: '工具', en: 'TOOLBOX', blurb: '直接在浏览器里用的小工具，打开即用，不用安装。' },
};

interface WorkBase {
  kind: Kind;
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
  featured: boolean;
  cover: string | null;
  coverAlt: string;
  prompt: string | null;
  model: string | null;
  tool: string | null;
  params: Record<string, string | number> | null;
  /** 封面图宽高比（宽 / 高），读不到时为 null */
  aspect: number | null;
  dirUrl: string;
  url: string;
}

export interface ImageWork extends WorkBase {
  kind: 'images';
  files: string[];
}

export interface VideoWork extends WorkBase {
  kind: 'videos';
  video: string;
  poster: string | null;
  duration: string | null;
}

export interface GameWork extends WorkBase {
  kind: 'games';
  entry: string;
  playUrl: string;
}

export interface ToolWork extends WorkBase {
  kind: 'tools';
  entry: string;
  runUrl: string;
}

export type Work = ImageWork | VideoWork | GameWork | ToolWork;

const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif', '.svg']);
const VIDEO_EXT = new Set(['.mp4', '.webm', '.m4v', '.mov']);

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');
const WORKS_DIR = path.join(process.cwd(), 'public', 'works');

function rel(p: string) {
  return path.relative(process.cwd(), p) || '.';
}

function fail(file: string, message: string): never {
  throw new Error(`\n[content] ${rel(file)}\n  → ${message}\n`);
}

function readJson(file: string): Record<string, unknown> {
  let raw: string;
  try {
    raw = fs.readFileSync(file, 'utf8');
  } catch {
    fail(file, '无法读取 meta.json');
  }
  try {
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) fail(file, 'meta.json 必须是一个对象');
    return data as Record<string, unknown>;
  } catch (err) {
    if (err instanceof Error && err.message.includes('[content]')) throw err;
    fail(file, `JSON 解析失败：${(err as Error).message}`);
  }
}

function reqString(obj: Record<string, unknown>, key: string, file: string) {
  const v = obj[key];
  if (typeof v !== 'string' || !v.trim()) fail(file, `缺少必填字符串字段 "${key}"`);
  return v.trim();
}

function optString(obj: Record<string, unknown>, key: string) {
  const v = obj[key];
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function parseDate(obj: Record<string, unknown>, file: string) {
  const raw = reqString(obj, 'date', file);
  const value = raw.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) fail(file, `"date" 需要形如 2026-11-28，收到 "${raw}"`);
  const time = Date.parse(`${value}T00:00:00Z`);
  if (Number.isNaN(time)) fail(file, `"date" 不是合法日期："${raw}"`);
  return value;
}

function parseParams(obj: Record<string, unknown>, file: string) {
  const raw = obj.params;
  if (raw === undefined) return null;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail(file, `"params" 必须是一个对象`);
  const out: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'string' || typeof value === 'number') out[key] = value;
    else fail(file, `"params.${key}" 只能是字符串或数字`);
  }
  return out;
}

function parseTags(obj: Record<string, unknown>, file: string) {
  const v = obj.tags;
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.some((t) => typeof t !== 'string')) fail(file, `"tags" 必须是字符串数组`);
  return (v as string[]).map((t) => t.trim()).filter(Boolean);
}

function exists(p: string) {
  return fs.existsSync(p) && fs.statSync(p).isFile();
}

function listFiles(dir: string) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isFile() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b, 'zh-Hans-CN', { numeric: true }));
}

function encodePath(p: string) {
  return p.split('/').map(encodeURIComponent).join('/');
}

function assetUrl(kind: Kind, slug: string, file: string) {
  return `${BASE}works/${kind}/${encodeURIComponent(slug)}/${encodePath(file)}`;
}

function requireAsset(dir: string, name: string, file: string, label: string) {
  if (!exists(path.join(dir, name))) fail(file, `${label} 指向不存在的文件 "${name}"`);
  return name;
}

function dirs(kind: Kind) {
  const root = path.join(WORKS_DIR, kind);
  if (!fs.existsSync(root)) return [] as string[];
  return fs
    .readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort();
}

/** 从图片文件头读出像素尺寸，用来自适应卡片比例（不依赖任何第三方库） */
function imageSize(p: string): { width: number; height: number } | null {
  let buf: Buffer;
  try {
    buf = fs.readFileSync(p);
  } catch {
    return null;
  }
  const ext = path.extname(p).toLowerCase();
  try {
    if (ext === '.png' && buf.length > 24) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }
    if (ext === '.gif' && buf.length > 10) {
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }
    if (ext === '.webp' && buf.length > 30) {
      const chunk = buf.toString('ascii', 12, 16);
      if (chunk === 'VP8X') return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
      if (chunk === 'VP8 ') return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
      if (chunk === 'VP8L') {
        const bits = buf.readUInt32LE(21);
        return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
      }
    }
    if (ext === '.jpg' || ext === '.jpeg') {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) {
          i += 1;
          continue;
        }
        const marker = buf[i + 1];
        const len = buf.readUInt16BE(i + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
        }
        i += 2 + len;
      }
    }
    if (ext === '.svg') {
      const text = buf.toString('utf8', 0, 4096);
      const w = /<svg[^>]*\swidth="([\d.]+)/i.exec(text);
      const h = /<svg[^>]*\sheight="([\d.]+)/i.exec(text);
      if (w && h) return { width: Number(w[1]), height: Number(h[1]) };
      const vb = /viewBox="([^"]+)"/i.exec(text);
      if (vb) {
        const parts = vb[1].trim().split(/[\s,]+/).map(Number);
        if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) return { width: parts[2], height: parts[3] };
      }
    }
  } catch {
    return null;
  }
  return null;
}

function aspectOf(p: string | null) {
  if (!p) return null;
  const size = imageSize(p);
  if (!size || !size.width || !size.height) return null;
  return Math.round((size.width / size.height) * 1000) / 1000;
}

function baseWork(
  kind: Kind,
  slug: string,
  dir: string,
  meta: Record<string, unknown>,
  file: string,
): { base: WorkBase; coverName: string | null } {
  const declared = optString(meta, 'cover');
  const all = listFiles(dir).filter((f) => f !== 'meta.json');

  let coverName: string | null = null;
  if (declared) coverName = requireAsset(dir, declared, file, `"cover"`);
  else coverName = all.find((f) => IMAGE_EXT.has(path.extname(f).toLowerCase())) ?? null;

  const base: WorkBase = {
    kind,
    slug,
    title: reqString(meta, 'title', file),
    description: optString(meta, 'description') ?? '',
    date: parseDate(meta, file),
    tags: parseTags(meta, file),
    featured: meta.featured === true,
    cover: coverName ? assetUrl(kind, slug, coverName) : null,
    coverAlt: optString(meta, 'coverAlt') ?? reqString(meta, 'title', file),
    prompt: optString(meta, 'prompt'),
    model: optString(meta, 'model'),
    tool: optString(meta, 'tool'),
    params: parseParams(meta, file),
    aspect: aspectOf(coverName ? path.join(dir, coverName) : null),
    dirUrl: `${BASE}works/${kind}/${encodeURIComponent(slug)}/`,
    url: `${BASE}${kind}/${encodeURIComponent(slug)}/`,
  };
  return { base, coverName };
}

function loadImages(slug: string, dir: string, meta: Record<string, unknown>, file: string): ImageWork {
  const { base, coverName } = baseWork('images', slug, dir, meta, file);
  const all = listFiles(dir).filter((f) => f !== 'meta.json');
  let files: string[];
  if (Array.isArray(meta.files) && meta.files.length) {
    files = meta.files.map((f) => {
      if (typeof f !== 'string') fail(file, `"files" 必须是字符串数组`);
      return requireAsset(dir, f.trim(), file, `"files"`);
    });
  } else {
    files = all.filter((f) => IMAGE_EXT.has(path.extname(f).toLowerCase()));
  }
  if (!files.length) fail(file, '没有找到图片文件（jpg / png / webp / avif / gif / svg）');
  const coverFile = coverName ?? files[0];
  return {
    ...base,
    cover: assetUrl('images', slug, coverFile),
    aspect: aspectOf(path.join(dir, coverFile)),
    files: files.map((f) => assetUrl('images', slug, f)),
  };
}

function loadVideos(slug: string, dir: string, meta: Record<string, unknown>, file: string): VideoWork {
  const { base } = baseWork('videos', slug, dir, meta, file);
  const all = listFiles(dir).filter((f) => f !== 'meta.json');
  const videoName =
    (optString(meta, 'video') && requireAsset(dir, optString(meta, 'video')!, file, `"video"`)) ||
    all.find((f) => VIDEO_EXT.has(path.extname(f).toLowerCase()));
  if (!videoName) fail(file, '没有找到视频文件（mp4 / webm / mov）');

  const posterName =
    (optString(meta, 'poster') && requireAsset(dir, optString(meta, 'poster')!, file, `"poster"`)) ||
    all.find((f) => IMAGE_EXT.has(path.extname(f).toLowerCase())) ||
    null;

  return {
    ...base,
    video: assetUrl('videos', slug, videoName),
    poster: posterName ? assetUrl('videos', slug, posterName) : base.cover,
    cover: posterName ? assetUrl('videos', slug, posterName) : base.cover,
    aspect: posterName ? aspectOf(path.join(dir, posterName)) : base.aspect,
    duration: optString(meta, 'duration'),
  };
}

function loadGames(slug: string, dir: string, meta: Record<string, unknown>, file: string): GameWork {
  const { base } = baseWork('games', slug, dir, meta, file);
  const entry = optString(meta, 'entry') ?? 'index.html';
  requireAsset(dir, entry, file, `"entry"`);
  return {
    ...base,
    entry: assetUrl('games', slug, entry),
    playUrl: `${BASE}play/${encodeURIComponent(slug)}/`,
  };
}

function loadTools(slug: string, dir: string, meta: Record<string, unknown>, file: string): ToolWork {
  const { base } = baseWork('tools', slug, dir, meta, file);
  const entry = optString(meta, 'entry') ?? 'index.html';
  requireAsset(dir, entry, file, `"entry"`);
  return {
    ...base,
    entry: assetUrl('tools', slug, entry),
    runUrl: `${BASE}tools/${encodeURIComponent(slug)}/run/`,
  };
}

function loadOne(kind: Kind, slug: string): Work | null {
  const dir = path.join(WORKS_DIR, kind, slug);
  if (!fs.existsSync(dir)) return null;
  const file = path.join(dir, 'meta.json');
  if (!fs.existsSync(file)) {
    // 还没写 meta 的文件夹直接跳过，方便先放素材后补信息
    return null;
  }
  const meta = readJson(file);
  switch (kind) {
    case 'images':
      return loadImages(slug, dir, meta, file);
    case 'videos':
      return loadVideos(slug, dir, meta, file);
    case 'games':
      return loadGames(slug, dir, meta, file);
    case 'tools':
      return loadTools(slug, dir, meta, file);
  }
}

export function loadWorks(kind: Kind): Work[] {
  const works = dirs(kind)
    .map((slug) => loadOne(kind, slug))
    .filter((w): w is Work => w !== null);
  return works.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'zh-Hans-CN'));
}

export function loadAll(): Work[] {
  return KIND_ORDER.flatMap((k) => loadWorks(k));
}

export function getStats() {
  const all = loadAll();
  const latest = all.reduce((acc, w) => (w.date > acc ? w.date : acc), '');
  const tags = new Map<string, number>();
  for (const w of all) for (const t of w.tags) tags.set(t, (tags.get(t) ?? 0) + 1);
  return {
    total: all.length,
    byKind: Object.fromEntries(KIND_ORDER.map((k) => [k, all.filter((w) => w.kind === k).length])) as Record<Kind, number>,
    latest,
    tags: [...tags.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hans-CN')),
  };
}

export function formatDate(date: string) {
  return date.replaceAll('-', '.');
}

export function isNew(date: string, days = 21) {
  const t = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(t)) return false;
  return Date.now() - t < days * 86_400_000;
}

export function baseUrl(p = '') {
  return `${BASE}${p.replace(/^\/+/, '')}`;
}
