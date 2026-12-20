import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

// Run against Wrangler to test the deployed route and the actual Workers stream implementation.
const path = '/videos/codex-usage-30s-en.mp4';
const url = new URL(path, process.argv[2] ?? 'http://127.0.0.1:8787');
const video = await readFile(new URL('../dist' + path, import.meta.url));
const size = video.length;
for (const [range, start, end] of [
  ['0-1', 0, 1],
  ['0-', 0, size - 1],
  ['100000-300000', 100000, 300000],
  [`${size - 1024}-`, size - 1024, size - 1],
  ['-512', size - 512, size - 1],
  [`${size - 3}-${size + 5}`, size - 3, size - 1],
]) {
  const response = await fetch(url, { headers: { Range: 'bytes=' + range } });
  assert.equal(response.status, 206, range);
  assert.equal(response.headers.get('Accept-Ranges'), 'bytes');
  assert.equal(response.headers.get('Content-Range'), `bytes ${start}-${end}/${size}`);
  assert.equal(Number(response.headers.get('Content-Length')), end - start + 1);
  assert.ok(Buffer.from(await response.arrayBuffer()).equals(video.subarray(start, end + 1)), range);
}
const invalid = await fetch(url, { headers: { Range: `bytes=${size}-` } });
assert.equal(invalid.status, 416);
assert.equal(invalid.headers.get('Content-Range'), `bytes */${size}`);
const full = await fetch(url, { headers: { Range: 'bytes=0-1', 'If-Range': '"old-version"' } });
assert.equal(full.status, 200);
assert.ok(Buffer.from(await full.arrayBuffer()).equals(video));
console.log('Verified intro byte ranges, invalid offsets and changed video fallback.');
