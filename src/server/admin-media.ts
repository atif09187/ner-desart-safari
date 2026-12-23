import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { getStorage } from 'firebase-admin/storage';
import { getMediaApp } from './firebase-admin.ts';

function configuredBucket() {
  const project = process.env.FIREBASE_PROJECT_ID?.trim();
  const bucket = process.env.FIREBASE_STORAGE_BUCKET?.trim();
  if (process.env.MEDIA_UPLOADS_ENABLED !== 'true' || !project || !bucket) return null;
  return [project + '.firebasestorage.app', project + '.appspot.com'].includes(bucket) ? bucket : null;
}

export function uploadsConfigured() {
  return Boolean(configuredBucket());
}

// Only reached after the server verifies a super_admin token. Names are
// immutable and generated here, never assembled from a supplied file path.
export async function uploadAdminImage(req: Request, res: Response) {
  const name = configuredBucket();
  if (!name) return res.status(503).json({error:'Storage is not enabled. Use a hosted image URL.'});
  const { folder, image } = req.body ?? {};
  if (!['gallery','offers','banners'].includes(folder) || typeof image !== 'string' ||
      !/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(image)) {
    return res.status(400).json({error:'Expected an optimized WebP image.'});
  }
  const bytes = Buffer.from(image.split(',')[1], 'base64');
  if (bytes.length < 30 || bytes.length > 700000 || bytes.toString('ascii',0,4) !== 'RIFF' ||
      bytes.readUInt32LE(4) !== bytes.length - 8 || bytes.toString('ascii',8,12) !== 'WEBP' ||
      !['VP8 ', 'VP8L', 'VP8X'].includes(bytes.toString('ascii',12,16))) {
    return res.status(400).json({error:'Invalid WebP or image larger than 700 KB.'});
  }
  try {
    const app = getMediaApp();
    if (!app) throw new Error('Storage configuration missing');
    const file = getStorage(app).bucket(name).file(folder + '/' + randomUUID() + '.webp');
    const token = randomUUID();
    await file.save(bytes, {
      resumable:false, preconditionOpts:{ifGenerationMatch:0},
      metadata:{contentType:'image/webp', cacheControl:'public,max-age=31536000,immutable',
        metadata:{firebaseStorageDownloadTokens:token}}
    });
    const url = 'https://firebasestorage.googleapis.com/v0/b/' + name + '/o/' +
      encodeURIComponent(file.name) + '?alt=media&token=' + token;
    return res.status(201).json({url});
  } catch {
    return res.status(503).json({error:'Upload failed. Check bucket access or use a hosted image URL.'});
  }
}
