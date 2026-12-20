import { stat, writeFile } from 'node:fs/promises';

// ASSETS.fetch() can omit Content-Length. Keep the fallback in sync on every build.
const video = new URL('../dist/videos/codex-usage-30s-en.mp4', import.meta.url);
const { size } = await stat(video);
if (!size) throw new Error('Empty intro video');
await writeFile(new URL('../worker/intro-size.mjs', import.meta.url), `export const introBytes = ${size};\n`);
