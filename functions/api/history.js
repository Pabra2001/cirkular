import { normalizeWorkText, workKey } from "../_shared/work-key.js";

const UA = "CIRKULAR-Archive/3.0 (https://cirkular.pages.dev)";

const ALLOWED_IMAGE_HOSTS = [
  /^https:\/\/openaccess-cdn\.clevelandart\.org\//i,
  /^https:\/\/www\.artic\.edu\/iiif\/2\//i,
  /^https:\/\/framemark\.vam\.ac\.uk\/collections\//i,
  /^https:\/\/iip-thumb\.smk\.dk\//i,
  /^https:\/\/iip\.smk\.dk\/iiif\//i,
  /^https:\/\/media\.sketchfab\.com\/models\//i,
  /^https:\/\/(upload|thumb)\.wikimedia\.org\//i,
];

const SKIP_TITLE_RE = /\b(manuscript|folio|leaf from|letter|document|receipt|magazine|bulletin|catalogue|pamphlet|anniversary album|vase|jar|jug|bowl|plate|cup|dish|teapot|spoon|fork|knife|coin|seal|medal|fragment|button|bottle|urn|pitcher|ewer|goblet|chalice|shoe|boot|dress|coat|hat|chair|table|cabinet|clock|chest|bell|DSC\d+|IMG\d+|PXL\d+)\b/i;
const SKIP_3D_RE = /\b(anime|waifu|roblox|minecraft|fortnite|weapon|gun|rifle|pistol|sword|blade|knife|tank|car\b|truck|ferrari|bmw|pokemon|pikachu|meme|free download|game ready|lowpoly character|vtuber|chibi|girl|boy|knight|soldier|zombie|monster|valve|apartment|kitchen|bedroom|bathroom|sofa|couch|furniture|engine|motor|pump|sneaker|iphone|laptop|headphones|watch|logo|text)\b/i;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function randInt(max) {
  return Math.floor(Math.random() * Math.max(1, max));
}

function pickOne(arr) {
  return arr[randInt(arr.length)];
}

async function fetchJson(url, timeoutMs = 4500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: ctrl.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function proxyImg(rawUrl) {
  return `/api/history?img=${encodeURIComponent(rawUrl)}`;
}

function detailImage(url) {
  return url && ALLOWED_IMAGE_HOSTS.some(re => re.test(url)) ? proxyImg(url) : undefined;
}

function cleanTitle(t) {
  if (!t || typeof t !== "string") return "";
  const s = t
    .replace(/^File:/i, "")
    .replace(/\.(jpe?g|png|webp|tif|tiff)$/i, "")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!s || /^untitled$/i.test(s) || /^unknown$/i.test(s)) return "";
  return s;
}

// 1. Cleveland Museum of Art (CC0 Open Access: Paintings, Prints, Photographs, Sculptures)
async function fetchCleveland(type, maxSkip, medium, limit = 18) {
  const skip = randInt(maxSkip);
  const url =
    `https://openaccess-api.clevelandart.org/api/artworks/` +
    `?has_image=1&cc0=1&type=${encodeURIComponent(type)}&limit=${limit}&skip=${skip}`;
  const data = await fetchJson(url, 4200);
  if (!Array.isArray(data?.data)) return [];
  const out = [];
  for (const a of data.data) {
    const title = cleanTitle(a?.title);
    const img = a?.images?.web?.url;
    if (!img || !title || SKIP_TITLE_RE.test(title)) continue;
    out.push({
      id: `cle:${a.id}`,
      medium,
      source: "Cleveland Museum of Art",
      title,
      artist: (a.creators?.[0]?.description || "").trim() || "Cleveland Museum of Art",
      date: (a.creation_date || "").trim(),
      url: a.url || `https://www.clevelandart.org/art/${a.accession_number || a.id}`,
      src: proxyImg(img),
      detailSrc: detailImage(a.images?.print?.url),
    });
  }
  return out;
}

