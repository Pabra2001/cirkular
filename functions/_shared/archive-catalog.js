import seed from "./archive-seed.js";
import { normalizeWorkText, workKey } from "./work-key.js";

const chicago = "Art Institute of Chicago";
const met = "The Met";
const smithsonian = "National Museum of African American History and Culture";
const cleveland = "Cleveland Museum of Art";
const va = "Victoria & Albert Museum";
const smk = "SMK Denmark";
const smithsonianRoot = "https://smithsonian-open-access.s3-us-west-2.amazonaws.com/metadata/edan";
const chicagoImageId = /^https:\/\/www\.artic\.edu\/iiif\/2\/([a-f0-9-]{36})\//i;
const smkImageHost = /^https:\/\/(iip-thumb|iip)\.smk\.dk\//i;
const ttl = 4 * 60 * 60;
const day = 24 * 60 * 60 * 1000;

const SKIP_TITLE_RE = /\b(manuscript|folio|leaf from|letter|document|receipt|magazine|bulletin|catalogue|pamphlet|anniversary album|vase|jar|jug|bowl|plate|cup|dish|teapot|spoon|fork|knife|coin|seal|medal|fragment|button|bottle|urn|pitcher|ewer|goblet|chalice|shoe|boot|dress|coat|hat|chair|table|cabinet|clock|chest|bell|textile|sampler|envelope|ticket|menu|invoice|DSC\d+|IMG\d+|PXL\d+)\b/i;

// Curated 2D Met searches across paintings, prints, drawings, and photographs (zero sculptures).
// Index 1 stays Egon Schiele so deterministic unit tests (period = 1) remain stable.
const metSeries = [
  ["Disasters of War", "visual", /goya/i, /disasters of war|etching|print/i],
  ["Egon Schiele", "visual", /schiele/i, /portrait|figure|nude|torso|woman|man|head/i],
  ["Hokusai", "visual", /hokusai/i, /mount|waterfall|wave|bridge|poet|suruga|print/i],
  ["Winslow Homer", "painting", /homer/i, /watercolor|painting/i],
  ["Hiroshige", "visual", /hiroshige/i, /print|woodblock|bridge|rain|snow|moon|view/i],
  ["Degas", "painting", /degas/i, /painting|pastel|dancer|ballet|race|portrait/i],
  ["Walker Evans", "photo", /evans/i, /photograph|gelatin|silver/i],
  ["Alfred Stieglitz", "photo", /stieglitz/i, /photograph|platinum|gelatin|print/i],
  ["Cezanne", "painting", /c[eé]zanne/i, /painting|oil|watercolor/i],
  ["Rembrandt", "visual", /rembrandt/i, /etching|drypoint|print|drawing/i],
  ["Odilon Redon", "visual", /redon/i, /lithograph|pastel|painting|print/i],
  ["Julia Margaret Cameron", "photo", /cameron/i, /photograph|albumen|print/i],
];

function randInt(max) {
  return Math.floor(Math.random() * Math.max(1, max));
}

function pickOne(arr) {
  return arr[randInt(arr.length)];
}

function text(value) {
  return typeof value === "string" ? value.replace(/<\/?[a-z][^>]*>/gi, "").replace(/\s+/g, " ").trim() : "";
}

function cleanTitle(t) {
  const s = text(t)
    .replace(/^File:/i, "")
    .replace(/\.(jpe?g|png|webp|tif|tiff)$/i, "")
    .replace(/_/g, " ")
    .trim();
  if (!s || /^(untitled|unknown|no title)$/i.test(s)) return "";
  return s;
}

async function upstream(url, format = "json", timeout = 3600) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(timeout),
    headers: { Accept: format === "json" ? "application/json" : "text/plain", "User-Agent": "Circular Archive (https://cirkular.pages.dev)" },
  });
  if (!response.ok) throw new Error("Archive source HTTP " + response.status);
  return format === "json" ? response.json() : response.text();
}

function chicagoImages(id) {
  const base = "https://www.artic.edu/iiif/2/" + id + "/full/";
  return { src: base + "600,/0/default.jpg", detailSrc: base + "843,/0/default.jpg" };
}

