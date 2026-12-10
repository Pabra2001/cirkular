import { ARCHIVE_TILE_ASPECT } from './archive-desktop-painter.js?rev=smooth-outline';

const DURATION = 320;
const lerp = (a, b, t) => a + (b - a) * t;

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

export function unfoldArchiveArtwork(dialog, artwork, pose, setOpening, onFold) {
  const image = [pose.color, pose.green].find(media => media?.naturalWidth && media.src === artwork.src);
  if (!image) {
    delete dialog.dataset.archiveUnfold;
    return null;
  }

  const stage = artwork.closest('.art-stage');
  dialog.style.setProperty('--archive-unfold-duration', `${DURATION}ms`);
  stage.classList.add('archive-unfold-layer');

  const { columns } = pose;
  const x0 = columns[0];
  const width = columns.at(-3) - x0;
  const centerX = x0 + width / 2;
  const y0 = Math.min(...columns.filter((_, i) => i % 3 === 1));
  const height = Math.max(...columns.filter((_, i) => i % 3 === 2)) - y0;
  const aspect = image.naturalWidth / image.naturalHeight;
  const contour = [];
  for (let i = 0; i < columns.length; i += 3) {
    contour.push({
      x: (columns[i] - x0) / width - .5,
      top: (columns[i + 1] - y0) / height,
      bottom: (columns[i + 2] - y0) / height,
    });
  }
  let target;
  let stageBounds;
  let animations = [];
  let cancelled = false;
  let run = 0;
  const origin = artwork.style.transformOrigin;

  function poseAt(progress) {
    const top = lerp(y0, target.top, progress);
    const w = lerp(width, target.width, progress);
    const h = lerp(height, target.height, progress);
    const center = lerp(centerX, target.left + target.width / 2, progress);
    const upper = [];
    const lower = [];
    for (const point of contour) {
      const x = `${(center + w * point.x - stageBounds.left).toFixed(2)}px`;
      upper.push(`${x} ${(top + h * lerp(point.top, 0, progress) - stageBounds.top).toFixed(2)}px`);
      lower.push(`${x} ${(top + h * lerp(point.bottom, 1, progress) - stageBounds.top).toFixed(2)}px`);
    }
    // Uncover the same image as the outline opens, keeping its crop and size in sync.
    const cropAspect = (w / h) * lerp(ARCHIVE_TILE_ASPECT * height / width,
      aspect * target.height / target.width, progress);
    const imageWidth = w / Math.min(1, cropAspect / aspect);
    const imageHeight = h / Math.min(1, aspect / cropAspect);
    const left = center - imageWidth / 2;
    const imageTop = top + (h - imageHeight) / 2;
    return {
      clipPath: `polygon(${upper.concat(lower.reverse()).join(', ')})`,
      transform: `translate(${left - target.left}px, ${imageTop - target.top}px) scale(${imageWidth / target.width}, ${imageHeight / target.height})`,
    };
  }

  function cancel() {
    if (cancelled) return;
    cancelled = true;
    animations.forEach(animation => animation.cancel());
    window.removeEventListener('resize', complete);
    stage.classList.remove('archive-unfold-layer');
    artwork.style.transformOrigin = origin;
    dialog.style.removeProperty('--archive-unfold-duration');
    delete dialog.dataset.archiveUnfold;
    setOpening(false);
  }

  function complete() {
    if (cancelled) return;
    cancel();
    onFold?.();
  }

  function watch() {
    const active = ++run;
    Promise.all(animations.map(animation => animation.finished)).then(
      () => { if (run === active) complete(); },
      () => { if (run === active) complete(); },
    );
  }

  function reverse(done) {
    if (cancelled) return false;
    onFold = done;
    if (!animations.length) {
      complete();
      return true;
    }
    const time = Number(animations[0].currentTime ?? 0);
    for (const animation of animations) animation.reverse();
    dialog.dataset.archiveUnfold = 'closing';
    for (const animation of dialog.getAnimations({subtree: true})) {
      if (animation.animationName?.startsWith('archive-unfold-')) animation.currentTime = DURATION - time;
    }
    watch();
    return true;
  }

  window.addEventListener('resize', complete, { once: true });
  Promise.resolve(artwork.complete && artwork.naturalWidth ? undefined : artwork.decode())
    .then(() => {
      if (cancelled || !dialog.open) return complete();
      target = viewerBounds(artwork, image);
      if (!target.width || !target.height) return complete();

      stageBounds = stage.getBoundingClientRect();
      const bounds = artwork.getBoundingClientRect();
      artwork.style.transformOrigin = `${target.left - bounds.left}px ${target.top - bounds.top}px`;
      const poses = Array.from({ length: 11 }, (_, i) => poseAt(i / 10));
      const timing = {
        duration: DURATION, easing: 'cubic-bezier(.3, .1, .25, 1)',
        fill: 'both', direction: onFold ? 'reverse' : 'normal',
      };
      animations = [
        stage.animate(poses.map(({ clipPath }) => ({ clipPath })), timing),
        artwork.animate(poses.map(({ transform }) => ({ transform })), timing),
      ];
      setOpening(true);
      dialog.dataset.archiveUnfold = onFold ? 'closing' : 'active';
      watch();
    }).catch(complete);
  return { cancel, reverse };
}
