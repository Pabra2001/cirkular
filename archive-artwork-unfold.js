import { ARCHIVE_TILE_ASPECT, createProgram, makeTexture } from './archive-desktop-painter.js?rev=smooth-outline';

const DURATION = 580;
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (value, start, stop) => {
  const t = Math.max(0, Math.min(1, (value - start) / (stop - start)));
  return t * t * (3 - 2 * t);
};

// Fit the bowed edge through its middle. The rest of the measured silhouette
// is the corner curve, so the bow and corner can relax at different times.
function edgeShape(columns, row, origin, width) {
  const samples = [.16, .50, .84].map(u => {
    const x = columns[0] + width * u;
    let j = 0;
    while (j + 3 < columns.length - 3 && columns[j + 3] < x) j += 3;
    const t = (x - columns[j]) / (columns[j + 3] - columns[j]);
    return lerp(columns[j + row], columns[j + 3 + row], t) - origin;
  });
  return u => {
    const r = (u - .5) / .34;
    return samples[1] + (samples[2] - samples[0]) * r / 2
      + (samples[0] + samples[2] - 2 * samples[1]) * r * r / 2;
  };
}

function viewerBounds(artwork, image) {
  const rect = artwork.getBoundingClientRect();
  if (getComputedStyle(artwork).objectFit !== 'contain') return rect;
  const scale = Math.min(rect.width / image.naturalWidth, rect.height / image.naturalHeight);
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;
  return {
    left: rect.left + (rect.width - width) / 2,
    top: rect.top + (rect.height - height) / 2,
    width,
    height,
  };
}

function paintImage(ctx, media, points, alpha, perspective, reveal, ratio) {
  if (!media?.naturalWidth || alpha <= 0) return;
  const { naturalWidth: width, naturalHeight: height } = media;
  const cropWidth = lerp(Math.min(width, height * ARCHIVE_TILE_ASPECT), width, reveal);
  const cropHeight = lerp(Math.min(height, width / ARCHIVE_TILE_ASPECT), height, reveal);
  const offsetX = (width - cropWidth) / 2;
  const offsetY = (height - cropHeight) / 2;
  const project = u => u + perspective * u * (1 - u);
  ctx.globalAlpha = alpha;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const x = Math.floor(a.x * ratio) / ratio;
    const end = Math.ceil(b.x * ratio) / ratio;
    if (end <= x) continue;
    const y = Math.min(a.top, b.top);
    const bottom = Math.max(a.bottom, b.bottom);
    const u = project(a.u);
    const next = project(b.u);
    ctx.drawImage(media, offsetX + u * cropWidth, offsetY, (next - u) * cropWidth,
      cropHeight, x, y, end - x, bottom - y);
  }
  ctx.globalAlpha = 1;
}

