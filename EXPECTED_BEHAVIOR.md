# CIRKULAR — Expected Behavior & Invariants

Non-negotiable product & engineering contracts for `cirkular.pages.dev`. Every future edit MUST preserve all invariants below.

---

## 1. Persistent 2D Canvas Shell & GPU Budget
- **Zero eager iframe flood on Home load:** Opening `/` MUST mount `0` iframes until the user clicks a nav link or opens Bird's-Eye View.
- **Lazy-mount + keep-alive + 0% off-screen GPU sleep:**
  - Visiting a page from Home mounts its sheet once in `cirkular-shell.js` (`?shell=1`) and keeps it cached for `0ms` return/revisit.
  - Off-screen sheets receive `{ type: "ck-shell-state", visible: false }` and MUST pause all `requestAnimationFrame`, WebGL, and `<video>` loops (`tv`, `radio`, `world`, `app`, `demo-loop`, `cirkular-eye`, `cirkular-3d-engine`).
  - Only the single visible screen may consume GPU; switching browser tabs (`document.hidden`) pauses all render loops immediately.
- **Pure-color, zero-fade radial diagonal transitions:**
  - Home sits at `(0, 0)` and all 8 pages radiate at distinct diagonal/oblique angles (`WNW`, `NNE`, `ESE`, `SSW`, `NE`, `SW`, `NW`, `SE`) with exact inverse return vectors.
  - **ZERO opacity fades, ZERO feathered masks, ZERO muddy intermediate colors, ZERO exposed corner blocks.** Pure `#ACFF07`, `#050604`, and `#000000` only, using the GPU-composited diagonal horizon plane.
  - Exiting sheets MUST immediately become `pointer-events: none` so rapid back-and-forth clicks work on the first tap without occlusion.
  - All subpage back arrows MUST hand off to `window.parent.__ckShell.openNode("home")` via `window` capture (`stopImmediatePropagation`) when inside the shell, never navigating the iframe itself.

## 2. Bird's-Eye View (`cirkular-overview.js`)
- Mounts live boards **only** when the user opens Bird's-Eye View (never on Home startup).
- Sleeps all overview boards (`visible: false`, `visibility: hidden`) immediately on close.
- Clicking any board zooms smoothly directly into the live Persistent Shell page (`instant: true`) — **zero full-document reload and zero duplicate diagonal swipe animation**.

## 3. Audio & iOS / iPadOS Background Radio (`radio/index.html`, `app/index.html`)
- **iOS/iPadOS background playback is mandatory:** On iOS/iPadOS, Radio MUST stream through a native `HTMLAudioElement` (`<audio>`) directly — NEVER hijack iOS into WebAudio PCM decoding or `createMediaElementSource` (which Apple suspends on background/lock).
- `navigator.mediaSession` MUST register title, artist, artwork, and `play` / `pause` / `previoustrack` / `nexttrack` handlers so Apple Lock Screen and Control Center control CIRKULAR.radio natively.
- Closing/locking the iPad (`visibilitychange` / `pagehide`) MUST pause TV and Radio's 3D WebGL visuals, and MUST **NEVER** stop Radio audio.
- Inside the web shell, Radio audio continues playing while browsing non-audio pages (`home`, `marketplace`, `wire`, `archive`, `manifesto`, `plugin`), and pauses cleanly when entering `tv` or `app` (and vice versa — zero overlapping audio streams).

## 4. `CIRKULAR.app` & Embedded Widgets (`/app/`, Mac Widget)
- **Always launches on TV** — never sticky-restores Radio from `localStorage`.
- `"consume consciously"` launch blur MUST have generous padding and filter bounds so the neon-lime glow melts cleanly into `#000` with zero hard edge bars on iPhone, iPad, and desktop.
- Embedded app headers (`tv`, `radio`, `archive`, `wire`) share one unified `36px` bar / `12px` wordmark / `11px` suffix / `4.5px` live dot scale.
- Mobile Archive fullscreen `.art-dialog` MUST stay horizontally scroll-locked (`width: 100vw`, `overflow: hidden`, `touch-action: none`) with a pixel-centered geometric SVG `×`.
- Smallest Mac widget pill (`<= 225px`) for `CIRKULAR.wire` renders the compact editorial micro-card without clipped chrome.

