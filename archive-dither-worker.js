import { drawArchiveDetail } from './archive-color-dither.js?rev=1';

self.addEventListener('message', async ({ data: { id, url } }) => {
  let bitmap;
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('Archive detail unavailable');
    bitmap = await createImageBitmap(await response.blob());
    const canvas = new OffscreenCanvas(1, 1);
    drawArchiveDetail(canvas, bitmap);
    const blob = await canvas.convertToBlob({ type: 'image/png' });
    self.postMessage({ id, blob, width: canvas.width, height: canvas.height });
  } catch {
    self.postMessage({ id, blob: null });
  } finally {
    bitmap?.close();
  }
});
