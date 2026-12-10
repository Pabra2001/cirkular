import { firstSlot, turnGeometry } from './archive-desktop-geometry.js';

const FRAME_WIDTH = 1140;
const FRAME_HEIGHT = 446;
const FRONT_SLOT = 2;
const HANDOFF = .44;
const mod = (value, length) => ((value % length) + length) % length;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);

function phaseGeometry(phase) {
  const end = turnGeometry.findIndex(([stop]) => stop >= phase);
  const hi = Math.max(1, end < 0 ? turnGeometry.length - 1 : end);
  const [start, a] = turnGeometry[hi - 1];
  const [stop, b] = turnGeometry[hi];
  return { a, b, mix: (phase - start) / (stop - start) };
}

function fillColumns(ctx, image, columns, alpha, turn, scale) {
  if (!image?.naturalWidth || alpha <= 0) return;
  const { naturalWidth: w, naturalHeight: h } = image;
  const aspect = 292 / 405;
  const cropWidth = Math.min(w, h * aspect);
  const cropHeight = Math.min(h, w / aspect);
  const cropX = (w - cropWidth) / 2;
  const cropY = (h - cropHeight) / 2;
  const length = columns.length / 3 - 1;
  const project = u => u + turn * u * (1 - u);
  ctx.globalAlpha = alpha;
  for (let i = 0; i < length; i++) {
    const n = i * 3;
    const x = Math.floor(columns[n] * scale) / scale;
    const next = Math.ceil(columns[n + 3] * scale) / scale;
    const top = Math.min(columns[n + 1], columns[n + 4]);
    const bottom = Math.max(columns[n + 2], columns[n + 5]);
    const u = project(i / length);
    const end = project((i + 1) / length);
    if (next > x && bottom > top) {
      ctx.drawImage(image, cropX + u * cropWidth, cropY, (end - u) * cropWidth,
        cropHeight, x, top, next - x, bottom - top);
    }
  }
  ctx.globalAlpha = 1;
}

export function createDesktopArchiveReel(stage, canvas, credit, onSelection) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;
  const title = credit.querySelector('.desktop-reel-title');
  const artist = credit.querySelector('.desktop-reel-artist');
  const link = credit.querySelector('a');
  let media = [];
  let hits = [];
  let firstCard;
  let previous = -1;
  let length = 0;
  let ratio = 1;
  let left = 0;
  let top = 0;
  let scale = 1;
  let viewportWidth = 0;
  let viewportHeight = 0;
  let lastPosition;

  function size() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return false;
    if (width === viewportWidth && height === viewportHeight && ratio === Math.min(devicePixelRatio, 2)) return true;
    viewportWidth = width;
    viewportHeight = height;
    ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    scale = Math.min(width / FRAME_WIDTH, Math.max(1, height - 106) / FRAME_HEIGHT);
    left = (width - FRAME_WIDTH * scale) / 2;
    top = (height - FRAME_HEIGHT * scale - 94) / 2;
    stage.style.setProperty('--desktop-reel-pagination-top', (top + 418 * scale + 19) + 'px');
    stage.style.setProperty('--desktop-reel-caption-top', (top + 418 * scale + 59) + 'px');
    lastPosition = undefined;
    return true;
  }

  function updateCaption(index, metadata) {
    if (index === previous) return;
    previous = index;
    const work = metadata(index);
    const titleText = work.title || 'Archive · Plate ' + (index + 1);
    title.textContent = titleText;
    artist.textContent = work.artist || '';
    if (work.url) link.href = work.url;
    else link.removeAttribute('href');
    link.title = [titleText, work.artist].filter(Boolean).join(' — ');
    onSelection(index);
  }

  function draw(cards, position, metadata) {
    if (!cards.length || !size()) return;
    if (firstCard !== cards[0] || length !== cards.length) {
      firstCard = cards[0];
      length = cards.length;
      media = cards.map(card => ({
        green: card.querySelector('.card-green'),
        color: card.querySelector('.card-color'),
      }));
      previous = -1;
      lastPosition = undefined;
    }
    if (lastPosition === position) return;
    lastPosition = position;
    const base = Math.floor(position);
    const phase = position - base;
    const next = phase >= HANDOFF;
    const activeIndex = mod(base + Number(next), length);
    const { a, b, mix } = phaseGeometry(phase);
    hits = [];
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, viewportWidth, viewportHeight);
    ctx.setTransform(scale * ratio, 0, 0, scale * ratio, left * ratio, top * ratio);

    for (let i = 0; i < a.length; i++) {
      const slot = firstSlot + i;
      const rawIndex = base + slot - FRONT_SLOT;
      if (length < 5 && (rawIndex < 0 || rawIndex >= length)) continue;
      const columns = a[i].map((value, j) => lerp(value, b[i][j], mix));
      const xMin = columns[0];
      const xMax = columns.at(-3);
      if (left + xMax * scale < 0 || left + xMin * scale > viewportWidth) continue;
      const index = mod(rawIndex, length);
      const { green, color } = media[index];
      const center = (xMin + xMax) / 2;
      const turn = .46 * Math.tanh((center - FRAME_WIDTH / 2) / 176);
      const colorMix = index === activeIndex && slot === FRONT_SLOT + Number(next)
        ? smooth(next ? (phase - HANDOFF) / (1 - HANDOFF) : 1 - phase / HANDOFF)
        : 0;
      if (green?.naturalWidth) {
        ctx.save();
        const points = [];
        for (let j = 0; j < columns.length; j += 3) points.push([columns[j], columns[j + 1]]);
        for (let j = columns.length - 3; j >= 0; j -= 3) points.push([columns[j], columns[j + 2]]);
        ctx.beginPath();
        const prior = points.at(-1);
        ctx.moveTo((prior[0] + points[0][0]) / 2, (prior[1] + points[0][1]) / 2);
        points.forEach(([x,y], j) => {
          const [nextX,nextY] = points[(j + 1) % points.length];
          ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
        });
        ctx.closePath();
        ctx.clip();
        fillColumns(ctx, green, columns, 1, turn, scale * ratio);
        if (colorMix > 0) fillColumns(ctx, color, columns, colorMix, turn, scale * ratio);
        ctx.restore();
      }
      hits.push({ columns, index });
    }
    updateCaption(activeIndex, metadata);
  }

  function hit(clientX, clientY) {
    const rect = stage.getBoundingClientRect();
    const x = (clientX - rect.left - left) / scale;
    const y = (clientY - rect.top - top) / scale;
    for (const { columns, index } of hits) {
      if (x < columns[0] || x > columns.at(-3)) continue;
      for (let j = 0; j + 3 < columns.length; j += 3) {
        if (x <= columns[j + 3] && y >= Math.min(columns[j + 1], columns[j + 4])
          && y <= Math.max(columns[j + 2], columns[j + 5])) return index;
      }
    }
    return -1;
  }

  return { draw, hit };
}
