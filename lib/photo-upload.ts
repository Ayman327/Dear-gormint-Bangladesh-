'use client';

import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from './firebase';
import { isValidFirebaseStorageUrl } from './bump-bill';

export const MAX_PHOTO_BYTES = 500 * 1024; // 500 KB
const MAX_DIMENSION = 1280;

export interface CompressedPhotoResult {
  blob: Blob;
  previewDataUrl: string;
  mimeType: 'image/webp' | 'image/jpeg';
  sizeBytes: number;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode selected image file.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/webp' | 'image/jpeg',
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to generate photo preview.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read compressed image.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Resizes and compresses a user-selected image file to under 500KB (WebP preferred, JPEG fallback).
 */
export async function compressImageToUnder500Kb(file: File): Promise<CompressedPhotoResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPEG, PNG, or WebP).');
  }

  const img = await loadImageElement(file);
  let width = img.naturalWidth || img.width;
  let height = img.naturalHeight || img.height;

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height);
    width = Math.max(1, Math.round(width * ratio));
    height = Math.max(1, Math.round(height * ratio));
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image compression.');
  }

  // Detect WebP encoding support cleanly
  canvas.width = 4;
  canvas.height = 4;
  const webpProbe = await canvasToBlob(canvas, 'image/webp', 0.8);
  const targetMime: 'image/webp' | 'image/jpeg' =
    webpProbe && webpProbe.type === 'image/webp' ? 'image/webp' : 'image/jpeg';

  let bestBlob: Blob | null = null;
  let scale = 1;

  for (let pass = 0; pass < 4; pass++) {
    const curW = Math.max(240, Math.round(width * scale));
    const curH = Math.max(180, Math.round(height * scale));
    canvas.width = curW;
    canvas.height = curH;
    ctx.clearRect(0, 0, curW, curH);
    ctx.drawImage(img, 0, 0, curW, curH);

    for (const quality of [0.82, 0.68, 0.54, 0.42]) {
      const candidate = await canvasToBlob(canvas, targetMime, quality);
      if (!candidate) continue;
      bestBlob = candidate;
      if (candidate.size <= MAX_PHOTO_BYTES) {
        const previewDataUrl = await blobToDataUrl(candidate);
        return {
          blob: candidate,
          previewDataUrl,
          mimeType: candidate.type === 'image/webp' ? 'image/webp' : 'image/jpeg',
          sizeBytes: candidate.size,
        };
      }
    }
    scale *= 0.75;
  }

  if (!bestBlob) {
    throw new Error('Could not compress image.');
  }
  if (bestBlob.size > MAX_PHOTO_BYTES) {
    throw new Error('Photo is still larger than 500KB after compression. Please try a smaller photo.');
  }

  const previewDataUrl = await blobToDataUrl(bestBlob);
  return {
    blob: bestBlob,
    previewDataUrl,
    mimeType: bestBlob.type === 'image/webp' ? 'image/webp' : 'image/jpeg',
    sizeBytes: bestBlob.size,
  };
}

export async function uploadPhotoToFirebaseStorage(params: {
  blob: Blob;
  folder: 'potholes' | 'incidents';
  docId: string;
  uid: string;
}): Promise<{ photoUrl?: string; error?: string }> {
  const { blob, folder, docId, uid } = params;
  if (blob.size > MAX_PHOTO_BYTES) {
    return { error: 'Compressed photo exceeds 500KB limit.' };
  }

  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'anon';
  const safeDocId = docId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
  const objectPath = `uploads/${folder}/${safeUid}/${safeDocId}.${ext}`;

  try {
    const storageRef = ref(storage, objectPath);
    await uploadBytes(storageRef, blob, {
      contentType: blob.type || 'image/jpeg',
      cacheControl: 'public, max-age=31536000',
    });
    const downloadUrl = await getDownloadURL(storageRef);
    if (!isValidFirebaseStorageUrl(downloadUrl)) {
      return { error: 'Unexpected Storage download URL format.' };
    }
    return { photoUrl: downloadUrl };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Firebase Storage upload failed.';
    return { error: message };
  }
}
