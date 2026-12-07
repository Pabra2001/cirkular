// CIRKULAR — Pure-Color Radial 2D Canvas Navigation Controller
// Home sits at (0, 0); all 8 pages sit at distinct diagonal/oblique radial nodes
// around it, with exact surface colors (lime #ACFF07, obsidian #050604, black #000000):
//   01 Manifesto   (lime):     WNW (-1.21, -0.50)  |  05 TV          (obsidian): NE  (+1.00, -1.00)
//   02 Archive     (black):    NNE (+0.50, -1.21)  |  06 Radio       (obsidian): SW  (-1.00, +1.00)
//   03 Marketplace (lime):     ESE (+1.21, +0.50)  |  07 App         (lime):     NW  (-1.00, -1.00)
//   04 Plugin      (lime):     SSW (-0.50, +1.21)  |  08 Wire        (black):    SE  (+1.00, +1.00)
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

  // Ensure the GPU-composited diagonal plane carrier exists inside <html>
  // (display: none when idle; only hoisted to view-transition-name: ck-plane on cross-color glides)
  function ensurePlaneEl() {
    if (isEmbedded()) return null;
    let el = document.getElementById("ck-vt-plane");
    if (!el) {
      el = document.createElement("div");
      el.id = "ck-vt-plane";
      el.setAttribute("aria-hidden", "true");
      root.appendChild(el);
    }
    return el;
  }

  let activeViewTransition = null;
  let vtSeq = 0;

  function applyVt(dir, fromSurface, toSurface) {
    vtSeq++;
    root.dataset.vt = dir;
    if (fromSurface) root.dataset.vtFrom = fromSurface;
    else delete root.dataset.vtFrom;
    if (toSurface) root.dataset.vtTo = toSurface;
    else delete root.dataset.vtTo;
    const isSplit = Boolean(fromSurface && toSurface && fromSurface !== toSurface);
    if (isSplit) {
      ensurePlaneEl();
      root.dataset.vtSplit = "1";
    } else {
      delete root.dataset.vtSplit;
    }
    return vtSeq;
  }

  function clearVt(expectedSeq) {
    if (expectedSeq !== undefined && vtSeq !== expectedSeq) return;
    delete root.dataset.vt;
    delete root.dataset.vtFrom;
    delete root.dataset.vtTo;
    delete root.dataset.vtSplit;
  }

  function readPendingVt() {
    if (isEmbedded()) return null;
    try {
      const vt = sessionStorage.getItem("ck-vt");
      const fromSurface = sessionStorage.getItem("ck-vt-from") || "";
      const toSurface = sessionStorage.getItem("ck-vt-to") || "";
      if (vt) {
        sessionStorage.removeItem("ck-vt");
        sessionStorage.removeItem("ck-vt-from");
        sessionStorage.removeItem("ck-vt-to");
        return { vt, fromSurface, toSurface };
      }
    } catch {}
    return null;
  }

  // Keep carrier ready (display: none) so BFCache restores have it instantly available
  ensurePlaneEl();

  // 1. Arm incoming canvas direction & exact surface pair BEFORE first paint
  const initialPending = readPendingVt();
  if (initialPending) {
    const seq = applyVt(initialPending.vt, initialPending.fromSurface, initialPending.toSurface);
    setTimeout(() => {
      clearVt(seq);
      markCanvasReady();
    }, 800);
  } else {
    markCanvasReady();
  }

  // 2. Coordinate with Cross-Document View Transition lifecycle (including BFCache restores)
  window.addEventListener("pagereveal", (e) => {
    if (!isEmbedded()) {
      const bf = readPendingVt();
      if (bf) applyVt(bf.vt, bf.fromSurface, bf.toSurface);
    }

    if (e.viewTransition && root.dataset.vt) {
      const seq = vtSeq;
      activeViewTransition = e.viewTransition;
      e.viewTransition.ready?.catch(() => {});
      e.viewTransition.finished.catch(() => {}).finally(() => {
        if (activeViewTransition === e.viewTransition) activeViewTransition = null;
        clearVt(seq);
        markCanvasReady();
      });
    } else {
      activeViewTransition = null;
      clearVt();
      markCanvasReady();
    }
  });

  window.addEventListener("pageshow", (e) => {
    if (e.persisted && !activeViewTransition) {
      clearVt();
      markCanvasReady();
    }
  });

  // Radial 2D coordinates & exact background surfaces around Home (0, 0)
  const NODES = {
    home:        { x:  0.00, y:  0.00, surface: "lime" },
    manifesto:   { x: -1.21, y: -0.50, surface: "lime",     open: "go-wnw", back: "go-ese" },
    archive:     { x:  0.50, y: -1.21, surface: "black",    open: "go-nne", back: "go-ssw" },
    marketplace: { x:  1.21, y:  0.50, surface: "lime",     open: "go-ese", back: "go-wnw" },
    plugin:      { x: -0.50, y:  1.21, surface: "lime",     open: "go-ssw", back: "go-nne" },
    tv:          { x:  1.00, y: -1.00, surface: "obsidian", open: "go-ne",  back: "go-sw"  },
    radio:       { x: -1.00, y:  1.00, surface: "obsidian", open: "go-sw",  back: "go-ne"  },
    app:         { x: -1.00, y: -1.00, surface: "lime",     open: "go-nw",  back: "go-se"  },
    wire:        { x:  1.00, y:  1.00, surface: "black",    open: "go-se",  back: "go-nw"  },
    now:         { x:  0.00, y: -1.24, surface: "obsidian", open: "go-n",   back: "go-s"   },
  };

  const RADIAL_DIRS = [
    { token: "go-ese", x:  1.21, y:  0.50 },
    { token: "go-se",  x:  1.00, y:  1.00 },
    { token: "go-ssw", x: -0.50, y:  1.21 },
    { token: "go-sw",  x: -1.00, y:  1.00 },
    { token: "go-wnw", x: -1.21, y: -0.50 },
    { token: "go-nw",  x: -1.00, y: -1.00 },
    { token: "go-n",   x:  0.00, y: -1.24 },
    { token: "go-s",   x:  0.00, y:  1.24 },
    { token: "go-nne", x:  0.50, y: -1.21 },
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
    if (p.startsWith("/now")) return "now";
    return null;
  }

  function transitionForNavigation(fromUrl, toUrl) {
    const fromId = pageIdForUrl(fromUrl);
    const toId = pageIdForUrl(toUrl);
    if (!fromId || !toId || fromId === toId) return null;

    const fromNode = NODES[fromId];
    const toNode = NODES[toId];
    // /app/ opens with a full-bleed #000000 "consume consciously" splash, then settles to lime
    const fromSurface = fromId === "app" && window.__ckAppIntroActive ? "black" : fromNode.surface;
    const toSurface = toId === "app" ? "black" : toNode.surface;

    if (fromId === "home" && toNode.open) return { dir: toNode.open, fromSurface, toSurface };
    if (toId === "home" && fromNode.back) return { dir: fromNode.back, fromSurface, toSurface };

    const dx = toNode.x - fromNode.x;
    const dy = toNode.y - fromNode.y;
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
    return { dir: best, fromSurface, toSurface };
  }

  function directionForNavigation(fromUrl, toUrl) {
    return transitionForNavigation(fromUrl, toUrl)?.dir || null;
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

    const nav = transitionForNavigation(new URL(location.href), dest);
    if (!nav) return null;

    if (activeViewTransition) {
      try { activeViewTransition.skipTransition(); } catch {}
      activeViewTransition = null;
    }

    // Outgoing page does NOT need ck-vt-plane active (only the incoming page creates ::view-transition-new(ck-plane))
    vtSeq++;
    root.dataset.vt = nav.dir;
    root.dataset.vtFrom = nav.fromSurface;
    root.dataset.vtTo = nav.toSurface;
    delete root.dataset.vtSplit;

    try {
      sessionStorage.setItem("ck-vt", nav.dir);
      sessionStorage.setItem("ck-vt-from", nav.fromSurface);
      sessionStorage.setItem("ck-vt-to", nav.toSurface);
    } catch {}
    return nav.dir;
  }

  window.__ckArmNav = armNavigation;
  window.__ckDirectionFor = directionForNavigation;
  window.__ckTransitionFor = transitionForNavigation;

  // 3. Intercept same-origin link clicks at window capture phase (runs BEFORE any document
  //    or external script listeners, e.g. Marketplace app.js) to hand off cleanly to Persistent Shell
  window.addEventListener(
    "click",
    (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target?.closest?.("a[href]");
      if (!link || link.hasAttribute("download")) return;
      if (link.target && link.target !== "_self" && link.target !== "_top") return;

      let dest;
      try {
        dest = new URL(link.getAttribute("href"), location.href);
      } catch {
        return;
      }
      if (dest.origin !== location.origin) return;

      // If hosted inside the Persistent 2D Canvas Shell, route cross-node clicks (like Back to Home)
      // with 0ms reload and stopImmediatePropagation so external scripts never navigate the iframe,
      // while leaving same-node internal links (e.g. Marketplace listing details & Back to results,
      // or World #upload) completely untouched!
      try {
        if (window.parent && window.parent !== window && window.parent.__ckShell) {
          const currentId = pageIdForUrl(new URL(location.href));
          const destId = pageIdForUrl(dest);
          if (destId && destId !== currentId) {
            e.preventDefault();
            e.stopImmediatePropagation();
            window.parent.__ckShell.openNode(destId, { pushHistory: true });
            return;
          }
          return;
        }
      } catch {}

      // On Home with Persistent Shell active, never arm View Transitions for shell-handled nav links
      if (window.__ckShell && link.dataset?.node) return;

      if (isEmbedded()) return;
      armNavigation(dest);
    },
    true
  );

  // 4. Arm direction & surface pair on browser Back/Forward gestures too
  window.addEventListener("pageswap", (e) => {
    if (isEmbedded() || !e.activation?.entry?.url) return;
    try {
      if (sessionStorage.getItem("ck-vt-skip") === "1") {
        sessionStorage.removeItem("ck-vt-skip");
        clearVt();
        return;
      }
    } catch {}
    if (root.dataset.vt) return;
    try {
      const fromUrl = new URL(location.href);
      const toUrl = new URL(e.activation.entry.url);
      if (fromUrl.origin !== toUrl.origin) return;
      const nav = transitionForNavigation(fromUrl, toUrl);
      if (nav) {
        vtSeq++;
        root.dataset.vt = nav.dir;
        root.dataset.vtFrom = nav.fromSurface;
        root.dataset.vtTo = nav.toSurface;
        delete root.dataset.vtSplit;
        sessionStorage.setItem("ck-vt", nav.dir);
        sessionStorage.setItem("ck-vt-from", nav.fromSurface);
        sessionStorage.setItem("ck-vt-to", nav.toSurface);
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
