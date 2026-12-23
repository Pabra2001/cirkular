// CIRKULAR — Minimal Full-Length Radial Bird's-Eye View + Live Transparency Field
// Clicking the Study #04 oval zooms the live homepage out to the center node and reveals
// all 9 live interfaces at their true full vertical lengths with outer phosphor-green
// schematic traces showing real sources, data flow, live browser storage, and zero-tracking proof.
(() => {
  const FRAME_W = 1280;
  const SVG_PAD_X = 900;
  const SVG_PAD_Y = 720;

  // Single audited source of truth for every interface's real sources, data flow, storage, and tracking.
  const TRANSPARENCY_SPECS = {
    app: {
      dirDesktop: "west",
      dirPortrait: "west",
      sourcesText: "Embeds live CIRKULAR tools inside one frame. No extra upstream API.",
      links: [
        { label: "→ tv", jumpNode: "tv" },
        { label: "→ radio", jumpNode: "radio" },
        { label: "→ now", jumpNode: "now" },
        { label: "→ wire", jumpNode: "wire" },
        { label: "→ archive", jumpNode: "archive" },
      ],
      dataText: "Always launches on TV. Pauses off-screen WebGL at 0% GPU.",
      storageKeys: [],
      storagePrefixes: [],
      storageNote: "Clears legacy ck_mobile_mode key. Stores nothing.",
      trackingText: "None. 0 cookies · 0 analytics · 0 third-party scripts.",
    },
    now: {
      dirDesktop: "north",
      dirPortrait: "north",
      sourcesText: "Public cultural calendars and venue listings by zone.",
      links: [
        { label: "↗ /api/now", href: "/api/now?zone=ithaca" },
        { label: "↗ events.cornell.edu", href: "https://events.cornell.edu" },
        { label: "↗ events.nyu.edu", href: "https://events.nyu.edu" },
        { label: "↗ ra.co", href: "https://ra.co" },
        { label: "↗ pioneerworks.org", href: "https://pioneerworks.org" },
        { label: "↗ nycgovparks.org", href: "https://www.nycgovparks.org" },
      ],
      dataText: "Event times and public venue coords only. + POST publishes that public listing.",
      storageKeys: [],
      storagePrefixes: ["ck_now_posts_"],
      storageNote: "Saves only events you personally post locally in this browser.",
      trackingText: "Zero GPS · zero background location · 0 cookies · 0 trackers.",
    },
    archive: {
      dirDesktop: "north",
      dirPortrait: "north-east",
      sourcesText: "Open-access public museum collections via stateless Worker.",
      links: [
        { label: "↗ /api/history", href: "/api/history" },
        { label: "↗ collections.vam.ac.uk", href: "https://collections.vam.ac.uk" },
        { label: "↗ clevelandart.org", href: "https://www.clevelandart.org" },
        { label: "↗ open.smk.dk", href: "https://open.smk.dk" },
        { label: "↗ commons.wikimedia.org", href: "https://commons.wikimedia.org" },
        { label: "↗ sketchfab.com", href: "https://sketchfab.com" },
      ],
      dataText: "Passes recent artwork IDs only to skip repeats. Nothing saved on any server.",
      storageKeys: ["ck_archive_seen"],
      storagePrefixes: [],
      storageNote: "Saved locally on this device only to avoid repeating artworks you already saw.",
      trackingText: "None. 0 cookies · 0 analytics · 0 user profiles.",
    },
    tv: {
      dirDesktop: "east",
      dirPortrait: "east",
      sourcesText: "Public-domain cinema, avant-garde film, and video art from Internet Archive + Wikipedia movement tags.",
      links: [
        { label: "↗ archive.org", href: "https://archive.org" },
        { label: "↗ /api/tv?list=1", href: "/api/tv?list=1" },
      ],
      dataText: "Passes recent film IDs only to skip repeats. Zero watch history saved on any server.",
      storageKeys: ["ck_tv_seen_v1"],
      storagePrefixes: [],
      storageNote: "Saved locally on this device only to keep the dial fresh and skip films you already saw.",
      trackingText: "None. 0 cookies · 0 server watch history · 0 ad scripts.",
    },
    manifesto: {
      dirDesktop: "west",
      dirPortrait: "west",
      sourcesText: "Static HTML served directly from /world#manifesto. Zero external fetches.",
      links: [
        { label: "↗ /world#manifesto", href: "/world#manifesto" },
      ],
      dataText: "Zero network requests sent after page load.",
      storageKeys: [],
      storagePrefixes: [],
      storageNote: "Stores nothing in browser storage.",
      trackingText: "None. 0 cookies · 0 analytics · 0 trackers.",
    },
    marketplace: {
      dirDesktop: "east",
      dirPortrait: "east",
      sourcesText: "Secondhand listings across independent shops and resale indexes via Worker.",
      links: [
        { label: "↗ /api/source", href: "/api/source?q=chair" },
        { label: "↗ api.ebay.com", href: "https://www.ebay.com" },
        { label: "↗ poshmark.com", href: "https://poshmark.com" },
        { label: "↗ shopgoodwill.com", href: "https://shopgoodwill.com" },
        { label: "↗ 2ndstreetusa.com", href: "https://ec.2ndstreetusa.com" },
        { label: "↗ frontgeneralstore.com", href: "https://frontgeneralstore.com" },
      ],
      dataText: "Sends search terms to /api/source and returns listings. No search log kept.",
      storageKeys: [],
      storagePrefixes: [],
      storageNote: "Stores nothing in browser storage.",
      trackingText: "None. 0 cookies · 0 affiliate pixels · 0 ad retargeting.",
    },
    radio: {
      dirDesktop: "west",
      dirPortrait: "west",
      sourcesText: "Direct public Icecast/Shoutcast audio from independent community stations.",
      links: [
        { label: "↗ /api/radio?meta=1", href: "/api/radio?meta=1" },
        { label: "↗ nts.live", href: "https://www.nts.live" },
        { label: "↗ wfmu.org", href: "https://wfmu.org" },
        { label: "↗ radiofrance.fr", href: "https://www.radiofrance.fr" },
        { label: "↗ somafm.com", href: "https://somafm.com" },
        { label: "↗ cashmereradio.com", href: "https://cashmereradio.com" },
      ],
      dataText: "Streams live audio via native <audio> element. Zero listening telemetry.",
      storageKeys: ["ck_radio_station", "ck_radio_deck_v5", "ck_radio_seen_v2"],
      storagePrefixes: [],
      storageNote: "Remembers last station and local shuffle deck on this device only.",
      trackingText: "None. 0 cookies · 0 listening profile · 0 third-party analytics.",
    },
    plugin: {
      dirDesktop: "south",
      dirPortrait: "south",
      sourcesText: "Downloadable Chrome extension and macOS desktop widgets.",
      links: [
        { label: "↗ cirkular-extension.zip", href: "/cirkular-extension.zip" },
        { label: "↗ cirkular-mac.zip", href: "/cirkular-mac.zip" },
        { label: "↗ install-mac.sh", href: "/install-mac.sh" },
      ],
      dataText: "Reads active product title locally and queries /api/source only on demand.",
      storageKeys: [],
      storagePrefixes: [],
      storageNote: "Web page stores nothing; extension state stays local.",
      trackingText: "None. Zero browsing history uploaded · zero telemetry.",
    },
    wire: {
      dirDesktop: "east",
      dirPortrait: "east",
      sourcesText: "Contemporary essays paired with Wikisource texts, Wikipedia concept links, and open museum plates.",
      links: [
        { label: "↗ /api/wire", href: "/api/wire" },
        { label: "↗ en.wikisource.org", href: "https://en.wikisource.org" },
        { label: "↗ en.wikipedia.org", href: "https://en.wikipedia.org" },
        { label: "↗ collections.vam.ac.uk", href: "https://collections.vam.ac.uk" },
        { label: "↗ clevelandart.org", href: "https://www.clevelandart.org" },
        { label: "↗ commons.wikimedia.org", href: "https://commons.wikimedia.org" },
      ],
      dataText: "Passes recent essay and plate IDs only to skip repeats. Nothing saved on any server.",
      storageKeys: ["ck_wire_seen_v2", "ck_wire_seen_v1", "ck_wire_seen_then_v1", "ck_wire_seen_art_v1", "ck_wire_avoid_v1"],
      storagePrefixes: [],
      storageNote: "Saved locally on this device only so your next deck stays fresh and skips stories you already read.",
      trackingText: "None. 0 cookies · 0 analytics beacons · 0 third-party scripts.",
    },
  };

  function getLocalCenterInNode(el, container) {
    let x = el.offsetWidth * 0.5;
    let y = el.offsetHeight * 0.5;
    let cur = el;
    while (cur && cur !== container) {
      x += cur.offsetLeft;
      y += cur.offsetTop;
      cur = cur.offsetParent;
    }
    return { x, y };
  }

  function getCookieCount() {
    try {
      const raw = (document.cookie || "").trim();
      if (!raw) return 0;
      return raw.split(";").filter((c) => c.trim().length > 0).length;
    } catch {
      return 0;
    }
  }

  function findSpecStorageKeys(spec) {
    const found = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        const exactMatch = spec.storageKeys.includes(k);
        const prefixMatch = spec.storagePrefixes.some((p) => k.startsWith(p));
        if (exactMatch || prefixMatch) found.push(k);
      }
    } catch {}
    return found.sort();
  }

  function findAllCirkularStorageKeys() {
    const found = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("ck_")) found.push(k);
      }
    } catch {}
    return found.sort();
  }

  function clearKeys(keys) {
    try {
      for (const k of keys) localStorage.removeItem(k);
    } catch {}
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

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
        { id: "now",         label: "now",         tone: "dark", href: "/now/",               embedSrc: "/now/?embed=overview",               x: 560,  y: 42,  w: 340, defaultDocH: 800, fullLength: false, bend: -10 },
        { id: "archive",     label: "archive",     tone: "dark", href: "/world#catalog-intro", embedSrc: "/world?embed=overview#catalog-intro", x: 1020, y: 48,  w: 340, defaultDocH: 800, fullLength: false, bend: 16 },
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
        { id: "now",         label: "now",         tone: "dark", href: "/now/",               embedSrc: "/now/?embed=overview",               x: 264, y: 26,   w: 252, defaultDocH: 800, fullLength: false, bend: 0 },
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
    const touchOverview = matchMedia("(pointer: coarse)").matches;
    let touchPreviewId = null;

    let activePreset = isPortraitViewport() ? PRESETS.portrait : PRESETS.desktop;
    let worldBounds = { minX: 0, minY: 0, maxX: 2000, maxY: 1200 };
    let expandedBounds = { minX: -480, minY: -360, maxX: 2480, maxY: 1620 };
    let baseScale = 1;
    let baseCenterX = activePreset.hubCx;
    let baseCenterY = activePreset.hubCy;
    let userZoom = 1;
    let userPanX = 0;
    let userPanY = 0;

    let focusedBranchId = null;
    let hoveredNodeId = null;
    let hoverClearTimer = 0;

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

    const ZOOM_MIN = 0.75;
    const ZOOM_MAX = 4.2;

    overlay.innerHTML = `
      <div class="ck-ov-hud">
        <button type="button" class="ck-ov-inspect-btn" id="ck-ov-inspect" aria-label="Zoom closer to inspect">inspect</button>
        <button type="button" class="ck-ov-esc" id="ck-ov-close" aria-label="Return to CIRKULAR">esc</button>
      </div>
      <div class="ck-ov-zoom-rail" id="ck-ov-zoom-rail" aria-label="Zoom level">
        <button type="button" class="ck-ov-zoom-step" id="ck-ov-zoom-in" aria-label="Zoom in">+</button>
        <div class="ck-ov-zoom-track" id="ck-ov-zoom-track" role="slider" tabindex="0" aria-label="Canvas zoom" aria-orientation="vertical" aria-valuemin="75" aria-valuemax="420" aria-valuenow="100">
          ${Array.from({ length: 17 }, (_, i) => `<span class="ck-ov-zoom-tick${i % 4 === 0 ? " is-major" : ""}"></span>`).join("")}
          <span class="ck-ov-zoom-thumb" id="ck-ov-zoom-thumb"></span>
        </div>
        <button type="button" class="ck-ov-zoom-step" id="ck-ov-zoom-out" aria-label="Zoom out">−</button>
        <span class="ck-ov-zoom-readout" id="ck-ov-zoom-readout">1.0×</span>
      </div>
      <div class="ck-ov-viewport" id="ck-ov-viewport">
        <div class="ck-ov-world" id="ck-ov-world">
          <svg class="ck-ov-svg" id="ck-ov-svg" aria-hidden="true"></svg>
          <button type="button" class="ck-ov-center-hit" id="ck-ov-center-hit" aria-label="Return to CIRKULAR home"></button>
        </div>
      </div>
      <div class="ck-ov-legend">
        ${touchOverview ? "" : `<span class="ck-ov-legend-group ck-ov-legend-hint">
          <span><b>click board</b> open</span>
          <span><b>click ● dot</b> inspect</span>
          <span><b>click ↗</b> source</span>
          <span><b>drag</b> move</span>
        </span>`}
        <span class="ck-ov-legend-group">
          ${touchOverview ? "" : `<span><b>○</b> source</span>
          <span><b>◎</b> data</span>
          <span><b>●</b> live storage</span>
          <span><b>⊘</b> zero tracking</span>`}
          <span class="ck-ov-legend-live" id="ck-ov-live-summary"></span>
        </span>
      </div>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(overlay);

    const viewport = overlay.querySelector("#ck-ov-viewport");
    const world = overlay.querySelector("#ck-ov-world");
    const svg = overlay.querySelector("#ck-ov-svg");
    const inspectBtn = overlay.querySelector("#ck-ov-inspect");
    const zoomRail = overlay.querySelector("#ck-ov-zoom-rail");
    const zoomTrack = overlay.querySelector("#ck-ov-zoom-track");
    const zoomThumb = overlay.querySelector("#ck-ov-zoom-thumb");
    const zoomReadout = overlay.querySelector("#ck-ov-zoom-readout");
    const zoomInBtn = overlay.querySelector("#ck-ov-zoom-in");
    const zoomOutBtn = overlay.querySelector("#ck-ov-zoom-out");
    const closeBtn = overlay.querySelector("#ck-ov-close");
    const centerHit = overlay.querySelector("#ck-ov-center-hit");
    const liveSummaryEl = overlay.querySelector("#ck-ov-live-summary");

    const boardMap = new Map();
    const tetherMap = new Map();
    const traceMap = new Map();
    const inspectDotMap = new Map();
    const tnodeMap = new Map();
    const tnodeRects = new Map();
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

    function renderStorageBranch(id) {
      const spec = TRANSPARENCY_SPECS[id];
      const nodeEl = tnodeMap.get(id);
      if (!spec || !nodeEl) return;
      const slot = nodeEl.querySelector("[data-storage-slot]");
      if (!slot) return;

      const keys = findSpecStorageKeys(spec);
      const cookies = getCookieCount();
      const hasDeclaredKeys = spec.storageKeys.length > 0 || spec.storagePrefixes.length > 0;
      const symKind = keys.length > 0 || hasDeclaredKeys ? "storage" : "zero";

      if (keys.length > 0) {
        slot.innerHTML = `
          <span class="ck-ov-tanchor" data-sym="${symKind}" aria-hidden="true"></span>
          <div class="ck-ov-tkicker">03 · stored on your device <span class="ck-ov-tlive">LIVE · ${keys.length} ${keys.length === 1 ? "KEY" : "KEYS"}</span></div>
          <div class="ck-ov-tcopy">Stays in this browser only, never synced.</div>
          <div class="ck-ov-tkeys">${keys.map((k) => escapeHtml(k)).join(" · ")}</div>
          <div class="ck-ov-tsub">${escapeHtml(spec.storageNote)}<button type="button" class="ck-ov-tclear" data-clear-node="${escapeHtml(id)}">[clear ${escapeHtml(id)} storage]</button></div>
        `;
      } else {
        slot.innerHTML = `
          <span class="ck-ov-tanchor" data-sym="${symKind}" aria-hidden="true"></span>
          <div class="ck-ov-tkicker">03 · stored on your device <span class="ck-ov-tlive">LIVE · 0 KEYS</span></div>
          <div class="ck-ov-tcopy">${hasDeclaredKeys ? "0 active keys in this browser right now." : escapeHtml(spec.storageNote)}</div>
          ${hasDeclaredKeys ? `<div class="ck-ov-tsub">${escapeHtml(spec.storageNote)}</div>` : ""}
        `;
      }

      const trackSlot = nodeEl.querySelector("[data-tracking-live]");
      if (trackSlot) {
        trackSlot.textContent = `live check: document.cookie has ${cookies} ${cookies === 1 ? "cookie" : "cookies"}`;
      }
    }

    function refreshLiveStorageUI() {
      for (const id of Object.keys(TRANSPARENCY_SPECS)) {
        renderStorageBranch(id);
      }
      if (liveSummaryEl) {
        const allKeys = findAllCirkularStorageKeys();
        const clearButton = allKeys.length > 0
          ? `<button type="button" class="ck-ov-tclear" data-clear-all="1">[clear all]</button>` : "";
        const counts = touchOverview ? "" : `· ${getCookieCount()} cookies · ${allKeys.length} local ${allKeys.length === 1 ? "key" : "keys"}`;
        liveSummaryEl.innerHTML = counts + clearButton;
      }
    }

    function buildTransparencyDom() {
      PRESETS.desktop.satellites.forEach((sat) => {
        const spec = TRANSPARENCY_SPECS[sat.id];
        if (!spec) return;

        // Welded outer inspect trigger dot on each board's exterior perimeter
        const dotBtn = document.createElement("button");
        dotBtn.type = "button";
        dotBtn.className = "ck-ov-inspect-dot";
        dotBtn.dataset.node = sat.id;
        dotBtn.setAttribute("aria-label", `Inspect ${sat.label} sources, data, storage, and tracking`);
        dotBtn.title = `Inspect ${sat.label}`;
        dotBtn.addEventListener("pointerenter", () => scheduleHoverNode(sat.id));
        dotBtn.addEventListener("pointerleave", () => scheduleHoverClear());
        dotBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (dragMoved) return;
          if (focusedBranchId === sat.id) {
            resetToFullMap();
          } else {
            focusBranch(sat.id);
          }
        });
        world.appendChild(dotBtn);
        inspectDotMap.set(sat.id, dotBtn);

        // Boxless direct-on-canvas green transparency cluster (one word title straight to sources)
        const tnode = document.createElement("div");
        tnode.className = "ck-ov-tnode";
        tnode.dataset.node = sat.id;
        tnode.setAttribute("aria-label", `${sat.label} transparency details`);

        const linksHtml = (spec.links || []).map((lk) => {
          if (lk.jumpNode) {
            return `<button type="button" class="ck-ov-tlink" data-jump-node="${escapeHtml(lk.jumpNode)}">${escapeHtml(lk.label)}</button>`;
          }
          return `<a class="ck-ov-tlink" href="${escapeHtml(lk.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(lk.label)}</a>`;
        }).join("");

        tnode.innerHTML = `
          <div class="ck-ov-tnode-head">
            <span class="ck-ov-tnode-title"><b>${escapeHtml(sat.label)}</b></span>
          </div>
          <div class="ck-ov-tbranch">
            <span class="ck-ov-tanchor" data-sym="source" aria-hidden="true"></span>
            <div class="ck-ov-tkicker">01 · sources</div>
            <div class="ck-ov-tcopy">${escapeHtml(spec.sourcesText)}</div>
            ${linksHtml ? `<div class="ck-ov-tlinks">${linksHtml}</div>` : ""}
          </div>
          <div class="ck-ov-tbranch">
            <span class="ck-ov-tanchor" data-sym="data" aria-hidden="true"></span>
            <div class="ck-ov-tkicker">02 · data used</div>
            <div class="ck-ov-tcopy">${escapeHtml(spec.dataText)}</div>
          </div>
          <div class="ck-ov-tbranch" data-storage-slot="1"></div>
          <div class="ck-ov-tbranch">
            <span class="ck-ov-tanchor" data-sym="zero" aria-hidden="true"></span>
            <div class="ck-ov-tkicker">04 · tracking</div>
            <div class="ck-ov-tcopy">${escapeHtml(spec.trackingText)}</div>
            <div class="ck-ov-tsub" data-tracking-live="1"></div>
          </div>
        `;

        tnode.addEventListener("pointerenter", () => scheduleHoverNode(sat.id));
        tnode.addEventListener("pointerleave", () => scheduleHoverClear());
        tnode.addEventListener("click", (e) => {
          e.stopPropagation();
          const clearBtn = e.target.closest("[data-clear-node]");
          if (clearBtn) {
            const targetId = clearBtn.getAttribute("data-clear-node");
            const targetSpec = TRANSPARENCY_SPECS[targetId];
            if (targetSpec) {
              clearKeys(findSpecStorageKeys(targetSpec));
              refreshLiveStorageUI();
              layoutBoardsAndTethers();
            }
            return;
          }
          const jumpBtn = e.target.closest("[data-jump-node]");
          if (jumpBtn) {
            const targetId = jumpBtn.getAttribute("data-jump-node");
            if (targetId && stateById.has(targetId)) {
              focusBranch(targetId);
            }
            return;
          }
          if (!e.target.closest("a, button") && !dragMoved) {
            if (focusedBranchId !== sat.id) focusBranch(sat.id);
          }
        });

        world.appendChild(tnode);
        tnodeMap.set(sat.id, tnode);
      });

      liveSummaryEl?.addEventListener("click", (e) => {
        const clearAllBtn = e.target.closest("[data-clear-all]");
        if (!clearAllBtn) return;
        e.stopPropagation();
        clearKeys(findAllCirkularStorageKeys());
        refreshLiveStorageUI();
        layoutBoardsAndTethers();
      });

      refreshLiveStorageUI();
    }

    function appendAnchorSymbol(el, parent, x, y, kind) {
      const fx = x.toFixed(1);
      const fy = y.toFixed(1);
      if (kind === "storage") {
        parent.appendChild(el("circle", {
          cx: fx,
          cy: fy,
          r: "4.2",
          fill: "#acff07",
          stroke: "#050604",
          "stroke-width": "1.2",
        }));
      } else if (kind === "data") {
        parent.appendChild(el("circle", {
          cx: fx,
          cy: fy,
          r: "4.4",
          fill: "#050604",
          stroke: "#acff07",
          "stroke-width": "1.45",
        }));
        parent.appendChild(el("circle", {
          cx: fx,
          cy: fy,
          r: "1.6",
          fill: "#acff07",
        }));
      } else if (kind === "zero") {
        parent.appendChild(el("circle", {
          cx: fx,
          cy: fy,
          r: "4.5",
          fill: "#050604",
          stroke: "#acff07",
          "stroke-width": "1.45",
        }));
        parent.appendChild(el("line", {
          x1: (x - 3.1).toFixed(1),
          y1: (y + 3.1).toFixed(1),
          x2: (x + 3.1).toFixed(1),
          y2: (y - 3.1).toFixed(1),
          stroke: "#acff07",
          "stroke-width": "1.45",
        }));
      } else {
        // source: crisp open ring
        parent.appendChild(el("circle", {
          cx: fx,
          cy: fy,
          r: "4.4",
          fill: "#050604",
          stroke: "#acff07",
          "stroke-width": "1.5",
        }));
      }
    }

    function layoutBoardsAndTethers() {
      rebuildStateForPreset();
      const hub = resolveVerticalClearance();
      const isPortrait = activePreset === PRESETS.portrait;

      const ns = "http://www.w3.org/2000/svg";
      const el = (tag, attrs = {}) => {
        const node = document.createElementNS(ns, tag);
        for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
        return node;
      };

      const totalW = Math.max(820, worldBounds.maxX + 40);
      const totalH = Math.max(1200, worldBounds.maxY + 40);
      const svgW = totalW + SVG_PAD_X * 2;
      const svgH = totalH + SVG_PAD_Y * 2;
      svg.style.left = `${-SVG_PAD_X}px`;
      svg.style.top = `${-SVG_PAD_Y}px`;
      svg.setAttribute("width", String(svgW));
      svg.setAttribute("height", String(svgH));
      svg.setAttribute("viewBox", `${-SVG_PAD_X} ${-SVG_PAD_Y} ${svgW} ${svgH}`);
      svg.replaceChildren();
      tetherMap.clear();
      traceMap.clear();
      tnodeRects.clear();

      // 1. Position satellite boards and inner hub tethers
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

        const dotR = isPortrait ? 3.2 : 3.6;
        g.appendChild(el("circle", { class: "ck-ov-node-dot", cx: p0.x.toFixed(1), cy: p0.y.toFixed(1), r: dotR }));
        g.appendChild(el("circle", { class: "ck-ov-node-dot", cx: p1.x.toFixed(1), cy: p1.y.toFixed(1), r: dotR }));

        svg.appendChild(g);
        tetherMap.set(sat.id, g);
      });

      // 2. Position outer transparency node clusters & wire every line directly into its 4 branch dots
      const nodeW = isPortrait ? 310 : 356;
      const gapSide = isPortrait ? 78 : 104;
      const gapVert = isPortrait ? 66 : 74;

      let westFloorY = -Infinity;
      let eastFloorY = -Infinity;

      const orderedIds = ["app", "now", "archive", "tv", "manifesto", "marketplace", "radio", "wire", "plugin"];

      let expMinX = worldBounds.minX;
      let expMaxX = worldBounds.maxX;
      let expMinY = worldBounds.minY;
      let expMaxY = worldBounds.maxY;

      orderedIds.forEach((id, idx) => {
        const st = stateById.get(id);
        const spec = TRANSPARENCY_SPECS[id];
        const tnode = tnodeMap.get(id);
        const dotBtn = inspectDotMap.get(id);
        if (!st || !spec || !tnode) return;

        const dir = isPortrait ? spec.dirPortrait : spec.dirDesktop;
        tnode.dataset.side = dir;
        tnode.style.width = `${nodeW}px`;
        const measuredH = Math.max(220, tnode.offsetHeight || 260);

        let nx = 0;
        let ny = 0;
        let edgeX = 0;
        let edgeY = 0;

        if (dir === "west") {
          nx = st.x - gapSide - nodeW;
          ny = Math.max(st.y - 24, westFloorY);
          westFloorY = ny + measuredH + 40;
          edgeX = st.x;
          edgeY = st.y + Math.min(st.h * 0.45, 118);
        } else if (dir === "east") {
          nx = st.x + st.w + gapSide;
          ny = Math.max(st.y - 24, eastFloorY);
          eastFloorY = ny + measuredH + 40;
          edgeX = st.x + st.w;
          edgeY = st.y + Math.min(st.h * 0.45, 118);
        } else if (dir === "north") {
          const offsetX = id === "now" ? (isPortrait ? -30 : -32) : (isPortrait ? 20 : 28);
          nx = st.x + offsetX;
          ny = st.y - gapVert - measuredH;
          edgeX = st.x + st.w * 0.5;
          edgeY = st.y;
        } else if (dir === "north-east") {
          const nowSt = stateById.get("now");
          const topRefY = nowSt ? nowSt.y : st.y;
          nx = st.x + st.w + 54;
          ny = topRefY - gapVert - measuredH;
          edgeX = st.x + st.w;
          edgeY = st.y + 34;
        } else {
          // south (plugin)
          nx = st.x + (st.w - nodeW) * 0.5;
          ny = st.y + st.h + gapVert;
          edgeX = st.x + st.w * 0.5;
          edgeY = st.y + st.h;
        }

        tnode.style.left = `${nx.toFixed(1)}px`;
        tnode.style.top = `${ny.toFixed(1)}px`;
        tnodeRects.set(id, { x: nx, y: ny, w: nodeW, h: measuredH, dir });

        expMinX = Math.min(expMinX, nx - 44);
        expMaxX = Math.max(expMaxX, nx + nodeW + 44);
        expMinY = Math.min(expMinY, ny - 36);
        expMaxY = Math.max(expMaxY, ny + measuredH + 44);

        if (dotBtn) {
          dotBtn.style.left = `${edgeX.toFixed(1)}px`;
          dotBtn.style.top = `${edgeY.toFixed(1)}px`;
        }

        // Measure the EXACT unscaled center of each branch's .ck-ov-tanchor socket
        const anchors = [...tnode.querySelectorAll(".ck-ov-tanchor")].map((aEl) => {
          const loc = getLocalCenterInNode(aEl, tnode);
          return {
            x: nx + loc.x,
            y: ny + loc.y,
            sym: aEl.dataset.sym || "source",
          };
        });

        const traceG = el("g", { class: "ck-ov-trace-group", "data-node": id });

        if (anchors.length > 0) {
          if (dir === "west" || dir === "east") {
            // Direct fan-out curves from board outer edge dot straight into each of the 4 branch dots
            anchors.forEach((pt, bIdx) => {
              const midX = (edgeX + pt.x) * 0.5;
              const d = `M ${edgeX.toFixed(1)} ${edgeY.toFixed(1)} C ${midX.toFixed(1)} ${edgeY.toFixed(1)}, ${midX.toFixed(1)} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
              traceG.appendChild(el("path", {
                class: "ck-ov-trace-base",
                d,
                opacity: bIdx === 0 ? "0.92" : "0.66",
              }));
              if (bIdx === 0 || bIdx === 2) {
                const tPulse = el("path", { class: "ck-ov-trace-pulse", d });
                tPulse.style.animationDelay = `${(-idx * 0.35 - bIdx * 0.4).toFixed(2)}s`;
                traceG.appendChild(tPulse);
              }
            });
          } else {
            // North / south / north-east: clean outer rail beside the left-side branch dots, zero text overlap
            const railX = nx - 22;
            const firstY = anchors[0].y;
            const lastY = anchors[anchors.length - 1].y;
            const entryY = dir === "south" ? firstY : lastY;

            // Smooth trunk from board welded edge dot cleanly outside text box into the outer rail
            const kneeY = dir === "south"
              ? Math.min(ny - 18, (edgeY + ny) * 0.5)
              : Math.max(ny + measuredH + 20, (edgeY + ny + measuredH) * 0.5);
            const dTrunk = dir === "north-east"
              ? `M ${edgeX.toFixed(1)} ${edgeY.toFixed(1)} C ${(railX - 18).toFixed(1)} ${edgeY.toFixed(1)}, ${railX.toFixed(1)} ${(entryY + 34).toFixed(1)}, ${railX.toFixed(1)} ${entryY.toFixed(1)}`
              : `M ${edgeX.toFixed(1)} ${edgeY.toFixed(1)} C ${edgeX.toFixed(1)} ${kneeY.toFixed(1)}, ${railX.toFixed(1)} ${kneeY.toFixed(1)}, ${railX.toFixed(1)} ${entryY.toFixed(1)}`;

            // Continuous spine running cleanly alongside all 4 branch dots
            const dSpine = `M ${railX.toFixed(1)} ${firstY.toFixed(1)} L ${railX.toFixed(1)} ${lastY.toFixed(1)}`;
            traceG.appendChild(el("path", { class: "ck-ov-trace-base", d: dTrunk, opacity: "0.86" }));
            traceG.appendChild(el("path", { class: "ck-ov-trace-base", d: dSpine, opacity: "0.72" }));

            const tPulse = el("path", { class: "ck-ov-trace-pulse", d: dTrunk });
            tPulse.style.animationDelay = `${(-idx * 0.35).toFixed(2)}s`;
            traceG.appendChild(tPulse);

            // Short horizontal curves plugging rail directly into every branch dot
            anchors.forEach((pt) => {
              const dStub = `M ${railX.toFixed(1)} ${pt.y.toFixed(1)} L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
              traceG.appendChild(el("path", { class: "ck-ov-trace-base", d: dStub, opacity: "0.78" }));
            });
          }

          // Render crisp SVG terminal symbol dead-center on every anchor socket
          anchors.forEach((pt) => {
            appendAnchorSymbol(el, traceG, pt.x, pt.y, pt.sym);
          });
        }

        svg.appendChild(traceG);
        traceMap.set(id, traceG);
      });

      expandedBounds = {
        minX: expMinX,
        minY: expMinY,
        maxX: expMaxX,
        maxY: expMaxY,
      };

      syncHighlightState();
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
          <div class="ck-ov-board-stage">${touchOverview
            ? `<span class="ck-ov-board-placeholder" aria-hidden="true"><i></i>.${sat.label}</span>` : ""}</div>
        `;

        board.addEventListener("pointerenter", () => scheduleHoverNode(sat.id));
        board.addEventListener("pointerleave", () => scheduleHoverClear());
        board.addEventListener("focus", () => scheduleHoverNode(sat.id));
        board.addEventListener("blur", () => scheduleHoverClear());
        board.addEventListener("click", (e) => {
          e.stopPropagation();
          if (dragMoved) return;
          const st = stateById.get(sat.id);
          if (st) enterBoard(st.sat, board);
        });

        world.appendChild(board);
        boardMap.set(sat.id, board);
      });

      buildTransparencyDom();
      layoutBoardsAndTethers();
    }

    function syncHighlightState() {
      if (isEntering) return;
      const activeId = hoveredNodeId || focusedBranchId || null;
      const hasHover = Boolean(hoveredNodeId);
      const hasFocus = Boolean(focusedBranchId);

      world.classList.toggle("has-hover", hasHover);
      world.classList.toggle("has-focus", hasFocus);
      overlay.classList.toggle("has-branch-focus", hasFocus);

      for (const [id, b] of boardMap) {
        b.classList.toggle("is-hovered", hasHover && id === hoveredNodeId);
        b.classList.toggle("is-focused", hasFocus && id === focusedBranchId);
      }
      for (const [id, g] of tetherMap) {
        g.classList.toggle("is-active", Boolean(activeId && id === activeId));
      }
      for (const [id, g] of traceMap) {
        g.classList.toggle("is-active", Boolean(activeId && id === activeId));
      }
      for (const [id, dot] of inspectDotMap) {
        dot.classList.toggle("is-active", Boolean(activeId && id === activeId));
      }
      for (const [id, tn] of tnodeMap) {
        tn.classList.toggle("is-active", Boolean(activeId && id === activeId));
      }

      eyeController?.setFocusNode(activeId);
    }

    function syncInspectHudButton() {
      if (inspectBtn) {
        const zoomedIn = Boolean(focusedBranchId) || userZoom > 1.22 || Math.abs(userPanX) > 70 || Math.abs(userPanY) > 70;
        inspectBtn.textContent = zoomedIn ? "full map" : "inspect";
        inspectBtn.classList.toggle("is-active", zoomedIn);
        inspectBtn.setAttribute("aria-label", zoomedIn ? "Zoom out to full map" : "Zoom closer to inspect and explore");
      }
      if (zoomThumb) {
        // Logarithmic feel so 1×..2× has generous travel just like hardware lenses
        const t = Math.max(0, Math.min(1, Math.log(userZoom / ZOOM_MIN) / Math.log(ZOOM_MAX / ZOOM_MIN)));
        const topPct = (1 - t) * 100;
        zoomThumb.style.top = `${topPct.toFixed(1)}%`;
      }
      if (zoomReadout) {
        zoomReadout.textContent = `${userZoom.toFixed(1)}×`;
      }
      if (zoomTrack) {
        zoomTrack.setAttribute("aria-valuenow", String(Math.round(userZoom * 100)));
      }
    }

    function scheduleHoverNode(nodeId) {
      clearTimeout(hoverClearTimer);
      hoveredNodeId = nodeId;
      syncHighlightState();
    }

    function scheduleHoverClear() {
      clearTimeout(hoverClearTimer);
      hoverClearTimer = setTimeout(() => {
        hoveredNodeId = null;
        syncHighlightState();
      }, 95);
    }

    function setHoveredNode(nodeId) {
      clearTimeout(hoverClearTimer);
      hoveredNodeId = nodeId;
      syncHighlightState();
    }

    function panToWorldBox(box, padPx = 52, maxZoom = 3.2) {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const boxW = Math.max(80, box.maxX - box.minX);
      const boxH = Math.max(80, box.maxY - box.minY);
      const targetScale = Math.min(
        Math.max(120, vw - padPx * 2) / boxW,
        Math.max(120, vh - padPx * 2) / boxH
      );
      const clampedZoom = Math.max(0.55, Math.min(maxZoom, targetScale / Math.max(1e-4, baseScale)));
      const totalScale = baseScale * clampedZoom;
      const cx = (box.minX + box.maxX) * 0.5;
      const cy = (box.minY + box.maxY) * 0.5;
      userZoom = clampedZoom;
      userPanX = (baseCenterX - cx) * totalScale;
      userPanY = (baseCenterY - cy) * totalScale;
      document.body.classList.remove("ck-overview-panning");
      applyCamera();
    }

    function resetToFullMap() {
      focusedBranchId = null;
      syncTouchPreview(null);
      userZoom = 1;
      userPanX = 0;
      userPanY = 0;
      document.body.classList.remove("ck-overview-panning");
      syncHighlightState();
      applyCamera();
    }

    function toggleInspectZoom() {
      const zoomedIn = Boolean(focusedBranchId) || userZoom > 1.22 || Math.abs(userPanX) > 70 || Math.abs(userPanY) > 70;
      if (zoomedIn) {
        resetToFullMap();
      } else {
        // Zoom closer so green canvas nodes are crisp and ready to drag/explore immediately
        focusedBranchId = null;
        syncHighlightState();
        userZoom = isPortraitViewport() ? 2.2 : 1.95;
        userPanX = 0;
        userPanY = 0;
        document.body.classList.remove("ck-overview-panning");
        applyCamera();
      }
    }

    function stepZoom(multiplier) {
      document.body.classList.remove("ck-overview-panning");
      userZoom = Math.max(0.65, Math.min(4.2, userZoom * multiplier));
      if (userZoom <= 1.04 && !focusedBranchId) {
        userZoom = 1;
        userPanX = 0;
        userPanY = 0;
      }
      applyCamera();
    }

    function focusBranch(nodeId) {
      const st = stateById.get(nodeId);
      const nr = tnodeRects.get(nodeId);
      if (!st || !nr) return;
      focusedBranchId = nodeId;
      syncTouchPreview(nodeId);
      refreshLiveStorageUI();
      layoutBoardsAndTethers();
      const updatedNr = tnodeRects.get(nodeId) || nr;
      syncHighlightState();
      const boardClipH = Math.min(st.h, 460);
      const box = {
        minX: Math.min(st.x, updatedNr.x) - 34,
        minY: Math.min(st.y, updatedNr.y) - 28,
        maxX: Math.max(st.x + st.w, updatedNr.x + updatedNr.w) + 34,
        maxY: Math.max(st.y + boardClipH, updatedNr.y + updatedNr.h) + 28,
      };
      panToWorldBox(box, isPortraitViewport() ? 20 : 62, 3.4);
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

    function syncTouchPreview(nodeId) {
      if (!touchOverview || touchPreviewId === nodeId) return;
      const previous = boardMap.get(touchPreviewId);
      previous?.querySelector(".ck-ov-board-iframe")?.remove();
      previous?.classList.remove("is-loaded");
      touchPreviewId = nodeId;
      if (nodeId) mountBoardIframe(stateById.get(nodeId), 0);
    }

    function mountBoardIframe(st, mountDelay) {
      const sat = st.sat;
      const board = boardMap.get(sat.id);
      const stage = board?.querySelector(".ck-ov-board-stage");
      if (!stage) return;

      const iframe = document.createElement("iframe");
      iframe.className = "ck-ov-board-iframe";
      iframe.title = `CIRKULAR ${sat.label}`;
      iframe.setAttribute("tabindex", "-1");
      iframe.setAttribute("aria-hidden", "true");
      iframe.allow = "autoplay";
      iframe.style.height = `${st.docH}px`;
      iframe.style.transform = `scale(${st.scale})`;

      const syncHeight = () => {
        if (sat.fullLength && iframe.isConnected && iframe.contentDocument?.URL !== "about:blank") {
          syncBoardFullHeight(sat.id, iframe);
        }
      };
      function revealBoard() {
        const doc = iframe.contentDocument;
        if (!iframe.isConnected || !doc?.body || doc.URL === "about:blank") return;
        board.classList.add("is-loaded");
        iframe.contentWindow?.postMessage({ type: "ck-shell-state", visible: isOpen && !isEntering }, location.origin);
        if (sat.fullLength) {
          syncHeight();
          setTimeout(syncHeight, 700);
        }
      }
      iframe.addEventListener("load", revealBoard);

      // The iframe's load event can wait for images, streams, and nested frames.
      // Attach to the new document as soon as navigation commits.
      const deadline = performance.now() + mountDelay + 10000;
      function watchDocument() {
        if (!iframe.isConnected || board.classList.contains("is-loaded")) return;
        const doc = iframe.contentDocument;
        if (doc && doc.URL !== "about:blank") {
          doc.addEventListener("DOMContentLoaded", revealBoard, { once: true });
          if (doc.readyState !== "loading") revealBoard();
        } else if (performance.now() < deadline) {
          setTimeout(watchDocument, 100);
        }
      }

      if (mountDelay) {
        setTimeout(() => { if (iframe.isConnected) iframe.src = sat.embedSrc; }, mountDelay);
      } else {
        iframe.src = sat.embedSrc;
      }
      stage.appendChild(iframe);
      watchDocument();
      if (sat.fullLength) {
        setTimeout(syncHeight, 450);
        setTimeout(syncHeight, 1300);
      }
    }

    function mountLiveIframes() {
      clearTimeout(unmountTimer);
      if (touchOverview) return;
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

      orderedStates.forEach((st, idx) => mountBoardIframe(st, idx >= 6 ? 180 : 0));
    }

    function computeBaseLayout() {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const padX = isPortraitViewport() ? 14 : 38;
      const padTop = isPortraitViewport() ? 42 : 42;
      const padBottom = isPortraitViewport() ? 46 : 48;
      const availW = Math.max(200, vw - padX * 2);
      const availH = Math.max(200, vh - padTop - padBottom);

      // Fit the entire live map (all 9 interfaces + all 9 outer transparency trees) directly on open
      const spanW = expandedBounds.maxX - expandedBounds.minX;
      const spanH = expandedBounds.maxY - expandedBounds.minY;

      baseScale = Math.min(availW / spanW, availH / spanH);
      baseCenterX = (expandedBounds.minX + expandedBounds.maxX) * 0.5;
      baseCenterY = (expandedBounds.minY + expandedBounds.maxY) * 0.5;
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

      syncInspectHudButton();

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
      focusedBranchId = null;
      hoveredNodeId = null;
      userZoom = 1;
      userPanX = 0;
      userPanY = 0;

      overlay.classList.remove("has-branch-focus");

      refreshLiveStorageUI();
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
        // Re-measure now that overlay is visible so branch anchor dot coordinates are pixel-exact
        layoutBoardsAndTethers();
        computeBaseLayout();
        applyCamera();
      });
    }

    function close() {
      if (!isOpen || isEntering) return;
      isOpen = false;
      focusedBranchId = null;
      setHoveredNode(null);
      eyeController?.setOverviewMode(false);
      eyeController?.triggerPulse(0.8);

      document.body.classList.remove("ck-overview-panning");
      backdrop.classList.remove("is-open");
      overlay.classList.remove("is-open", "has-branch-focus");
      overlay.classList.add("is-closing");
      overlay.setAttribute("aria-hidden", "true");
      homePlane.style.transform = "translate3d(0, 0, 0) scale(1)";

      clearTimeout(unmountTimer);
      setOverviewFramesVisible(false);
      syncTouchPreview(null);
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
      syncTouchPreview(null);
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

      world.style.transition = "transform var(--ck-motion-slide) var(--ck-motion-ease)";
      world.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${diveScale.toFixed(5)})`;

      const finish = () => {
        setOverviewFramesVisible(false);
        if (window.__ckShell) {
          // Instant handoff into the Persistent 2D Canvas Shell — ZERO reload, ZERO duplicate swipe!
          window.__ckShell.openNode(sat.id, { instant: true, pushHistory: true });
          isEntering = false;
          isOpen = false;
          focusedBranchId = null;
          setHoveredNode(null);
          eyeController?.setOverviewMode(false);
          document.body.classList.remove("ck-overview-entering", "ck-overview-active", "ck-overview-panning");
          document.documentElement.classList.remove("ck-overview-active");
          backdrop.classList.remove("is-open");
          overlay.classList.remove("is-open", "is-closing", "has-branch-focus");
          overlay.setAttribute("aria-hidden", "true");
          homePlane.style.transform = "";
          world.style.transition = "";
          for (const b of boardMap.values()) b.classList.remove("is-entering");
        } else {
          try { sessionStorage.setItem("ck-vt-skip", "1"); } catch {}
          location.href = sat.href;
        }
      };
      const dive = world.getAnimations().find(animation => animation.transitionProperty === "transform");
      if (dive) dive.finished.then(finish, finish);
      else finish();
    }

    // Mouse-wheel zoom
    viewport.addEventListener("wheel", (e) => {
      if (!isOpen || isEntering) return;
      e.preventDefault();
      document.body.classList.add("ck-overview-panning");
      const factor = Math.exp(-e.deltaY * 0.0014);
      userZoom = Math.max(0.65, Math.min(4.2, userZoom * factor));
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

      if (e.target.closest(".ck-ov-board, .ck-ov-center-hit, .ck-ov-inspect-dot, .ck-ov-tnode a, .ck-ov-tnode button")) {
        return;
      }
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
        userZoom = Math.max(0.65, Math.min(4.2, pinchStartZoom * (dist / pinchStartDist)));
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
        userPanX = Math.max(-2200, Math.min(2200, dragOrigPanX + dx));
        userPanY = Math.max(-1800, Math.min(1800, dragOrigPanY + dy));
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
        if (focusedBranchId) {
          resetToFullMap();
        } else {
          close();
        }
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
    inspectBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleInspectZoom();
    });
    zoomInBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      stepZoom(1.35);
    });
    zoomOutBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      stepZoom(1 / 1.35);
    });

    // Click or drag along the vertical tick-line slider to scrub zoom smoothly without trackpad pinch
    if (zoomTrack) {
      let railDragging = false;
      const setZoomFromPointerY = (clientY, instant) => {
        const rect = zoomTrack.getBoundingClientRect();
        if (rect.height <= 0) return;
        const t = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
        const nextZoom = ZOOM_MIN * Math.pow(ZOOM_MAX / ZOOM_MIN, t);
        if (instant) {
          document.body.classList.add("ck-overview-panning");
        } else {
          document.body.classList.remove("ck-overview-panning");
        }
        userZoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, nextZoom));
        if (Math.abs(userZoom - 1) < 0.06 && !focusedBranchId) {
          userZoom = 1;
          userPanX = 0;
          userPanY = 0;
        }
        applyCamera();
      };

      zoomTrack.addEventListener("pointerdown", (e) => {
        e.stopPropagation();
        railDragging = true;
        zoomTrack.setPointerCapture?.(e.pointerId);
        setZoomFromPointerY(e.clientY, false);
      });
      zoomTrack.addEventListener("pointermove", (e) => {
        if (!railDragging) return;
        e.stopPropagation();
        setZoomFromPointerY(e.clientY, true);
      });
      const stopRail = (e) => {
        if (!railDragging) return;
        e.stopPropagation();
        railDragging = false;
        zoomTrack.releasePointerCapture?.(e.pointerId);
      };
      zoomTrack.addEventListener("pointerup", stopRail);
      zoomTrack.addEventListener("pointercancel", stopRail);
      zoomTrack.addEventListener("keydown", (e) => {
        if (e.key === "ArrowUp" || e.key === "ArrowRight") {
          e.preventDefault();
          stepZoom(1.22);
        } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
          e.preventDefault();
          stepZoom(1 / 1.22);
        }
      });
    }
    zoomRail?.addEventListener("pointerdown", (e) => e.stopPropagation());
    zoomRail?.addEventListener("click", (e) => e.stopPropagation());

    window.addEventListener("keydown", (e) => {
      if (!isOpen || isEntering) return;
      if (e.key === "Escape") {
        e.preventDefault();
        if (focusedBranchId) {
          resetToFullMap();
        } else {
          close();
        }
      } else if (e.key === "=" || e.key === "+") {
        e.preventDefault();
        stepZoom(1.35);
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        stepZoom(1 / 1.35);
      } else if (e.key === "0") {
        resetToFullMap();
      }
    });

    window.addEventListener("resize", () => {
      if (!isOpen || isEntering) return;
      layoutBoardsAndTethers();
      computeBaseLayout();
      if (focusedBranchId) {
        focusBranch(focusedBranchId);
      } else {
        applyCamera();
      }
    });

    window.addEventListener("pageshow", (e) => {
      if (e.persisted && isEntering) {
        isEntering = false;
        isOpen = false;
        focusedBranchId = null;
        document.body.classList.remove("ck-overview-entering", "ck-overview-active", "ck-overview-panning");
        document.documentElement.classList.remove("ck-overview-active");
        backdrop.classList.remove("is-open");
        overlay.classList.remove("is-open", "has-branch-focus");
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
      toggleInspectZoom,
      focusBranch,
      isOpen: () => isOpen,
    };
  }

  window.CirkularOverview = {
    create: createCirkularOverview,
  };
})();
