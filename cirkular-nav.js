// CIRKULAR — Seamless Radial Expanding-Canvas Navigation Controller
// Home sits at (0, 0); all 8 pages occupy distinct diagonal/oblique radial nodes around it:
//   01 Manifesto   : WNW (-1.00, -0.42)  |  05 TV          : NE  (+1.00, -1.00)
//   02 Archive     : NNE (+0.42, -1.00)  |  06 Radio       : SW  (-1.00, +1.00)
//   03 Marketplace : ESE (+1.00, +0.42)  |  07 App         : NW  (-1.00, -1.00)
//   04 Plugin      : SSW (-0.42, +1.00)  |  08 Wire        : SE  (+1.00, +1.00)
(() => {
  const root = document.documentElement;
  const isEmbedded = () =>
    root.classList.contains("app-embedded") ||
    root.classList.contains("mac-widget") ||
    root.classList.contains("tv-embedded") ||
    root.classList.contains("radio-embedded") ||
    root.classList.contains("mp-embedded") ||
    root.classList.contains("portfolio-embedded") ||
    window.self !== window.top;

  let resolveCanvasReady;
  let canvasReadyResolved = false;
  const markCanvasReady = () => {
    if (canvasReadyResolved) return;
    canvasReadyResolved = true;
    resolveCanvasReady?.();
  };

  window.__ckCanvasReady = new Promise((resolve) => {
    resolveCanvasReady = resolve;
  });

  let activeViewTransition = null;
  let vtSeq = 0;

  function readPendingVt() {
    if (isEmbedded()) return null;
    try {
      const vt = sessionStorage.getItem("ck-vt");
      if (vt) {
        sessionStorage.removeItem("ck-vt");
        return vt;
      }
    } catch {}
    return null;
  }

  // 1. Arm incoming canvas direction BEFORE first paint
  const initialVt = readPendingVt();
  if (initialVt) {
    const seq = ++vtSeq;
    root.dataset.vt = initialVt;
    setTimeout(() => {
      if (vtSeq === seq) delete root.dataset.vt;
      markCanvasReady();
    }, 760);
  } else {
    markCanvasReady();
  }

  // 2. Coordinate with Cross-Document View Transition lifecycle (including BFCache restores)
  window.addEventListener("pagereveal", (e) => {
    if (!isEmbedded()) {
      const bfVt = readPendingVt();
      if (bfVt) {
        vtSeq++;
        root.dataset.vt = bfVt;
      }
    }

    if (e.viewTransition && root.dataset.vt) {
      const seq = vtSeq;
      activeViewTransition = e.viewTransition;
      e.viewTransition.ready?.catch(() => {});
      e.viewTransition.finished.catch(() => {}).finally(() => {
        if (activeViewTransition === e.viewTransition) activeViewTransition = null;
        if (vtSeq === seq) delete root.dataset.vt;
        markCanvasReady();
      });
    } else {
      activeViewTransition = null;
      delete root.dataset.vt;
      markCanvasReady();
    }
  });

  window.addEventListener("pageshow", (e) => {
    if (e.persisted && !activeViewTransition) {
      delete root.dataset.vt;
      markCanvasReady();
    }
  });

  // Radial 2D coordinates around Home (0, 0)
  const NODES = {
    home:        { x:  0.00, y:  0.00 },
    manifesto:   { x: -1.00, y: -0.42, open: "go-wnw", back: "go-ese" },
    archive:     { x:  0.42, y: -1.00, open: "go-nne", back: "go-ssw" },
    marketplace: { x:  1.00, y:  0.42, open: "go-ese", back: "go-wnw" },
    plugin:      { x: -0.42, y:  1.00, open: "go-ssw", back: "go-nne" },
    tv:          { x:  1.00, y: -1.00, open: "go-ne",  back: "go-sw"  },
    radio:       { x: -1.00, y:  1.00, open: "go-sw",  back: "go-ne"  },
    app:         { x: -1.00, y: -1.00, open: "go-nw",  back: "go-se"  },
    wire:        { x:  1.00, y:  1.00, open: "go-se",  back: "go-nw"  },
  };

  // All 8 oblique/diagonal unit directions for arbitrary node-to-node canvas jumps
  const RADIAL_DIRS = [
    { token: "go-ese", x:  1.00, y:  0.42 },
    { token: "go-se",  x:  1.00, y:  1.00 },
    { token: "go-ssw", x: -0.42, y:  1.00 },
    { token: "go-sw",  x: -1.00, y:  1.00 },
    { token: "go-wnw", x: -1.00, y: -0.42 },
    { token: "go-nw",  x: -1.00, y: -1.00 },
    { token: "go-nne", x:  0.42, y: -1.00 },
    { token: "go-ne",  x:  1.00, y: -1.00 },
  ].map((d) => {
    const len = Math.hypot(d.x, d.y);
    return { token: d.token, ux: d.x / len, uy: d.y / len };
  });

  function pageIdForUrl(url) {
    const p = url.pathname.replace(/\/index\.html$/, "/");
    if (p === "/" || p === "") return "home";
    if (p.startsWith("/world")) {
      return url.hash === "#manifesto" ? "manifesto" : "archive";
    }
    if (p.startsWith("/marketplace")) return "marketplace";
    if (p.startsWith("/cirkular-plugin")) return "plugin";
    if (p.startsWith("/tv")) return "tv";
    if (p.startsWith("/radio")) return "radio";
    if (p.startsWith("/app")) return "app";
    if (p.startsWith("/wire")) return "wire";
    return null;
  }

  function directionForNavigation(fromUrl, toUrl) {
    const fromId = pageIdForUrl(fromUrl);
    const toId = pageIdForUrl(toUrl);
    if (!fromId || !toId || fromId === toId) return null;

    if (fromId === "home" && NODES[toId]?.open) return NODES[toId].open;
    if (toId === "home" && NODES[fromId]?.back) return NODES[fromId].back;

    // Arbitrary node-to-node jump: pick closest oblique/diagonal travel vector on the canvas
    const dx = NODES[toId].x - NODES[fromId].x;
    const dy = NODES[toId].y - NODES[fromId].y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len;
    const uy = dy / len;

    let best = RADIAL_DIRS[0].token;
    let bestDot = -Infinity;
    for (const d of RADIAL_DIRS) {
      const dot = ux * d.ux + uy * d.uy;
      if (dot > bestDot) {
        bestDot = dot;
        best = d.token;
      }
    }
    return best;
  }

  function armNavigation(destUrl) {
    if (isEmbedded()) return null;
    let dest;
    try {
      dest = destUrl instanceof URL ? destUrl : new URL(destUrl, location.href);
    } catch {
      return null;
    }
    if (dest.origin !== location.origin) return null;
    if (dest.pathname === location.pathname && dest.search === location.search) return null;

    const dir = directionForNavigation(new URL(location.href), dest);
    if (!dir) return null;

    if (activeViewTransition) {
      try { activeViewTransition.skipTransition(); } catch {}
      activeViewTransition = null;
    }

    vtSeq++;
    root.dataset.vt = dir;
    try {
      sessionStorage.setItem("ck-vt", dir);
    } catch {}
    return dir;
  }

  window.__ckArmNav = armNavigation;
  window.__ckDirectionFor = directionForNavigation;

  // 3. Arm direction synchronously on same-origin link clicks
  document.addEventListener(
    "click",
    (e) => {
      if (isEmbedded()) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest("a[href]");
      if (!link || link.hasAttribute("download")) return;
      if (link.target && link.target !== "_self" && link.target !== "_top") return;

      armNavigation(link.getAttribute("href"));
    },
    true
  );

  // 4. Arm direction on browser Back/Forward gestures too
  window.addEventListener("pageswap", (e) => {
    if (isEmbedded() || !e.activation?.entry?.url) return;
    if (root.dataset.vt) return;
    try {
      const fromUrl = new URL(location.href);
      const toUrl = new URL(e.activation.entry.url);
      if (fromUrl.origin !== toUrl.origin) return;
      const dir = directionForNavigation(fromUrl, toUrl);
      if (dir) {
        vtSeq++;
        root.dataset.vt = dir;
        sessionStorage.setItem("ck-vt", dir);
      }
    } catch {}
  });

  // 5. Prefetch Home on subpages so returning back never stalls on network latency
  if (!isEmbedded() && pageIdForUrl(new URL(location.href)) !== "home") {
    try {
      if (HTMLScriptElement.supports && HTMLScriptElement.supports("speculationrules")) {
        const sr = document.createElement("script");
        sr.type = "speculationrules";
        sr.textContent = JSON.stringify({
          prefetch: [{ source: "list", urls: ["/"], eagerness: "eager" }],
        });
        document.head.appendChild(sr);
      }
    } catch {}
  }
})();