## 5. `CIRKULAR.wire` (`/wire/`, `/api/wire`)
- Full-color Floyd-Steinberg dithered museum plates; clicking the plate opens the in-page blurred-backdrop lightbox, clicking the caption opens the external museum source link.
- Reading order inside `CIRKULAR.app` is always `NOW` → visual bridge → `THEN` with sticky bottom pager.
- `/api/wire` stays within Cloudflare Workers' subrequest budget so all 5 pairs resolve unique museum artworks.

## 6. `CIRKULAR.now` (`/now/`, `/api/now`)
- **Zero user tracking & 100% real events:** No synthetic/fake baseline events. Serves live public cultural feeds + KV community `+ POST` listings only. Cloudflare `request.cf` detects any city on Earth transiently in Worker RAM (never stored or logged); `⌖ NEAR ME` rounds coordinates to ~1.1 km only when querying nearby public feeds while computing exact distances in browser RAM.
- **Global Option B feed engine:** Aggregates high-taste regional cultural feeds (NYC/Brooklyn: Pioneer Works, Film Forum, The Skint, NYC Parks, NYU; Ithaca: Cornell Localist; London: Cafe OTO; Berlin: silent green) plus optional global Ticketmaster Discovery API (`env.TICKETMASTER_API_KEY`) with 15-minute Cloudflare Edge caching per geo-cell and allowlisted same-origin poster proxy (`/api/now?img=...`).
- **Cirkular green thermal heat map (no rings, no cluttered labels):** Renders live OpenFreeMap OSM `.pbf` vector geography on `#000000` with a smooth translucent thermal density heat map (deep forest-emerald → botanical green → electric `#ACFF07` → hot yellow-lime core) scaled by proximity and activity density with a calm living pulse, plus right-side `+` / `−` map zoom controls. On open, auto-selects the closest live (`LIVE NOW`) activity first—strictly ordered live-now closest → farther—popping a clear luminous dot at its brightest center and a solid `#ACFF07` badge (`Title` in black + distance in white inset chip, zero arrows) directly out of that dot. Never displays estimated walk/transit times; uses `DIRECTIONS ↗` (never `WALK`). Active card shows underlined `DETAILS` (no upward arrow), and countdowns use plain English (`LIVE NOW`, `TODAY`, `TOMORROW`, `IN 2 DAYS`).
- **External ticket links only (no in-app payments):** Paid or RSVP listings link directly out to the venue/host URL (`target="_blank" rel="noopener noreferrer"`).
- **Desktop vs. App layout contracts:**
  - Desktop (`/now/`): Wide Horizon (`CIRKULAR.now•` pinned right in the `48px` bar, active city top-left on map under `←`, `⌖ NEAR ME` bottom-left, `+` / `−` zoom controls right-center, `PUBLIC ACTIVITY ONLY · ZERO DATA COLLECTED` bottom-right, 5-column proximity strip below with `NEAREST NOW` left and `AROUND <CITY>` far right, `NOW / SOON / LATER` left and `+ POST` right in the footer).
  - Embedded app (`/app/` & mobile): Always centers `CIRKULAR.now•` with zero back arrow, adds a right-aligned geometric SVG `×` close button in the top bar while detail view is open, uses adaptive-ratio dithered posters with zero captions underneath, and places a full-bleed TV-style hairline below the flyer in detail view.
  - Smallest Mac widget pill (`<= 240px`): Bayer-dot pulse micro-card with `‹ / ›` stepping.
- **0% off-screen GPU & Radio coexistence:** `/now/` pauses its canvas loop immediately on `ck-shell-state` `visible: false` or `document.hidden`, and keeps `CIRKULAR.radio` audio playing continuously when browsed inside the shell or `/app/`.

## 7. Homepage (`index.html`)
- Footer desktop tagline is `A PRACTICE · A MINDSET · A PEOPLE` (uppercase via `.meta`).
- `plugin` nav item stays hidden on touch/mobile viewports.
