export function loopRecommendations(preview, root, openRecommendations, {blocked = () => false, showReducedPreview = false} = {}) {
  const mark = root.querySelector('.mark');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let shellVisible = new URLSearchParams(location.search).get('embed') !== 'overview';
  let hoveringTiles = false;
  let elapsed = 0;
  let lastFrame;
  let frame;
  let step = 0;
  let running = false;
  let manual = false;
  let resumeTimer;

  function setDemoTilePop(tileIndex) {
    const tiles = root.querySelectorAll('.photo-tile');
    let anyActive = false;
    tiles.forEach((t, i) => {
      const on = i === tileIndex;
      t.classList.toggle('is-demo-hover', on);
      if (on) anyActive = true;
    });
    preview.classList.toggle('is-expanded', anyActive);
  }

  function clearDemoTilePop() {
    root.querySelectorAll('.photo-tile.is-demo-hover').forEach(t => t.classList.remove('is-demo-hover'));
    if (!root.querySelector('.photo-tile:hover, .photo-tile:focus-visible')) {
      preview.classList.remove('is-expanded');
    }
  }

  const listingCount = Math.max(root.querySelectorAll('.thumb').length, 3);
  const slotMs = 3400;
  const returnAt = 1500 + listingCount * slotMs;

  const beats = [
    [0, () => { clearDemoTilePop(); openRecommendations(); }],
    ...Array.from({length: listingCount}, (_, index) => {
      const start = 1500 + index * slotMs;
      return [
        [start, () => { clearDemoTilePop(); openRecommendations(index); }],
        [start + 950, () => setDemoTilePop(1)],
        [start + 2150, () => setDemoTilePop(2)],
        [start + 3050, () => clearDemoTilePop()],
      ];
    }).flat(),
    [returnAt, () => {
      clearDemoTilePop();
      const picked = root.querySelector('.thumb[data-picked]');
      if (picked && mark) {
        mark.style.setProperty('--return-offset', `${picked.offsetTop - mark.offsetTop}px`);
        mark.classList.add('demo-return');
      }
    }],
    [returnAt + 390, () => {
      mark?.classList.remove('demo-return');
      if (mark?.getAttribute('aria-expanded') === 'true') mark.click();
      mark?.classList.add('demo-complete');
    }],
    [returnAt + 1190, () => {
      if (mark) mark.hidden = true;
    }],
    [returnAt + 1750, () => {
      elapsed = 0;
      step = 0;
      if (mark) {
        mark.hidden = false;
        mark.classList.remove('demo-complete');
      }
    }],
  ];

  function canTick() {
    return running && visible && shellVisible && !document.hidden && !hoveringTiles && !blocked();
  }

  function tick(now) {
    frame = undefined;
    if (!canTick()) return;
    if (lastFrame !== undefined) elapsed += Math.min(now - lastFrame, 100);
    lastFrame = now;
    while (step < beats.length && elapsed >= beats[step][0]) {
      try {
        beats[step++][1]();
      } catch {
        // Never allow a single beat error to stall the animation loop
      }
    }
    if (canTick()) frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = undefined;
    lastFrame = undefined;
    if (canTick()) frame = requestAnimationFrame(tick);
  }

  function start() {
    if (reduced.matches) {
      if (showReducedPreview) openRecommendations(0);
      return;
    }
    clearDemoTilePop();
    if (mark?.getAttribute('aria-expanded') === 'true') mark.click();
    elapsed = 0;
    step = 0;
    running = true;
    if (mark) {
      mark.hidden = false;
      mark.classList.remove('demo-complete', 'demo-return');
    }
    sync();
  }

  function takeControl(event) {
    if (!event.isTrusted) return;
    if (!event.target?.closest?.('button, a, .product img')) return;
    clearDemoTilePop();
    running = false;
    manual = true;
    mark?.classList.remove('demo-complete', 'demo-return');
    sync();
    clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => {
      manual = false;
      if (visible && shellVisible && !blocked()) start();
    }, 15000);
  }

  // Pause auto-demo immediately while user hovers any sub-image tile so they can inspect freely
  root.addEventListener('pointerover', (e) => {
    if (e.target?.closest?.('.photo-tile')) {
      clearDemoTilePop();
      hoveringTiles = true;
      sync();
    }
  });
  root.addEventListener('pointerout', (e) => {
    if (e.target?.closest?.('.photo-tile') && !e.relatedTarget?.closest?.('.photo-tile')) {
      hoveringTiles = false;
      sync();
    }
  });

  root.addEventListener('pointerdown', takeControl);
  document.addEventListener('visibilitychange', sync);
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || e.data?.type !== 'ck-shell-state') return;
    shellVisible = Boolean(e.data.visible);
    sync();
  });

  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      running = false;
      clearDemoTilePop();
      if (mark) {
        mark.hidden = false;
        mark.classList.remove('demo-complete', 'demo-return');
      }
      if (showReducedPreview && visible && !blocked() && !manual) openRecommendations(0);
      sync();
    } else if (visible && !manual) start();
  });

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (!visible) {
      manual = false;
      clearTimeout(resumeTimer);
    }
    if (visible && !running && !manual) start();
    else sync();
  }, {threshold: .05});
  observer.observe(preview);
  return sync;
}
