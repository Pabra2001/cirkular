const LIBRARY = "Library of Congress";
const COMMONS = "Wikimedia Commons";
const CACHE_SECONDS = 3600;
const WIKI_CATEGORIES = ["Animated short films", "Experimental films videos", "Abstract animations"];
const LOC_GENRE = /comedy|fiction film|animated film|dance|trick film|fantasy|experimental/i;
const EXCLUDE = /\b(trailer|teaser|interview|lecture|webinar|podcast|gameplay|porn|deepfake|ai.generated)\b/i;

async function json(url, signal) {
  const response = await fetch(url.href, {
    signal,
    ...(typeof window === "undefined" ? {
      headers: { "User-Agent": "CirkularTV/1.0 (https://cirkular.pages.dev/tv/)" },
    } : {}),
  });
  if (!response.ok) throw new Error(`Archive HTTP ${response.status}`);
  return response.json();
}

function allowedUrl(value, host, path) {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && url.host === host && path.test(url.pathname)) return url.href;
  } catch {}
  return "";
}

export function parseLibrary(data) {
  return (data.results || []).flatMap(item => {
    const record = item.item || {};
    const genre = (record.genre || []).join(" ");
    const notes = (record.notes || []).join(" ");
    const year = Number(String(item.date).slice(0, 4));
    const resource = item.resources?.[0];
    const manifest = allowedUrl(resource?.video_stream, "tile.loc.gov",
      /^\/streaming-services\/iiif\/service:mbrs:[a-z0-9:]+\/full\/full\/0\/full\/default\.m3u8$/i);
    const src = manifest.replace("/full/full/", "/full/,360/");
    const creditsUrl = allowedUrl(item.url, "www.loc.gov", /^\/item\/[a-z0-9]+\/$/i);
    if (!item.title || item.access_restricted !== false || !src || !creditsUrl || !(year >= 1890 && year <= 1925)
        || !LOC_GENRE.test(genre.replace(/\bnonfiction film/ig, "")) || !/silent film/i.test(genre)
        || /score|soundtrack|permission|restricted/i.test(notes) || EXCLUDE.test(item.title)
        || !(resource.duration >= 15)) return [];
    return [{
      identifier: `loc-${new URL(creditsUrl).pathname.split("/")[2]}`,
      title: item.title,
      collection: LIBRARY,
      src,
      hls: true,
      creditsUrl,
      captioned: false,
    }];
  });
}

export function parseCommons(data) {
  return (data.query?.pages || []).flatMap(page => {
    const info = page.videoinfo?.[0];
    const metadata = info?.extmetadata;
    const license = metadata?.LicenseShortName?.value || "";
    const title = page.title?.replace(/^File:/i, "").replace(/\.[^.]+$/, "").replace(/_/g, " ");
    const derivatives = info?.derivatives || [];
    const stream = derivatives.find(file => file.transcodekey === "480p.vp9.webm")
      || derivatives.find(file => file.transcodekey === "240p.vp9.webm");
    const src = allowedUrl(stream?.src, "upload.wikimedia.org", /^\/wikipedia\/commons\/transcoded\/.+\.vp9\.webm$/i);
    if (!page.pageid || !title || !src || EXCLUDE.test(title) || metadata?.Restrictions?.value
        || !/^(Public domain|CC0(?: 1\.0)?|CC BY(?:-SA)? [1-4]\.0)$/i.test(license)) return [];
    return [{
      identifier: `commons-${page.pageid}`,
      title,
      collection: COMMONS,
      src,
      mediaType: 'video/webm; codecs="vp9, opus"',
      creditsUrl: `https://commons.wikimedia.org/?curid=${page.pageid}`,
      captioned: false,
    }];
  });
}

async function libraryPage(page, signal) {
  const url = new URL("https://www.loc.gov/collections/national-screening-room/");
  url.search = new URLSearchParams({ fo: "json", c: "50", dates: "1890-1925", sp: String(page) });
  return parseLibrary(await json(url, signal));
}

async function commonsCategory(category, signal) {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query", generator: "categorymembers", gcmtitle: `Category:${category}`,
    gcmtype: "file", gcmlimit: "100", prop: "videoinfo", viprop: "derivatives|extmetadata",
    format: "json", formatversion: "2", origin: "*",
  });
  const first = await json(url, signal);
  const films = parseCommons(first);
  if (!first.continue) return films;
  for (const [key, value] of Object.entries(first.continue)) url.searchParams.set(key, value);
  try {
    return films.concat(parseCommons(await json(url, signal)));
  } catch {
    return films;
  }
}

async function discoverFeed(origin, key, load) {
  const cache = globalThis.caches?.default;
  const cacheKey = `${origin}/api/tv?feed-cache=2-${key}`;
  try {
    const cached = await cache?.match(cacheKey);
    if (cached) return await cached.json();
  } catch {}

  try {
    const films = await load(AbortSignal.timeout(4200));
    if (films.length) {
      try {
        await cache?.put(cacheKey, Response.json(films, {
          headers: { "cache-control": `public, max-age=${CACHE_SECONDS}` },
        }));
      } catch {}
    }
    return films;
  } catch (error) {
    if (typeof window === "undefined") console.warn("TV archive query failed", key, error.message);
    return [];
  }
}

export async function discoverFilms(origin, existingCollections = []) {
  const feeds = [];
  if (!existingCollections.includes(LIBRARY)) {
    for (const page of [1, 2, 3, 4]) {
      feeds.push(discoverFeed(origin, `loc-${page}`, signal => libraryPage(page, signal)));
    }
  }
  if (!existingCollections.includes(COMMONS)) {
    WIKI_CATEGORIES.forEach((category, index) => {
      feeds.push(discoverFeed(origin, `commons-${index}`, signal => commonsCategory(category, signal)));
    });
  }
  const films = (await Promise.all(feeds)).flat();
  return [...new Map(films.map(film => [film.identifier, film])).values()];
}