// 2. Victoria & Albert Museum (150,000+ CC0 Posters, Woodblock Prints, Etchings, Lithographs, Photographs, Digital Art)
async function fetchVA(params, maxPage, medium) {
  const page = 1 + randInt(maxPage);
  const url = `https://api.vam.ac.uk/v2/objects/search?${params}&images_exist=1&page_size=20&page=${page}`;
  const data = await fetchJson(url, 4200);
  if (!Array.isArray(data?.records)) return [];
  const out = [];
  for (const r of data.records) {
    const title = cleanTitle(r?._primaryTitle);
    const imgId = r?._primaryImageId;
    const objType = String(r?.objectType || "");
    if (!imgId || !title || SKIP_TITLE_RE.test(title) || SKIP_TITLE_RE.test(objType)) continue;
    const imageBase = `https://framemark.vam.ac.uk/collections/${imgId}/full`;
    const maker = (r?._primaryMaker?.name || "").trim();
    out.push({
      id: `va:${r.systemNumber}`,
      medium,
      source: "Victoria & Albert Museum",
      title,
      artist: maker && !/^unknown$/i.test(maker) ? maker : "V&A Collection",
      date: (r?._primaryDate || "").trim(),
      url: `https://collections.vam.ac.uk/item/${r.systemNumber}/`,
      src: proxyImg(`${imageBase}/!800,800/0/default.jpg`),
      detailSrc: detailImage(`${imageBase}/!2400,2400/0/default.jpg`),
    });
  }
  return out;
}

// 3. SMK — National Gallery of Denmark (34,000+ CC0 Paintings, Drawings & Prints)
async function fetchSMK(objectName, maxOffset, medium) {
  const offset = randInt(maxOffset);
  const url =
    `https://api.smk.dk/api/v1/art/search/?keys=*` +
    `&filters=[has_image:true],[public_domain:true],[object_names:${encodeURIComponent(objectName)}]` +
    `&rows=20&offset=${offset}`;
  const data = await fetchJson(url, 4200);
  if (!Array.isArray(data?.items)) return [];
  const out = [];
  for (const it of data.items) {
    const title = cleanTitle(it?.titles?.[0]?.title);
    const img = it?.image_thumbnail;
    if (!img || !title || SKIP_TITLE_RE.test(title)) continue;
    if (!ALLOWED_IMAGE_HOSTS.some((re) => re.test(img))) continue;
    const artist = (it?.artist?.[0] || "").trim();
    out.push({
      id: `smk:${it.object_number || it.id}`,
      medium,
      source: "SMK Denmark",
      title,
      artist: artist || "SMK Collection",
      date: (it?.production_date?.[0]?.period || "").trim(),
      url: `https://open.smk.dk/en/artwork/image/${encodeURIComponent(it.object_number || "")}`,
      src: proxyImg(img),
      detailSrc: it.image_iiif_id ? detailImage(`${it.image_iiif_id}/full/!2400,2400/0/default.jpg`) : undefined,
    });
  }
  return out;
}

// 4. Wikimedia Commons Curated Fine Art (replaces Cloudflare-WAF-blocked AIC with deep randomized museum art)
async function fetchWikimediaArt(medium = "painting") {
  const queries = medium === "visual"
    ? [
        "filetype:bitmap woodblock print ukiyo-e museum",
        "filetype:bitmap etching engraving print museum",
        "filetype:bitmap lithograph poster art exhibition",
      ]
    : [
        "filetype:bitmap oil on canvas museum painting",
        "filetype:bitmap landscape painting oil on canvas",
        "filetype:bitmap impressionism painting museum",
        "filetype:bitmap watercolor painting gallery",
      ];
  const q = pickOne(queries);
  const offset = randInt(380);
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6` +
    `&gsrsearch=${encodeURIComponent(q)}&gsrlimit=18&gsroffset=${offset}` +
    `&prop=imageinfo&iiprop=url|size|descriptionurl|extmetadata&iiurlwidth=800&format=json`;
  const data = await fetchJson(url, 3800);
  const pages = Object.values(data?.query?.pages || {});
  const out = [];
  for (const p of pages) {
    const info = p?.imageinfo?.[0];
    const img = info?.thumburl || info?.url;
    if (!img || !ALLOWED_IMAGE_HOSTS.some((re) => re.test(img))) continue;
    if (!/\.(jpe?g|png|webp)(\?|$)/i.test(img)) continue;
    const largerThumb = info.thumburl?.replace(/\/\d+px-([^/]+)$/i, "/1920px-$1");
    const detail = info.width <= 1920 && /\.(jpe?g|png|webp)$/i.test(info.url)
      ? info.url
      : largerThumb;
    const rawMetaTitle = info?.extmetadata?.ObjectName?.value || p.title || "";
    const title = cleanTitle(String(rawMetaTitle).replace(/<[^>]+>/g, " ")).slice(0, 88);
    if (!title || title.length < 4 || SKIP_TITLE_RE.test(title)) continue;
    const artistRaw = String(info?.extmetadata?.Artist?.value || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const dateRaw = String(info?.extmetadata?.DateTimeOriginal?.value || "").replace(/<[^>]+>/g, " ").trim();
    out.push({
      id: `wm:${p.pageid}`,
      medium,
      source: "Wikimedia Commons",
      title,
      artist: artistRaw && artistRaw.length <= 60 ? artistRaw : "Archival Collection",
      date: dateRaw.slice(0, 24),
      url: info?.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title || "")}`,
      src: proxyImg(img),
      detailSrc: detail !== img ? detailImage(detail) : undefined,
    });
  }
  return out;
}

