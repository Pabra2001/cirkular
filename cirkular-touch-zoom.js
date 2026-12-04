/* ==========================================================================
   CIRKULAR — Universal Touch Pinch-to-Zoom, Pan & Double-Tap Controller
   Works seamlessly on <img>, <video>, and <canvas> inside any visual viewer
   (Archive dialog, Wire museum plate lightbox, Marketplace photo dialog,
   and Plugin gallery lightbox) across iPhone, iPad, and Android touch devices.
   ========================================================================== */
(() => {
  if (window.CirkularTouchZoom) return;

  const DEFAULT_IGNORE = [
    'button',
    'a',
    'input',
    'select',
    'textarea',
    'nav',
    '[role="button"]',
    '.art-controls',
    '.art-caption',
    '.art-close',
    '.result-thumbs',
    '.photo-expand',
    '.lb-top',
    '.lb-bottom',
    '.lb-nav',
    '.plate-lightbox-close',
    '.plate-lightbox-caption'
  ].join(',');

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function touchDist(t0, t1) {
    return Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
  }

  function touchMid(t0, t1) {
    return {
      x: (t0.clientX + t1.clientX) * 0.5,
      y: (t0.clientY + t1.clientY) * 0.5
    };
  }

  function attach(container, getTarget, options = {}) {
    if (!container || typeof getTarget !== 'function') {
      return { reset() {}, isZoomed: () => false, getScale: () => 1, recentlyInteracted: () => false, destroy() {} };
    }

    const minScale = options.minScale ?? 1;
    const maxScale = options.maxScale ?? 5;
    const doubleTapScale = options.doubleTapScale ?? 2.6;
    const pixelated = Boolean(options.pixelated);
    const ignoreSelector = options.ignoreSelector || DEFAULT_IGNORE;
    const onZoomChange = typeof options.onZoomChange === 'function' ? options.onZoomChange : null;

    let scale = 1;
    let tx = 0;
    let ty = 0;
    let activeTarget = null;

    let mode = 'idle'; // 'idle' | 'pinch' | 'pan' | 'tap-watch'
    let startScale = 1;
    let startTx = 0;
    let startTy = 0;
    let startDist = 0;
    let startMid = { x: 0, y: 0 };
    let baseCenter = { x: 0, y: 0 };
    let baseSize = { w: 0, h: 0 };
    let panOrigin = { x: 0, y: 0 };
    let tapStart = null;
    let lastTap = null;
    let lastGestureAt = 0;
    let lastZoomedState = false;
    let snapTimer = 0;

    function resolveTarget() {
      const el = getTarget();
      if (!el) return null;
      if (activeTarget && activeTarget !== el) {
        clearStyles(activeTarget);
        scale = 1;
        tx = 0;
        ty = 0;
        syncZoomAttribute(false);
      }
      activeTarget = el;
      el.style.touchAction = 'none';
      if (el.parentElement && el.parentElement !== container && el.parentElement !== document.body) {
        el.parentElement.style.touchAction = 'none';
      }
      return el;
    }

    function clearStyles(el) {
      if (!el) return;
      el.style.transform = '';
      el.style.transformOrigin = '';
      el.style.transition = '';
      el.style.willChange = '';
      if (pixelated && el.dataset.ckPrevRendering !== undefined) {
        el.style.imageRendering = el.dataset.ckPrevRendering;
        delete el.dataset.ckPrevRendering;
      }
    }

    function syncZoomAttribute(zoomed) {
      if (zoomed) {
        container.setAttribute('data-touch-zoomed', 'true');
      } else {
        container.removeAttribute('data-touch-zoomed');
      }
      if (zoomed !== lastZoomedState) {
        lastZoomedState = zoomed;
        onZoomChange?.(zoomed, scale);
      }
    }

    function measureBase(el) {
      const rect = el.getBoundingClientRect();
      const s = scale || 1;
      baseSize = {
        w: rect.width / s,
        h: rect.height / s
      };
      baseCenter = {
        x: rect.left + rect.width * 0.5 - tx,
        y: rect.top + rect.height * 0.5 - ty
      };
    }

    function clampTranslation(nextTx, nextTy, nextScale) {
      if (nextScale <= 1.001) return { x: 0, y: 0 };
      const cRect = container.getBoundingClientRect();
      const vw = cRect.width || window.innerWidth;
      const vh = cRect.height || window.innerHeight;
      const scaledW = baseSize.w * nextScale;
      const scaledH = baseSize.h * nextScale;
      const maxX = Math.max(
        (scaledW - vw) * 0.5,
        Math.min((scaledW - baseSize.w) * 0.5, vw * 0.24)
      );
      const maxY = Math.max(
        (scaledH - vh) * 0.5,
        Math.min((scaledH - baseSize.h) * 0.5, vh * 0.24)
      );
      return {
        x: clamp(nextTx, -Math.max(0, maxX), Math.max(0, maxX)),
        y: clamp(nextTy, -Math.max(0, maxY), Math.max(0, maxY))
      };
    }

    function applyTransform(animate = false) {
      const el = resolveTarget();
      if (!el) return;
      clearTimeout(snapTimer);

      const zoomed = scale > 1.02;
      if (pixelated) {
        if (zoomed) {
          if (el.dataset.ckPrevRendering === undefined) {
            el.dataset.ckPrevRendering = el.style.imageRendering || '';
          }
          el.style.imageRendering = 'pixelated';
        } else if (el.dataset.ckPrevRendering !== undefined) {
          el.style.imageRendering = el.dataset.ckPrevRendering;
          delete el.dataset.ckPrevRendering;
        }
      }

      el.style.transformOrigin = '50% 50%';
      el.style.transition = animate ? 'transform 220ms cubic-bezier(.22, 1, .36, 1)' : 'none';
      el.style.willChange = (zoomed || animate) ? 'transform' : '';
      el.style.transform = (scale === 1 && tx === 0 && ty === 0)
        ? ''
        : `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;

      syncZoomAttribute(zoomed);

      if (animate) {
        snapTimer = setTimeout(() => {
          if (!activeTarget) return;
          activeTarget.style.transition = '';
          if (scale <= 1.001) {
            activeTarget.style.transform = '';
            activeTarget.style.willChange = '';
          }
        }, 240);
      }
    }

    function reset(animate = false) {
      mode = 'idle';
      tapStart = null;
      scale = 1;
      tx = 0;
      ty = 0;
      const el = activeTarget || getTarget();
      if (!el) {
        syncZoomAttribute(false);
        return;
      }
      if (!animate) {
        clearTimeout(snapTimer);
        clearStyles(el);
        syncZoomAttribute(false);
      } else {
        applyTransform(true);
      }
    }

    function zoomAroundPoint(targetScale, px, py, animate = true) {
      const el = resolveTarget();
      if (!el) return;
      measureBase(el);
      const clampedScale = clamp(targetScale, minScale, maxScale);
      if (clampedScale <= 1.02) {
        scale = 1;
        tx = 0;
        ty = 0;
        applyTransform(animate);
        return;
      }
      const relX = (px - baseCenter.x - tx) / (scale || 1);
      const relY = (py - baseCenter.y - ty) / (scale || 1);
      const rawTx = px - baseCenter.x - relX * clampedScale;
      const rawTy = py - baseCenter.y - relY * clampedScale;
      const clamped = clampTranslation(rawTx, rawTy, clampedScale);
      scale = clampedScale;
      tx = clamped.x;
      ty = clamped.y;
      lastGestureAt = performance.now();
      applyTransform(animate);
    }

    function isIgnoredTarget(node) {
      return Boolean(node && typeof node.closest === 'function' && ignoreSelector && node.closest(ignoreSelector));
    }

    function onTouchStart(e) {
      const el = resolveTarget();
      if (!el) return;
      if (isIgnoredTarget(e.target)) return;

      if (e.touches.length === 2) {
        e.preventDefault();
        e.stopPropagation();
        measureBase(el);
        mode = 'pinch';
        tapStart = null;
        startScale = scale;
        startTx = tx;
        startTy = ty;
        startDist = Math.max(10, touchDist(e.touches[0], e.touches[1]));
        startMid = touchMid(e.touches[0], e.touches[1]);
        lastGestureAt = performance.now();
        return;
      }

      if (e.touches.length === 1) {
        const t = e.touches[0];
        if (scale > 1.02) {
          e.preventDefault();
          e.stopPropagation();
          measureBase(el);
          mode = 'pan';
          startTx = tx;
          startTy = ty;
          panOrigin = { x: t.clientX, y: t.clientY };
          tapStart = { x: t.clientX, y: t.clientY, time: performance.now(), moved: false };
          return;
        }
        // Not zoomed yet: watch for double-tap on the visual itself, without blocking 1-finger swipe
        if (e.target === el || el.contains(e.target)) {
          mode = 'tap-watch';
          tapStart = { x: t.clientX, y: t.clientY, time: performance.now(), moved: false };
        } else {
          mode = 'idle';
          tapStart = null;
        }
      }
    }

    function onTouchMove(e) {
      const el = resolveTarget();
      if (!el) return;

      if (mode === 'pinch' && e.touches.length >= 2) {
        e.preventDefault();
        e.stopPropagation();
        const dist = Math.max(10, touchDist(e.touches[0], e.touches[1]));
        const mid = touchMid(e.touches[0], e.touches[1]);
        const nextScale = clamp(startScale * (dist / startDist), 0.9, maxScale);
        const relX = (startMid.x - baseCenter.x - startTx) / (startScale || 1);
        const relY = (startMid.y - baseCenter.y - startTy) / (startScale || 1);
        const rawTx = mid.x - baseCenter.x - relX * nextScale;
        const rawTy = mid.y - baseCenter.y - relY * nextScale;
        scale = nextScale;
        if (nextScale > 1.0) {
          const c = clampTranslation(rawTx, rawTy, nextScale);
          tx = c.x;
          ty = c.y;
        } else {
          tx = rawTx * 0.25;
          ty = rawTy * 0.25;
        }
        lastGestureAt = performance.now();
        applyTransform(false);
        return;
      }

      if (mode === 'pan' && e.touches.length === 1) {
        e.preventDefault();
        e.stopPropagation();
        const t = e.touches[0];
        const dx = t.clientX - panOrigin.x;
        const dy = t.clientY - panOrigin.y;
        if (tapStart && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
          tapStart.moved = true;
        }
        const c = clampTranslation(startTx + dx, startTy + dy, scale);
        tx = c.x;
        ty = c.y;
        lastGestureAt = performance.now();
        applyTransform(false);
        return;
      }

      if (mode === 'tap-watch' && tapStart && e.touches.length === 1) {
        const t = e.touches[0];
        if (Math.abs(t.clientX - tapStart.x) > 10 || Math.abs(t.clientY - tapStart.y) > 10) {
          tapStart.moved = true;
        }
      }
    }

    function onTouchEnd(e) {
      const el = resolveTarget();
      if (!el) return;

      // Transition seamlessly from 2-finger pinch to 1-finger pan without jumping
      if (mode === 'pinch' && e.touches.length === 1) {
        if (scale > 1.02) {
          mode = 'pan';
          startTx = tx;
          startTy = ty;
          panOrigin = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          tapStart = null;
        } else {
          mode = 'idle';
        }
        lastGestureAt = performance.now();
        return;
      }

      if (e.touches.length === 0) {
        const wasPinch = mode === 'pinch';
        const wasPan = mode === 'pan';
        const candidateTap = tapStart && !tapStart.moved ? tapStart : null;
        mode = 'idle';
        tapStart = null;

        if (wasPinch) {
          lastGestureAt = performance.now();
          if (scale < 1.06) {
            scale = 1;
            tx = 0;
            ty = 0;
            applyTransform(true);
          } else {
            const c = clampTranslation(tx, ty, scale);
            tx = c.x;
            ty = c.y;
            applyTransform(true);
          }
          return;
        }

        if (candidateTap) {
          const now = performance.now();
          if (
            lastTap &&
            (now - lastTap.time) <= 300 &&
            Math.hypot(candidateTap.x - lastTap.x, candidateTap.y - lastTap.y) <= 32
          ) {
            lastTap = null;
            if (e.cancelable) e.preventDefault();
            e.stopPropagation();
            if (scale > 1.12) {
              reset(true);
            } else {
              zoomAroundPoint(doubleTapScale, candidateTap.x, candidateTap.y, true);
            }
            lastGestureAt = now;
            return;
          }
          lastTap = { x: candidateTap.x, y: candidateTap.y, time: now };
        }

        if (wasPan) {
          lastGestureAt = performance.now();
          const c = clampTranslation(tx, ty, scale);
          if (c.x !== tx || c.y !== ty) {
            tx = c.x;
            ty = c.y;
            applyTransform(true);
          }
        }
      }
    }

    function onGesture(e) {
      e.preventDefault();
    }

    container.style.touchAction = 'none';
    container.addEventListener('touchstart', onTouchStart, { passive: false, capture: true });
    container.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
    container.addEventListener('touchend', onTouchEnd, { passive: false, capture: true });
    container.addEventListener('touchcancel', onTouchEnd, { passive: true, capture: true });
    container.addEventListener('gesturestart', onGesture, { passive: false });
    container.addEventListener('gesturechange', onGesture, { passive: false });
    container.addEventListener('gestureend', onGesture, { passive: false });

    return {
      reset,
      zoomAroundPoint,
      isZoomed: () => scale > 1.02 || mode === 'pinch',
      getScale: () => scale,
      recentlyInteracted: (ms = 360) => (performance.now() - lastGestureAt) < ms,
      destroy() {
        clearTimeout(snapTimer);
        reset(false);
        container.removeEventListener('touchstart', onTouchStart, { capture: true });
        container.removeEventListener('touchmove', onTouchMove, { capture: true });
        container.removeEventListener('touchend', onTouchEnd, { capture: true });
        container.removeEventListener('touchcancel', onTouchEnd, { capture: true });
        container.removeEventListener('gesturestart', onGesture);
        container.removeEventListener('gesturechange', onGesture);
        container.removeEventListener('gestureend', onGesture);
      }
    };
  }

  window.CirkularTouchZoom = { attach };
})();
