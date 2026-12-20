import { introBytes } from './intro-size.mjs';

// Workers Static Assets sends the entire file even for a two-byte media probe.
// Only the intro MP4 is routed here before the static asset handler.
export default {
  async fetch(request, env) {
    const asset = await env.ASSETS.fetch(request);
    if (asset.status !== 200 || asset.headers.get('Content-Type') !== 'video/mp4') return asset;

    const headers = new Headers(asset.headers);
    headers.set('Accept-Ranges', 'bytes');
    // The ASSETS binding may omit Content-Length, even for a known-size file.
    const size = Number(headers.get('Content-Length')) || introBytes;
    const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get('Range') ?? '');
    const validator = request.headers.get('If-Range');
    // Ignore multiple or malformed ranges, or a range for a different version.
    if (request.method !== 'GET' || !range || (!range[1] && !range[2]) ||
        (validator && validator !== headers.get('ETag'))) {
      return new Response(asset.body, { headers });
    }

    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
    headers.delete('Content-Length');
    if (start > end) {
      await asset.body.cancel();
      headers.set('Content-Range', `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
    if (start === 0 && end === size - 1) return new Response(asset.body, { status: 206, headers });

    // Stream with a known length so concurrent viewers don't each buffer the MP4.
    const { readable, writable } = new FixedLengthStream(end - start + 1);
    streamRange(asset.body, writable, start, end);
    return new Response(readable, { status: 206, headers });
  },
};

async function streamRange(body, writable, start, end) {
  const writer = writable.getWriter();
  try {
    let offset = 0;
    for await (const chunk of body) {
      if (offset + chunk.length > start) {
        await writer.write(chunk.subarray(Math.max(0, start - offset), end + 1 - offset));
      }
      offset += chunk.length;
      if (offset > end) break;
    }
    await writer.close();
  } catch (error) {
    await writer.abort(error);
  }
}