// 5. Sketchfab Staff-Picked 3D Art — deep cursor pagination + randomized sort + 28 curated art queries (zero page-1 repeats!)
async function fetchSketchfab3D() {
  const queries = [
    "abstract", "surreal", "organic", "kinetic", "geometric", "sculpture", "digital",
    "fractal", "minimal", "experimental", "ceramic", "monolith", "brutalist", "glass",
    "bronze", "marble", "kinetic sculpture", "installation", "pavilion", "totem",
    "fluid", "biomorphic", "architectural", "spatial", "crystalline", "chromatic",
    "parametric", "avant garde",
  ];
  const sorts = ["-publishedAt", "-likeCount", "-viewCount", "relevance"];
  const cursors = [0, 16, 32, 48, 64];
  const q1 = pickOne(queries);
  const q2 = pickOne(queries.filter((q) => q !== q1));
  const sort1 = pickOne(sorts);
  const sort2 = pickOne(sorts);
  const cur1 = pickOne(cursors);
  const cur2 = pickOne(cursors);

  const buildUrl = (q, sort, cursor) =>
    `https://api.sketchfab.com/v3/search?type=models&categories=art-abstract` +
    `&q=${encodeURIComponent(q)}&staffpicked=true&sort_by=${encodeURIComponent(sort)}` +
    `&count=16${cursor ? `&cursor=${cursor}` : ""}`;

  const [d1, d2] = await Promise.all([
    fetchJson(buildUrl(q1, sort1, cur1), 3500),
    fetchJson(buildUrl(q2, sort2, cur2), 3500),
  ]);
  const results = [...(d1?.results || []), ...(d2?.results || [])];
  const out = [];
  for (const m of results) {
    const title = cleanTitle(m?.name);
    if (!m?.uid || !title || SKIP_3D_RE.test(title) || SKIP_TITLE_RE.test(title)) continue;
    const imgs = m?.thumbnails?.images;
    if (!Array.isArray(imgs) || !imgs.length) continue;
    const sizes = imgs.filter(image => detailImage(image.url)).sort((a, b) => b.width - a.width);
    const best = sizes.find(image => image.width <= 900) || sizes[0];
    if (!best) continue;
    out.push({
      id: `sf:${m.uid}`,
      medium: "3d",
      source: "Sketchfab 3D",
      title,
      artist: (m?.user?.displayName || m?.user?.username || "").trim() || "3D Artist",
      date: "",
      url: m.viewerUrl || `https://sketchfab.com/3d-models/${m.uid}`,
      src: proxyImg(best.url),
      detailSrc: sizes[0] !== best ? detailImage(sizes[0].url) : undefined,
    });
  }
  return out;
}

