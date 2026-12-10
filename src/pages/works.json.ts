import type { APIRoute } from 'astro';
import { loadAll, KIND_META } from '../lib/works';

export const GET: APIRoute = () => {
  const works = loadAll().map((w) => ({
    kind: w.kind,
    slug: w.slug,
    title: w.title,
    description: w.description,
    date: w.date,
    tags: w.tags,
    url: w.url,
    cover: w.cover,
    model: w.model,
    tool: w.tool,
    params: w.params,
    prompt: w.prompt,
    ...(w.kind === 'images' ? { files: w.files } : {}),
    ...(w.kind === 'videos' ? { video: w.video, poster: w.poster, duration: w.duration } : {}),
    ...(w.kind === 'games' ? { entry: w.entry, playUrl: w.playUrl } : {}),
    ...(w.kind === 'tools' ? { entry: w.entry, runUrl: w.runUrl } : {}),
  }));

  return new Response(
    JSON.stringify(
      {
        name: 'MY AGENTIC WORLD',
        updated: new Date().toISOString().slice(0, 10),
        kinds: KIND_META,
        count: works.length,
        works,
      },
      null,
      2,
    ),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
  );
};
