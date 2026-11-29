// Client-side image compression: longest side <= 1600 px, JPEG quality 0.8.
export const MAX_SIDE = 1600;
export const JPEG_QUALITY = 0.8;
export const MAX_INPUT_BYTES = 40 * 1024 * 1024;

export class ImageError extends Error {
  constructor(code) {
    super(code);
    this.code = code; // 'NOT_IMAGE' | 'TOO_BIG' | 'UNREADABLE'
  }
}

// Pure helper (testable): target size keeping aspect ratio, never upscaling.
export function fitSize(width, height, maxSide = MAX_SIDE) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

async function decode(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      // 'from-image' applies EXIF orientation (photos from phones).
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch {
      /* try the next decoder */
    }
    try {
      return await createImageBitmap(file);
    } catch {
      /* fall back to <img> */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function compressImage(file) {
  if (!file.type || !file.type.startsWith('image/')) throw new ImageError('NOT_IMAGE');
  if (file.size > MAX_INPUT_BYTES) throw new ImageError('TOO_BIG');

  let source;
  try {
    source = await decode(file);
  } catch {
    throw new ImageError('UNREADABLE');
  }

  const srcW = source.width ?? source.naturalWidth;
  const srcH = source.height ?? source.naturalHeight;
  if (!srcW || !srcH) throw new ImageError('UNREADABLE');
  const { width, height } = fitSize(srcW, srcH);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; // JPEG has no transparency
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, width, height);
  source.close?.();

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY));
  if (!blob) throw new ImageError('UNREADABLE');

  const baseName = (file.name || 'zdjecie').replace(/\.[^.]+$/, '') || 'zdjecie';
  return { blob, width, height, mime: 'image/jpeg', name: `${baseName}.jpg` };
}