function createUnfoldPainter(canvas, green, color) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, preserveDrawingBuffer: true });
  if (!gl) return null;
  const program = createProgram(gl, [
    [gl.VERTEX_SHADER, `
      attribute vec2 position;
      attribute vec2 artUV;
      varying vec2 uv;
      void main() {
        gl_Position = vec4(position, 0., 1.);
        uv = artUV;
      }
    `],
    [gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform sampler2D greenArt;
      uniform sampler2D colorArt;
      uniform sampler2D detailArt;
      uniform vec2 greenCrop;
      uniform vec2 colorCrop;
      uniform float colorMix;
      uniform float detailMix;
      varying vec2 uv;
      void main() {
        vec4 green = texture2D(greenArt, .5 + (uv - .5) * greenCrop);
        vec4 color = texture2D(colorArt, .5 + (uv - .5) * colorCrop);
        gl_FragColor = mix(mix(green, color, colorMix), texture2D(detailArt, uv), detailMix);
      }
    `],
  ]);
  gl.useProgram(program);
  const textures = [green, color, color].map((image, unit) => makeTexture(gl, image, unit));
  ['greenArt', 'colorArt', 'detailArt'].forEach((name, unit) => gl.uniform1i(gl.getUniformLocation(program, name), unit));
  const [greenCrop, colorCrop, colorUniform, detailUniform] = ['greenCrop', 'colorCrop', 'colorMix', 'detailMix']
    .map(name => gl.getUniformLocation(program, name));
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  ['position', 'artUV'].forEach((name, index) => {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 16, index * 8);
  });
  const imageCrop = image => [
    Math.min(1, image.naturalHeight * ARCHIVE_TILE_ASPECT / image.naturalWidth),
    Math.min(1, image.naturalWidth / (image.naturalHeight * ARCHIVE_TILE_ASPECT)),
  ];
  const greenStart = imageCrop(green);
  const colorStart = imageCrop(color);
  let data;
  return {
    draw(points, perspective, reveal, colorMix, detailMix) {
      if (!data) data = new Float32Array(points.length * 8);
      for (let index = 0; index < points.length; index++) {
        const point = points[index];
        const offset = index * 8;
        const x = point.x / innerWidth * 2 - 1;
        const u = point.u + perspective * point.u * (1 - point.u);
        data[offset] = data[offset + 4] = x;
        data[offset + 1] = 1 - point.top / innerHeight * 2;
        data[offset + 5] = 1 - point.bottom / innerHeight * 2;
        data[offset + 2] = data[offset + 6] = u;
        data[offset + 3] = 0;
        data[offset + 7] = 1;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(greenCrop, lerp(greenStart[0], 1, reveal), lerp(greenStart[1], 1, reveal));
      gl.uniform2f(colorCrop, lerp(colorStart[0], 1, reveal), lerp(colorStart[1], 1, reveal));
      gl.uniform1f(colorUniform, colorMix);
      gl.uniform1f(detailUniform, detailMix);
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, points.length * 2);
    },
    detail(artwork) {
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, textures[2]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, artwork);
    },
    dispose() {
      textures.forEach(texture => gl.deleteTexture(texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}

export function unfoldArchiveArtwork(dialog, artwork, pose) {
  const image = pose.color?.naturalWidth ? pose.color : pose.green;
  if (!image?.naturalWidth) {
    delete dialog.dataset.archiveUnfold;
    return null;
  }
  const ratio = Math.min(devicePixelRatio, 2);
  const createCanvas = () => {
    const layer = document.createElement('canvas');
    layer.className = 'archive-unfold-canvas';
    layer.setAttribute('aria-hidden', 'true');
    return layer;
  };
  let canvas = createCanvas();
  let painter;
  try {
    painter = createUnfoldPainter(canvas, pose.green?.naturalWidth ? pose.green : image, image);
  } catch {
    canvas = createCanvas();
  }
  const ctx = !painter ? canvas.getContext('2d') : null;
  if (!painter && !ctx) {
    delete dialog.dataset.archiveUnfold;
    return null;
  }
  canvas.width = Math.round(innerWidth * ratio);
  canvas.height = Math.round(innerHeight * ratio);
  dialog.append(canvas);

  const { columns } = pose;
  const x0 = columns[0];
  const width = columns.at(-3) - x0;
  const y0 = Math.min(...columns.filter((_, i) => i % 3 === 1));
  const height = Math.max(...columns.filter((_, i) => i % 3 === 2)) - y0;
  const bowedTop = edgeShape(columns, 1, y0, width);
  const bowedBottom = edgeShape(columns, 2, y0, width);
  const source = [];
  for (let i = 0; i < columns.length; i += 3) {
    const u = (columns[i] - x0) / width;
    const top = bowedTop(u);
    const bottom = bowedBottom(u);
    source.push({
      u,
      top,
      bottom,
      upperCorner: columns[i + 1] - y0 - top,
      lowerCorner: columns[i + 2] - y0 - bottom,
    });
  }
  let target;
  let frame;
  let cancelled = false;
  let detailReady = false;

  function paint(t) {
    // The face starts unbending immediately. The corner radius relaxes later,
    // as the image's crop opens out into the viewer's full artwork.
    const expand = ramp(t, 0, 1);
    const unfold = ramp(t, 0, .71);
    const unround = ramp(t, .14, .92);
    const reveal = ramp(t, .09, 1);
    const left = lerp(x0, target.left, expand);
    const top = lerp(y0, target.top, expand);
    const w = lerp(width, target.width, expand);
    const h = lerp(height, target.height, expand);
    const points = source.map(point => ({
      u: point.u,
      x: left + w * point.u,
      top: top + h / height * (point.top * (1 - unfold) + point.upperCorner * (1 - unround)),
      bottom: top + h / height * (lerp(point.bottom, height, unfold) + point.lowerCorner * (1 - unround)),
    }));
    dialog.style.setProperty('--archive-unfold-shade', String(ramp(t, 0, .65)));
    canvas.dataset.progress = t.toFixed(3);
    const perspective = pose.turn * (1 - unfold);
    const colorMix = image === pose.color ? lerp(pose.colorMix, 1, reveal) : 0;
    const detailMix = detailReady ? ramp(t, .58, .98) : 0;
    if (painter) {
      painter.draw(points, perspective, reveal, colorMix, detailMix);
      return;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].top);
    points.slice(1).forEach(point => ctx.lineTo(point.x, point.top));
    [...points].reverse().forEach(point => ctx.lineTo(point.x, point.bottom));
    ctx.closePath();
    ctx.clip();
    if (colorMix < 1) paintImage(ctx, pose.green, points, 1, perspective, reveal, ratio);
    if (colorMix > 0) paintImage(ctx, image, points, colorMix, perspective, reveal, ratio);
    if (detailMix > 0) {
      ctx.globalAlpha = detailMix;
      ctx.drawImage(artwork, left, top, w, h);
    }
    ctx.restore();
  }

  function cancel() {
    if (cancelled) return;
    cancelled = true;
    cancelAnimationFrame(frame);
    painter?.dispose();
    window.removeEventListener('resize', cancel);
    canvas.remove();
    dialog.style.removeProperty('--archive-unfold-shade');
    delete dialog.dataset.archiveUnfold;
  }

  target = { left: x0, top: y0, width, height };
  paint(0);
  window.addEventListener('resize', cancel, { once: true });
  Promise.resolve(artwork.complete && artwork.naturalWidth ? undefined : artwork.decode())
    .then(() => {
      if (cancelled || !dialog.open) return cancel();
      target = viewerBounds(artwork, artwork);
      if (!target.width || !target.height) return cancel();
      try {
        painter?.detail(artwork);
        detailReady = true;
      } catch {}
      const start = performance.now();
      function tick(now) {
        if (cancelled || !dialog.open) return cancel();
        const t = Math.min(1, (now - start) / DURATION);
        paint(t);
        if (t < 1) frame = requestAnimationFrame(tick);
        else frame = requestAnimationFrame(cancel);
      }
      frame = requestAnimationFrame(tick);
    }).catch(cancel);
  return { cancel };
}
