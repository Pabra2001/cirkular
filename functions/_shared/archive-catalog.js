import seed from "./archive-seed.js";
import { normalizeWorkText, workKey } from "./work-key.js";

const chicago = "Art Institute of Chicago";
const met = "The Met";
const smithsonian = "National Museum of African American History and Culture";
const smithsonianRoot = "https://smithsonian-open-access.s3-us-west-2.amazonaws.com/metadata/edan";
const chicagoImageId = /^https:\/\/www\.artic\.edu\/iiif\/2\/([a-f0-9-]{36})\//i;
const ttl = 4 * 60 * 60;
const day = 24 * 60 * 60 * 1000;

const chicagoSeries = [
  ["photography", "photo", ["Alfred Stieglitz", "Julia Margaret Cameron", "Eugène Atget", "Gertrude Käsebier", "Edward Steichen"]],
  ["artist-prints", "visual", ["José Guadalupe Posada", "Suzanne Valadon", "Käthe Kollwitz", "Henri de Toulouse-Lautrec", "Odilon Redon"]],
  ["modernism", "painting", ["Piet Mondrian", "Wassily Kandinsky", "Lyubov Popova", "Marsden Hartley", "Arthur Dove", "Juan Gris"]],
  ["woodblock", "visual", ["Katsushika Hokusai", "Utagawa Hiroshige", "Utagawa Kuniyoshi", "Kitagawa Utamaro", "Tsukioka Yoshitoshi"]],
  ["design", "visual", ["Louis Sullivan", "Frank Lloyd Wright", "William Morris", "Charles Rennie Mackintosh"]],
];
const metSeries = [
  ["Disasters of War", "visual", /goya/i, /disasters of war/i],
  ["Egon Schiele", "visual", /schiele/i, /portrait|figure|nude|torso|woman|man|head/i],
  ["Benin", "sculpture", /edo/i, /mask|head|plaque|figure|leopard/i],
  ["Hokusai", "visual", /hokusai/i, /mount|waterfall|wave|bridge|poet|suruga/i],
  ["Winslow Homer", "painting", /homer/i, /watercolor|painting/i],
];

function text(value) {
  return typeof value === "string" ? value.replace(/<\/?[a-z][^>]*>/gi, "").replace(/\s+/g, " ").trim() : "";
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

async function chicagoWorks(series, period) {
  const [, medium, names] = series;
  const cursor = period % names.length;
  const artists = [names[cursor], names[(cursor + 1) % names.length]];
  const fields = "id,title,artist_title,date_display,image_id,is_public_domain,artwork_type_title";
  const responses = await Promise.allSettled(artists.map(async artist => {
    const params = new URLSearchParams({
      q: artist, limit: 65, fields,
    });
    return upstream("https://aggregator-data.artic.edu/api/v1/artworks/search?" + params);
  }));
  return responses.flatMap((response, index) => {
    if (response.status !== "fulfilled") return [];
    const artist = normalizeWorkText(artists[index]);
    return (response.value?.data || []).filter(item => item.is_public_domain === true
      && /^[a-f0-9-]{36}$/i.test(item.image_id || "")
      && normalizeWorkText(item.artist_title).includes(artist)
      && /^(photograph|print|painting|drawing|architectural drawing|textile|design|watercolor)$/i.test(item.artwork_type_title || "")
      && !/^(?:folio|manuscript|(?:front|back) cover|letter to)\b/i.test(item.title || ""))
      .map(item => ({
        id: "aic:" + item.id, source: chicago,
        medium: medium === "painting" && !/painting|watercolor/i.test(item.artwork_type_title) ? "visual" : medium, title: item.title, artist: item.artist_title, date: item.date_display,
        url: "https://www.artic.edu/artworks/" + item.id,
        ...chicagoImages(item.image_id),
      }));
  });
}

export async function chicagoSnapshot(now = Date.now()) {
  const period = Math.floor(now / day);
  const batches = await Promise.all(chicagoSeries.map(series => chicagoWorks(series, period)));
  return [...new Map(batches.flat().map(work => [work.id, work])).values()];
}

async function metWorks(series, period) {
  const [query, medium, maker, selection] = series;
  const params = new URLSearchParams({ hasImages: "true", q: query, limit: "80" });
  const { objectIDs } = await upstream("https://collectionapi.metmuseum.org/public/collection/v1.1/search?" + params, "json", 2100);
  if (!objectIDs?.length) return [];
  const offset = (period * 10) % objectIDs.length;
  const ids = [...objectIDs.slice(offset), ...objectIDs.slice(0, offset)].slice(0, 10);
  const records = await Promise.allSettled(ids.map(id =>
    upstream("https://collectionapi.metmuseum.org/public/collection/v1/objects/" + id, "json", 2100)));
  return records.flatMap(result => {
    const item = result.value;
    if (!item?.isPublicDomain || !/^https:\/\/images\.metmuseum\.org\/CRDImages\//i.test(item.primaryImageSmall || "")
      || !maker.test([item.artistDisplayName, item.culture].join(" "))
      || !selection.test([item.title, item.classification, item.medium].join(" "))) return [];
    return [{
      id: "met:" + item.objectID, source: met, medium, title: item.title,
      artist: item.artistDisplayName || item.culture, date: item.objectDate, url: item.objectURL,
      ...external(() => item.primaryImageSmall),
    }];
  });
}

async function smithsonianWorks(period) {
  const shard = (period % 256).toString(16).padStart(2, "0");
  const body = await upstream(smithsonianRoot + "/nmaahc/" + shard + ".txt", "text");
  const entries = [];
  for (const line of body.split("\n")) {
    if (!line) continue;
    const { unitCode, content } = JSON.parse(line);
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
      : /sculpture|textile|costumes|clothing|dolls|flags|banners/i.test(type) ? "sculpture" : "";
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

async function cached(key, load) {
  const cache = globalThis.caches?.default;
  const request = new Request("https://cirkular.internal/archive-catalog/v6/" + key);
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

export async function archiveCatalog(now = Date.now()) {
  const period = Math.floor(now / day);
  const snapshot = "https://raw.githubusercontent.com/Pabra2001/cirkular/archive-catalog-data/chicago.json";
  const jobs = [cached("chicago-snapshot", async () => {
    const records = await upstream(snapshot);
    return records.flatMap(work => {
      const match = chicagoImageId.exec(work.src || "");
      if (work.source !== chicago || !/^aic:\d+$/.test(work.id) || !match) return [];
      return [{ ...work, ...chicagoImages(match[1]) }];
    });
  })];
  const collection = metSeries[period % metSeries.length];
  jobs.push(cached("met/" + period, () => metWorks(collection, period)));
  jobs.push(cached("si/" + period, () => smithsonianWorks(period)));
  const live = (await Promise.all(jobs)).flat();
  const seen = new Set();
  return [...seed, ...live].flatMap(record => {
    if (!record.id || !record.title || !record.src || seen.has(record.id)) return [];
    seen.add(record.id);
    const norm = normalizeWorkText(record.artist);
    const artist = /^(?:unknown|anonymous|unidentified)\b/.test(norm) ? "" : norm;
    return [{ ...record, title: text(record.title), artist: text(record.artist), date: text(record.date), workKey: workKey(artist ? artist + "|" + normalizeWorkText(record.title) : record.id) }];
  });
}