function external(raw, size) {
  const src = "/api/history?img=" + encodeURIComponent(raw(size || 650));
  const detailSrc = "/api/history?img=" + encodeURIComponent(raw(1100));
  return { src, detailSrc };
}

async function metWorks(series, deterministicOffset) {
  const [query, medium, maker, selection] = series;
  const params = new URLSearchParams({ hasImages: "true", q: query, limit: "80" });
  const { objectIDs } = await upstream("https://collectionapi.metmuseum.org/public/collection/v1.1/search?" + params, "json", 2200);
  if (!objectIDs?.length) return [];
  const offset = deterministicOffset != null ? (deterministicOffset * 10) % objectIDs.length : randInt(objectIDs.length);
  const ids = [...objectIDs.slice(offset), ...objectIDs.slice(0, offset)].slice(0, 12);
  const records = await Promise.allSettled(ids.map(id =>
    upstream("https://collectionapi.metmuseum.org/public/collection/v1/objects/" + id, "json", 2100)));
  return records.flatMap(result => {
    const item = result.value;
    if (!item?.isPublicDomain || !/^https:\/\/images\.metmuseum\.org\/CRDImages\//i.test(item.primaryImageSmall || "")
      || !maker.test([item.artistDisplayName, item.culture].join(" "))
      || !selection.test([item.title, item.classification, item.medium].join(" "))) return [];
    const title = cleanTitle(item.title);
    if (!title || SKIP_TITLE_RE.test(title)) return [];
    return [{
      id: "met:" + item.objectID, source: met, medium, title,
      artist: item.artistDisplayName || item.culture, date: item.objectDate, url: item.objectURL,
      ...external(() => item.primaryImageSmall),
    }];
  });
}

async function smithsonianWorks(shardNum) {
  const shard = (shardNum % 256).toString(16).padStart(2, "0");
  const body = await upstream(smithsonianRoot + "/nmaahc/" + shard + ".txt", "text", 3200);
  const entries = [];
  for (const line of body.split("\n")) {
    if (!line) continue;
    let parsed;
    try { parsed = JSON.parse(line); } catch { continue; }
    const { unitCode, content } = parsed;
    if (unitCode !== "NMAAHC") continue;
    const record = content?.descriptiveNonRepeating;
    const image = record?.online_media?.media?.find(item => item.type === "Images" && item.usage?.access === "CC0"
      && /^[a-z0-9_-]+$/i.test(item.idsId || ""));
    const type = (content?.indexedStructured?.object_type || []).join(" ");
    const title = text(record?.title?.content);
    if (!image || !title || !/^https:\/\/nmaahc\.si\.edu\/object\//i.test(record.record_link)
      || /(?:documents|manuscripts|letters|clippings|booklets|receipts|correspondence)/i.test(type)
      || /^(?:negative for|verso of|envelope|letter to)\b/i.test(title)) continue;
    const medium = /photographs|portraits|stereographs/i.test(type) ? "photo"
      : /posters|drawings|paintings|prints/i.test(type) ? "visual"
      : "";
    if (!medium) continue;
    const artist = content?.freetext?.name?.find(name => /photograph|artist|maker|creat|design|manufactur/i.test(name.label));
    entries.push({
      id: "si:" + record.record_ID, source: smithsonian, medium, title, artist: artist?.content,
      date: content?.freetext?.date?.[0]?.content, url: record.record_link,
      ...external(size => "https://ids.si.edu/ids/deliveryService?" + new URLSearchParams({ id: image.idsId, max: String(size) })),
    });
  }
  return entries;
}

