const UA = "CIRKULAR-Archive/2.0 (https://cirkular.pages.dev)";

const ALLOWED_IMAGE_HOSTS = [
  /^https:\/\/openaccess-cdn\.clevelandart\.org\//i,
  /^https:\/\/www\.artic\.edu\/iiif\/2\//i,
  /^https:\/\/framemark\.vam\.ac\.uk\/collections\//i,
  /^https:\/\/iip-thumb\.smk\.dk\//i,
  /^https:\/\/media\.sketchfab\.com\/models\//i,
];

const SKIP_TITLE_RE = /\b(manuscript|folio|leaf from|letter|document|receipt|magazine|bulletin|catalogue|pamphlet|anniversary album|vase|jar|jug|bowl|plate|cup|dish|teapot|spoon|fork|knife|coin|seal|medal|fragment|button|bottle|urn|pitcher|ewer|goblet|chalice|shoe|boot|dress|coat|hat|chair|table|cabinet|clock|chest|bell)\b/i;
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

function cleanTitle(t) {
  if (!t || typeof t !== "string") return "";
  const s = t.replace(/\s+/g, " ").trim();
  if (!s || /^untitled$/i.test(s) || /^unknown$/i.test(s)) return "";
  return s;
}

// 1. Art Institute of Chicago (CC0 IIIF: Paintings=1, Photographs=2, Drawings=14, Prints=18)
// Note: AIC Elasticsearch caps from+size <= 1000, so rotate curated themes + keep page <= 40
async function fetchAIC(typeId, maxPage, medium) {
  const themes = ["", "light", "color", "form", "night", "landscape", "abstract", "modern", "study", "figure", "water", "sky", "city"];
  const q = pickOne(themes);
  const safeMax = Math.min(maxPage, q ? 12 : 45);
  const page = 1 + randInt(safeMax);
  const url =
    `https://api.artic.edu/api/v1/artworks/search` +
    `?${q ? `q=${encodeURIComponent(q)}&` : ""}fields=id,title,artist_title,date_display,image_id,artwork_type_title` +
    `&limit=18&page=${page}` +
    `&query[bool][must][0][term][is_public_domain]=true` +
    `&query[bool][must][1][term][artwork_type_id]=${typeId}`;
  const data = await fetchJson(url, 1800);
  if (!Array.isArray(data?.data)) return [];
  const out = [];
  for (const a of data.data) {
    const title = cleanTitle(a?.title);
    if (!a?.image_id || !title || SKIP_TITLE_RE.test(title)) continue;
    const rawImg = `https://www.artic.edu/iiif/2/${a.image_id}/full/843,/0/default.jpg`;
    out.push({
      id: `aic:${a.id}`,
      medium,
      source: "Art Institute of Chicago",
      title,
      artist: (a.artist_title || "").trim() || "Art Institute of Chicago",
      date: (a.date_display || "").trim(),
      url: `https://www.artic.edu/artworks/${a.id}`,
      src: proxyImg(rawImg),
    });
  }
  return out;
}

// 2. Cleveland Museum of Art (CC0 Open Access: Paintings, Prints, Photographs, capped Sculptures)
async function fetchCleveland(type, maxSkip, medium, limit = 18) {
  const skip = randInt(maxSkip);
  const url =
    `https://openaccess-api.clevelandart.org/api/artworks/` +
    `?has_image=1&cc0=1&type=${encodeURIComponent(type)}&limit=${limit}&skip=${skip}`;
  const data = await fetchJson(url);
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
    });
  }
  return out;
}

// 3. Victoria & Albert Museum (Digital / Computer Art, Screenprints, Posters & Graphic Visual Art)
async function fetchVA(params, maxPage, medium) {
  const page = 1 + randInt(maxPage);
  const url = `https://api.vam.ac.uk/v2/objects/search?${params}&images_exist=1&page_size=20&page=${page}`;
  const data = await fetchJson(url);
  if (!Array.isArray(data?.records)) return [];
  const out = [];
  for (const r of data.records) {
    const title = cleanTitle(r?._primaryTitle);
    const imgId = r?._primaryImageId;
    const objType = String(r?.objectType || "");
    if (!imgId || !title || SKIP_TITLE_RE.test(title) || SKIP_TITLE_RE.test(objType)) continue;
    const rawImg = `https://framemark.vam.ac.uk/collections/${imgId}/full/!800,800/0/default.jpg`;
    const maker = (r?._primaryMaker?.name || "").trim();
    out.push({
      id: `va:${r.systemNumber}`,
      medium,
      source: "Victoria & Albert Museum",
      title,
      artist: maker && !/^unknown$/i.test(maker) ? maker : "V&A Collection",
      date: (r?._primaryDate || "").trim(),
      url: `https://collections.vam.ac.uk/item/${r.systemNumber}/`,
      src: proxyImg(rawImg),
    });
  }
  return out;
}

// 4. SMK — National Gallery of Denmark (CC0 Paintings, Drawings & Prints)
async function fetchSMK(objectName, maxOffset, medium) {
  const offset = randInt(maxOffset);
  const url =
    `https://api.smk.dk/api/v1/art/search/?keys=*` +
    `&filters=[has_image:true],[public_domain:true],[object_names:${encodeURIComponent(objectName)}]` +
    `&rows=18&offset=${offset}`;
  const data = await fetchJson(url);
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
    });
  }
  return out;
}

