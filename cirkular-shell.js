// CIRKULAR — Persistent 2D Canvas Shell with Lazy-Mount & Off-Screen GPU Sleep
// Eliminates full-document reloads, keeps visited pages instant (0ms) in memory,
// sleeps all off-screen WebGL/video loops (0% GPU), keeps Radio playing across pages,
// and executes pure-color GPU-composited radial diagonal glides with zero fades.
(() => {
  const DUR = 520;
  const EASE = "cubic-bezier(.32, .64, .25, 1)";

  const NODES = {
    home:        { x:  0.00, y:  0.00, bg: "#acff07", publicHref: "/",                   shellSrc: null },
    manifesto:   { x: -1.21, y: -0.50, bg: "#acff07", publicHref: "/world#manifesto",    shellSrc: "/world?shell=1#manifesto",     open: "go-wnw", back: "go-ese" },
    archive:     { x:  0.50, y: -1.21, bg: "#000000", publicHref: "/world#catalog-intro",shellSrc: "/world?shell=1#catalog-intro", open: "go-nne", back: "go-ssw" },
    marketplace: { x:  1.21, y:  0.50, bg: "#acff07", publicHref: "/marketplace/",       shellSrc: "/marketplace/?shell=1&rev=search-anim-1", open: "go-ese", back: "go-wnw" },
    plugin:      { x: -0.50, y:  1.21, bg: "#acff07", publicHref: "/cirkular-plugin/",   shellSrc: "/cirkular-plugin/?shell=1",    open: "go-ssw", back: "go-nne" },
    tv:          { x:  1.00, y: -1.00, bg: "#050604", publicHref: "/tv/",                shellSrc: "/tv/?shell=1&rev=fresh-2",     open: "go-ne",  back: "go-sw"  },
    radio:       { x: -1.00, y:  1.00, bg: "#050604", publicHref: "/radio/",             shellSrc: "/radio/?shell=1",              open: "go-sw",  back: "go-ne"  },
    app:         { x: -1.00, y: -1.00, bg: "#acff07", publicHref: "/app/",               shellSrc: "/app/?shell=1",                open: "go-nw",  back: "go-se"  },
    wire:        { x:  1.00, y:  1.00, bg: "#000000", publicHref: "/wire/",              shellSrc: "/wire/?shell=1",               open: "go-se",  back: "go-nw"  },
    now:         { x:  0.00, y: -1.24, bg: "#050604", publicHref: "/now/",               shellSrc: "/now/?shell=1",                open: "go-n",   back: "go-s"   },
  };

  // Exact Euclidean geometry for all 8 radial diagonal vectors with bold expanding rounded arc
  // Every direction expands cleanly from its entry corner/edge with 10%+ corridor margin so
  // the leading corner is unmistakably rounded from frame 1 and no rectangular sheet corner ever pokes or bites.
  const DIR_GEOM = {
    "go-ne":  { outTo: "translate3d(-112%, 112%, 0)",     inFrom: "translate3d(112%, -112%, 0)",     planeFrom: "translate3d(50%, -50%, 0) scale(0.001, 0.001)",    planeTo: "translate3d(50%, -50%, 0) scale(3.0, 3.0)" },
    "go-sw":  { outTo: "translate3d(112%, -112%, 0)",     inFrom: "translate3d(-112%, 112%, 0)",     planeFrom: "translate3d(-50%, 50%, 0) scale(0.001, 0.001)",    planeTo: "translate3d(-50%, 50%, 0) scale(3.0, 3.0)" },
    "go-nw":  { outTo: "translate3d(112%, 112%, 0)",      inFrom: "translate3d(-112%, -112%, 0)",    planeFrom: "translate3d(-50%, -50%, 0) scale(0.001, 0.001)",   planeTo: "translate3d(-50%, -50%, 0) scale(3.0, 3.0)" },
    "go-se":  { outTo: "translate3d(-112%, -112%, 0)",    inFrom: "translate3d(112%, 112%, 0)",      planeFrom: "translate3d(50%, 50%, 0) scale(0.001, 0.001)",     planeTo: "translate3d(50%, 50%, 0) scale(3.0, 3.0)" },
    "go-nne": { outTo: "translate3d(-50%, 120.71%, 0)",   inFrom: "translate3d(50%, -120.71%, 0)",   planeFrom: "translate3d(15%, -50%, 0) scale(0.001, 0.001)",    planeTo: "translate3d(15%, -50%, 0) scale(3.4, 2.3)" },
    "go-ssw": { outTo: "translate3d(50%, -120.71%, 0)",   inFrom: "translate3d(-50%, 120.71%, 0)",   planeFrom: "translate3d(-15%, 50%, 0) scale(0.001, 0.001)",    planeTo: "translate3d(-15%, 50%, 0) scale(3.4, 2.3)" },
    "go-wnw": { outTo: "translate3d(120.71%, 50%, 0)",    inFrom: "translate3d(-120.71%, -50%, 0)",  planeFrom: "translate3d(-50%, -15%, 0) scale(0.001, 0.001)",   planeTo: "translate3d(-50%, -15%, 0) scale(2.3, 3.4)" },
    "go-ese": { outTo: "translate3d(-120.71%, -50%, 0)",  inFrom: "translate3d(120.71%, 50%, 0)",    planeFrom: "translate3d(50%, 15%, 0) scale(0.001, 0.001)",     planeTo: "translate3d(50%, 15%, 0) scale(2.3, 3.4)" },
    "go-n":   { outTo: "translate3d(0%, 120.71%, 0)",     inFrom: "translate3d(0%, -120.71%, 0)",    planeFrom: "translate3d(0%, -50%, 0) scale(0.001, 0.001)",     planeTo: "translate3d(0%, -50%, 0) scale(3.4, 2.4)" },
    "go-s":   { outTo: "translate3d(0%, -120.71%, 0)",    inFrom: "translate3d(0%, 120.71%, 0)",     planeFrom: "translate3d(0%, 50%, 0) scale(0.001, 0.001)",      planeTo: "translate3d(0%, 50%, 0) scale(3.4, 2.4)" },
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

  function directionBetween(fromId, toId) {
    const fromNode = NODES[fromId];
    const toNode = NODES[toId];
    if (!fromNode || !toNode) return "go-ne";
    if (fromId === "home" && toNode.open) return toNode.open;
    if (toId === "home" && fromNode.back) return fromNode.back;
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
    return best;
  }

  function createCirkularShell({ homePlane, navEl, eyeController }) {
    if (!homePlane) return null;

    let activeNode = "home";
    let transitionSeq = 0;
    let activeAnims = [];
    const sheets = new Map(); // nodeId -> { el, iframe, loaded }

    const stage = document.createElement("div");
    stage.className = "ck-shell-stage";
    stage.id = "ck-shell-stage";

    const backdrop = document.createElement("div");
    backdrop.className = "ck-shell-backdrop";
    backdrop.setAttribute("aria-hidden", "true");

    const plane = document.createElement("div");
    plane.className = "ck-shell-plane";
    plane.setAttribute("aria-hidden", "true");

    stage.appendChild(backdrop);
    stage.appendChild(plane);
    document.body.appendChild(stage);

    function sendState(nodeId, state) {
      const entry = sheets.get(nodeId);
      if (!entry || !entry.iframe?.contentWindow) return;
      try {
        entry.iframe.contentWindow.postMessage({ type: "ck-shell-state", ...state }, location.origin);
      } catch {}
    }

    function isSheetBlank(entry) {
      if (!entry || !entry.iframe) return true;
      try {
        const doc = entry.iframe.contentDocument;
        if (!doc) return false;
        const href = doc.location?.href || "";
        if (!href || href === "about:blank") return true;
        if (doc.readyState === "complete" && (!doc.body || doc.body.children.length === 0)) return true;
      } catch {}
      return false;
    }

    function reloadSheet(nodeId, entry) {
      const meta = NODES[nodeId];
      if (!meta || !entry || !entry.iframe) return;
      entry.loaded = false;
      entry.hasLeft = false;
      entry.mountedAt = Date.now();
      entry.iframe.src = meta.shellSrc;
    }

    function isAppIntroActive(entry) {
      // Fresh unmounted or loading /app/ always opens with the full-bleed #000000 "consume consciously" splash
      if (!entry || !entry.loaded) return true;
      try {
        if (typeof entry.iframe?.contentWindow?.__ckAppIntroActive === "boolean") {
          return entry.iframe.contentWindow.__ckAppIntroActive;
        }
        const intro = entry.iframe?.contentDocument?.getElementById("launch-intro");
        if (intro) {
          const cs = entry.iframe.contentWindow.getComputedStyle(intro);
          return cs.visibility !== "hidden" && parseFloat(cs.opacity) > 0.05;
        }
      } catch {}
      return false;
    }

    function effectiveBg(nodeId) {
      if (nodeId === "app") {
        const entry = sheets.get("app");
        return isAppIntroActive(entry) ? "#000000" : "#acff07";
      }
      return NODES[nodeId]?.bg || "#acff07";
    }

    function ensureSheet(nodeId) {
      if (nodeId === "home" || !NODES[nodeId]) return null;
      let entry = sheets.get(nodeId);
      if (entry) {
        // Auto-recover if an iframe ever got stuck on about:blank or failed to populate
        if ((entry.loaded || Date.now() - (entry.mountedAt || 0) > 2500) && isSheetBlank(entry)) {
          reloadSheet(nodeId, entry);
        }
        return entry;
      }

      const meta = NODES[nodeId];
      const el = document.createElement("div");
      el.className = "ck-shell-sheet";
      el.dataset.node = nodeId;
      el.style.background = nodeId === "app" ? "#000000" : meta.bg;

      const iframe = document.createElement("iframe");
      iframe.className = "ck-shell-iframe";
      iframe.setAttribute("data-shell-loading", "");
      iframe.title = `CIRKULAR ${nodeId}`;
      iframe.allow = "autoplay; fullscreen; clipboard-read; clipboard-write";
      iframe.src = meta.shellSrc;

      entry = { el, iframe, loaded: false, hasLeft: false, mountedAt: Date.now() };
      iframe.addEventListener("load", () => {
        if (isSheetBlank(entry)) return;
        entry.loaded = true;
        // Reveal after one paint frame over the solid sheet backing to guarantee zero white flash
        requestAnimationFrame(() => {
          iframe.removeAttribute("data-shell-loading");
        });
        // Sync current visibility/sleep state immediately once loaded
        sendState(nodeId, { visible: activeNode === nodeId, autoPlay: nodeId === "radio" && activeNode === nodeId });
      });

      el.appendChild(iframe);
      stage.appendChild(el);
      sheets.set(nodeId, entry);
      return entry;
    }

    function nudgeIframePaint(entry) {
      if (!entry || !entry.iframe) return;
      // Nudge WebKit/Safari compositor to guarantee a fresh paint after WAAPI transform completion
      entry.el.style.transform = "";
      void entry.el.offsetHeight;
    }

    function cancelActiveAnims() {
      for (const anim of activeAnims) {
        try { anim.cancel(); } catch {}
      }
      activeAnims = [];
      backdrop.style.display = "none";
      plane.style.display = "none";
      document.body.classList.remove("ck-shell-gliding-home", "ck-shell-home-exiting", "ck-shell-home-entering");
      homePlane.style.transform = "";
      homePlane.style.visibility = "";
      for (const [id, entry] of sheets) {
        entry.el.style.transform = "";
        entry.el.classList.remove("is-exiting", "is-gliding");
        const isCurrent = id === activeNode;
        entry.el.classList.toggle("is-active", isCurrent);
        if (!isCurrent) {
          sendState(id, {
            visible: false,
            stopAudio:
              (id === "radio" && (activeNode === "tv" || activeNode === "app")) ||
              (id === "app" && (activeNode === "tv" || activeNode === "radio")),
          });
        }
      }
    }

    function finalizeNode(nodeId, prevId) {
      activeNode = nodeId;
      document.body.classList.remove("ck-shell-gliding-home", "ck-shell-home-exiting", "ck-shell-home-entering");
      backdrop.style.display = "none";
      plane.style.display = "none";
      homePlane.style.transform = "";
      homePlane.style.visibility = "";

      const onSubpage = nodeId !== "home";
      document.documentElement.classList.toggle("ck-shell-on-subpage", onSubpage);
      document.body.classList.toggle("ck-shell-on-subpage", onSubpage);
      stage.classList.toggle("is-visible", onSubpage);
      stage.classList.toggle("is-interactive", onSubpage);

      for (const [id, entry] of sheets) {
        entry.el.style.transform = "";
        entry.el.classList.remove("is-exiting", "is-gliding");
        const isCurrent = id === nodeId;
        entry.el.classList.toggle("is-active", isCurrent);
        if (!isCurrent) {
          entry.hasLeft = true;
          // Off-screen GPU sleep! Keep Radio audio playing across non-audio pages,
          // but prevent overlapping streams when switching between Radio, TV, and App.
          sendState(id, {
            visible: false,
            stopAudio:
              (id === "radio" && (nodeId === "tv" || nodeId === "app")) ||
              (id === "app" && (nodeId === "tv" || nodeId === "radio")),
          });
        }
      }

      if (onSubpage) {
        eyeController?.stop?.();
        const curEntry = sheets.get(nodeId);
        if (curEntry?.loaded) {
          curEntry.iframe.removeAttribute("data-shell-loading");
          nudgeIframePaint(curEntry);
        }
        const reenter = Boolean(curEntry?.loaded && curEntry?.hasLeft);
        if (reenter) curEntry.hasLeft = false;
        // Avoid sending a duplicate visible:true message if openNode already dispatched it for this glide
        if (prevId === nodeId || !curEntry?.notifiedVisible) {
          sendState(nodeId, { visible: true, reenter, autoPlay: nodeId === "radio" });
        }
        if (curEntry) curEntry.notifiedVisible = false;
      } else {
        eyeController?.start?.();
      }
    }

    function openNode(targetId, opts = {}) {
      if (!NODES[targetId]) return false;
      const { instant = false, pushHistory = true } = opts;

      // Always sleep Bird's-Eye View if it's still open and we weren't called from its zoom
      if (!instant && window.__ckOverview?.isOpen?.()) {
        window.__ckOverview.close();
      }

      const prevId = activeNode;
      if (prevId === targetId && !activeAnims.length) {
        if (pushHistory && location.pathname + location.hash !== NODES[targetId].publicHref) {
          try { history.pushState({ ckNode: targetId }, "", NODES[targetId].publicHref); } catch {}
        }
        return true;
      }

      const seq = ++transitionSeq;
      cancelActiveAnims();

      if (pushHistory) {
        try {
          history.pushState({ ckNode: targetId }, "", NODES[targetId].publicHref);
        } catch {}
      }

      const targetEntry = targetId !== "home" ? ensureSheet(targetId) : null;
      const prevEntry = prevId !== "home" ? sheets.get(prevId) : null;
      const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (instant || reduceMotion || prevId === targetId) {
        finalizeNode(targetId, prevId);
        return true;
      }

      const fromBg = effectiveBg(prevId);
      const toBg = effectiveBg(targetId);
      const dir = directionBetween(prevId, targetId);
      const geom = DIR_GEOM[dir] || DIR_GEOM["go-ne"];
      const crossColor = fromBg !== toBg;

      if (targetEntry && targetId === "app") {
        targetEntry.el.style.background = toBg;
      }
      if (prevEntry && prevId === "app") {
        prevEntry.el.style.background = fromBg;
      }

      // Prepare layers for pure-color GPU-composited diagonal glide
      stage.classList.add("is-visible");
      // Keep incoming target immediately clickable even mid-glide; never let exiting sheets occlude!
      stage.classList.toggle("is-interactive", targetId !== "home");
      backdrop.style.background = fromBg;
      backdrop.style.display = "block";

      if (crossColor) {
        plane.style.background = toBg;
        plane.style.display = "block";
      } else {
        plane.style.display = "none";
      }

      const outEl = prevId === "home" ? homePlane : prevEntry?.el;
      const inEl = targetId === "home" ? homePlane : targetEntry?.el;

      if (prevId === "home" || targetId === "home") {
        document.body.classList.add("ck-shell-gliding-home");
        document.body.classList.toggle("ck-shell-home-exiting", prevId === "home");
        document.body.classList.toggle("ck-shell-home-entering", targetId === "home");
        homePlane.style.visibility = "visible";
      }
      if (prevEntry) {
        prevEntry.hasLeft = true;
        prevEntry.el.classList.remove("is-active");
        prevEntry.el.classList.add("is-exiting", "is-gliding");
      }
      if (targetEntry) {
        targetEntry.el.classList.remove("is-exiting");
        targetEntry.el.classList.add("is-active", "is-gliding");
        const reenter = Boolean(targetEntry.loaded && targetEntry.hasLeft);
        if (reenter) targetEntry.hasLeft = false;
        targetEntry.notifiedVisible = true;
        sendState(targetId, { visible: true, reenter, autoPlay: targetId === "radio" });
      }
      if (targetId === "home") {
        eyeController?.start?.();
      }

      // Update activeNode immediately so rapid interrupts always animate from the latest target
      activeNode = targetId;

      const animOpts = { duration: DUR, easing: EASE, fill: "both" };
      const anims = [];

      if (outEl) {
        anims.push(outEl.animate(
          [{ transform: "translate3d(0, 0, 0)" }, { transform: geom.outTo }],
          animOpts
        ));
      }
      if (inEl) {
        anims.push(inEl.animate(
          [{ transform: geom.inFrom }, { transform: "translate3d(0, 0, 0)" }],
          animOpts
        ));
      }
      if (crossColor) {
        anims.push(plane.animate(
          [{ transform: geom.planeFrom }, { transform: geom.planeTo }],
          animOpts
        ));
      }

      activeAnims = anims;

      Promise.all(anims.map((a) => a.finished.catch(() => {}))).then(() => {
        if (transitionSeq !== seq) return;
        activeAnims = [];
        for (const a of anims) {
          try { a.cancel(); } catch {}
        }
        finalizeNode(targetId, prevId);
      });

      return true;
    }

    function goHome(opts = {}) {
      return openNode("home", { pushHistory: true, ...opts });
    }

    // Intercept clicks on Home's 8 nav links for 0ms persistent canvas glides!
    if (navEl) {
      navEl.addEventListener("click", (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const link = e.target.closest("a[data-node]");
        if (!link) return;
        const nodeId = link.dataset.node;
        if (!nodeId || !NODES[nodeId]) return;
        e.preventDefault();
        e.stopPropagation();
        openNode(nodeId, { pushHistory: true });
      }, true);
    }

    // Support browser Back/Forward seamlessly across the persistent canvas
    try {
      if (!history.state?.ckNode) {
        history.replaceState({ ckNode: "home" }, "", location.pathname + location.search + location.hash);
      }
    } catch {}

    window.addEventListener("popstate", (e) => {
      const target = e.state?.ckNode || "home";
      if (NODES[target]) {
        openNode(target, { pushHistory: false });
      }
    });

    const api = {
      openNode,
      goHome,
      getActiveNode: () => activeNode,
      ensureSheet,
    };

    window.__ckShell = api;
    return api;
  }

  window.CirkularShell = {
    create: createCirkularShell,
  };
})();