// Cleveland Museum of Art — live randomized CC0 Paintings, Prints, Drawings, Photographs
async function clevelandWorks(type, maxSkip, medium, limit = 14) {
  const skip = randInt(maxSkip);
  const url = `https://openaccess-api.clevelandart.org/api/artworks/?has_image=1&cc0=1&type=${encodeURIComponent(type)}&limit=${limit}&skip=${skip}`;
  const data = await upstream(url, "json", 3200);
  if (!Array.isArray(data?.data)) return [];
  const out = [];
  for (const a of data.data) {
    const title = cleanTitle(a?.title);
    const img = a?.images?.web?.url;
    if (!img || !title || SKIP_TITLE_RE.test(title)) continue;
    if (!/^https:\/\/openaccess-cdn\.clevelandart\.org\//i.test(img)) continue;
    const printImg = a?.images?.print?.url;
    out.push({
      id: `cle:${a.id}`,
      medium,
      source: cleveland,
      title,
      artist: text(a.creators?.[0]?.description) || cleveland,
      date: text(a.creation_date),
      url: a.url || `https://www.clevelandart.org/art/${a.accession_number || a.id}`,
      src: "/api/history?img=" + encodeURIComponent(img),
      detailSrc: printImg && /^https:\/\/openaccess-cdn\.clevelandart\.org\//i.test(printImg)
        ? "/api/history?img=" + encodeURIComponent(printImg)
        : undefined,
    });
  }
  return out;
}

// Victoria & Albert Museum — live randomized 150,000+ CC0 Posters, Prints, Paintings, Photographs
async function vaWorks(params, maxPage, medium) {
  const page = 1 + randInt(maxPage);
  const url = `https://api.vam.ac.uk/v2/objects/search?${params}&images_exist=1&page_size=16&page=${page}`;
  const data = await upstream(url, "json", 3200);
  if (!Array.isArray(data?.records)) return [];
  const out = [];
  for (const r of data.records) {
    const title = cleanTitle(r?._primaryTitle);
    const imgId = r?._primaryImageId;
    const objType = String(r?.objectType || "");
    if (!imgId || !title || SKIP_TITLE_RE.test(title) || SKIP_TITLE_RE.test(objType)) continue;
    const imageBase = `https://framemark.vam.ac.uk/collections/${imgId}/full`;
    const maker = text(r?._primaryMaker?.name);
    out.push({
      id: `va:${r.systemNumber}`,
      medium,
      source: va,
      title,
      artist: maker && !/^unknown$/i.test(maker) ? maker : "V&A Collection",
      date: text(r?._primaryDate),
      url: `https://collections.vam.ac.uk/item/${r.systemNumber}/`,
      src: "/api/history?img=" + encodeURIComponent(`${imageBase}/!800,800/0/default.jpg`),
      detailSrc: "/api/history?img=" + encodeURIComponent(`${imageBase}/!1800,1800/0/default.jpg`),
    });
  }
  return out;
}

// SMK National Gallery of Denmark — live randomized 34,000+ CC0 Paintings, Prints, Drawings
async function smkWorks(objectName, maxOffset, medium) {
  const offset = randInt(maxOffset);
  const url =
    `https://api.smk.dk/api/v1/art/search/?keys=*` +
    `&filters=[has_image:true],[public_domain:true],[object_names:${encodeURIComponent(objectName)}]` +
    `&rows=16&offset=${offset}`;
  const data = await upstream(url, "json", 3200);
  if (!Array.isArray(data?.items)) return [];
  const out = [];
  for (const it of data.items) {
    const title = cleanTitle(it?.titles?.[0]?.title);
    const img = it?.image_thumbnail;
    if (!img || !title || SKIP_TITLE_RE.test(title) || !smkImageHost.test(img)) continue;
    const artist = text(it?.artist?.[0]);
    out.push({
      id: `smk:${it.object_number || it.id}`,
      medium,
      source: smk,
      title,
      artist: artist || "SMK Collection",
      date: text(it?.production_date?.[0]?.period),
      url: `https://open.smk.dk/en/artwork/image/${encodeURIComponent(it.object_number || "")}`,
      src: "/api/history?img=" + encodeURIComponent(img),
      detailSrc: it.image_iiif_id && smkImageHost.test(it.image_iiif_id)
        ? "/api/history?img=" + encodeURIComponent(`${it.image_iiif_id}/full/!1800,1800/0/default.jpg`)
        : undefined,
    });
  }
  return out;
}

async function cached(key, load) {
  const cache = globalThis.caches?.default;
  const request = new Request("https://cirkular.internal/archive-catalog/v7/" + key);
  try {
    const saved = await cache?.match(request);
    if (saved) return await saved.json();
  } catch {
    // Cache failure must not take the institution offline.
  }
  try {
    const records = await load();
    if (records.length) {
      const response = Response.json(records, { headers: { "cache-control": "public, max-age=" + ttl } });
      await cache?.put(request, response).catch(() => {});
    }
    return records;
  } catch {
    return [];
  }
}

function normalizeRecords(list) {
  const seen = new Set();
  return list.flatMap(record => {
    if (!record?.id || !record.title || !record.src || seen.has(record.id)) return [];
    if (record.medium === "sculpture" || record.medium === "3d") return [];
    seen.add(record.id);
    const norm = normalizeWorkText(record.artist);
    const artist = /^(?:unknown|anonymous|unidentified)\b/.test(norm) ? "" : norm;
    return [{
      ...record,
      title: text(record.title),
      artist: text(record.artist),
      date: text(record.date),
      workKey: workKey(artist ? artist + "|" + normalizeWorkText(record.title) : record.id),
    }];
  });
}

export async function archiveCatalog(now) {
  const isDeterministicTest = typeof now === "number";
  const period = Math.floor((isDeterministicTest ? now : Date.now()) / day);
  const snapshot = "https://raw.githubusercontent.com/Pabra2001/cirkular/archive-catalog-data/chicago.json";

  // 1. Art Institute of Chicago reviewed snapshot (fast edge-cached baseline)
  const jobs = [cached("chicago-snapshot", async () => {
    const records = await upstream(snapshot);
    return records.flatMap(work => {
      const match = chicagoImageId.exec(work.src || "");
      if (work.source !== chicago || !/^aic:\d+$/.test(work.id) || !match) return [];
      return [{ ...work, ...chicagoImages(match[1]) }];
    });
  })];

  // 2. The Met — fresh randomized series + offset per request (deterministic only when test passes explicit `now`)
  if (isDeterministicTest) {
    jobs.push(metWorks(metSeries[period % metSeries.length], period).catch(() => []));
    jobs.push(smithsonianWorks(period).catch(() => []));
  } else {
    const metPick = pickOne(metSeries);
    const siShard = randInt(256);
    jobs.push(metWorks(metPick, null).catch(() => []));
    // 3. Smithsonian NMAAHC — random shard out of 256 per request (per-shard edge cache keeps repeat hits fast)
    jobs.push(cached("si-shard/" + siShard, () => smithsonianWorks(siShard)));
    // 4. Cleveland Museum of Art — live randomized CC0 paintings, prints/drawings, and photographs
    jobs.push(clevelandWorks("Painting", 2400, "painting", 14).catch(() => []));
    jobs.push(clevelandWorks(pickOne(["Print", "Drawing"]), 3500, "visual", 14).catch(() => []));
    jobs.push(clevelandWorks("Photograph", 1800, "photo", 12).catch(() => []));
    // 5. Victoria & Albert Museum — live randomized posters, prints, and photographs
    jobs.push(vaWorks(pickOne(["q_object_type=poster", "q_object_type=print", "q_object_type=woodblock+print"]), 120, "visual").catch(() => []));
    jobs.push(vaWorks("q_object_type=photograph", 140, "photo").catch(() => []));
    // 6. SMK Denmark — live randomized paintings and prints
    jobs.push(smkWorks("Maleri", 1800, "painting").catch(() => []));
    jobs.push(smkWorks(pickOne(["Kobberstik", "Tegning", "Træsnit"]), 1600, "visual").catch(() => []));
  }

  const live = normalizeRecords((await Promise.all(jobs)).flat());
  // Only fall back to the static seed catalog during an upstream outage — never inject fixed starter works into normal live loads!
  if (live.length >= 24 || (isDeterministicTest && live.length > 0)) {
    return live;
  }
  return normalizeRecords([...live, ...seed]);
}
