import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import multer from 'multer';
import { ApiError } from '../utils/http.js';

export const UPLOAD_DIR = fileURLToPath(new URL('../../uploads', import.meta.url));
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/avif': '.avif' };

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  // Random file names: the client's file name is never used on disk.
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ALLOWED[file.mimetype]}`),
});

export const uploadImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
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

/** Double-checks the uploaded bytes look like an image, deleting anything that does not. */
export function verifyImageBytes(filePath) {
  const fd = fs.openSync(filePath, 'r');
  const buf = Buffer.alloc(12);
  fs.readSync(fd, buf, 0, 12, 0);
  fs.closeSync(fd);
  const ok = SIGNATURES.some((sig) => sig.every((b, i) => buf[i] === b)) || buf.slice(4, 12).toString().includes('ftypavi');
  if (!ok) {
    fs.unlinkSync(filePath);
    throw new ApiError(400, 'File does not look like a valid image');
  }
}
