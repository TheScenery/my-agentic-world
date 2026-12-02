// 生成示例视觉素材（SVG）。这些只是占位作品，之后可以直接删掉换成真实产出。
import fs from 'node:fs';
import path from 'node:path';

const ROOT = 'public/works/images';
const frac = (n) => Math.round(n * 1000) / 1000;

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = (r, a = 0, b = 1) => a + (b - a) * r();

function head(w, h, bg = '#06070a', blurScale = 0.07) {
  const sd = Math.round(Math.min(w, h) * blurScale);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
  <filter id="blur" x="-45%" y="-45%" width="190%" height="190%"><feGaussianBlur stdDeviation="${sd}"/></filter>
  <filter id="soft" x="-45%" y="-45%" width="190%" height="190%"><feGaussianBlur stdDeviation="${Math.round(sd * 0.18)}"/></filter>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>
  <radialGradient id="vig" cx="50%" cy="42%" r="78%">
    <stop offset="52%" stop-color="#000" stop-opacity="0"/>
    <stop offset="100%" stop-color="#000" stop-opacity="0.72"/>
  </radialGradient>
</defs>
<rect width="${w}" height="${h}" fill="${bg}"/>`;
}

function tail(w, h) {
  return `<rect width="${w}" height="${h}" fill="url(#vig)"/>
<rect width="${w}" height="${h}" filter="url(#grain)" opacity="0.2" style="mix-blend-mode:overlay"/>
</svg>`;
}

function blobDefs(blobs) {
  return blobs
    .map(
      (b, i) => `<radialGradient id="b${i}">
  <stop offset="0" stop-color="${b.c}" stop-opacity="${b.o}"/>
  <stop offset="52%" stop-color="${b.c}" stop-opacity="${frac(b.o * 0.33)}"/>
  <stop offset="100%" stop-color="${b.c}" stop-opacity="0"/>
</radialGradient>`,
    )
    .join('\n');
}

function blobLayer(w, h, blobs) {
  const circles = blobs
    .map(
      (b, i) =>
        `<circle cx="${frac(b.x * w)}" cy="${frac(b.y * h)}" r="${frac(b.r * Math.max(w, h))}" fill="url(#b${i})"/>`,
    )
    .join('\n');
  return `<g filter="url(#blur)" style="mix-blend-mode:screen">${circles}</g>`;
}

function contourLines(w, h, r, count = 46, opacity = 0.05) {
  let out = '<g fill="none" stroke="#ffffff" stroke-width="1">';
  const step = h / count;
  for (let i = 0; i < count; i++) {
    const y = step * i + rnd(r, -step * 0.35, step * 0.35);
    const amp = rnd(r, h * 0.01, h * 0.07);
    const k1 = rnd(r, 0.3, 0.7);
    const k2 = rnd(r, 0.2, 0.8);
    out += `<path d="M0 ${frac(y)} C ${frac(w * k1)} ${frac(y - amp)} ${frac(w * k2)} ${frac(y + amp)} ${w} ${frac(y + rnd(r, -amp, amp))}" opacity="${frac(rnd(r, opacity * 0.35, opacity))}"/>`;
  }
  return out + '</g>';
}

function write(slug, file, content) {
  const dir = path.join(ROOT, slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, file), content);
  console.log('  +', path.join(dir, file));
}

/* ---------- 1. 潮汐记忆：三幅一组 ---------- */
function tidal(w, h, seed, colors) {
  const r = mulberry32(seed);
  const [c0, c1, c2] = colors;

  const defs = `<defs>
    <linearGradient id="rg0" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${c0}" stop-opacity="0"/>
      <stop offset=".32" stop-color="${c0}" stop-opacity=".75"/>
      <stop offset=".62" stop-color="${c1}" stop-opacity=".5"/>
      <stop offset="1" stop-color="${c1}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="rg1" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${c1}" stop-opacity="0"/>
      <stop offset=".4" stop-color="${c1}" stop-opacity=".6"/>
      <stop offset=".78" stop-color="${c2}" stop-opacity=".45"/>
      <stop offset="1" stop-color="${c2}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="rg2" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${c2}" stop-opacity="0"/>
      <stop offset=".3" stop-color="${c2}" stop-opacity=".55"/>
      <stop offset=".62" stop-color="${c0}" stop-opacity=".55"/>
      <stop offset="1" stop-color="${c0}" stop-opacity="0"/>
    </linearGradient>
    <filter id="ribbon" x="-30%" y="-120%" width="160%" height="340%"><feGaussianBlur stdDeviation="${Math.round(Math.min(w, h) * 0.03)}"/></filter>
    <filter id="coreblur" x="-30%" y="-120%" width="160%" height="340%"><feGaussianBlur stdDeviation="${Math.round(Math.min(w, h) * 0.006)}"/></filter>
    <radialGradient id="amb" cx="38%" cy="46%" r="58%">
      <stop offset="0" stop-color="${c0}" stop-opacity=".14"/>
      <stop offset="1" stop-color="${c0}" stop-opacity="0"/>
    </radialGradient>
  </defs>`;

  const ribbonPath = (y, thick, amp) =>
    `M ${-w * 0.25} ${frac(y)} C ${frac(w * 0.2)} ${frac(y - amp)}, ${frac(w * 0.58)} ${frac(y + amp)}, ${frac(w * 1.25)} ${frac(y - amp * 0.6)} L ${frac(w * 1.25)} ${frac(y - amp * 0.6 + thick)} C ${frac(w * 0.58)} ${frac(y + amp + thick)}, ${frac(w * 0.2)} ${frac(y - amp + thick)}, ${-w * 0.25} ${frac(y + thick)} Z`;

  let ribbons = '';
  for (let i = 0; i < 6; i++) {
    const y = h * (0.18 + i * 0.13) + rnd(r, -h * 0.02, h * 0.02);
    const thick = h * rnd(r, 0.05, 0.14);
    const amp = h * rnd(r, 0.03, 0.11);
    ribbons += `<path d="${ribbonPath(y, thick, amp)}" fill="url(#rg${i % 3})" opacity="${frac(rnd(r, 0.3, 0.6))}"/>`;
  }
  ribbons = `<g filter="url(#ribbon)" style="mix-blend-mode:screen">${ribbons}</g>`;

  // one crisp highlight
  const cy = h * 0.44;
  const core = `<g filter="url(#coreblur)" style="mix-blend-mode:screen"><path d="${ribbonPath(cy, h * 0.018, h * 0.05)}" fill="url(#rg0)" opacity="0.75"/></g>`;

  const glows = `<rect width="${w}" height="${h}" fill="url(#amb)" style="mix-blend-mode:screen"/>`;

  return (
    head(w, h, '#06070a', 0.05) +
    defs +
    glows +
    `<g transform="rotate(-13 ${w / 2} ${h / 2})">${ribbons}${core}</g>` +
    contourLines(w, h, r, 58, 0.06) +
    tail(w, h)
  );
}

const acidTeal = ['#d8ff4f', '#12b39c', '#2b2f86'];
const violetAcid = ['#a98bff', '#d8ff4f', '#0f6b7a'];
const mintDeep = ['#6dffcf', '#a6ff2e', '#1b3fa8'];

write('tidal-memory', '01.svg', tidal(1600, 1200, 11, acidTeal));
write('tidal-memory', '02.svg', tidal(1200, 1600, 29, violetAcid));
write('tidal-memory', '03.svg', tidal(1600, 1100, 47, mintDeep));

/* ---------- 2. 深空来信：星场 ---------- */
function deepField(w = 1400, h = 1400, seed = 7) {
  const r = mulberry32(seed);
  let stars = '<g>';
  for (let i = 0; i < 420; i++) {
    const x = rnd(r, 0, w);
    const y = rnd(r, 0, h);
    const rr = rnd(r, 0.5, 2.4) * (rnd(r) > 0.94 ? 2.4 : 1);
    const o = rnd(r, 0.15, 0.9);
    const c = rnd(r) > 0.86 ? '#d8ff4f' : '#ffffff';
    stars += `<circle cx="${frac(x)}" cy="${frac(y)}" r="${frac(rr)}" fill="${c}" opacity="${frac(o)}"/>`;
  }
  stars += '</g>';

  const rings = `<g fill="none" stroke="#d8ff4f" opacity="0.14">
    <ellipse cx="${w * 0.5}" cy="${h * 0.52}" rx="${w * 0.4}" ry="${h * 0.16}" transform="rotate(-16 ${w * 0.5} ${h * 0.52})"/>
    <ellipse cx="${w * 0.5}" cy="${h * 0.52}" rx="${w * 0.31}" ry="${h * 0.11}" transform="rotate(-16 ${w * 0.5} ${h * 0.52})" opacity="0.6"/>
  </g>`;

  const blobs = [
    { x: 0.5, y: 0.5, r: 0.34, c: '#7cc9ff', o: 0.26 },
    { x: 0.72, y: 0.3, r: 0.22, c: '#d8ff4f', o: 0.12 },
  ];
  return (
    head(w, h) +
    `<defs>${blobDefs(blobs)}</defs>` +
    blobLayer(w, h, blobs) +
    rings +
    stars +
    tail(w, h)
  );
}
write('deep-field', '01.svg', deepField());

/* ---------- 3. 信号噪声：横向光带 ---------- */
function signalNoise(w = 1600, h = 1000, seed = 23) {
  const r = mulberry32(seed);
  let bands = '';
  for (let i = 0; i < 150; i++) {
    const y = rnd(r, 0, h);
    const bh = rnd(r, 1, 14) * (rnd(r) > 0.92 ? 3 : 1);
    const x = rnd(r, -w * 0.2, w * 0.5);
    const bw = rnd(r, w * 0.08, w * 1.05);
    const o = rnd(r, 0.03, 0.42);
    bands += `<rect x="${frac(x)}" y="${frac(y)}" width="${frac(bw)}" height="${frac(bh)}" fill="url(#sig)" opacity="${frac(o)}"/>`;
  }
  const glow = `<defs>
    <linearGradient id="sig" x1="0" x2="1">
      <stop offset="0" stop-color="#d8ff4f" stop-opacity="0"/>
      <stop offset="0.45" stop-color="#d8ff4f"/>
      <stop offset="0.72" stop-color="#7cc9ff"/>
      <stop offset="1" stop-color="#7cc9ff" stop-opacity="0"/>
    </linearGradient>
  </defs>`;
  const core = `<rect x="0" y="${h * 0.54}" width="${w}" height="2" fill="#d8ff4f" opacity="0.85" filter="url(#soft)"/>
    <rect x="${w * 0.12}" y="${h * 0.54 - 0.5}" width="${w * 0.76}" height="1" fill="#ffffff" opacity="0.9"/>`;
  return head(w, h) + glow + `<g style="mix-blend-mode:screen">${bands}</g>` + core + tail(w, h);
}
write('signal-noise', '01.svg', signalNoise());

/* ---------- 4. 霓虹植物志：递归枝干 ---------- */
function neonBotany(w = 1400, h = 1600, seed = 5) {
  const r = mulberry32(seed);
  const lines = [];
  function branch(x, y, ang, len, depth) {
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;
    const o = 0.14 + depth * 0.09;
    const sw = Math.max(0.6, depth * 0.85);
    lines.push(
      `<line x1="${frac(x)}" y1="${frac(y)}" x2="${frac(x2)}" y2="${frac(y2)}" stroke="url(#growth)" stroke-width="${frac(sw)}" opacity="${frac(o)}"/>`,
    );
    if (depth <= 0) {
      if (rnd(r) > 0.55)
        lines.push(
          `<circle cx="${frac(x2)}" cy="${frac(y2)}" r="${frac(rnd(r, 1.2, 3.2))}" fill="#d8ff4f" opacity="${frac(rnd(r, 0.35, 0.9))}"/>`,
        );
      return;
    }
    const n = rnd(r) > 0.82 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      branch(x2, y2, ang + rnd(r, -0.62, 0.62), len * rnd(r, 0.6, 0.78), depth - 1);
    }
  }
  for (let t = 0; t < 4; t++) {
    const bx = w * (0.3 + t * 0.14) + rnd(r, -40, 40);
    branch(bx, h * 1.02, -Math.PI / 2 + rnd(r, -0.28, 0.28), h * rnd(r, 0.16, 0.21), 7);
  }
  const body = `<g stroke-linecap="round" filter="url(#soft)" opacity="0.55">${lines.join('')}</g>
    <g stroke-linecap="round">${lines.join('')}</g>`;
  return `${head(w, h)}
  <defs>
    <linearGradient id="growth" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#0f6b5f"/>
      <stop offset="0.55" stop-color="#d8ff4f"/>
      <stop offset="1" stop-color="#a5fff0"/>
    </linearGradient>
    <radialGradient id="ground" cx="50%" cy="100%" r="60%">
      <stop offset="0" stop-color="#d8ff4f" stop-opacity="0.18"/>
      <stop offset="1" stop-color="#d8ff4f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#ground)"/>
  ${body}${tail(w, h)}`;
}
write('neon-botany', '01.svg', neonBotany());

/* ---------- 5. 纸教堂：同心拱 ---------- */
function paperCathedral(w = 1400, h = 1750) {
  const cx = w / 2;
  const base = h * 0.92;
  let arches = '';
  const n = 16;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const rx = w * (0.44 - t * 0.4);
    const spring = h * (0.34 + t * 0.34);
    const top = spring - rx;
    const o = 0.62 - t * 0.45;
    arches += `<path d="M ${frac(cx - rx)} ${frac(base)} L ${frac(cx - rx)} ${frac(Math.max(spring, top + rx))} A ${frac(rx)} ${frac(rx)} 0 0 1 ${frac(cx + rx)} ${frac(Math.max(spring, top + rx))} L ${frac(cx + rx)} ${frac(base)}" fill="none" stroke="#f4f0e6" stroke-width="${frac(1.4 - t)}" opacity="${frac(o)}"/>`;
  }
  let rays = '<g stroke="#f4f0e6" stroke-width="1">';
  for (let i = 0; i < 26; i++) {
    const x = w * (0.06 + (i / 25) * 0.88);
    const o = 0.05 + (i % 3) * 0.02;
    rays += `<line x1="${frac(x)}" y1="0" x2="${frac(cx + (x - cx) * 0.25)}" y2="${frac(h)}" opacity="${frac(o)}"/>`;
  }
  rays += '</g>';
  const glow = `<defs><radialGradient id="cth" cx="50%" cy="62%" r="42%">
    <stop offset="0" stop-color="#fff6dd" stop-opacity="0.2"/>
    <stop offset="1" stop-color="#fff6dd" stop-opacity="0"/>
  </radialGradient></defs>
  <rect width="${w}" height="${h}" fill="url(#cth)"/>`;
  return head(w, h, '#07080a') + glow + rays + arches + tail(w, h);
}
write('paper-cathedral', '01.svg', paperCathedral());

console.log('done');
