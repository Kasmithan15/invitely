import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from './config.js';
import { HttpError } from './util.js';

// Accepted image types, checked by the file's first bytes rather than trusting the browser.
// SVG is deliberately excluded because it can carry scripts.
const SIGNATURES = [
  { mime: 'image/jpeg', ext: 'jpg', test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { mime: 'image/png', ext: 'png', test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { mime: 'image/gif', ext: 'gif', test: (b) => b.subarray(0, 4).toString('ascii') === 'GIF8' },
  { mime: 'image/webp', ext: 'webp', test: (b) => b.subarray(0, 4).toString('ascii') === 'RIFF' && b.subarray(8, 12).toString('ascii') === 'WEBP' },
];

export function detectImage(buffer) {
  const match = SIGNATURES.find((s) => buffer.length > 12 && s.test(buffer));
  if (!match) throw new HttpError(400, 'Only JPEG, PNG, GIF or WebP images can be uploaded');
  return match;
}

const useSupabase = () => Boolean(config.supabaseUrl && config.supabaseKey);

export async function saveImage(buffer) {
  const { mime, ext } = detectImage(buffer);
  const month = new Date().toISOString().slice(0, 7);
  const key = `${month}/${crypto.randomUUID()}.${ext}`;

  if (useSupabase()) {
    const res = await fetch(`${config.supabaseUrl}/storage/v1/object/${config.supabaseBucket}/${key}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.supabaseKey}`,
        apikey: config.supabaseKey,
        'Content-Type': mime,
        'Cache-Control': 'max-age=31536000',
      },
      body: buffer,
    });
    if (!res.ok) throw new HttpError(502, `Storage upload failed: ${await res.text()}`);
    return { key, mime, url: `${config.supabaseUrl}/storage/v1/object/public/${config.supabaseBucket}/${key}` };
  }

  const file = path.join(config.uploadsDir, key);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, buffer);
  return { key, mime, url: `/uploads/${key}` };
}

export async function deleteImage(key) {
  if (useSupabase()) {
    await fetch(`${config.supabaseUrl}/storage/v1/object/${config.supabaseBucket}/${key}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${config.supabaseKey}`, apikey: config.supabaseKey },
    });
    return;
  }
  const file = path.resolve(config.uploadsDir, key);
  if (!file.startsWith(path.resolve(config.uploadsDir) + path.sep)) return;
  await fs.rm(file, { force: true });
}
