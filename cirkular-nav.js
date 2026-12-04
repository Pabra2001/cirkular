// CIRKULAR — Seamless 8-Direction 2D Spatial Canvas Navigation Controller
// Every page occupies its own unique compass tile around Home (0, 0):
//   NW (-1, -1): App         |  N (0, -1): Archive       |  NE (+1, -1): TV
//   W  (-1,  0): Manifesto   |  ● (0,  0): Home          |  E  (+1,  0): Marketplace
//   SW (-1, +1): Radio       |  S (0, +1): Plugin        |  SE (+1, +1): Wire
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
    // Safety fallback if pagereveal isn't supported (e.g. Firefox)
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

  // Clean up any stale outgoing attribute if page is restored from BFCache without a transition
  window.addEventListener("pageshow", (e) => {
    if (e.persisted && !activeViewTransition) {
      delete root.dataset.vt;
      markCanvasReady();
    }
  });

  const COORDS = {
    home:        [ 0,  0],
    manifesto:   [-1,  0],
    archive:     [ 0, -1],
    marketplace: [ 1,  0],
    plugin:      [ 0,  1],
    tv:          [ 1, -1],
    radio:       [-1,  1],
    app:         [-1, -1],
    wire:        [ 1,  1],
  };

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

    const [fx, fy] = COORDS[fromId];
    const [tx, ty] = COORDS[toId];
    const dx = Math.sign(tx - fx);
    const dy = Math.sign(ty - fy);

    const ns = dy < 0 ? "n" : dy > 0 ? "s" : "";
    const ew = dx > 0 ? "e" : dx < 0 ? "w" : "";
    const compass = ns + ew;
    return compass ? `go-${compass}` : null;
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

    // Immediately release any settling arrival transition so a fast single click never stalls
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
