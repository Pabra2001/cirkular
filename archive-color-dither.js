// Keep the dither dots visible when the rendered artwork is fitted to the card.
const ARCHIVE_MAX_SIDE = 560;

// Archive's original four-level Floyd–Steinberg palette. Only two rows are diffused at a time.
export function ditherArchiveColor({ data, width, height }) {
  const stride = width * 3;
  let current = new Float32Array(stride);
  let below = new Float32Array(stride);

  function loadRow(buffer, y) {
    for (let x = 0; x < width; x++) {
      const pixel = (y * width + x) * 4;
      const channel = x * 3;
      buffer[channel] = data[pixel];
      buffer[channel + 1] = data[pixel + 1];
      buffer[channel + 2] = data[pixel + 2];
    }
  }

  loadRow(current, 0);
  if (height > 1) loadRow(below, 1);
  for (let y = 0; y < height; y++) {
    const hasBelow = y + 1 < height;
    for (let x = 0; x < width; x++) {
      const hasNext = x + 1 < width;
      const pixel = (y * width + x) * 4;
      const channel = x * 3;
      for (let c = 0; c < 3; c++) {
        const i = channel + c;
        const old = current[i];
        const value = Math.round(Math.max(0, Math.min(255, old)) / 85) * 85;
        const error = old - value;
        data[pixel + c] = value;
        if (hasNext) current[i + 3] += error * 7 / 16;
        if (hasBelow) {
          if (x > 0) below[i - 3] += error * 3 / 16;
          below[i] += error * 5 / 16;
          if (hasNext) below[i + 3] += error / 16;
        }
      }
      data[pixel + 3] = 255;
    }
    const finished = current;
    current = below;
    below = finished;
    if (y + 2 < height) loadRow(below, y + 2);
  }
}

export function prepareArchiveDither(canvas, source) {
  const sourceWidth = source.naturalWidth || source.width;
  const sourceHeight = source.naturalHeight || source.height;
  const scale = Math.min(1, ARCHIVE_MAX_SIDE / Math.max(sourceWidth, sourceHeight));
  canvas.width = Math.max(1, Math.round(sourceWidth * scale));
  canvas.height = Math.max(1, Math.round(sourceHeight * scale));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

export function drawArchiveGreen(canvas, srcData, [greenRed, greenGreen, greenBlue]) {
  const { width: w, height: h } = srcData;
  const ctx = canvas.getContext('2d');
  const limeImg = ctx.createImageData(w, h);
  const ld = limeImg.data;
  const luma = new Float32Array(w * h);
  for (let i = 0, p = 0; i < luma.length; i++, p += 4) {
    luma[i] = 0.299 * srcData.data[p] + 0.587 * srcData.data[p + 1] + 0.114 * srcData.data[p + 2];
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const old = luma[idx];
      const val = old >= 122 ? 255 : 0;
      const err = old - val;
      if (x + 1 < w) luma[idx + 1] += err * 7 / 16;
      if (y + 1 < h) {
        if (x > 0) luma[idx + w - 1] += err * 3 / 16;
        luma[idx + w] += err * 5 / 16;
        if (x + 1 < w) luma[idx + w + 1] += err * 1 / 16;
      }
      const p = idx * 4;
      if (val > 0) {
        ld[p] = greenRed; ld[p + 1] = greenGreen; ld[p + 2] = greenBlue; ld[p + 3] = 255;
      } else {
        ld[p] = 6; ld[p + 1] = 7; ld[p + 2] = 5; ld[p + 3] = 255;
      }
    }
  }
  ctx.putImageData(limeImg, 0, 0);
}

export function drawArchiveColor(canvas, pixels) {
  ditherArchiveColor(pixels);
  canvas.getContext('2d').putImageData(pixels, 0, 0);
}
