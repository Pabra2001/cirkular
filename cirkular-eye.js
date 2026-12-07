// CIRKULAR — Study #04: Topographic Dot Contours
// Exact Study #04 dotted topographic contours at rest.
// On hover: the exact same 16 dotted curves stay in place and simply smooth out
// their wavy path into calm, focused concentric eye rings — zero dramatic motion.
(() => {
  const NODES_META = [
    { id: "manifesto",   x: -1.00, y: -0.42 },
    { id: "archive",     x:  0.42, y: -1.00 },
    { id: "marketplace", x:  1.00, y:  0.42 },
    { id: "plugin",      x: -0.42, y:  1.00 },
    { id: "tv",          x:  1.00, y: -1.00 },
    { id: "radio",       x: -1.00, y:  1.00 },
    { id: "app",         x: -1.00, y: -1.00 },
    { id: "wire",        x:  1.00, y:  1.00 },
    { id: "now",         x:  0.00, y: -1.00 },
  ].map((n) => {
    const len = Math.hypot(n.x, n.y) || 1;
    return { ...n, ux: n.x / len, uy: n.y / len };
  });
  const NODE_BY_ID = Object.fromEntries(NODES_META.map((n) => [n.id, n]));

  function createCirkularEye(canvas) {
    const ctx = canvas.getContext("2d", { alpha: false });
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const rawRgb = getComputedStyle(document.documentElement)
      .getPropertyValue("--cirkular-green-rgb")
      .trim() || "172 255 7";
    const [gr, gg, gb] = rawRgb.split(/\s+/).map((v) => parseInt(v, 10) || 0);

    const ALPHA_STEPS = 48;
    const palette = Array.from({ length: ALPHA_STEPS + 1 }, (_, i) =>
      `rgba(${gr},${gg},${gb},${(i / ALPHA_STEPS).toFixed(3)})`
    );

    let w = 0;
    let h = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;
    let running = false;
    let destroyed = false;
    let lastTime = 0;

    // Smooth cursor tracking in normalized [0..1] oval coordinates
    let mx = 0.44;
    let my = 0.45;
    let tx = 0.44;
    let ty = 0.45;

    // Subtle hover focus: 0 = organic wavy Study #04 contours, 1 = smoothed, focused eye rings
    // centerFocus: 0 = outer oval hover, 1 = right in the center (more intense & closing in)
    let isHovered = false;
    let focus = 0;
    let centerFocus = 0;
    let pointerNx = 0.5;
    let pointerNy = 0.5;
    let focusNodeId = null;
    let overviewMode = false;

    const impulses = [];
    let lastImpulseAt = 0;

    function addImpulse(nx, ny, strength = 1) {
      impulses.push({ x: nx, y: ny, radius: 0, amp: 12 * strength, speed: 0.017 });
      if (impulses.length > 8) impulses.shift();
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      w = rect.width;
      h = rect.height;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function onPointerMove(e) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = (e.clientX - rect.left) / rect.width;
      const ny = (e.clientY - rect.top) / rect.height;
      pointerNx = nx;
      pointerNy = ny;
      tx = Math.max(0.18, Math.min(0.82, nx));
      ty = Math.max(0.18, Math.min(0.82, ny));

      if (!overviewMode && nx >= 0 && nx <= 1 && ny >= 0 && ny <= 1) {
        const now = performance.now();
        if (now - lastImpulseAt > 200) {
          lastImpulseAt = now;
          addImpulse(nx, ny, 0.55);
        }
      }
    }

    function onPointerEnter(e) {
      isHovered = true;
      onPointerMove(e);
    }

    function onPointerLeave() {
      isHovered = false;
      tx = 0.5;
      ty = 0.46;
    }

    function onPointerDown(e) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      addImpulse((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height, 1.0);
    }

    function setFocusNode(nodeId) {
      focusNodeId = nodeId && NODE_BY_ID[nodeId] ? nodeId : null;
    }

    function setOverviewMode(active) {
      overviewMode = Boolean(active);
      if (overviewMode) isHovered = false;
    }

    function triggerPulse(strength = 1.0) {
      addImpulse(mx, my, strength);
    }

    function render(now, isStatic = false) {
      if (!w || !h) resize();
      if (!w || !h) return;

      const dt = lastTime ? Math.min(0.04, Math.max(0.008, (now - lastTime) / 1000)) : 1 / 60;
      lastTime = now;
      const t = isStatic || reduce.matches ? 2.2 : now * 0.00046;

      if (!isStatic) {
        let aimX = tx;
        let aimY = ty;
        if (focusNodeId && NODE_BY_ID[focusNodeId]) {
          const fn = NODE_BY_ID[focusNodeId];
          aimX = 0.5 + fn.ux * 0.28;
          aimY = 0.5 + fn.uy * 0.28;
        }
        mx += (aimX - mx) * 0.06;
        my += (aimY - my) * 0.06;

        // Smooth, understated focus transition on hover + center-proximity intensification
        const targetFocus = isHovered && !overviewMode ? 1 : 0;
        focus += (targetFocus - focus) * Math.min(1, dt * 4.2);

        let targetCenter = 0;
        if (isHovered && !overviewMode) {
          // Normalized distance to the oval center / focal core
          const dCenter = Math.hypot((pointerNx - 0.5) * 2, (pointerNy - 0.5) * 2);
          targetCenter = Math.max(0, Math.min(1, 1 - dCenter / 0.62));
          targetCenter = targetCenter * targetCenter * (3 - 2 * targetCenter);
        }
        centerFocus += (targetCenter - centerFocus) * Math.min(1, dt * 4.8);

        for (let k = impulses.length - 1; k >= 0; k--) {
          impulses[k].radius += impulses[k].speed;
          impulses[k].amp *= 0.972;
          if (impulses[k].amp < 0.22) impulses.splice(k, 1);
        }
      } else {
        mx = 0.44;
        my = 0.45;
        focus = 0;
      }

      ctx.fillStyle = "#060705";
      ctx.fillRect(0, 0, w, h);

      const rx = w * 0.5;
      const ry = h * 0.5;
      const fx = w * (0.34 + mx * 0.32);
      const fy = h * (0.34 + my * 0.32);
      const gazeAngle = Math.atan2(fy - ry, fx - rx);
      const scale = Math.min(w, h) / 435;
      const hasImpulses = impulses.length > 0;
      const invW = 1 / w;
      const invH = 1 / h;

      // Smooth ease of hover focus + right-in-center closing-in tension
      const f = focus * focus * (3 - 2 * focus);
      const c = centerFocus * centerFocus * (3 - 2 * centerFocus);
      // On hover, the wavy path smooths out cleanly; right in the center, it tightens even crisper
      const wobbleCalm = 1 - f * 0.80 - c * 0.14;

      const RINGS = 16;
      for (let i = 1; i <= RINGS; i++) {
        const p = i / RINGS;
        const depth = Math.pow(1 - p, 1.2);
        const cx = rx + (fx - rx) * (0.25 + depth * 0.75);
        const cy = ry + (fy - ry) * (0.25 + depth * 0.75);

        // Subtle optical focusing on hover + smooth inward closing-in when cursor moves right into the center
        const baseRx = w * (0.065 + p * 0.44);
        const baseRy = h * (0.072 + p * 0.435);
        const irisPull = (1 - p) * f;
        const closeIn = 1 - c * (0.14 + (1 - p) * 0.18);
        const brx = baseRx * (1 - irisPull * 0.14) * closeIn;
        const bry = baseRy * (1 + irisPull * 0.06) * closeIn;

        const segs = Math.round(90 + p * 120);
        const isKey = i === 1 || i === 5 || i === 10;

        for (let s = 0; s < segs; s++) {
          const a = (s / segs) * Math.PI * 2;
          const ca = Math.cos(a);
          const sa = Math.sin(a);

          let wob =
            (Math.sin(a * 3 + t * 1.3 + i * 0.46) * (9 + p * 15) +
             Math.cos(a * 2 - t * 0.85 + i * 0.31) * (6 + p * 10)) *
            scale * Math.max(0.04, wobbleCalm);

          const baseX = cx + ca * brx;
          const baseY = cy + sa * bry;

          if (hasImpulses) {
            const pnx = baseX * invW;
            const pny = baseY * invH;
            for (let k = 0; k < impulses.length; k++) {
              const imp = impulses[k];
              const dist = Math.hypot(pnx - imp.x, pny - imp.y);
              const wave = Math.exp(-Math.pow((dist - imp.radius) * 4.8, 2));
              wob += Math.sin((dist - imp.radius) * 8.5) * imp.amp * wave * scale * (0.45 + 0.55 * Math.max(0.04, wobbleCalm));
            }
          }

          const x = cx + ca * (brx + wob);
          const y = cy + sa * (bry + wob * 0.74);

          const crest = 0.5 + 0.5 * Math.sin(a * 3 + t * 1.3 + i * 0.46);
          const bias = 0.5 + 0.5 * Math.cos(a - gazeAngle);
          // As curves smooth into focus on hover (and intensify right in center), dot density evens out & brightens
          const rawWeight = crest * 0.68 + bias * 0.32;
          const evenAmt = f * 0.42 + c * 0.34;
          const weight = rawWeight * (1 - evenAmt) + (0.72 + c * 0.22) * evenAmt;
          if (weight < 0.20 && c < 0.25 && s % 2 === 1) continue;

          const r = (0.55 + weight * (isKey ? 1.42 : 1.05) * (1 - p * 0.35) + c * (1 - p) * 0.32) * scale;
          const alpha = 0.12 + (1 - p) * (0.48 + f * 0.10 + c * 0.28) + weight * (0.36 + c * 0.18);
          const idx = Math.max(1, Math.min(ALPHA_STEPS, Math.round(Math.min(1, alpha) * ALPHA_STEPS)));

          ctx.fillStyle = palette[idx];
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Single crisp focal dot at the center (intensifies subtly right in the center)
      ctx.fillStyle = palette[ALPHA_STEPS];
      ctx.beginPath();
      ctx.arc(fx, fy, (3.0 + c * 1.1) * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    let desiredRunning = false;

    function tick(now) {
      if (!running || destroyed || document.hidden) {
        running = false;
        return;
      }
      render(now, false);
      if (!reduce.matches) {
        rafId = requestAnimationFrame(tick);
      } else {
        running = false;
      }
    }

    function start() {
      desiredRunning = true;
      if (running || destroyed || document.hidden) return;
      running = true;
      lastTime = performance.now();
      resize();
      if (reduce.matches) {
        render(lastTime, true);
        running = false;
      } else {
        rafId = requestAnimationFrame(tick);
      }
    }

    function stop() {
      desiredRunning = false;
      running = false;
      cancelAnimationFrame(rafId);
      rafId = 0;
    }

    function onVisibilityChange() {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (desiredRunning && !destroyed) {
        start();
      }
    }

    function drawStatic() {
      resize();
      render(performance.now(), true);
    }

    function destroy() {
      destroyed = true;
      desiredRunning = false;
      running = false;
      cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerenter", onPointerEnter);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("pointerdown", onPointerDown);
    }

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("pointerenter", onPointerEnter);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("pointerdown", onPointerDown);

    return {
      start,
      stop,
      drawStatic,
      resize,
      destroy,
      setFocusNode,
      setOverviewMode,
      triggerPulse,
    };
  }

  window.CirkularEye = {
    create: createCirkularEye,
    NODES: NODES_META,
  };
})();
