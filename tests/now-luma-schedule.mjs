import assert from "node:assert/strict";
import { onRequestGet } from "../functions/api/now.js";

const reportedTime = "2026-12-10T03:47:00-05:00";
let now = Date.parse(reportedTime);
Date.now = () => now;

function listing(id, name, start, end, longitude) {
  return {
    event: {
      api_id: id,
      url: id,
      name,
      start_at: start,
      end_at: end,
      timezone: "America/New_York",
      coordinate: { latitude: 40.7232304, longitude },
      cover_url: "https://images.lumacdn.com/test.png",
    },
    ticket_info: { is_free: true },
  };
}

const fLabel = "evt-I86wqjfdbOVH1pL";
const flabelus = listing(fLabel, "Art Show at Flabelus Soho", "2026-12-09T21:00:00Z", "2026-12-11T00:00:00Z", -74.0032749);
const overnight = listing("evt-overnight", "Late show", "2026-12-10T04:00:00Z", "2026-12-10T10:00:00Z", -74.005);
const festival = listing("evt-festival", "Two-day festival", "2026-12-09T21:00:00Z", "2026-12-11T00:00:00Z", -74.007);
const shortEvent = listing("evt-short", "Early screening", "2026-12-10T08:45:00Z", "2026-12-10T08:50:00Z", -74.009);
const upcoming = listing("evt-upcoming", "Upcoming screening", "2026-12-10T08:49:00Z", "2026-12-10T09:00:00Z", -74.011);
const unknown = listing("evt-noschedule", "Unknown end", "2026-12-10T08:45:00Z", null, -74.013);
const unavailable = listing("evt-unavailable", "Unavailable schedule", "2026-12-09T21:00:00Z", "2026-12-11T00:00:00Z", -74.015);
const descriptions = {
  [fLabel]: "December 9th | 4 PM – 7 PM",
  "evt-festival": "December 9–10 | 4 PM – 7 PM",
};

let detailCalls = 0;
let discoveryCalls = 0;
globalThis.fetch = async (input) => {
  const url = new URL(input);
  if (url.pathname === "/discover/get-paginated-events") {
    discoveryCalls++;
    return Response.json({ entries: [flabelus, overnight, festival, shortEvent, upcoming, unknown, unavailable] });
  }
  if (url.pathname === "/event/get") {
    detailCalls++;
    const text = descriptions[url.searchParams.get("event_api_id")];
    if (!text) return new Response(null, { status: 503 });
    const paragraph = (text) => ({ type: "paragraph", content: [{ type: "text", text }] });
    return Response.json({ description_mirror: { type: "doc", content: [
      paragraph("An afternoon gathering with drinks, art, and conversation at the gallery."),
      { type: "paragraph", content: [...paragraph(text).content, { type: "hardBreak" }, ...paragraph("505 Broome Street").content] },
    ] } });
  }
  return new Response(null, { status: 404 });
};

const stored = new Map();
globalThis.caches = { default: {
  async match(key) { return stored.get(key.url)?.clone(); },
  async put(key, value) { stored.set(key.url, value.clone()); },
} };

async function read() {
  const response = await onRequestGet({
    request: new Request("https://cirkular.test/api/now?zone=brooklyn&horizon=now"),
    env: {},
  });
  assert.equal(response.status, 200);
  const { events } = await response.json();
  return Object.fromEntries(events.map((event) => [event.id.slice(5), event]));
}

// Start with a cold cache at the reported time.
const reported = await read();
assert.equal(reported[fLabel], undefined, "Flabelus must be gone at Dec 10 3:47 a.m. ET");
assert.equal(reported["evt-overnight"].statusLabel, "LIVE NOW");
assert.equal(reported["evt-festival"].statusLabel, "LIVE NOW");
assert.equal(reported["evt-unavailable"], undefined);
assert.equal(reported["evt-noschedule"], undefined);
assert.equal(reported["evt-short"].statusLabel, "LIVE NOW");
assert.notEqual(reported["evt-upcoming"].statusLabel, "LIVE NOW");
assert.equal(detailCalls, 3, "lookup once per suspicious event across repeated feeds");
const frozenDiscoveryCalls = discoveryCalls;
now = Date.parse("2026-12-10T08:50:00Z");
const afterBoundary = await read();
assert.equal(afterBoundary["evt-short"], undefined, "a cached event expires at its exact end");
assert.equal(afterBoundary["evt-upcoming"].statusLabel, "LIVE NOW");
assert.equal(discoveryCalls, frozenDiscoveryCalls);
assert.equal(detailCalls, 3);
console.log("PASS: Flabelus absent at 3:47 a.m. ET. Overnight and multi-day events remain live. Cached events start and expire on time.");

stored.clear();
now = Date.parse("2026-12-09T23:00:00Z");
const beforeEnd = (await read())[fLabel];
assert.equal(beforeEnd.statusLabel, "LIVE NOW");
assert.equal(beforeEnd.endMs, Date.parse("2026-12-10T00:00:00Z"));
now = beforeEnd.endMs;
assert.equal((await read())[fLabel], undefined);
console.log("PASS: Flabelus is live at 6 p.m. ET and expires at the organizer’s 7 p.m. end, including on a cache hit.");
