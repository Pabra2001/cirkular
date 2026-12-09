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
- In the iPhone Home Screen app, Marketplace lime extends to the bottom edge even when the visual viewport stops above the layout viewport. Check the bottom pixel after keyboard dismissal and when returning from Radio. The [Marketplace bottom edge check](tests/marketplace-bottom.cjs) reproduces the 34px gap.
- Marketplace tab changes slide directly between the selected panes. Search results keep their search field. Full listings use one back arrow that returns to the same result with the query intact. The results and detail panels fit the app viewport with room for the bottom safe area, and long details scroll within the panel.
- The Marketplace photo viewer blurs the underlying page to the drawable edge. On an iPhone Home Screen install with a native band outside the viewport, the viewer blends to the same color the app paints behind the home indicator. The Marketplace regression check covers tab slides, listing back navigation, the fullscreen edge, and closing back to lime.
- The Marketplace photo expand icon uses one solid black or white stroke for all four arrows. The stroke adapts to the photo crop beneath the button. If the photo host blocks color sampling, a dark button background keeps the white icon readable.
- A full desktop Marketplace listing centers the product card with a back arrow centered in the left green gutter when there is room. On narrow windows the arrow keeps a minimum inset from the page edge. The arrow appears when the pointer leaves the card for the green area or the link receives keyboard focus. It stays available on touch layouts.
- When opening a listing on desktop, the back arrow hides immediately and stays hidden under a stationary pointer. Mouse movement after the transition restores hover behavior. Keyboard focus can reveal the link at any time.
- Clicking or tapping a result or listing photo opens its fullscreen viewer, as does the expand button. Fullscreen thumbnail changes affect only the viewer. Closing it restores the listing's existing photo and selected thumbnail.
- Mobile Archive fullscreen `.art-dialog` MUST stay horizontally scroll-locked (`width: 100vw`, `overflow: hidden`, `touch-action: none`) with a pixel-centered geometric SVG `×`.
- Smallest Mac widget pill (`<= 225px`) for `CIRKULAR.wire` renders the compact editorial micro-card without clipped chrome.

## 5. `CIRKULAR.wire` (`/wire/`, `/api/wire`)
- Full-color Floyd-Steinberg dithered museum plates; clicking the plate opens the in-page blurred-backdrop lightbox, clicking the caption opens the external museum source link.
- Reading order inside `CIRKULAR.app` is always `NOW` → visual bridge → `THEN` with sticky bottom pager.
- `/api/wire` stays within Cloudflare Workers' subrequest budget so all 5 pairs resolve unique museum artworks.

## 6. `CIRKULAR.now` (`/now/`, `/api/now`)
- **Zero user tracking & 100% real events:** No synthetic/fake baseline events. Serves live public cultural feeds + KV community `+ POST` listings only. Cloudflare `request.cf` detects any city on Earth transiently in Worker RAM (never stored or logged); `⌖ NEAR ME` rounds coordinates to ~1.1 km only when querying nearby public feeds while computing exact distances in browser RAM.
- **Global multi-venue live feed engine:** Aggregates real, live, timestamped multi-venue feeds with zero API keys—Luma City Discover (`lu.ma/<city>`) and Eventbrite Public Today (`eventbrite.com/d/<region>--<city>/events--today/`) across major cities worldwide, supplemented by capped high-taste local venues (Film Forum, Pioneer Works, Cornell Localist, Cafe OTO, silent green) and optional Ticketmaster Discovery (`env.TICKETMASTER_API_KEY`). Strictly deduplicates overlapping venue coordinates per horizon so no single address floods the strip, and classifies timing honestly against the real clock (`LIVE NOW` only when `start <= now <= end`, else `IN X MIN`, `TODAY · 6:00 PM`, `TOMORROW`, `IN X DAYS`).
- **Offscreen basemap cache & event-density thermal heat map:** Rasterizes OpenFreeMap OSM `.pbf` vector streets, water, and parks into an offscreen basemap cache (`basemapCanvas`) and GPU-transforms it at 60fps during pan/zoom/glide (`< 2%` idle CPU). Heat intensity reflects **actual public event density and temporal immediacy only**—never inferred popularity or tracked attendance. Two-line event titles avoid aggressive truncation; live-now items use a pulsing `#ACFF07` beacon distinct from later-today and upcoming hollow rings. On open, auto-selects the closest live/today activity, pops a clear luminous dot at its hottest center with a solid `#ACFF07` badge (`Title` in black + distance in white inset chip, zero arrows), exposes right-side `+` / `−` map zoom controls, never displays guessed walk/transit times, and uses `DIRECTIONS ↗` only.
- **External ticket links only (no in-app payments):** Paid or RSVP listings link directly out to the venue/host URL (`target="_blank" rel="noopener noreferrer"`).
- **Desktop vs. App layout contracts:**
  - Desktop (`/now/`, including the desktop shell): The 48 px header places the Back to CIRKULAR arrow on the left and the static `CIRKULAR.now•` wordmark on the right. The arrow returns to the homepage. **Close details** sits below the zoom controls, mirroring its original gap above them, and returns from an open event to the map.
  - Desktop event strip: The count reflects the selected tab and filter. If there are more than five cards, the edge of the sixth card is visible on first load. Horizontal scrolling in the card row reaches every event. The map and controls stay in place.
  - Panning or zooming while browsing the map refreshes the event list and pins for the visible area after the camera settles. Searches send rounded map coordinates. Results keep the camera, day tab, and filters in place. Hidden views make no area searches.
  - Event details show the first substantive paragraph from the organizer when available. If a feed only has a summary, supported event pages can supply the paragraph when opened. Community posts keep their authored notes. The app detail view allows scrolling through the full paragraph.
  - Community posts use a confirmed street address or venue and a date and start time in the selected city's time zone. The end time defaults to two hours after the start. The actual event window controls its Now, Soon, or Later placement and expiration. The address opens directions. Public posts are acknowledged only once saved to shared storage. The author's browser holds a private key for deleting that post without an account.
  - City and map reads share a two-minute cache of public community listings at each Cloudflare location. Publishing or deleting refreshes the local snapshot, and other locations pick up changes as their cache expires. Each response recalculates event timing and expiration.
  - The desktop detail footer shows the author's Delete post action immediately before **+ Post**. Compact detail views show it below the event information.
  - Compact standalone (`/now/`): The wordmark is centered. An `×` in the header closes an open event and returns to the map.
  - Embedded app (`/app/`) and portfolio: The centered wordmark is static. The event-detail `×` sits just below the wordmark bar, at the upper-right of the flyer, and returns to the map. The app detail view uses adaptive-ratio dithered posters with a full-bleed hairline below the flyer.
  - Smallest Mac widget pill (`<= 240px`): Bayer-dot pulse micro-card with `‹ / ›` stepping.
- **0% off-screen GPU & Radio coexistence:** `/now/` pauses its canvas loop immediately on `ck-shell-state` `visible: false` or `document.hidden`, and keeps `CIRKULAR.radio` audio playing continuously when browsed inside the shell or `/app/`.

## 7. Homepage (`index.html`)
- Footer desktop tagline is `A PRACTICE · A MINDSET · A PEOPLE` (uppercase via `.meta`).
- `plugin` nav item stays hidden on touch/mobile viewports.
