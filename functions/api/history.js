import { archiveModels } from '../../archive-model-catalog.js';
import { curatedLibraryArt, curatedLibraryModel } from "../_shared/archive-model-library.js";
import { selectMetModel } from "../_shared/archive-met-models.js";
import { archiveCatalog } from "../_shared/archive-catalog.js";
import { normalizeWorkText } from "../_shared/work-key.js";

const UA = "CIRKULAR-Archive/4.0 (https://cirkular.pages.dev)";

const ALLOWED_IMAGE_HOSTS = [
  /^https:\/\/cdn\.polyhaven\.com\/asset_img\//i,
  /^https:\/\/openaccess-cdn\.clevelandart\.org\//i,
  /^https:\/\/www\.artic\.edu\/iiif\/2\//i,
  /^https:\/\/framemark\.vam\.ac\.uk\/collections\//i,
  /^https:\/\/iip-thumb\.smk\.dk\//i,
  /^https:\/\/iip\.smk\.dk\/iiif\//i,
  /^https:\/\/media\.sketchfab\.com\/models\//i,
  /^https:\/\/(upload|thumb)\.wikimedia\.org\//i,
  /^https:\/\/images\.metmuseum\.org\/CRDImages\//i,
  /^https:\/\/ids\.si\.edu\/ids\/deliveryService\?/i,
];

function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function selectArchiveWorks(catalog, excluded, limit = 24) {
  const mediums = shuffle(["painting", "visual", "photo", "sculpture"]);
  const quotas = { painting: 7, visual: 9, photo: 6, sculpture: 2 };
  const buckets = Object.fromEntries(mediums.map(medium => [medium, []]));
  for (const work of shuffle(catalog)) buckets[work.medium]?.push(work);

  const titles = new Set();
  const images = new Set();
  const keys = new Set(excluded);
  const artists = new Map();
  const sources = new Map();
  function take(work, balance) {
    const title = normalizeWorkText(work.title);
    const artist = normalizeWorkText(work.artist);
    if (!title || titles.has(title) || images.has(work.src) || keys.has(work.id) || keys.has(work.workKey)) return false;
    if (balance && ((artist && (artists.get(artist) || 0) >= 2) || (sources.get(work.source) || 0) >= 12)) return false;
    titles.add(title);
    images.add(work.src);
    keys.add(work.id);
    keys.add(work.workKey);
    if (artist) artists.set(artist, (artists.get(artist) || 0) + 1);
    sources.set(work.source, (sources.get(work.source) || 0) + 1);
    return true;
  }

  const result = [];
  let progress = true;
  while (progress && result.length < limit) {
    progress = false;
    for (const medium of mediums) {
      if (result.length === limit) break;
      if (!quotas[medium]) continue;
      let next = buckets[medium].shift();
      while (next && !take(next, true)) next = buckets[medium].shift();
      if (!next) continue;
      result.push(next);
      quotas[medium]--;
      progress = true;
    }
  }

  // History can exhaust a source or a medium. Fill with unseen archive works.
  for (const work of shuffle(catalog)) {
    if (result.length === limit) break;
    if (work.medium === "sculpture") continue;
    if (take(work, false)) result.push(work);
  }
  return result;
}

async function imageResponse(imageUrl) {
  if (!ALLOWED_IMAGE_HOSTS.some(pattern => pattern.test(imageUrl))) {
    return new Response("Invalid image URL", { status: 400 });
  }
  try {
    const upstream = await fetch(imageUrl, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(5000),
    });
    if (!upstream.ok) return new Response("Image unavailable", { status: upstream.status });
    const type = upstream.headers.get("content-type");
    if (!type?.startsWith("image/") || type.includes("svg")) {
      await upstream.body?.cancel();
      return new Response("Image unavailable", { status: 502 });
    }
    return new Response(upstream.body, {
      headers: {
        "content-type": type,
        "access-control-allow-origin": "*",
        "cache-control": "public, max-age=86400",
      },
    });
  } catch {
    return new Response("Image fetch failed", { status: 502 });
  }
}

export async function onRequestGet({ request }) {
  const { searchParams } = new URL(request.url);
  const imageUrl = searchParams.get("img");
  if (imageUrl) return imageResponse(imageUrl);

  const excluded = new Set((searchParams.get("exclude") || "").split(",")
    .map(id => id.trim()).filter(Boolean).slice(-650));
  const wantsModels = searchParams.get("models") === "1";
  const metModel = wantsModels ? selectMetModel(excluded) : null;
  const [catalog, libraryModel, libraryArt] = await Promise.all([
    archiveCatalog(),
    wantsModels ? curatedLibraryModel(excluded) : null,
    wantsModels ? curatedLibraryArt(excluded) : null,
  ]);
  const metPhoto = metModel?.id.replace("met3d:", "met:");
  const items = selectArchiveWorks(catalog, metPhoto ? new Set([...excluded, metPhoto]) : excluded);
  const [buddha, boot, radio] = archiveModels.map(model => model.id);
  const models = wantsModels
    ? [metModel, boot, libraryArt, buddha, libraryModel || radio].filter(Boolean)
    : [buddha, boot, radio];
  return Response.json({ items, models }, {
    headers: { "access-control-allow-origin": "*", "cache-control": "no-store" },
  });
}
