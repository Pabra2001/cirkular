import assert from "node:assert/strict";
import { onRequestDelete, onRequestGet, onRequestPost } from "../functions/api/now.js";

const site = "https://cirkular.test";
const date = () => new Date(now).toISOString().slice(0, 10);
let now = Date.parse("2026-12-09T15:00:00Z");
Date.now = () => now;

const snapshots = new Map();
const cache = {
  async match(key) {
    const entry = snapshots.get(key.url);
    if (entry?.expiresAt > now) return entry.response.clone();
  },
  async put(key, response) {
    const seconds = Number(response.headers.get("Cache-Control").match(/max-age=(\d+)/)[1]);
    snapshots.set(key.url, { response: response.clone(), expiresAt: now + seconds * 1000 });
  },
};
globalThis.caches = { default: cache };

const records = new Map();
let scans = 0;
let failScan = false;
let pauseNextBulkRead;
let hideLatestPostUntil = 0;
const store = {
  async get(key) {
    if (Array.isArray(key)) {
      const result = new Map(key.map(name => [name, records.get(name) || null]));
      const pause = pauseNextBulkRead;
      pauseNextBulkRead = null;
      if (pause) await pause();
      return result;
    }
    return records.get(key) || null;
  },
  async list({ prefix }) {
    scans++;
    if (failScan) throw new Error("KV list unavailable");
    const keys = now < hideLatestPostUntil ? [] : [...records.keys()].filter(name => name.startsWith(prefix));
    return { keys: keys.map(name => ({ name })) };
  },
  async put(key, value) {
    records.set(key, JSON.parse(value));
  },
  async delete(key) {
    records.delete(key);
  },
};

globalThis.fetch = async input => {
  if (new URL(String(input)).hostname !== "geosearch.planninglabs.nyc") return new Response(null, { status: 404 });
  return Response.json({
    features: [{
      properties: { gid: "city-address", name: "17A SUYDAM PLACE", housenumber: "17A", borough: "Brooklyn", region_a: "NY" },
      geometry: { coordinates: [-73.926335, 40.677791] },
    }],
  });
};

async function call(handler, path = "?zone=brooklyn", body, origin = site) {
  const method = handler === onRequestPost ? "POST" : handler === onRequestDelete ? "DELETE" : "GET";
  const response = await handler({
    request: new Request(origin + "/api/now" + path, { method, ...(body && { body: JSON.stringify(body) }) }),
    env: { NOW_EVENTS: store },
  });
  return [response.status, await response.json(), response.headers];
}

const activeId = "legacy";
records.set("city:brooklyn", [{
  id: activeId, title: "Brooklyn public listing", userPosted: true, zone: "brooklyn",
  lat: 40.677791, lng: -73.926335, startMs: now + 10000, endMs: now + 20000, expiresAt: now + 20000,
}]);
const [, early, earlyHeaders] = await call(onRequestGet);
assert.notEqual(early.events.find(event => event.id === activeId).statusLabel, "LIVE NOW");
now += 12000;
const [, live] = await call(onRequestGet);
assert.equal(live.events.find(event => event.id === activeId).statusLabel, "LIVE NOW");
now += 10000;
const [, done] = await call(onRequestGet);
assert.ok(!done.events.some(event => event.id === activeId));

const borough = "?lat=40.69&lng=-73.98&bounds=40.6,-74.03,40.77,-73.83";
for (let count = 0; count < 20; count++) await call(onRequestGet, borough);
assert.equal(scans, 1, "city and map searches should reuse one KV scan");
assert.equal(earlyHeaders.get("Server-Timing"), 'community-cache;desc="miss"');
assert.equal((await call(onRequestGet))[2].get("Server-Timing"), 'community-cache;desc="hit"');
assert.equal(snapshots.size, 1);
console.log("24 city and map reads used one KV scan. Live status and expiry were recalculated on cache hits.");

const [, other] = await call(onRequestGet, "?zone=ithaca");
assert.equal(other.events.length, 0);
await call(onRequestGet, "?zone=ithaca");
assert.equal(scans, 2, "cache empty cities too");
await call(onRequestGet, undefined, undefined, "https://preview.cirkular.test");
assert.equal(scans, 3, "keep site and preview cache keys separate");

const postKey = "1".repeat(64);
const id = "post-8234567890123-12345678-1234-4321-a987-123456789012";
const post = { id, postKey, title: "Public screening", date: date(), startTime: "20:00",
  addressQuery: "17A Suydam Place", addressId: "city-address" };
assert.equal((await call(onRequestPost, undefined, post))[0], 201);
const [, published] = await call(onRequestGet);
assert.ok(published.events.some(event => event.id === id));
assert.equal(scans, 4);
const entries = await Promise.all([...snapshots.values()].map(({ response }) => response.clone().text()));
assert.doesNotMatch(entries.join(" "), /keyHash|postKey/);
assert.ok(entries.some(value => value.includes(id)), "the public post was cached");
assert.equal((await call(onRequestDelete, undefined, { id, postKey: "2".repeat(64), zone: "brooklyn" }))[0], 403);
assert.ok((await call(onRequestGet))[1].events.some(event => event.id === id));
assert.equal(scans, 4, "denied deletion preserves the hot cache");
assert.equal((await call(onRequestDelete, undefined, { id, postKey, zone: "brooklyn" }))[0], 200);
assert.ok(!(await call(onRequestGet))[1].events.some(event => event.id === id));
assert.equal(scans, 5);
console.log("Publish and authorized delete refreshed the city. Wrong delete key was denied. Cache contained only public events.");

now += 5 * 60 * 1000;
failScan = true;
assert.equal((await call(onRequestGet))[0], 200);
failScan = false;
await call(onRequestGet);
assert.equal(scans, 7, "snapshot expires and a KV error must never become a cached empty snapshot");
console.log("Expired snapshots refreshed and a KV failure did not poison the cache.");

assert.equal((await call(onRequestPost, undefined, post))[0], 201);
const bulkStarted = Promise.withResolvers();
const bulkPaused = Promise.withResolvers();
pauseNextBulkRead = () => {
  bulkStarted.resolve();
  return bulkPaused.promise;
};
const olderFeed = call(onRequestGet);
await bulkStarted.promise;
assert.equal((await call(onRequestDelete, undefined, { id, postKey, zone: "brooklyn" }))[0], 200);
bulkPaused.resolve();
assert.ok((await olderFeed)[1].events.some(event => event.id === id), "in-flight read used the old records");
assert.ok(!(await call(onRequestGet))[1].events.some(event => event.id === id), "old read cannot refill the current cache");
console.log("A read in flight during deletion could not restore the deleted post to the shared snapshot.");

hideLatestPostUntil = now + 8000;
assert.equal((await call(onRequestPost, undefined, post))[0], 201);
assert.ok(!(await call(onRequestGet))[1].events.some(event => event.id === id));
now += 9000;
assert.ok((await call(onRequestGet))[1].events.some(event => event.id === id), "refresh promptly after KV propagation");
console.log("An initially stale KV read was refreshed within the short post-write cache window.");