// 5. Sketchfab Staff-Picked 3D Art (strictly art-abstract category: Abstract, Surreal, Kinetic & Digital 3D)
async function fetchSketchfab3D() {
  const queries = [
    "abstract",
    "surreal",
    "organic",
    "kinetic",
    "geometric",
    "sculpture",
    "digital",
    "fractal",
    "minimal",
    "experimental",
  ];
  const q1 = pickOne(queries);
  const q2 = pickOne(queries.filter((q) => q !== q1));
  const [d1, d2] = await Promise.all([
    fetchJson(`https://api.sketchfab.com/v3/search?type=models&categories=art-abstract&q=${encodeURIComponent(q1)}&staffpicked=true&count=16`),
    fetchJson(`https://api.sketchfab.com/v3/search?type=models&categories=art-abstract&q=${encodeURIComponent(q2)}&staffpicked=true&count=16`),
  ]);
  const results = [...(d1?.results || []), ...(d2?.results || [])];
  const out = [];
  for (const m of results) {
    const title = cleanTitle(m?.name);
    if (!m?.uid || !title || SKIP_3D_RE.test(title) || SKIP_TITLE_RE.test(title)) continue;
    const imgs = m?.thumbnails?.images;
    if (!Array.isArray(imgs) || !imgs.length) continue;
    const best = imgs
      .slice()
      .sort((a, b) => Math.abs((a.width || 0) - 720) - Math.abs((b.width || 0) - 720))[0];
    if (!best?.url || !ALLOWED_IMAGE_HOSTS.some((re) => re.test(best.url))) continue;
    out.push({
      id: `sf:${m.uid}`,
      medium: "3d",
      source: "Sketchfab 3D",
      title,
      artist: (m?.user?.displayName || m?.user?.username || "").trim() || "3D Artist",
      date: "",
      url: m.viewerUrl || `https://sketchfab.com/3d-models/${m.uid}`,
      src: proxyImg(best.url),
    });
  }
  return out;
}

function buildCuratedSpread(buckets, seenSet, targetCount = 20) {
  // Guaranteed diverse spread per 20-card pull; sculptures strictly capped at 2 max
  const quotas = [
    { key: "painting", count: 6 },
    { key: "visual", count: 5 },
    { key: "digital", count: 3 },
    { key: "3d", count: 3 },
    { key: "photo", count: 2 },
    { key: "sculpture", count: 1 },
  ];

  const usedIds = new Set();
  const usedTitles = new Set();
  const usedSrcs = new Set();

  const filterFresh = (list, honorSeen) =>
    shuffle(list).filter((item) => {
      if (!item?.id || !item?.src || !item?.title) return false;
      const tKey = item.title.toLowerCase().slice(0, 42);
      if (usedIds.has(item.id) || usedTitles.has(tKey) || usedSrcs.has(item.src)) return false;
      if (honorSeen && seenSet.has(item.id)) return false;
      return true;
    });

  const pickedByBucket = {};
  for (const { key, count } of quotas) {
    pickedByBucket[key] = [];
    const pool = filterFresh(buckets[key] || [], true);
    for (const item of pool) {
      if (pickedByBucket[key].length >= count) break;
      const tKey = item.title.toLowerCase().slice(0, 42);
      if (usedIds.has(item.id) || usedTitles.has(tKey) || usedSrcs.has(item.src)) continue;
      pickedByBucket[key].push(item);
      usedIds.add(item.id);
      usedTitles.add(tKey);
      usedSrcs.add(item.src);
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

  // Top up any shortfall from remaining non-sculpture pools first, keeping sculpture <= 2
  const refillKeys = ["painting", "visual", "digital", "3d", "photo"];
  for (const honorSeen of [true, false]) {
    if (ordered.length >= targetCount) break;
    const extras = shuffle(refillKeys.flatMap((k) => buckets[k] || []));
    for (const item of filterFresh(extras, honorSeen)) {
      if (ordered.length >= targetCount) break;
      const tKey = item.title.toLowerCase().slice(0, 42);
      if (usedIds.has(item.id) || usedTitles.has(tKey) || usedSrcs.has(item.src)) continue;
      ordered.push(item);
      usedIds.add(item.id);
      usedTitles.add(tKey);
      usedSrcs.add(item.src);
    }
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
      .slice(0, 200)
  );

  try {
    // Rotate sub-collections on every pull across 75,000+ open artworks from 5 diverse institutions
    const paintingFetchB = Math.random() < 0.5
      ? fetchCleveland("Painting", 3800, "painting")
      : fetchSMK("Maleri", 4400, "painting");

    const visualFetchA = Math.random() < 0.5
      ? fetchVA("kw_object_type=Poster", 400, "visual")
      : fetchVA("kw_object_type=Screenprint", 7, "visual");

    const visualFetchB = pickOne([
      () => fetchAIC(18, 900, "visual"),          // AIC Prints
      () => fetchAIC(14, 380, "visual"),          // AIC Drawings & Watercolors
      () => fetchCleveland("Print", 10000, "visual"),
    ])();

    const digitalFetch = Math.random() < 0.55
      ? fetchVA("q=digital+print", 65, "digital")
      : fetchVA("q=computer+generated", 38, "digital");

    const photoFetch = Math.random() < 0.55
      ? fetchAIC(2, 200, "photo")                 // AIC Photography
      : fetchCleveland("Photograph", 950, "photo");

    const [
      aicPaint,
      otherPaint,
      visA,
      visB,
      digital,
      art3d,
      photo,
      sculp,
    ] = await Promise.all([
      fetchAIC(1, 100, "painting"),
      paintingFetchB,
      visualFetchA,
      visualFetchB,
      digitalFetch,
      fetchSketchfab3D(),
      photoFetch,
      fetchCleveland("Sculpture", 1800, "sculpture", 10),
    ]);

    const items = buildCuratedSpread(
      {
        painting: [...aicPaint, ...otherPaint],
        visual: [...visA, ...visB],
        digital,
        "3d": art3d,
        photo,
        sculpture: sculp,
      },
      seenSet,
      24
    );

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
