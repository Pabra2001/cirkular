# Now desktop header

The last working header before the regression was `7d69c80216f17a25c7895aa2c8d353f720e92713:now/index.html`. Commit `c835c1d` removed the Home arrow and centered the header. The live regression matched `8b92ea1:now/index.html` byte for byte.

Production `383539ab3891aab497d27b3cae0144e32494518e` ([PR #24](https://github.com/Pabra2001/cirkular/pull/24)) restores the desktop wordmark and arrow at the previous 26 px insets. The arrow uses the existing navigation in the desktop shell. The separate Close Details button returns to the map.

Replay from `../2026-12-09/on-my-desktop-when-i-open` with `node work/check-now-header.mjs accepted`, `regression`, `candidate`, or `production`, using local Chromium. The baseline captures, fixtures, and logs are in `work/`. The Chromium replay verified desktop, compact, app, portfolio, overview, and the Mac widget layout with a simulated bridge. Production HTML matched the candidate byte for byte. Production Chromium passed keyboard navigation from the direct page, click navigation in the desktop shell, and the compact layout. The production capture is in `outputs/cirkular-now-desktop-live.png`.

Use the merged production revision as the baseline for future Now header work.

## Horizontal event scrolling

The baseline `383539ab3891aab497d27b3cae0144e32494518e` capped the desktop row at five cards. Production `214a196f34cd92cdb08c1f171bc9a6896e0b36c1` ([PR #25](https://github.com/Pabra2001/cirkular/pull/25)) renders every event in the active tab in a scrollable row with five cards across. The page still filters and sorts the same feed for both layouts.

Run `node work/check-now-scroll.mjs candidate` or `production` from the same chat directory. The fixture covered 12 cards, opening and closing the last event, filtering, and the mobile list. Live Chromium reached the last of 50 Brooklyn events, with the map fixed. The served HTML matched the candidate byte for byte. The live screenshot and scroll capture are in `outputs/`. Use the production revision above as the current baseline.

## Organizer descriptions

Baseline `214a196f34cd92cdb08c1f171bc9a6896e0b36c1` produced a venue and ticket sentence for [The Extrasensory Connection](https://ra.co/events/2603378). The public listing and its feed record are the comparison sources. Production `88bb5f947edb735d86316b51f6128140ca2a62d2` ([PR #26](https://github.com/Pabra2001/cirkular/pull/26)) requests and shows the Resident Advisor event content. Supported source pages supplement feed summaries when an event opens. Luma uses the event ID already present in its feed. Community notes keep their paragraph breaks, and the app no longer clamps the description to three lines.

From this chat’s working directory, run `node work/check-now-descriptions-api.mjs` for the preserved source responses, `node work/check-now-descriptions-live.mjs https://cirkular.pages.dev` for the five publisher checks and Brooklyn feed, and `node work/check-now-descriptions-browser.mjs https://cirkular.pages.dev` for the desktop and embedded app rendering. The candidate browser replay also checks a late source response arriving after the selected event changes. `work/now-description-production.log` and `outputs/cirkular-now-event-description.png` hold the production evidence.

Use the released revision above as the baseline. A source can supply only a summary or leave the description empty.

## Community posting

Baseline `88bb5f947edb735d86316b51f6128140ca2a62d2` had no production KV binding. The screenshot’s 8 PM post was local to its browser. The composer treated the entered time as a display note and jittered a pin around the current map center. Production `ea889007381464409e954a449124091c5b4045df` ([PR #27](https://github.com/Pabra2001/cirkular/pull/27)) verifies the address, saves the actual schedule in the selected city’s time zone, and records one private deletion key per post. Production and preview have separate KV namespaces. Old browser-only posts can be removed locally and display an unconfirmed time without a guessed pin.

From this chat’s working directory, replay `node work/check-now-post-api.mjs` for 8 PM, overnight, expiry, DST, concurrent writes, retries, and ownership. `node work/check-now-post-browser.mjs https://39ad106e.cirkular.pages.dev` verified publication and visibility in a second browser, directions, denial with a wrong key, and deletion from the original browser after reload. Production verification checked the live binding, 17A Suydam Place, and the desktop and mobile form. Logs, the isolated KV trace, and the production screenshot are in this chat’s `work/` and `outputs/`. Use the released revision above as the baseline for posting.

## Discoverable event strip

Baseline `ea889007381464409e954a449124091c5b4045df` filled the desktop row with exactly five cards and showed no event count. Production `52e11505715839a005e51378c77673ff4987464e` ([PR #28](https://github.com/Pabra2001/cirkular/pull/28)) adds the active tab and filter’s count to the control row and exposes the start of card six whenever there are more than five events.

From the same chat directory, run `node work/check-now-strip-discovery.mjs candidate` or `production`. The live 1440 px replay showed 34 Brooklyn events and a 72 px preview of card six on load, and both scroll inputs reached the last card without moving the map. The fixture tested the narrow desktop breakpoint, five-card layout, filter and tab counts, mobile counts, and event details. Use this released revision as the baseline for the strip. The production screenshot is `outputs/cirkular-now-event-count.png`.

## Delete post placement

Baseline `52e11505715839a005e51378c77673ff4987464e` put Delete post under the desktop ticket actions. Production `5d9f8b23269dfa49ebc433bd326ed2447253e9af` ([PR #29](https://github.com/Pabra2001/cirkular/pull/29)) puts Delete post before + Post in the desktop detail footer.

Replay with `node work/check-now-delete-placement.mjs candidate` or `production` from this chat’s directory. The fixture verified the footer spacing, cancel and confirmed deletion, guest visibility, and compact placement. The production build confirmed the footer position and cancellation with a test listing. The capture is `outputs/cirkular-now-delete-post.png`. Use the released revision above for the next Now change.

## Search the visible map area

Baseline `5d9f8b23269dfa49ebc433bd326ed2447253e9af` requested map tiles while dragging but kept the original event feed. Production `16713f11ceb7d2f49c3fe99208f43c4b520052dc` ([PR #30](https://github.com/Pabra2001/cirkular/pull/30)) searches the visible area after a user pan or zoom settles. It sends rounded coordinates, keeps the camera and filters in place, and discards superseded results. It uses the existing feeds and city context, so published coverage is still source-dependent.

From this chat’s directory, replay `node work/check-now-map-search-api.mjs` and `node work/check-now-map-search.mjs candidate` or `production`. The source fixture checked boundary filtering, empty results, the date line, rounded coordinates, and geo-IP independence. Chromium checked dragging, zoom, late responses, and filter preservation. A live Brooklyn pan changed the desktop count from 50 citywide events to 10 in the new view. The actual browser capture is `outputs/cirkular-now-map-search.gif`. Use the released revision above as the baseline for map work.

## Close details placement

Baseline `16713f11ceb7d2f49c3fe99208f43c4b520052dc` had a 62 px gap above the plus control at 1440 × 900. Production `146d7ec933805685325e03c443bf35363a10dad3` ([PR #31](https://github.com/Pabra2001/cirkular/pull/31)) mirrors that gap below the minus control and keeps the right edges aligned. On shorter desktop windows the drawer leaves the button clear.

Replay `node work/check-now-close-placement.mjs baseline`, `candidate`, or `production` from this chat’s directory. The candidate passed at three desktop sizes and verified the compact web and embedded close controls. Production Chromium measured the 62 px gap and verified that clicking Close details returns to the map. The live screenshot is `outputs/cirkular-now-close-details.png`. Use the released revision above for the next Now change.

## Close details shadow

Baseline `146d7ec933805685325e03c443bf35363a10dad3` placed the label below the drawer shadow in the paint order. Production `c8881188d51ade4ff593a417c4ed955e1d3b465b` ([PR #32](https://github.com/Pabra2001/cirkular/pull/32)) raises it one layer above the drawer.

Replay `node work/check-now-close-layer.mjs candidate` or `production` from this chat’s directory. Live Chromium measured peak green 185 under the shadow and 255 in front, matching a frame with the shadow disabled. Button geometry remained identical and clicking it returned to the map. The live capture is `outputs/cirkular-now-close-details-in-front.png`. Use the released revision above as the next baseline.

## Community feed cache

Baseline `c8881188d51ade4ff593a417c4ed955e1d3b465b` performed a KV list on every city or map read. Production `110c3d841c515644c45414ab4b5744a18dc2ec0e` ([PR #33](https://github.com/Pabra2001/cirkular/pull/33)) shares public snapshots by city and deployment host at each Cloudflare location. The regular cache expires after two minutes. Publishing or deleting advances the local cache revision and uses a five-second cache for the next 75 seconds so stale KV reads refresh promptly. Timing and expiration are calculated on each response. Cache keys carry neither visitor identifiers nor precise visitor coordinates.

From this chat's directory, run `node work/release/tests/now-community-cache.mjs` for the 24-to-1 scan replay, mutation races, short refresh, and failure behavior. Run `node work/check-now-community-cache-live.mjs https://cirkular.pages.dev` for the production check. The isolated preview verified publishing, guest visibility, rejection of a wrong deletion key, and removal by the owner. The first preview revision cached a stale KV read for too long after posting. The revised preview showed the post after eight retries and removed it on the first read after deletion. Production IAD confirmed a city miss followed by a map cache hit. Logs are in `work/now-community-cache-preview-final.log` and `work/now-community-cache-production.log`. Use the released revision above as the next baseline.

## Luma live status
Baseline `3abc479` served Flabelus as LIVE NOW at 3:47 a.m. ET. Luma's event timestamp ended Dec. 10 at 7 p.m. ET, while the organizer's text ended Dec. 9 at 7 p.m. ET. Production `d132c04f1efba38e9a007f2579c6ff74bb4c9d1c` ([PR #52](https://github.com/Pabra2001/cirkular/pull/52)) checks ambiguous Luma dates against the organizer's schedule, reclassifies Luma events on cache reads, and expires visible listings without a reload. If a later-day end is ambiguous and the organizer schedule is unavailable, the live window ends at the first possible cutoff.

Run `node tests/now-luma-schedule.mjs` from the production checkout. The captured upstream replay, Playwright clock test, and preview/production feed checks are in `../2026-12-10/on-circa-now-can-you-check/work/`. Production page matched the tested HTML. Brooklyn and Soho feeds returned 142 and 41 events, with the expired Flabelus show absent from both. Headless Chromium checked desktop, mobile, and the Mac-sized view. No follow-up remains for this incident.
