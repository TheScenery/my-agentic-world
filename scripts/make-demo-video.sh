#!/usr/bin/env bash
# 生成示例视频（占位内容）。需要 ffmpeg。
# 用法: bash scripts/make-demo-video.sh
set -euo pipefail
V=public/works/videos
mkdir -p "$V/tidal-field" "$V/acid-drift" "$V/cell-bloom"

# 1. 曼德博集合推进（分形）
ffmpeg -hide_banner -loglevel error -f lavfi \
  -i "mandelbrot=s=1280x720:rate=30:maxiter=450:end_pts=300:end_scale=0.02" \
  -vf "format=gray,format=rgb24,lutrgb=r='val*0.30':g='val*0.98':b='val*0.45',vignette=PI/4.5,fps=30" \
  -t 10 -c:v libx264 -pix_fmt yuv420p -crf 22 -preset medium -movflags +faststart -an \
  -y "$V/tidal-field/clip.mp4"

# 2. 旋转渐变
ffmpeg -hide_banner -loglevel error -f lavfi \
  -i "gradients=s=1280x720:rate=30:nb_colors=6:type=spiral:speed=0.07:c0=0x05060a:c1=0x0e2a3a:c2=0x1f6b5a:c3=0xd8ff4f:c4=0x101226:c5=0x2a1f4a" \
  -vf "vignette=PI/4.2,fps=30" -t 10 \
  -c:v libx264 -pix_fmt yuv420p -crf 22 -preset medium -movflags +faststart -an \
  -y "$V/acid-drift/clip.mp4"

# 3. 元胞自动机
ffmpeg -hide_banner -loglevel error -f lavfi \
  -i "life=s=480x270:rate=30:ratio=0.18:seed=9:mold=10:life_color=0xd8ff4f:death_color=0x07080a:mold_color=0x1c3a12" \
  -vf "scale=960:540:flags=neighbor,vignette=PI/4.2" -t 10 \
  -c:v libx264 -pix_fmt yuv420p -crf 30 -preset slow -movflags +faststart -an \
  -y "$V/cell-bloom/clip.mp4"

# 封面帧
for d in tidal-field acid-drift cell-bloom; do
  ffmpeg -hide_banner -loglevel error -ss 4.5 -i "$V/$d/clip.mp4" -frames:v 1 -q:v 3 -y "$V/$d/poster.jpg"
done
