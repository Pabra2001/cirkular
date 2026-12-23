import { prepareArchiveDither, drawArchiveGreen, drawArchiveColor } from './archive-color-dither.js?rev=stable-color';

self.addEventListener('message', async ({ data: { url, green } }) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  let bitmap;
  try {
    const response = await fetch(url, { signal: controller.signal }).catch(() => null);
    if (!response?.ok) {
      self.postMessage({ url, unavailable: true });
      return;
    }
    bitmap = await createImageBitmap(await response.blob());
    const canvas = new OffscreenCanvas(1, 1);
    const pixels = prepareArchiveDither(canvas, bitmap);
    drawArchiveGreen(canvas, pixels, green);
    const lime = await canvas.convertToBlob({ type: 'image/webp', quality: 0.85 });
    drawArchiveColor(canvas, pixels);
    const color = await canvas.convertToBlob({ type: 'image/png' });
    self.postMessage({ url, lime, color });
  } catch {
    self.postMessage({ url });
  } finally {
    clearTimeout(timeout);
    bitmap?.close();
  }
});
