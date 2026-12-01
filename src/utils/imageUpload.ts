export const MAX_PASSPORT_BYTES = 10 * 1024 * 1024; // 10 MB

export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Validates an uploaded passport photograph (up to 10 MB) and compresses it
 * into a crisp portrait JPEG DataURL suitable for Student ID Card printing and local persistence.
 */
export async function processPassportUpload(
  file: File
): Promise<{ ok: true; dataUrl: string; sizeLabel: string } | { ok: false; error: string }> {
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
  if (!allowedTypes.includes(file.type.toLowerCase()) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
    return {
      ok: false,
      error: 'Unsupported image format. Please upload a JPG, PNG, or WebP passport photograph.',
    };
  }

  if (file.size > MAX_PASSPORT_BYTES) {
    return {
      ok: false,
      error: `Passport image is ${formatFileSize(file.size)}, which exceeds the 10 MB maximum upload limit.`,
    };
  }

  const sizeLabel = formatFileSize(file.size);

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  }).catch(() => '');

  if (!rawDataUrl) {
    return { ok: false, error: 'Could not read the selected passport image.' };
  }

  // Resize/compress to passport proportions (max 420px) so up to 10MB photos save cleanly
  const compressed = await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 420;
      let width = img.naturalWidth || 320;
      let height = img.naturalHeight || 360;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });

  return { ok: true, dataUrl: compressed, sizeLabel };
}
