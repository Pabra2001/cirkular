// CIRKULAR — Seamless 2D Spatial Canvas Navigation Controller
// Moves outgoing and incoming pages edge-to-edge as one continuous canvas around Home (0, 0):
//   LEFT  (-X): Manifesto     |  RIGHT (+X): Marketplace
//   UP    (-Y): Archive       |  DOWN  (+Y): Plugin · TV · Radio · App · Wire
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

  // 1. Arm canvas direction BEFORE first paint
  const initialVt = readPendingVt();
  if (initialVt) {
    root.dataset.vt = initialVt;
    // Safety fallback if pagereveal isn't supported (e.g. Firefox)
    setTimeout(() => {
      delete root.dataset.vt;
      markCanvasReady();
    }, 820);
  } else {
    markCanvasReady();
  }

  // 2. Coordinate with browser Cross-Document View Transition lifecycle (including BFCache restores)
  window.addEventListener("pagereveal", (e) => {
    if (!isEmbedded()) {
      const bfVt = readPendingVt();
      if (bfVt) root.dataset.vt = bfVt;
    }

    if (e.viewTransition && root.dataset.vt) {
      e.viewTransition.finished.finally(() => {
        delete root.dataset.vt;
        markCanvasReady();
      });
    } else {
      delete root.dataset.vt;
      markCanvasReady();
    }
  });

  function isHomePath(pathname) {
    return pathname === "/" || pathname === "/index.html";
  }

  function directionForNavigation(fromUrl, toUrl) {
    const fromHome = isHomePath(fromUrl.pathname);
    const toHome = isHomePath(toUrl.pathname);

    // Leaving Home -> Subpage
    if (fromHome && !toHome) {
      if (toUrl.pathname.startsWith("/world")) {
        return toUrl.hash === "#manifesto" ? "go-left" : "go-up";
      }
      if (toUrl.pathname.startsWith("/marketplace")) return "go-right";
      return "go-down";
    }

    // Returning from Subpage -> Home (glides seamlessly back across the canvas to Home)
    if (!fromHome && toHome) {
      if (fromUrl.pathname.startsWith("/world")) {
        return fromUrl.hash === "#manifesto" ? "go-right" : "go-down";
      }
      if (fromUrl.pathname.startsWith("/marketplace")) return "go-left";
      return "go-up";
    }

    return null;
  }

  // 3. Arm direction synchronously on same-origin link clicks
  document.addEventListener(
    "click",
    (e) => {
      if (isEmbedded()) return;
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target.closest("a[href]");
      if (!link || link.hasAttribute("download")) return;
      if (link.target && link.target !== "_self" && link.target !== "_top") return;

      let dest;
      try {
        dest = new URL(link.getAttribute("href"), location.href);
      } catch {
        return;
      }
      if (dest.origin !== location.origin) return;
      if (dest.pathname === location.pathname && dest.search === location.search) return;

      const dir = directionForNavigation(new URL(location.href), dest);
      if (!dir) return;

      root.dataset.vt = dir;
      try {
        sessionStorage.setItem("ck-vt", dir);
      } catch {}
    },
    true
  );

  // 4. Arm direction on browser Back/Forward gestures too
  window.addEventListener("pageswap", (e) => {
    if (isEmbedded() || root.dataset.vt || !e.activation?.entry?.url) return;
    try {
      const fromUrl = new URL(location.href);
      const toUrl = new URL(e.activation.entry.url);
      if (fromUrl.origin !== toUrl.origin) return;
      const dir = directionForNavigation(fromUrl, toUrl);
      if (dir) {
        root.dataset.vt = dir;
        sessionStorage.setItem("ck-vt", dir);
      }
    } catch {}
  });
})();
