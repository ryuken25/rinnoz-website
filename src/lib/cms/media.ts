import 'server-only';
import { createHash } from 'node:crypto';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { AwsClient } from 'aws4fetch';
import { get as blobGet, put as blobPut } from '@vercel/blob';

/**
 * Uploaded images live in Vercel Blob (free on Hobby, used in production) or a
 * Cloudflare R2 bucket (S3 API), and are always served back through
 * `/media/<key>` on this site so stored URLs never depend on the backend. Keys
 * are content hashes, which makes every URL immutable and safe to cache forever.
 *
 * Order of preference: Vercel Blob, then R2, then `.data/media/` (local dev).
 *
 * Env: BLOB_READ_WRITE_TOKEN (set by connecting a Blob store to the project), or
 *      R2_S3_ENDPOINT (https://<account>.r2.cloudflarestorage.com),
 *      R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET.
 */

export const MEDIA_TYPES: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/gif': 'gif',
};

const LOCAL_DIR = path.join(process.cwd(), '.data', 'media');

function r2(): { client: AwsClient; base: string } | null {
  const endpoint = process.env.R2_S3_ENDPOINT?.trim().replace(/\/+$/, '');
  const id = process.env.R2_ACCESS_KEY_ID?.trim();
  const secret = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  if (!endpoint || !id || !secret || !bucket) return null;
  return {
    client: new AwsClient({ accessKeyId: id, secretAccessKey: secret, service: 's3', region: 'auto' }),
    base: `${endpoint}/${bucket}`,
  };
}

const BLOB_PREFIX = 'media/';
const blobConfigured = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN?.trim());

/** Which backend stores uploads; `null` means uploads fail (Vercel without storage env). */
export function mediaBackend(): 'blob' | 'r2' | 'local' | null {
  if (blobConfigured()) return 'blob';
  if (r2()) return 'r2';
  return process.env.VERCEL ? null : 'local';
}

export function mediaConfigured() {
  return mediaBackend() !== null;
}

const KEY_RE = /^[a-f0-9]{24}(-(sm|lg|orig))?\.(webp|jpg|png|gif)$/;
export const isMediaKey = (key: string) => KEY_RE.test(key);

/** Stores bytes and returns the public path (`/media/<key>`). */
export async function putMedia(bytes: Uint8Array, contentType: string, variant: 'sm' | 'lg' | 'orig'): Promise<string> {
  const ext = MEDIA_TYPES[contentType];
  if (!ext) throw new Error('Tipe file tidak didukung.');
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 24);
  const key = `${hash}-${variant}.${ext}`;

  if (blobConfigured()) {
    await blobPut(BLOB_PREFIX + key, Buffer.from(bytes), {
      access: 'public',
      contentType,
      addRandomSuffix: false,
      allowOverwrite: true, // same hash, same bytes
      cacheControlMaxAge: 31536000,
    });
    return `/media/${key}`;
  }

  const remote = r2();
  if (remote) {
    const res = await remote.client.fetch(`${remote.base}/${key}`, {
      method: 'PUT',
      body: bytes as unknown as BodyInit,
      headers: { 'content-type': contentType, 'cache-control': 'public, max-age=31536000, immutable' },
    });
    if (!res.ok) throw new Error(`Upload ke R2 gagal (${res.status}).`);
  } else {
    if (process.env.VERCEL) throw new Error('Penyimpanan gambar belum dikonfigurasi.');
    await fs.mkdir(LOCAL_DIR, { recursive: true });
    await fs.writeFile(path.join(LOCAL_DIR, key), bytes);
  }
  return `/media/${key}`;
}

export async function getMedia(key: string): Promise<{ body: ReadableStream<Uint8Array> | Uint8Array; type: string; length?: string } | null> {
  if (!isMediaKey(key)) return null;
  const ext = key.split('.').pop()!;
  const type = Object.entries(MEDIA_TYPES).find(([, e]) => e === ext)?.[0] ?? 'application/octet-stream';
  if (blobConfigured()) {
    const res = await blobGet(BLOB_PREFIX + key, { access: 'public' }).catch(() => null);
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    return { body: res.stream, type, length: res.headers.get('content-length') ?? undefined };
  }
  const remote = r2();
  if (remote) {
    const res = await remote.client.fetch(`${remote.base}/${key}`);
    if (!res.ok || !res.body) return null;
    return { body: res.body, type, length: res.headers.get('content-length') ?? undefined };
  }
  try {
    const buf = await fs.readFile(path.join(LOCAL_DIR, key));
    return { body: new Uint8Array(buf), type };
  } catch {
    return null;
  }
}
