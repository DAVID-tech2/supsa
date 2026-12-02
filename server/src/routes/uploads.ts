import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express, { Router } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import {
  getImageKitAuthParameters,
  getImageKitClient,
  isImageKitConfigured,
} from '../config/imagekit.js';
import { env } from '../config/env.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, '../../.data/uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export const uploadsRouter = Router();

uploadsRouter.use('/files', express.static(UPLOADS_DIR));

// Reliable same-API proxy for ImageKit CDN assets (handles networks/ISPs that reset TLS to ik.imagekit.io)
uploadsRouter.get(
  '/ik/*',
  asyncHandler(async (req, res) => {
    if (!env.imagekitUrlEndpoint) {
      throw new AppError(404, 'ImageKit endpoint is not configured.');
    }
    const rawPath = String((req.params as Record<string, string>)[0] || '').replace(/^\/+/, '');
    if (!rawPath || rawPath.includes('..') || /^https?:\/\//i.test(rawPath)) {
      throw new AppError(400, 'Invalid media path.');
    }

    const base = env.imagekitUrlEndpoint.replace(/\/+$/, '');
    const targetUrl = `${base}/${rawPath}`;
    const upstream = await fetch(targetUrl);
    if (!upstream.ok) {
      res.status(upstream.status).json({ error: 'Media asset not found.' });
      return;
    }

    const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
    const contentLength = upstream.headers.get('content-length');
    res.setHeader('Content-Type', contentType);
    if (contentLength) res.setHeader('Content-Length', contentLength);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');

    const arrayBuf = await upstream.arrayBuffer();
    res.send(Buffer.from(arrayBuf));
  })
);

uploadsRouter.get(
  '/imagekit-auth',
  requireAuth,
  asyncHandler(async (_req, res) => {
    const params = getImageKitAuthParameters();
    if (!params) {
      res.json({
        configured: false,
        mode: 'local-upload',
      });
      return;
    }
    res.json({
      configured: true,
      mode: 'imagekit',
      publicKey: env.imagekitPublicKey,
      urlEndpoint: env.imagekitUrlEndpoint,
      ...params,
    });
  })
);

const uploadSchema = z.object({
  fileName: z.string().trim().min(1).max(120),
  dataUrl: z.string().min(10),
  folder: z.string().trim().default('/supsa'),
});

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.pdf',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
]);

uploadsRouter.post(
  '/upload',
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = uploadSchema.parse(req.body);
    const ext = path.extname(parsed.fileName).toLowerCase() || '.jpg';
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new AppError(
        400,
        'Unsupported file type. Allowed: JPG, PNG, WEBP, PDF, DOC, DOCX, PPT, PPTX.'
      );
    }

    const match = parsed.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      throw new AppError(400, 'Invalid base64 file payload.');
    }

    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length > MAX_UPLOAD_BYTES) {
      throw new AppError(400, 'File exceeds maximum allowed size of 25MB.');
    }

    // If ImageKit is configured on the server, upload securely through ImageKit SDK
    const ik = getImageKitClient();
    if (ik && isImageKitConfigured()) {
      const uploaded = await ik.upload({
        file: buffer,
        fileName: `${Date.now()}-${parsed.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`,
        folder: parsed.folder,
      });
      res.status(201).json({
        url: uploaded.url,
        fileName: parsed.fileName,
        provider: 'imagekit',
      });
      return;
    }

    // Local development upload storage
    const safeName = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
    const dest = path.join(UPLOADS_DIR, safeName);
    fs.writeFileSync(dest, buffer);

    res.status(201).json({
      url: `/api/uploads/files/${safeName}`,
      fileName: parsed.fileName,
      provider: 'local',
    });
  })
);
