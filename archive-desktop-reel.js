import { approvedTurns, firstSlot, focusHandoff } from './archive-desktop-geometry.js?rev=source-radius';
import { ARCHIVE_TILE_ASPECT, createArchivePainter } from './archive-desktop-painter.js?rev=frameless-models';
import { unfoldArchiveArtwork } from './archive-artwork-unfold.js?rev=single-unfold';

const FRAME_WIDTH = 1140;
const FRAME_HEIGHT = 446;
const FRONT_SLOT = 2;
const mod = (value, length) => ((value % length) + length) % length;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);

function smoothOutline(columns) {
  // Remove single-pixel noise from the traced edge without reshaping the turn.
  const filtered = columns.slice();
  for (let i = 3; i < columns.length - 3; i += 3) {
    const span = columns[i + 3] - columns[i - 3];
    if (span <= 0) continue;
    const t = (columns[i] - columns[i - 3]) / span;
    for (let row = 1; row <= 2; row++) {
      const chord = lerp(columns[i - 3 + row], columns[i + 3 + row], t);
      const correction = (chord - columns[i + row]) * .5;
      filtered[i + row] += Math.max(-.8, Math.min(.8, correction));
    }
  }
  return filtered;
}

function phaseGeometry(turnGeometry, phase) {
  const end = turnGeometry.findIndex(([stop]) => stop >= phase);
  const hi = Math.max(1, end < 0 ? turnGeometry.length - 1 : end);
  const [start, a] = turnGeometry[hi - 1];
  const [stop, b] = turnGeometry[hi];
  return { a, b, mix: (phase - start) / (stop - start) };
}

function fillColumns(ctx, image, columns, alpha, turn, scale) {
  const w = image?.naturalWidth ?? image?.width;
  const h = image?.naturalHeight ?? image?.height;
  if (!w || !h || alpha <= 0) return;
  const aspect = ARCHIVE_TILE_ASPECT;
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
    const span = columns.at(-3) - columns[0];
    const u = project((columns[n] - columns[0]) / span);
    const end = project((columns[n+3] - columns[0]) / span);
    if (next > x && bottom > top) {
      ctx.drawImage(image, cropX + u * cropWidth, cropY, (end - u) * cropWidth,
        cropHeight, x, top, next - x, bottom - top);
    }
  }
  ctx.globalAlpha = 1;
}

