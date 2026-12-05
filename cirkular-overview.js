// CIRKULAR — Minimal Full-Length Radial Bird's-Eye View (Desktop + Portrait/Mobile Adaptive)
// Clicking the Study #04 oval zooms the live homepage out to the center node and reveals
// all 8 live pages at their true full vertical lengths with node dots welded flush to
// every screen edge. Automatically switches to a full-canvas vertical constellation on
// mobile and narrow portrait viewports so nothing feels zoomed away.
(() => {
  const FRAME_W = 1280;

  const PRESETS = {
    desktop: {
      hubCx: 980,
      hubCy: 575,
      hubMaxW: 390,
      hubMaxH: 244,
      gap: 72,
      padX: 34,
      padY: 30,
      satellites: [
        { id: "app",         label: "app",         tone: "lime", href: "/app/",               embedSrc: "/app/?embed=overview",               x: 110,  y: 54,  w: 340, defaultDocH: 800, fullLength: false, bend: -24 },
        { id: "archive",     label: "archive",     tone: "dark", href: "/world#catalog-intro", embedSrc: "/world?embed=overview#catalog-intro", x: 845,  y: 48,  w: 340, defaultDocH: 800, fullLength: false, bend: 16 },
        { id: "tv",          label: "tv",          tone: "dark", href: "/tv/",                embedSrc: "/tv/?embed=overview",                x: 1510, y: 54,  w: 340, defaultDocH: 800, fullLength: false, bend: 24 },
        { id: "manifesto",   label: "manifesto",   tone: "lime", href: "/world#manifesto",    embedSrc: "/world?embed=overview#manifesto",    x: 72,   y: 332, w: 340, defaultDocH: 800, maxDocH: 3200, fullLength: true, bend: -14 },
        { id: "marketplace", label: "marketplace", tone: "lime", href: "/marketplace/",       embedSrc: "/marketplace/?embed=overview",       x: 1548, y: 348, w: 340, defaultDocH: 800, maxDocH: 2800, fullLength: true, bend: -14 },
        { id: "radio",       label: "radio",       tone: "dark", href: "/radio/",             embedSrc: "/radio/?embed=overview",             x: 110,  y: 890, w: 340, defaultDocH: 800, fullLength: false, bend: 24, belowOf: "manifesto" },
        { id: "plugin",      label: "plugin",      tone: "lime", href: "/cirkular-plugin/",   embedSrc: "/cirkular-plugin/?embed=overview",   x: 775,  y: 880, w: 340, defaultDocH: 800, maxDocH: 2600, fullLength: true, bend: 16 },
        { id: "wire",        label: "wire",        tone: "dark", href: "/wire/",              embedSrc: "/wire/?embed=overview",              x: 1510, y: 635, w: 340, defaultDocH: 800, maxDocH: 3200, fullLength: true, bend: -24, belowOf: "marketplace" },
      ],
    },
    portrait: {
      hubCx: 390,
      hubCy: 615,
      hubMaxW: 214,
      hubMaxH: 316,
      gap: 44,
      padX: 12,
      padY: 18,
      satellites: [
        { id: "app",         label: "app",         tone: "lime", href: "/app/",               embedSrc: "/app/?embed=overview",               x: 18,  y: 26,   w: 252, defaultDocH: 800, fullLength: false, bend: -16 },
        { id: "tv",          label: "tv",          tone: "dark", href: "/tv/",                embedSrc: "/tv/?embed=overview",                x: 510, y: 26,   w: 252, defaultDocH: 800, fullLength: false, bend: 16 },
        { id: "archive",     label: "archive",     tone: "dark", href: "/world#catalog-intro", embedSrc: "/world?embed=overview#catalog-intro", x: 264, y: 224,  w: 252, defaultDocH: 800, fullLength: false, bend: 10 },
        { id: "manifesto",   label: "manifesto",   tone: "lime", href: "/world#manifesto",    embedSrc: "/world?embed=overview#manifesto",    x: 14,  y: 444,  w: 236, defaultDocH: 800, maxDocH: 2600, fullLength: true, bend: -10 },
        { id: "marketplace", label: "marketplace", tone: "lime", href: "/marketplace/",       embedSrc: "/marketplace/?embed=overview",       x: 530, y: 454,  w: 236, defaultDocH: 800, maxDocH: 2200, fullLength: true, bend: -10 },
        { id: "wire",        label: "wire",        tone: "dark", href: "/wire/",              embedSrc: "/wire/?embed=overview",              x: 530, y: 650,  w: 236, defaultDocH: 800, maxDocH: 2600, fullLength: true, bend: -14, belowOf: "marketplace" },
        { id: "radio",       label: "radio",       tone: "dark", href: "/radio/",             embedSrc: "/radio/?embed=overview",             x: 18,  y: 830,  w: 252, defaultDocH: 800, fullLength: false, bend: 16, belowOf: "manifesto" },
        { id: "plugin",      label: "plugin",      tone: "lime", href: "/cirkular-plugin/",   embedSrc: "/cirkular-plugin/?embed=overview",   x: 264, y: 1030, w: 252, defaultDocH: 800, maxDocH: 2200, fullLength: true, bend: 10, belowBoth: ["radio", "wire"] },
      ],
    },
  };

  function isPortraitViewport() {
    return window.innerHeight > window.innerWidth * 1.04;
  }

  // Exact ray intersection with axis-aligned rectangle centered at (rx, ry)
  function rectEdgePoint(rx, ry, rw, rh, dx, dy, pad = 0) {
    const hw = rw * 0.5 + pad;
    const hh = rh * 0.5 + pad;
    const tx = Math.abs(dx) > 1e-4 ? hw / Math.abs(dx) : Infinity;
    const ty = Math.abs(dy) > 1e-4 ? hh / Math.abs(dy) : Infinity;
    const t = Math.min(tx, ty);
    return { x: rx + dx * t, y: ry + dy * t };
  }

  function createCirkularOverview({ homePlane, eyeOval, eyeController }) {
    if (!homePlane || !eyeOval) return null;

    let isOpen = false;
    let isEntering = false;
    let iframesMounted = false;
    let unmountTimer = 0;

    let activePreset = isPortraitViewport() ? PRESETS.portrait : PRESETS.desktop;
    let worldBounds = { minX: 0, minY: 0, maxX: 2000, maxY: 1200 };
    let baseScale = 1;
    let baseCenterX = activePreset.hubCx;
    let baseCenterY = activePreset.hubCy;
    let userZoom = 1;
    let userPanX = 0;
    let userPanY = 0;

    // Pointer drag & 2-finger pinch-zoom state
    let dragging = false;
    let dragMoved = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragOrigPanX = 0;
    let dragOrigPanY = 0;
    const activePointers = new Map();
    let pinchStartDist = 0;
    let pinchStartZoom = 1;

    // Layer 1: Pure obsidian backdrop behind live .ck-home-plane
    const backdrop = document.createElement("div");
    backdrop.className = "ck-ov-backdrop";
    backdrop.setAttribute("aria-hidden", "true");

    // Layer 3: Transparent overview shell above .ck-home-plane
    const overlay = document.createElement("div");
    overlay.className = "ck-overview";
    overlay.id = "ck-overview";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "CIRKULAR overview");
    overlay.setAttribute("aria-hidden", "true");

    overlay.innerHTML = `
      <button type="button" class="ck-ov-esc" id="ck-ov-close" aria-label="Return to CIRKULAR">esc</button>
      <div class="ck-ov-viewport" id="ck-ov-viewport">
        <div class="ck-ov-world" id="ck-ov-world">
          <svg class="ck-ov-svg" id="ck-ov-svg" aria-hidden="true"></svg>
          <button type="button" class="ck-ov-center-hit" id="ck-ov-center-hit" aria-label="Return to CIRKULAR home"></button>
        </div>
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(overlay);

    const viewport = overlay.querySelector("#ck-ov-viewport");
    const world = overlay.querySelector("#ck-ov-world");
    const svg = overlay.querySelector("#ck-ov-svg");
    const closeBtn = overlay.querySelector("#ck-ov-close");
    const centerHit = overlay.querySelector("#ck-ov-center-hit");

    const boardMap = new Map();
    const tetherMap = new Map();
    // Persistent measured natural document heights per page ID across desktop/portrait resizes
    const measuredDocH = new Map();
    const stateById = new Map();

    function getActualHubSize() {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const fit = Math.min(activePreset.hubMaxW / vw, activePreset.hubMaxH / vh);
      return { w: vw * fit, h: vh * fit };
    }

    function syncCenterHitBox() {
      const hub = getActualHubSize();
      centerHit.style.left = `${activePreset.hubCx}px`;
      centerHit.style.top = `${activePreset.hubCy}px`;
      centerHit.style.width = `${hub.w.toFixed(1)}px`;
      centerHit.style.height = `${hub.h.toFixed(1)}px`;
      return hub;
    }

    function rebuildStateForPreset() {
      activePreset = isPortraitViewport() ? PRESETS.portrait : PRESETS.desktop;
      stateById.clear();
      for (const sat of activePreset.satellites) {
        const rawDocH = measuredDocH.get(sat.id) || sat.defaultDocH;
        const docH = sat.fullLength ? Math.min(sat.maxDocH || 3200, Math.max(800, rawDocH)) : 800;
        const scale = sat.w / FRAME_W;
        stateById.set(sat.id, {
          sat,
          x: sat.x,
          y: sat.y,
          w: sat.w,
          h: Math.round(docH * scale),
          docH,
          scale,
        });
      }
    }

    function resolveVerticalClearance() {
      const GAP = activePreset.gap;
      const hub = syncCenterHitBox();

      for (const st of stateById.values()) {
        if (st.sat.belowOf) {
          const above = stateById.get(st.sat.belowOf);
          if (above) {
            st.y = Math.max(st.sat.y, above.y + above.h + GAP);
          }
        }
      }
      for (const st of stateById.values()) {
        if (st.sat.belowBoth) {
          let floorY = activePreset.hubCy + hub.h * 0.5 + GAP;
          for (const depId of st.sat.belowBoth) {
            const dep = stateById.get(depId);
            if (dep) {
              // Ensure vertical clearance if horizontally overlapping
              const xOverlap = st.x < dep.x + dep.w + 18 && st.x + st.w + 18 > dep.x;
              if (xOverlap) {
                floorY = Math.max(floorY, dep.y + dep.h + GAP);
              }
            }
          }
          st.y = Math.max(st.sat.y, floorY);
        }
      }

      let minX = activePreset.hubCx - hub.w * 0.5;
      let maxX = activePreset.hubCx + hub.w * 0.5;
      let minY = activePreset.hubCy - hub.h * 0.5;
      let maxY = activePreset.hubCy + hub.h * 0.5;
      for (const st of stateById.values()) {
        minX = Math.min(minX, st.x);
        maxX = Math.max(maxX, st.x + st.w);
        minY = Math.min(minY, st.y);
        maxY = Math.max(maxY, st.y + st.h);
      }
      const marginX = activePreset === PRESETS.portrait ? 16 : 56;
      const marginY = activePreset === PRESETS.portrait ? 20 : 44;
      worldBounds = {
        minX: minX - marginX,
        minY: minY - marginY,
        maxX: maxX + marginX,
        maxY: maxY + marginY,
      };
      return hub;
    }

    function layoutBoardsAndTethers() {
      rebuildStateForPreset();
      const hub = resolveVerticalClearance();

      const ns = "http://www.w3.org/2000/svg";
      const el = (tag, attrs = {}) => {
        const node = document.createElementNS(ns, tag);
        for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
        return node;
      };

      const totalW = Math.max(820, worldBounds.maxX + 40);
      const totalH = Math.max(1200, worldBounds.maxY + 40);
      svg.setAttribute("width", String(totalW));
      svg.setAttribute("height", String(totalH));
      svg.setAttribute("viewBox", `0 0 ${totalW} ${totalH}`);
      svg.replaceChildren();
      tetherMap.clear();

      activePreset.satellites.forEach((sat, idx) => {
        const st = stateById.get(sat.id);
        const board = boardMap.get(sat.id);
        if (board) {
          board.style.left = `${st.x}px`;
          board.style.top = `${st.y}px`;
          board.style.width = `${st.w}px`;
          board.style.height = `${st.h}px`;
          const bcx = st.x + st.w * 0.5;
          const bcy = st.y + st.h * 0.5;
          board.style.setProperty("--spawn-x", `${((activePreset.hubCx - bcx) * 0.36).toFixed(1)}px`);
          board.style.setProperty("--spawn-y", `${((activePreset.hubCy - bcy) * 0.36).toFixed(1)}px`);
          const iframe = board.querySelector(".ck-ov-board-iframe");
          if (iframe) {
            iframe.style.height = `${st.docH}px`;
            iframe.style.transform = `scale(${st.scale})`;
          }
        }

        const targetX = st.x + st.w * 0.5;
        const targetY = sat.fullLength
          ? st.y + Math.min(st.h * 0.5, 190)
          : st.y + st.h * 0.5;

        const dx = targetX - activePreset.hubCx;
        const dy = targetY - activePreset.hubCy;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;

        // Weld terminal dots directly onto the exact screen edges (pad = 0, zero floating gap!)
        const p0 = rectEdgePoint(activePreset.hubCx, activePreset.hubCy, hub.w, hub.h, ux, uy, 0);
        const p1 = rectEdgePoint(st.x + st.w * 0.5, st.y + st.h * 0.5, st.w, st.h, -ux, -uy, 0);

        const mx = (p0.x + p1.x) * 0.5;
        const my = (p0.y + p1.y) * 0.5;
        const nx = -uy;
        const ny = ux;
        const cpx = mx + nx * sat.bend;
        const cpy = my + ny * sat.bend;

        const d = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} Q ${cpx.toFixed(1)} ${cpy.toFixed(1)} ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
        const g = el("g", { class: "ck-ov-tether-group", "data-node": sat.id });
        g.appendChild(el("path", { class: "ck-ov-tether-base", d }));

        const pulse = el("path", { class: "ck-ov-tether-pulse", d });
        pulse.style.animationDelay = `${(-idx * 0.62).toFixed(2)}s`;
        g.appendChild(pulse);

        const dotR = activePreset === PRESETS.portrait ? 3.2 : 3.6;
        g.appendChild(el("circle", { class: "ck-ov-node-dot", cx: p0.x.toFixed(1), cy: p0.y.toFixed(1), r: dotR }));
        g.appendChild(el("circle", { class: "ck-ov-node-dot", cx: p1.x.toFixed(1), cy: p1.y.toFixed(1), r: dotR }));

        svg.appendChild(g);
        tetherMap.set(sat.id, g);
      });
    }

    function buildBoards() {
      PRESETS.desktop.satellites.forEach((sat, idx) => {
        const board = document.createElement("button");
        board.type = "button";
        board.className = "ck-ov-board";
        board.dataset.node = sat.id;
        board.dataset.tone = sat.tone;
        board.setAttribute("aria-label", `Open ${sat.label}`);
        board.style.setProperty("--stagger", `${35 + idx * 24}ms`);

        board.innerHTML = `
          <span class="ck-ov-board-label" aria-hidden="true">${sat.label}</span>
          <div class="ck-ov-board-stage"></div>
        `;

        board.addEventListener("pointerenter", () => setHoveredNode(sat.id));
        board.addEventListener("pointerleave", () => setHoveredNode(null));
        board.addEventListener("focus", () => setHoveredNode(sat.id));
        board.addEventListener("blur", () => setHoveredNode(null));
        board.addEventListener("click", (e) => {
          e.stopPropagation();
          if (dragMoved) return;
          const st = stateById.get(sat.id);
          if (st) enterBoard(st.sat, board);
        });

        world.appendChild(board);
        boardMap.set(sat.id, board);
      });

      layoutBoardsAndTethers();
    }

    function setHoveredNode(nodeId) {
      if (isEntering) return;
      world.classList.toggle("has-hover", Boolean(nodeId));
      for (const [id, b] of boardMap) {
        b.classList.toggle("is-hovered", Boolean(nodeId && nodeId === id));
      }
      for (const [id, g] of tetherMap) {
        g.classList.toggle("is-active", Boolean(nodeId && nodeId === id));
      }
      eyeController?.setFocusNode(nodeId || null);
    }

    function syncBoardFullHeight(satId, iframe) {
      const st = stateById.get(satId);
      if (!st || !st.sat.fullLength || isEntering) return;
      try {
        const doc = iframe.contentDocument;
        if (!doc || !doc.body) return;
        const prevH = iframe.style.height;
        iframe.style.height = "800px";
        const rawH = Math.max(
          doc.documentElement?.scrollHeight || 0,
          doc.body.scrollHeight || 0,
          800
        );
        measuredDocH.set(satId, rawH);
        const clampedH = Math.max(800, Math.min(st.sat.maxDocH || 3200, rawH));
        iframe.style.height = `${clampedH}px`;
        if (Math.abs(clampedH - st.docH) < 24) {
          iframe.style.height = prevH;
          return;
        }
        layoutBoardsAndTethers();
        computeBaseLayout();
        if (isOpen) applyCamera();
      } catch {}
    }

    function setOverviewFramesVisible(visible) {
      for (const board of boardMap.values()) {
        const iframe = board.querySelector(".ck-ov-board-iframe");
        if (!iframe?.contentWindow) continue;
        try {
          iframe.contentWindow.postMessage({ type: "ck-shell-state", visible: Boolean(visible) }, location.origin);
        } catch {}
      }
    }

    function mountLiveIframes() {
      clearTimeout(unmountTimer);
      if (iframesMounted) {
        setOverviewFramesVisible(true);
        return;
      }
      iframesMounted = true;

      // Prioritize Archive & static boards first, then stagger heavy streaming boards
      // so HTTP/1.1 connection limits never starve /api/history or /api/wire.
      const PRIORITY = ["archive", "manifesto", "marketplace", "plugin", "radio", "wire", "tv", "app"];
      const orderedStates = [...stateById.values()].sort(
        (a, b) => PRIORITY.indexOf(a.sat.id) - PRIORITY.indexOf(b.sat.id)
      );

      orderedStates.forEach((st, idx) => {
        const sat = st.sat;
        const board = boardMap.get(sat.id);
        const stage = board?.querySelector(".ck-ov-board-stage");
        if (!stage) return;

        const iframe = document.createElement("iframe");
        iframe.className = "ck-ov-board-iframe";
        iframe.title = `CIRKULAR ${sat.label}`;
        iframe.loading = "eager";
        iframe.setAttribute("tabindex", "-1");
        iframe.setAttribute("aria-hidden", "true");
        iframe.allow = "autoplay";
        iframe.style.height = `${st.docH}px`;
        iframe.style.transform = `scale(${st.scale})`;

        iframe.addEventListener("load", () => {
          board.classList.add("is-loaded");
          try {
            iframe.contentWindow?.postMessage({ type: "ck-shell-state", visible: isOpen && !isEntering }, location.origin);
          } catch {}
          if (sat.fullLength) {
            syncBoardFullHeight(sat.id, iframe);
            setTimeout(() => syncBoardFullHeight(sat.id, iframe), 700);
          }
        }, { once: true });

        if (sat.fullLength) {
          setTimeout(() => syncBoardFullHeight(sat.id, iframe), 450);
          setTimeout(() => syncBoardFullHeight(sat.id, iframe), 1300);
        }

        setTimeout(() => board.classList.add("is-loaded"), 1100);
        const mountDelay = idx >= 6 ? 180 : 0;
        if (mountDelay) {
          setTimeout(() => {
            if (!iframe.src) iframe.src = sat.embedSrc;
          }, mountDelay);
        } else {
          iframe.src = sat.embedSrc;
        }
        stage.appendChild(iframe);
      });
    }

    function computeBaseLayout() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const availW = Math.max(200, vw - activePreset.padX * 2);
      const availH = Math.max(200, vh - activePreset.padY * 2);

      const spanW = worldBounds.maxX - worldBounds.minX;
      const spanH = worldBounds.maxY - worldBounds.minY;

      baseScale = Math.min(availW / spanW, availH / spanH);
      baseCenterX = (worldBounds.minX + worldBounds.maxX) * 0.5;
      baseCenterY = (worldBounds.minY + worldBounds.maxY) * 0.5;
    }

    function applyCamera() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const totalScale = baseScale * userZoom;

      const screenCenterX = vw * 0.5 + userPanX;
      const screenCenterY = vh * 0.5 + userPanY;

      const worldTx = screenCenterX - baseCenterX * totalScale;
      const worldTy = screenCenterY - baseCenterY * totalScale;

      world.style.transform = `translate3d(${worldTx.toFixed(2)}px, ${worldTy.toFixed(2)}px, 0) scale(${totalScale.toFixed(5)})`;

      if (isOpen && !isEntering) {
        const hubScreenX = worldTx + activePreset.hubCx * totalScale;
        const hubScreenY = worldTy + activePreset.hubCy * totalScale;
        const targetScreenW = activePreset.hubMaxW * totalScale;
        const targetScreenH = activePreset.hubMaxH * totalScale;
        const homeScale = Math.min(targetScreenW / vw, targetScreenH / vh);
        const dx = hubScreenX - vw * 0.5;
        const dy = hubScreenY - vh * 0.5;
        homePlane.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${homeScale.toFixed(5)})`;
      }
    }

    function open() {
      if (isOpen || isEntering) return;
      isOpen = true;
      userZoom = 1;
      userPanX = 0;
      userPanY = 0;

      layoutBoardsAndTethers();
      computeBaseLayout();
      eyeController?.triggerPulse(1.0);
      eyeController?.setOverviewMode(true);
      mountLiveIframes();

      document.documentElement.classList.add("ck-overview-active");
      document.body.classList.add("ck-overview-active");
      backdrop.classList.add("is-open");
      overlay.classList.remove("is-closing");
      overlay.classList.add("is-open");
      overlay.setAttribute("aria-hidden", "false");

      requestAnimationFrame(() => {
        applyCamera();
      });
    }

    function close() {
      if (!isOpen || isEntering) return;
      isOpen = false;
      setHoveredNode(null);
      eyeController?.setOverviewMode(false);
      eyeController?.triggerPulse(0.8);

      document.body.classList.remove("ck-overview-panning");
      backdrop.classList.remove("is-open");
      overlay.classList.remove("is-open");
      overlay.classList.add("is-closing");
      overlay.setAttribute("aria-hidden", "true");
      homePlane.style.transform = "translate3d(0, 0, 0) scale(1)";

      clearTimeout(unmountTimer);
      setOverviewFramesVisible(false);
      unmountTimer = setTimeout(() => {
        if (!isOpen) {
          overlay.classList.remove("is-closing");
          document.documentElement.classList.remove("ck-overview-active");
          document.body.classList.remove("ck-overview-active");
          homePlane.style.transform = "";
          // Keep iframes mounted in DOM for fast reopen, but put all GPU/video loops to 0% sleep!
          setOverviewFramesVisible(false);
          eyeController?.resize();
        }
      }, 690);
    }

    function enterBoard(sat, board) {
      if (isEntering) return;
      isEntering = true;
      try { sessionStorage.setItem("ck_home_intro_seen", "1"); } catch {}

      // Pre-warm the real persistent shell sheet during the 420ms dive zoom so handoff is 0ms instant!
      if (window.__ckShell) {
        window.__ckShell.ensureSheet(sat.id);
      }

      document.body.classList.remove("ck-overview-panning");
      document.body.classList.add("ck-overview-entering");
      board.classList.add("is-entering");

      const st = stateById.get(sat.id);
      const vw = window.innerWidth;
      const diveScale = vw / st.w;
      const targetCenterX = st.x + st.w * 0.5;
      const targetTopY = st.y;
      const tx = vw * 0.5 - targetCenterX * diveScale;
      const ty = -targetTopY * diveScale;

      world.style.transition = "transform 460ms cubic-bezier(0.22, 1, 0.36, 1)";
      world.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${diveScale.toFixed(5)})`;

      setTimeout(() => {
        setOverviewFramesVisible(false);
        if (window.__ckShell) {
          // Instant handoff into the Persistent 2D Canvas Shell — ZERO reload, ZERO duplicate swipe!
          window.__ckShell.openNode(sat.id, { instant: true, pushHistory: true });
          isEntering = false;
          isOpen = false;
          setHoveredNode(null);
          eyeController?.setOverviewMode(false);
          document.body.classList.remove("ck-overview-entering", "ck-overview-active", "ck-overview-panning");
          document.documentElement.classList.remove("ck-overview-active");
          backdrop.classList.remove("is-open");
          overlay.classList.remove("is-open", "is-closing");
          overlay.setAttribute("aria-hidden", "true");
          homePlane.style.transform = "";
          world.style.transition = "";
          for (const b of boardMap.values()) b.classList.remove("is-entering");
        } else {
          try { sessionStorage.setItem("ck-vt-skip", "1"); } catch {}
          location.href = sat.href;
        }
      }, 420);
    }

    // Mouse-wheel zoom
    viewport.addEventListener("wheel", (e) => {
      if (!isOpen || isEntering) return;
      e.preventDefault();
      document.body.classList.add("ck-overview-panning");
      const factor = Math.exp(-e.deltaY * 0.0014);
      userZoom = Math.max(0.65, Math.min(3.0, userZoom * factor));
      applyCamera();
    }, { passive: false });

    // Single-pointer drag-to-pan + 2-finger mobile pinch-to-zoom
    viewport.addEventListener("pointerdown", (e) => {
      if (!isOpen || isEntering) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 2) {
        const pts = [...activePointers.values()];
        pinchStartDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1;
        pinchStartZoom = userZoom;
        dragging = false;
        dragMoved = true;
        document.body.classList.add("ck-overview-panning");
        return;
      }

      if (e.target.closest(".ck-ov-board, .ck-ov-center-hit")) return;
      dragging = true;
      dragMoved = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragOrigPanX = userPanX;
      dragOrigPanY = userPanY;
      viewport.classList.add("is-dragging");
      viewport.setPointerCapture?.(e.pointerId);
    });

    viewport.addEventListener("pointermove", (e) => {
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activePointers.size === 2 && pinchStartDist > 0) {
        const pts = [...activePointers.values()];
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        userZoom = Math.max(0.65, Math.min(3.0, pinchStartZoom * (dist / pinchStartDist)));
        applyCamera();
        return;
      }
      if (!dragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (Math.hypot(dx, dy) > 5) {
        dragMoved = true;
        document.body.classList.add("ck-overview-panning");
      }
      if (dragMoved) {
        userPanX = Math.max(-1100, Math.min(1100, dragOrigPanX + dx));
        userPanY = Math.max(-1000, Math.min(1000, dragOrigPanY + dy));
        applyCamera();
      }
    });

    function endPointer(e) {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) pinchStartDist = 0;
      if (!dragging) return;
      dragging = false;
      viewport.classList.remove("is-dragging");
      viewport.releasePointerCapture?.(e.pointerId);
      if (!dragMoved && e.target === viewport) {
        close();
      }
      setTimeout(() => { dragMoved = false; }, 20);
    }

    viewport.addEventListener("pointerup", endPointer);
    viewport.addEventListener("pointercancel", endPointer);

    eyeOval.addEventListener("click", (e) => {
      if (isOpen) return;
      e.preventDefault();
      e.stopPropagation();
      open();
    });
    eyeOval.addEventListener("keydown", (e) => {
      if (isOpen) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open();
      }
    });

    centerHit.addEventListener("click", (e) => {
      e.stopPropagation();
      close();
    });
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      close();
    });

    window.addEventListener("keydown", (e) => {
      if (!isOpen || isEntering) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "0") {
        userZoom = 1;
        userPanX = 0;
        userPanY = 0;
        document.body.classList.remove("ck-overview-panning");
        applyCamera();
      }
    });

    window.addEventListener("resize", () => {
      if (!isOpen || isEntering) return;
      layoutBoardsAndTethers();
      computeBaseLayout();
      applyCamera();
    });

    window.addEventListener("pageshow", (e) => {
      if (e.persisted && isEntering) {
        isEntering = false;
        isOpen = false;
        document.body.classList.remove("ck-overview-entering", "ck-overview-active", "ck-overview-panning");
        document.documentElement.classList.remove("ck-overview-active");
        backdrop.classList.remove("is-open");
        overlay.classList.remove("is-open");
        homePlane.style.transform = "";
        world.style.transition = "";
        for (const b of boardMap.values()) b.classList.remove("is-entering");
      }
    });

    buildBoards();
    // Zero eager 8-iframe prewarm on homepage load! Boards mount lazily only when Bird's-Eye View opens.

    return {
      open,
      close,
      isOpen: () => isOpen,
    };
  }

  window.CirkularOverview = {
    create: createCirkularOverview,
  };
})();