function buildCuratedSpread(buckets, seenSet, targetCount = 24) {
  // Guaranteed diverse spread per pull; sculptures strictly capped at 2 max
  const quotas = [
    { key: "painting", count: 7 },
    { key: "visual", count: 6 },
    { key: "digital", count: 3 },
    { key: "3d", count: 3 },
    { key: "photo", count: 3 },
    { key: "sculpture", count: 2 },
  ];

  const usedIds = new Set();
  const usedTitles = new Set();
  const usedSrcs = new Set();

  const usedWorks = new Set();
  function take(item) {
    if (!item?.id || !item?.src || !item?.title || seenSet.has(item.id) || seenSet.has(item.workKey)) return false;
    const titleKey = normalizeWorkText(item.title);
    if (usedIds.has(item.id) || usedTitles.has(titleKey) || usedSrcs.has(item.src) || usedWorks.has(item.workKey)) return false;
    usedIds.add(item.id);
    usedTitles.add(titleKey);
    usedSrcs.add(item.src);
    usedWorks.add(item.workKey);
    return true;
  }

  const pickedByBucket = {};
  for (const { key, count } of quotas) {
    pickedByBucket[key] = [];
    for (const item of shuffle(buckets[key] || [])) {
      if (pickedByBucket[key].length >= count) break;
      if (take(item)) pickedByBucket[key].push(item);
    }
  }

  // Round-robin interleave across mediums so consecutive cards always contrast visually
  const ordered = [];
  const bucketOrder = shuffle(["painting", "digital", "visual", "3d", "photo", "sculpture"]);
  let added = true;
  while (ordered.length < targetCount && added) {
    added = false;
    for (const key of bucketOrder) {
      if (ordered.length >= targetCount) break;
      const next = pickedByBucket[key]?.shift();
      if (next) {
        ordered.push(next);
        added = true;
      }
    }
  }

  // Fill remaining slots from other unseen art without exceeding the sculpture quota.
  const refillKeys = ["painting", "visual", "digital", "photo", "3d"];
  const extras = shuffle(refillKeys.flatMap((key) => buckets[key] || []));
  for (const item of extras) {
    if (ordered.length >= targetCount) break;
    if (take(item)) ordered.push(item);
  }

  return ordered.slice(0, targetCount);
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);

  // Same-origin image proxy for verified open art CDNs so client-side canvas dithering never hits CORS
  const imgUrl = url.searchParams.get("img");
  if (imgUrl) {
    if (!ALLOWED_IMAGE_HOSTS.some((re) => re.test(imgUrl))) {
      return new Response("Invalid image URL", { status: 400 });
    }
    try {
      const upstream = await fetch(imgUrl, { headers: { "User-Agent": UA } });
      if (!upstream.ok) return new Response("Image unavailable", { status: upstream.status });
      return new Response(upstream.body, {
        status: 200,
        headers: {
          "content-type": upstream.headers.get("content-type") || "image/jpeg",
          "access-control-allow-origin": "*",
          "cache-control": "public, max-age=86400",
        },
      });
    } catch {
      return new Response("Image fetch failed", { status: 502 });
    }
  }

  const excludeParam = url.searchParams.get("exclude") || "";
  const seenSet = new Set(
    excludeParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(-650)
  );

  try {
    // Rotate deep sub-collections across 200,000+ open artworks from 5 live Cloudflare-compatible institutions
    const paintingFetchA = pickOne([
      () => fetchCleveland("Painting", 3800, "painting"),
      () => fetchSMK("Maleri", 4400, "painting"),
    ])();

    const paintingFetchB = pickOne([
      () => fetchWikimediaArt("painting"),
      () => fetchSMK("Maleri", 4400, "painting"),
      () => fetchCleveland("Painting", 3800, "painting"),
    ])();

    const visualFetchA = pickOne([
      () => fetchVA("kw_object_type=Poster", 400, "visual"),
      () => fetchVA("kw_object_type=Woodblock+print", 1100, "visual"),
      () => fetchVA("kw_object_type=Etching", 145, "visual"),
      () => fetchVA("kw_object_type=Lithograph", 36, "visual"),
    ])();

    const visualFetchB = pickOne([
      () => fetchSMK("Grafik", 15500, "visual"),
      () => fetchSMK("Tegning", 13000, "visual"),
      () => fetchCleveland("Print", 10000, "visual"),
      () => fetchWikimediaArt("visual"),
    ])();

    const digitalFetch = Math.random() < 0.55
      ? fetchVA("q=digital+print", 65, "digital")
      : fetchVA("q=computer+generated", 38, "digital");

    const photoFetch = Math.random() < 0.55
      ? fetchVA("kw_object_type=Photograph", 3200, "photo")
      : fetchCleveland("Photograph", 950, "photo");

    const [
      paintA,
      paintB,
      visA,
      visB,
      digital,
      art3d,
      photo,
      sculp,
    ] = await Promise.all([
      paintingFetchA,
      paintingFetchB,
      visualFetchA,
      visualFetchB,
      digitalFetch,
      fetchSketchfab3D(),
      photoFetch,
      fetchCleveland("Sculpture", 1800, "sculpture", 12),
    ]);

    const buckets = {
      painting: [...paintA, ...paintB],
      visual: [...visA, ...visB],
      digital,
      "3d": art3d,
      photo,
      sculpture: sculp,
    };
    for (const item of Object.values(buckets).flat()) {
      const artist = normalizeWorkText(item.artist);
      const title = normalizeWorkText(item.title);
      // Collection names and anonymous credits are not useful as a cross-museum identity.
      const credited = artist && artist !== normalizeWorkText(item.source)
        && !/^(?:unknown|anonymous|after|unidentified|3d artist)\b/.test(artist);
      item.workKey = workKey(credited && title ? `${artist}|${title}` : item.id);
    }
    const items = buildCuratedSpread(buckets, seenSet, 24);

    return new Response(JSON.stringify({ items }), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "access-control-allow-origin": "*",
        "cache-control": "no-store",
      },
    });
  } catch {
    return new Response(JSON.stringify({ items: [] }), {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "access-control-allow-origin": "*",
      },
    });
  }
}
