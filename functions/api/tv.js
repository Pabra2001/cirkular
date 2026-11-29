import { discoverFilms } from "../../tv/archive-feeds.js";
import { filmCatalog, programLineup } from "../../tv/catalog.js";

const FALLBACK_CHANNELS = [
  { id: "un-chien-andalou_1929", title: "BUÑUEL & DALÍ — UN CHIEN ANDALOU" },
  { id: "Meshes_Of_The_Afternoon_Maya_Deren", title: "MAYA DEREN — MESHES OF THE AFTERNOON" },
  { id: "BalletMecanique_1924_Man_Ray_Fernand_Leger_Dudley_Murphy_DADA_Visual_Poetry", title: "MAN RAY & LÉGER — BALLET MÉCANIQUE" },
  { id: "le-sang-dun-poete-aka-the-blood-of-a-poet_1930", title: "JEAN COCTEAU — BLOOD OF A POET" },
  { id: "ChelovekskinoapparatomManWithAMovieCamera", title: "DZIGA VERTOV — MOVIE CAMERA" },
  { id: "ArteReneClairwFrancisPicabiaErikSatieEntracte1924", title: "PICABIA & SATIE — ENTR'ACTE" },
  { id: "1016-sam-anemic-cinema-4-184-030", title: "MARCEL DUCHAMP — ANÉMIC CINÉMA" },
  { id: "Rhythmus21", title: "HANS RICHTER — RHYTHMUS 21" },
  { id: "Vampyr_201612", title: "CARL DREYER — VAMPYR" }
];

const MP4_CACHE = new Map();

async function resolveMp4Url(identifier, requestedFile) {
  if (!/^[A-Za-z0-9._-]{2,120}$/.test(identifier)) return null;
  const cacheKey = requestedFile ? `${identifier}/${requestedFile}` : identifier;
  if (MP4_CACHE.has(cacheKey)) return MP4_CACHE.get(cacheKey);
  try {
    const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(identifier)}/files`);
    if (!res.ok) return null;
    const data = await res.json();
    const files = data?.result || [];
    // Prefer fast-starting web MP4s (512kb / < 80MB) — identical sharpness in dither, 5x faster startup
    const mp4s = files.filter((f) => /\.mp4$/i.test(f.name) && !/\.ia\.mp4$/i.test(f.name));
    mp4s.sort((a, b) => (Number(a.size || 9e12) - Number(b.size || 9e12)));
    const mp4 = requestedFile
      ? files.find(f => f.name === requestedFile && /\.mp4$/i.test(f.name))
      : mp4s.find(f => Number(f.size || 0) > 400_000) || mp4s[0] || files.find(f => /\.mp4$/i.test(f.name));
    if (!mp4) return null;
    const stem = mp4.name.slice(0, -4).toLowerCase();
    const subtitleNames = [".en.srt", ".eng.srt", ".en-us.srt", ".en-gb.srt", ".srt"];
    const srt = subtitleNames.map(suffix => files.find(f =>
      f.name.toLowerCase() === stem + suffix && !/asr|automatic speech/i.test(f.format || "")
    )).find(Boolean);
    const out = {
      file: mp4.name,
      mp4: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(mp4.name)}`,
      srt: srt ? `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(srt.name)}` : ""
    };
    if (MP4_CACHE.size > 200) MP4_CACHE.clear();
    MP4_CACHE.set(cacheKey, out);
    return out;
  } catch {
    return null;
  }
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  if (url.searchParams.get("list") === "1") {
    const liveFilms = await discoverFilms(url.origin);
    const catalog = [...liveFilms, ...filmCatalog.map(film => ({...film, reserve: true}))];
    return Response.json({ channels: programLineup(catalog), catalog }, {
      headers: { "access-control-allow-origin": "*", "cache-control": "no-store" },
    });
  }

  // 2. Stream any resolved Internet Archive identifier (skip metadata round-trip when file param is provided)
  const id = url.searchParams.get("id") || FALLBACK_CHANNELS[0].id;
  const directFile = url.searchParams.get("file");
  let resolved = null;
  if (directFile && !url.searchParams.get("subs") && /^[A-Za-z0-9._-]{2,120}$/.test(id)) {
    resolved = {
      mp4: `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(directFile)}`,
      srt: ""
    };
  } else {
    resolved = await resolveMp4Url(id, directFile);
  }
  if (!resolved) {
    return new Response("Stream unavailable", { status: 404 });
  }

  if (url.searchParams.get("subs") === "1") {
    if (!resolved.srt) {
      return new Response("", {
        status: 200,
        headers: { "content-type": "text/plain; charset=utf-8", "access-control-allow-origin": "*" }
      });
    }
    const subRes = await fetch(resolved.srt, { redirect: "follow" });
    return new Response(subRes.ok ? await subRes.text() : "", {
      status: 200,
      headers: {
        "content-type": "text/plain; charset=utf-8",
        "access-control-allow-origin": "*",
        "cache-control": "public, max-age=86400"
      }
    });
  }

  const headers = new Headers();
  const range = request.headers.get("range");
  if (range) headers.set("range", range);

  // Fetch explicit byte ranges from the archive instead of reusing an edge-cached full response.
  const upstream = await fetch(resolved.mp4, { headers, redirect: "follow", ...(range ? { cache: "no-store" } : {}) });
  if (range && upstream.status === 200 && url.searchParams.get("mobile") === "1") {
    await upstream.body?.cancel().catch(() => {});
    return new Response("Archive stream did not honor the byte range", {
      status: 502,
      headers: { "cache-control": "no-store" }
    });
  }
  const outHeaders = new Headers();
  for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
    const val = upstream.headers.get(h);
    if (val) outHeaders.set(h, val);
  }
  outHeaders.set("access-control-allow-origin", "*");
  outHeaders.set("cache-control", range ? "private, max-age=3600" : "public, max-age=3600");

  return new Response(upstream.body, {
    status: upstream.status,
    headers: outHeaders
  });
}
