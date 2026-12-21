import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import fs from 'node:fs';
import multer from 'multer';
import { ApiError } from '../utils/http.js';

export const UPLOAD_DIR = fileURLToPath(new URL('../../uploads', import.meta.url));
// With BLOB_READ_WRITE_TOKEN set (Vercel), images go to Vercel Blob storage instead of the local disk.
export const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
if (!useBlob) {
  try {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  } catch {
    /* read-only file system: uploads need Vercel Blob */
  }
}

export const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/avif': '.avif' };

/** Random file name: the client's file name is never used. */
export const newFileName = (mimetype) => `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ALLOWED[mimetype]}`;

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024, files: 10 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED[file.mimetype]) return cb(new ApiError(400, 'Only JPG, PNG, WebP or AVIF images are allowed'));
    cb(null, true);
  },
});

const SIGNATURES = [
  [0xff, 0xd8, 0xff], // jpg
  [0x89, 0x50, 0x4e, 0x47], // png
  [0x52, 0x49, 0x46, 0x46], // webp (RIFF)
];

/** Checks the uploaded bytes really are an image. */
export function verifyImageBytes(buf) {
  const head = buf.subarray(0, 12);
  const ok = SIGNATURES.some((sig) => sig.every((b, i) => head[i] === b)) || head.subarray(4, 12).toString().includes('ftypavi');
  if (!ok) throw new ApiError(400, 'File does not look like a valid image');
}