export function createDesktopArchiveReel(stage, canvas, credit, onSelection, loadModelPreview) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;
  const projection = document.createElement('canvas');
  let painter;
  try { painter = createArchivePainter(projection); } catch {}
  projection.addEventListener('webglcontextlost', () => {
    painter = null;
    lastPosition = undefined;
  });
  const title = credit.querySelector('.desktop-reel-title');
  const artist = credit.querySelector('.desktop-reel-artist');
  const link = credit.querySelector('a');
  let media = [];
  let centeredCard;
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
  let lastLiveModel;
  let previousPosition;
  let loopOffset = 0;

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
    if (painter) {
      // Sample the silhouette above the output resolution on standard-density
      // screens, with a pixel budget for very large windows.
      const sampleRatio = Math.max(ratio, Math.min(2, Math.sqrt(5_000_000 / (width * height))));
      projection.width = Math.round(width * sampleRatio);
      projection.height = Math.round(height * sampleRatio);
      ctx.imageSmoothingQuality = 'medium';
    }
    const magnification = Number(getComputedStyle(stage).getPropertyValue('--desktop-reel-magnification')) || 1;
    scale = magnification > 1
      ? Math.min(width / FRAME_WIDTH * magnification, Math.max(1, height - 115) / 399)
      : Math.min(width / FRAME_WIDTH, Math.max(1, height - 106) / FRAME_HEIGHT);
    left = (width - FRAME_WIDTH * scale) / 2;
    top = (height - FRAME_HEIGHT * scale - 94) / 2;
    if (magnification > 1) top = Math.max(12 - 18 * scale, top);
    const controls = top + 418 * scale + (magnification > 1 ? 10 : 0);
    stage.style.setProperty('--desktop-reel-pagination-top', (controls + 19) + 'px');
    stage.style.setProperty('--desktop-reel-caption-top', (controls + 59) + 'px');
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

  function draw(cards, position, metadata, liveModel) {
    if (!cards.length || !size()) return;
    if (firstCard !== cards[0] || length !== cards.length) {
      firstCard = cards[0];
      length = cards.length;
      media = cards.map(card => card.dataset.modelId ? { model: card.dataset.modelId } : ({
        green: card.querySelector('.card-green'),
        color: card.querySelector('.card-color'),
      }));
      previous = -1;
      lastPosition = undefined;
      previousPosition = undefined;
      loopOffset = 0;
      if (painter) {
        try { painter.upload(media); } catch { painter = null; }
      }
    }
    if (Math.abs(position - Math.round(position)) < .002) position = Math.round(position);
    if (lastPosition === position && lastLiveModel === liveModel) return;
    lastPosition = position;
    lastLiveModel = liveModel;
    const base = Math.floor(position);
    const phase = position - base;
    if (previousPosition !== undefined && Math.abs(position - previousPosition) > length - .3) {
      loopOffset += Math.round(previousPosition - position);
    }
    previousPosition = position;
    const turn = mod(base + loopOffset, approvedTurns.length);
    const handoff = turn ? 1 - focusHandoff : focusHandoff;
    const next = phase >= handoff;
    const activeIndex = mod(base + Number(next), length);
    const { a, b, mix } = phaseGeometry(approvedTurns[turn], phase);
    const visibleCards = [];
    centeredCard = undefined;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, viewportWidth, viewportHeight);
    ctx.setTransform(scale * ratio, 0, 0, scale * ratio, left * ratio, top * ratio);

    for (let i = 0; i < a.length; i++) {
      const slot = firstSlot + i;
      const rawIndex = base + slot - FRONT_SLOT;
      if (length < 5 && (rawIndex < 0 || rawIndex >= length)) continue;
      const columns = smoothOutline(a[i].map((value, j) => lerp(value, b[i][j], mix)));
      const xMin = columns[0];
      const xMax = columns.at(-3);
      if (left + xMax * scale < 0 || left + xMin * scale > viewportWidth) continue;
      const index = mod(rawIndex, length);
      const artwork = media[index];
      const { green, color, model } = artwork;
      const center = (xMin + xMax) / 2;
      const perspective = .46 * Math.tanh((center - FRAME_WIDTH / 2) / 176);
      const colorMix = index === activeIndex && slot === FRONT_SLOT + Number(next)
        ? smooth(next ? (phase - handoff) / (1 - handoff) : 1 - phase / handoff)
        : 0;
      const card = { columns, index, colorMix };
      if (phase === 0 && slot === FRONT_SLOT) centeredCard = card;
      if (model && !artwork.requested) {
        artwork.requested = true;
        Promise.resolve(loadModelPreview(index)).then(preview => {
          if (!preview || media[index] !== artwork) return;
          Object.assign(artwork, preview);
          lastPosition = undefined;
          painter?.updatePreview(index, preview);
        }).catch(() => {});
      }
      if (model && (!green || (card === centeredCard && model === liveModel))) continue;
      if (!painter && green) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(columns[0], columns[1]);
        for (let j = 3; j < columns.length; j += 3) ctx.lineTo(columns[j], columns[j + 1]);
        for (let j = columns.length - 3; j >= 0; j -= 3) ctx.lineTo(columns[j], columns[j + 2]);
        ctx.closePath();
        ctx.clip();
        fillColumns(ctx, green, columns, 1, perspective, scale * ratio);
        if (colorMix > 0) fillColumns(ctx, color, columns, colorMix, perspective, scale * ratio);
        ctx.restore();
      }
      visibleCards.push(card);
    }
    if (painter) {
      painter.draw(visibleCards, { left, top, scale, width: viewportWidth, height: viewportHeight });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(projection, 0, 0, canvas.width, canvas.height);
    }
    canvas.dataset.renderer = painter ? 'webgl' : 'canvas2d';
    updateCaption(activeIndex, metadata);
  }

  function hitCenter(clientX, clientY) {
    if (!centeredCard) return null;
    const { columns, index } = centeredCard;
    const rect = stage.getBoundingClientRect();
    const x = (clientX - rect.left - left) / scale;
    const y = (clientY - rect.top - top) / scale;
    if (x < columns[0] || x > columns.at(-3)) return null;
    for (let j = 0; j + 3 < columns.length; j += 3) {
      const end = columns[j + 3];
      if (x > end || end <= columns[j]) continue;
      const t = (x - columns[j]) / (end - columns[j]);
      const upper = lerp(columns[j + 1], columns[j + 4], t);
      const lower = lerp(columns[j + 2], columns[j + 5], t);
      return y >= upper && y <= lower ? index : null;
    }
    return null;
  }

  function pose(index) {
    if (centeredCard?.index !== index) return null;
    const rect = stage.getBoundingClientRect();
    return {
      ...media[index],
      columns: centeredCard.columns.map((value, i) => value * scale + (i % 3 === 0 ? rect.left + left : rect.top + top)),
    };
  }

  function unfold(dialog, artwork, card) {
    const { left } = canvas.getBoundingClientRect();
    const start = card.columns[0] - left;
    const end = card.columns.at(-3) - left;
    return unfoldArchiveArtwork(dialog, artwork, card, opening => {
      canvas.style.maskImage = opening
        ? `linear-gradient(to right, #000 ${start}px, transparent ${start}px ${end}px, #000 ${end}px)`
        : '';
    });
  }

  return { draw, hitCenter, pose, unfold };
}
