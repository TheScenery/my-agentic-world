// https://astro.build/config
import { defineConfig } from 'astro/config';

const site = process.env.SITE_URL ?? 'https://agentic-world.thescenery.top';
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
