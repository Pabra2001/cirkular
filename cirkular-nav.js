// CIRKULAR — Unified Continuous 2D Canvas Navigation & View Transition Controller
// Maps the entire site onto one continuous spatial plane around Home (0, 0):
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

  // 1. Apply pending canvas direction BEFORE first paint so @view-transition animates both sheets in lockstep
  if (!isEmbedded()) {
    try {
      const vt = sessionStorage.getItem("ck-vt");
      if (vt) {
        root.dataset.vt = vt;
        sessionStorage.removeItem("ck-vt");
      }
    } catch {}
  }

  // Clear data-vt once the cross-document view transition finishes so page-internal transitions stay clean
  const clearVt = () => {
    delete root.dataset.vt;
  };
  window.addEventListener("pagereveal", (e) => {
    if (e.viewTransition?.finished) {
      e.viewTransition.finished.finally(clearVt);
    } else {
      clearVt();
    }
  });
  window.addEventListener("pageshow", () => {
    setTimeout(clearVt, 460);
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
      if (
        toUrl.pathname.startsWith("/cirkular-plugin") ||
        toUrl.pathname.startsWith("/tv") ||
        toUrl.pathname.startsWith("/radio") ||
        toUrl.pathname.startsWith("/app") ||
        toUrl.pathname.startsWith("/wire")
      ) {
        return "go-down";
      }
      return "go-down";
    }

    // Returning from Subpage -> Home (pulling Home back into view from the opposite edge!)
    if (!fromHome && toHome) {
      if (fromUrl.pathname.startsWith("/world")) {
        return fromUrl.hash === "#manifesto" ? "go-right" : "go-down";
      }
      if (fromUrl.pathname.startsWith("/marketplace")) return "go-left";
      return "go-up";
    }

    return null;
  }

  // 2. Capture clicks on same-origin links and arm the canvas transition direction on BOTH outgoing & incoming docs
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

  // Also arm transition if browser Back/Forward fires pageswap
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
