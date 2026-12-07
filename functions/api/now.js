// CIRKULAR.now — Global Live Cultural Activity API (Option B)
// Zero user tracking: serves 100% real public cultural & community activities only.
// - Dynamic Any-City Mode: works in ANY location via Cloudflare request.cf in Worker RAM (never stored/logged)
//   or explicit preset / rounded local query.
// - High-Taste Regional Feeds (zero API keys):
//     * NYC / Brooklyn: Pioneer Works, Film Forum, The Skint, NYC Parks, NYU Public Calendar
//     * Ithaca: Cornell Events Localist API
//     * London: Cafe OTO (Dalston)
//     * Berlin: silent green Kulturquartier
// - Global Live Discovery API: optional free Ticketmaster Discovery API (`env.TICKETMASTER_API_KEY`)
//   populates real concerts, indie venues, arts, theater, and film in ANY city worldwide.
// - Same-origin allowlisted image proxy (`/api/now?img=...`) for Floyd-Steinberg flyer dithering.
// - Cloudflare KV (`env.NOW_EVENTS`) persists community `+ POST` listings in ANY city with auto-expiry TTL.
// - External venue/ticket links only — CIRKULAR never collects payments on `/now/`.

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const UA = "CIRKULAR-NOW/3.0 (+https://cirkular.pages.dev/now/)";

const ALLOWED_IMG_HOSTS = [
  /^https:\/\/cdn\.sanity\.io\/images\/vgvol637\//i,
  /^https:\/\/filmforum\.org\//i,
  /^https:\/\/localist-images\.azureedge\.net\//i,
  /^https:\/\/(www\.)?nycgovparks\.org\//i,
  /^https:\/\/(events|engage)\.nyu\.edu\//i,
  /^https:\/\/(www\.)?cafeoto\.co\.uk\//i,
  /^https:\/\/(www\.)?silent-green\.net\//i,
  /^https:\/\/s1\.ticketm\.net\//i,
  /^https:\/\/images\.universe\.com\//i,
  /^https:\/\/upload\.wikimedia\.org\//i,
];

const PRESET_ZONES = {
  brooklyn: { id: "brooklyn", label: "BROOKLYN · NYC", shortLabel: "BROOKLYN", units: "imperial", center: [40.6950, -73.9780], zoom: 12.4 },
  ithaca:   { id: "ithaca",   label: "ITHACA · NY",    shortLabel: "ITHACA",   units: "imperial", center: [42.4471, -76.4845], zoom: 14.0 },
  london:   { id: "london",   label: "LONDON · UK",    shortLabel: "LONDON",   units: "metric",   center: [51.5280, -0.0820],  zoom: 12.6 },
  berlin:   { id: "berlin",   label: "BERLIN · DE",    shortLabel: "BERLIN",   units: "metric",   center: [52.5250, 13.3880],  zoom: 12.6 },
};

const IMPERIAL_COUNTRIES = new Set(["US", "LR", "MM"]);

// ---------------------------------------------------------------------------
// GEOMETRY, CITY SLUG & HUMAN TIME HELPERS
// ---------------------------------------------------------------------------
function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function compassBearing(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const dLng = toRad(lng2 - lng1);
  const y = Math.sin(dLng) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
  const deg = ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  return ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][Math.round(deg / 45) % 8];
}

function enrichSpatial(ev, refCenter) {
  const lat = Number(ev.lat);
  const lng = Number(ev.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return ev;
  const meters = haversineMeters(refCenter[0], refCenter[1], lat, lng);
  const feet = Math.max(150, Math.round(meters * 3.28084));
  const walkMin = Math.max(1, Math.round(feet / 260));
  const bearing = compassBearing(refCenter[0], refCenter[1], lat, lng);
  return { ...ev, lat, lng, distanceFeet: feet, walkMin, bearing };
}

function slugifyCity(str) {
  return String(str || "brooklyn")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36) || "brooklyn";
}

function resolveZone(url, cf) {
  const rawZone = (url.searchParams.get("zone") || "").toLowerCase().trim();
  if (rawZone && rawZone !== "auto" && PRESET_ZONES[rawZone]) {
    return { zone: PRESET_ZONES[rawZone], cfCenter: null, autoDetected: false };
  }

  // Optional explicit rounded local query from client NEAR ME (never stored or logged)
  const qLat = Number(url.searchParams.get("lat"));
  const qLng = Number(url.searchParams.get("lng"));
  if (Number.isFinite(qLat) && Number.isFinite(qLng) && (qLat !== 0 || qLng !== 0)) {
    const rLat = Math.round(qLat * 100) / 100;
    const rLng = Math.round(qLng * 100) / 100;
    for (const preset of Object.values(PRESET_ZONES)) {
      if (haversineMeters(rLat, rLng, preset.center[0], preset.center[1]) < 45000) {
        return { zone: preset, cfCenter: [rLat, rLng], autoDetected: true };
      }
    }
    const city = String(url.searchParams.get("city") || cf?.city || "LOCAL AREA").trim();
    const country = String(url.searchParams.get("country") || cf?.country || "US").toUpperCase();
    return {
      zone: {
        id: slugifyCity(city),
        label: country ? `${city.toUpperCase()} · ${country}` : city.toUpperCase(),
        shortLabel: city.toUpperCase(),
        units: IMPERIAL_COUNTRIES.has(country) ? "imperial" : "metric",
        center: [rLat, rLng],
        zoom: 12.6,
      },
      cfCenter: [rLat, rLng],
      autoDetected: true,
    };
  }

  // Zero-tracking Cloudflare request.cf dynamic detection (RAM only — works for ANY city on Earth)
  if (cf && typeof cf === "object") {
    const lat = Number(cf.latitude);
    const lng = Number(cf.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
      const rLat = Math.round(lat * 100) / 100;
      const rLng = Math.round(lng * 100) / 100;
      for (const preset of Object.values(PRESET_ZONES)) {
        if (haversineMeters(rLat, rLng, preset.center[0], preset.center[1]) < 45000) {
          return { zone: preset, cfCenter: [rLat, rLng], autoDetected: true };
        }
      }
      const city = String(cf.city || cf.region || "LOCAL").trim();
      const region = String(cf.regionCode || cf.country || "").toUpperCase();
      const country = String(cf.country || "US").toUpperCase();
      return {
        zone: {
          id: slugifyCity(`${city}-${country}`),
          label: region ? `${city.toUpperCase()} · ${region}` : city.toUpperCase(),
          shortLabel: city.toUpperCase(),
          units: IMPERIAL_COUNTRIES.has(country) ? "imperial" : "metric",
          center: [rLat, rLng],
          zoom: 12.5,
        },
        cfCenter: [rLat, rLng],
        autoDetected: true,
      };
    }
  }

  return { zone: PRESET_ZONES.brooklyn, cfCenter: null, autoDetected: false };
}

function decodeHtml(str) {
  return String(str || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&#39;|&apos;/g, "'")
    .replace(/&#8216;|&#x2018;/g, "‘")
    .replace(/&#8217;|&#x2019;/g, "’")
    .replace(/&#8211;|&#x2013;/g, "–")
    .replace(/&#8212;|&#x2014;/g, "—")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(str, max) {
  const s = String(str || "").trim();
  return s.length > max ? `${s.slice(0, max - 1).trim()}…` : s;
}

function sanitizeHttpUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const u = new URL(trimmed);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function inferPillar(text) {
  const t = String(text || "").toLowerCase();
  if (/film|screen|16mm|35mm|cinema|movie|restor/.test(t)) return "SCREENING";
  if (/music|concert|jazz|dub|dj|sound|listen|vinyl|band|symphony|recital|residency|live!/.test(t)) return "LISTENING";
  if (/studio|riso|print|zine|workshop|craft|ceramic|paint|draw|exhibit|gallery|art|museum/.test(t)) return "OPEN STUDIO";
  if (/swap|exchange|market|vintage|clothing|book|fair/.test(t)) return "EXCHANGE";
  if (/talk|lecture|reading|panel|symposium|poetry|author|tour|walk|history|astronomy|science/.test(t)) return "PUBLIC TALK";
  return "CULTURE";
}

function themeForPillar(pillar) {
  return {
    SCREENING: "touki",
    "OPEN STUDIO": "riso",
    EXCHANGE: "exchange",
    LISTENING: "sound",
    "PUBLIC TALK": "talk",
  }[pillar] || "riso";
}

// Human-readable English timing (never cryptic "2D" or "7D")
function classifyHorizon(startMs, endMs, nowMs) {
  if (!Number.isFinite(startMs)) return { horizon: "now", statusLabel: "PLAYING NOW" };
  const effectiveEnd = Number.isFinite(endMs) && endMs > startMs ? endMs : startMs + 3 * 3600 * 1000;
  if (startMs <= nowMs && effectiveEnd >= nowMs) {
    return { horizon: "now", statusLabel: "LIVE NOW" };
  }
  const diffMin = Math.round((startMs - nowMs) / 60000);
  if (diffMin <= 0) {
    return { horizon: "now", statusLabel: "TODAY" };
  }
  if (diffMin < 60) {
    return { horizon: "soon", statusLabel: `IN ${diffMin} MIN` };
  }
  if (diffMin < 360) {
    const hrs = Math.max(1, Math.round(diffMin / 60));
    return { horizon: "soon", statusLabel: hrs === 1 ? "IN 1 HR" : `IN ${hrs} HRS` };
  }
  if (diffMin <= 24 * 60) {
    return { horizon: "soon", statusLabel: "TODAY" };
  }
  const days = Math.max(1, Math.round(diffMin / 1440));
  if (days === 1) return { horizon: "later", statusLabel: "TOMORROW" };
  return { horizon: "later", statusLabel: `IN ${days} DAYS` };
}

function formatShortDate(isoOrDate, tz = "America/New_York") {
  try {
    const d = new Date(isoOrDate);
    if (Number.isNaN(d.getTime())) return "UPCOMING";
    const mon = d.toLocaleString("en-US", { month: "short", timeZone: tz }).toUpperCase();
    const day = d.toLocaleString("en-US", { day: "numeric", timeZone: tz });
    const hm = d.toLocaleString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: tz });
    return hm === "00:00" || hm === "24:00" ? `${mon} ${day}` : `${mon} ${day} · ${hm}`;
  } catch {
    return "UPCOMING";
  }
}

// ---------------------------------------------------------------------------
// HIGH-TASTE NYC / BROOKLYN FEEDS
// ---------------------------------------------------------------------------
async function fetchPioneerWorks(nowMs) {
  try {
    const res = await fetch("https://pioneerworks.org/programs", {
      signal: AbortSignal.timeout(4000),
      headers: { "User-Agent": UA },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!match) return [];
    const data = JSON.parse(match[1])?.props?.pageProps?.data;
    if (!Array.isArray(data)) return [];

    const todayIso = new Date(nowMs - 86400000).toISOString().slice(0, 10);
    const sorted = data
      .filter((p) => p?.title && !p.hideFromPage && !/\[cancelled\]/i.test(p.title))
      .filter((p) => {
        const endDate = p.calendar?.endDate || p.calendar?.startDate || "";
        return Boolean(endDate && endDate >= todayIso);
      })
      .sort((a, b) =>
        String(a.calendar?.startDate || a.calendar?.endDate || "").localeCompare(
          String(b.calendar?.startDate || b.calendar?.endDate || "")
        )
      );

    const out = [];
    for (const p of sorted) {
      const cal = p.calendar || {};
      const endDate = cal.endDate || cal.startDate || "";
      const startStr = `${cal.startDate || endDate}T${cal.startTime || "19:00"}:00-05:00`;
      const endStr = `${endDate}T${cal.endTime || "22:00"}:00-05:00`;
      const startMs = Date.parse(startStr);
      const endMs = Date.parse(endStr);
      const { horizon, statusLabel } = classifyHorizon(startMs, endMs, nowMs);

      let imageUrl = null;
      let flyerAspect = null;
      const ref = p.mainImage?.asset?._ref;
      if (typeof ref === "string" && ref.startsWith("image-")) {
        const m = ref.match(/^image-([a-f0-9]+)-(\d+)x(\d+)-([a-z0-9]+)$/i);
        if (m) {
          imageUrl = `https://cdn.sanity.io/images/vgvol637/production/${m[1]}-${m[2]}x${m[3]}.${m[4]}?w=560&auto=format`;
          flyerAspect = Number(m[2]) / Number(m[3]);
        }
      }

      const slug = p.slug?.current;
      const programUrl = slug ? `https://pioneerworks.org/programs/${slug}` : "https://pioneerworks.org/programs";
      const title = decodeHtml(p.title);
      const pillar = inferPillar(title);
      const dateText = cal.maskDate ? decodeHtml(cal.maskDate) : `${cal.startDate || endDate}${cal.startTime ? ` · ${cal.startTime}` : ""}`;

      out.push({
        id: `pw-${p._id || slug || out.length}`,
        horizon,
        title,
        shortTitle: truncate(title, 26),
        host: "Pioneer Works",
        pillar,
        place: "Pioneer Works · 159 Pioneer St, Red Hook",
        shortPlace: "Red Hook · Pioneer Works",
        window: `${dateText}${cal.doorTime ? ` · Doors ${cal.doorTime}` : ""}`,
        shortWindow: truncate(dateText, 18),
        statusLabel,
        lat: 40.6795,
        lng: -74.0102,
        intensity: horizon === "now" ? 0.96 : horizon === "soon" ? 0.84 : 0.72,
        isFree: /free|second sunday/i.test(title),
        priceLabel: /free|second sunday/i.test(title) ? "FREE · RSVP ON SITE" : "TICKETS · PIONEER WORKS",
        shortEntry: /free|second sunday/i.test(title) ? "FREE" : "TICKETS",
        ticketUrl: programUrl,
        sourceUrl: programUrl,
        description: `${p.mainImage?.caption ? decodeHtml(p.mainImage.caption) + " " : ""}Live cultural program at Pioneer Works in Red Hook, Brooklyn. Tickets, RSVP, and full schedule are hosted directly on Pioneer Works.`,
        participation: "External RSVP / tickets via Pioneer Works",
        imageUrl,
        flyerAspect,
        flyerTheme: themeForPillar(pillar),
        flyerLines: [
          title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "PIONEER",
          title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "WORKS",
          pillar,
          "RED HOOK · BROOKLYN",
        ],
        sourceName: "PIONEER WORKS",
      });
      if (out.length >= 6) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchFilmForum() {
  try {
    const res = await fetch("https://filmforum.org/now_playing", {
      signal: AbortSignal.timeout(4000),
      headers: { "User-Agent": UA },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const ldMatch = html.match(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i);
    if (!ldMatch) return [];
    const ld = JSON.parse(ldMatch[1]);
    const items = ld?.mainEntity?.itemListElement;
    if (!Array.isArray(items)) return [];

    // Also pull film URLs from the HTML to match ScreeningEvent items
    const filmLinks = [...html.matchAll(/href="(https:\/\/filmforum\.org\/film\/[^"]+)"[^>]*>([^<]{2,100})/gi)].map((m) => ({
      url: m[1],
      label: decodeHtml(m[2]).toLowerCase(),
    }));

    const out = [];
    for (const el of items) {
      const item = el?.item;
      if (!item?.name) continue;
      const title = decodeHtml(item.name);
      const keyWords = title.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
      const matchedLink =
        filmLinks.find((l) => keyWords.some((w) => l.label.includes(w)))?.url ||
        "https://filmforum.org/now_playing";
      const imageUrl = sanitizeHttpUrl(item.image);

      out.push({
        id: `ff-${out.length}-${slugifyCity(title).slice(0, 18)}`,
        horizon: "now",
        title,
        shortTitle: truncate(title, 26),
        host: "Film Forum",
        pillar: "SCREENING",
        place: "Film Forum · 209 W Houston St",
        shortPlace: "West Village · Film Forum",
        window: "Now Playing · Daily showtimes",
        shortWindow: "NOW PLAYING",
        statusLabel: "LIVE NOW",
        lat: 40.7285,
        lng: -74.0037,
        intensity: 0.94,
        isFree: false,
        priceLabel: "TICKETS · FILM FORUM",
        shortEntry: "TICKETS",
        ticketUrl: matchedLink,
        sourceUrl: matchedLink,
        description: truncate(decodeHtml(item.description || `Independent repertory and premiere cinema screening now at Film Forum on West Houston Street. Check showtimes and tickets directly on Film Forum.`), 320),
        participation: "Tickets & showtimes hosted by Film Forum",
        imageUrl,
        flyerTheme: "touki",
        flyerLines: [
          title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "FILM",
          title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "FORUM",
          "35MM / SCREENING",
          "209 W HOUSTON ST",
        ],
        sourceName: "FILM FORUM",
      });
      if (out.length >= 6) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchTheSkint() {
  try {
    const res = await fetch("https://theskint.com/feed/", {
      signal: AbortSignal.timeout(4000),
      headers: { "User-Agent": UA },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const contentMatch = xml.match(/<content:encoded><!\[CDATA\[([\s\S]*?)\]\]><\/content:encoded>/i);
    if (!contentMatch) return [];

    const hoodCoords = [
      [/fort greene/i, [40.6915, -73.9752, "Fort Greene, Brooklyn"]],
      [/prospect park|grand army plaza.*brooklyn/i, [40.6736, -73.9701, "Prospect Park, Brooklyn"]],
      [/williamsburg|mccarren/i, [40.7180, -73.9522, "Williamsburg, Brooklyn"]],
      [/bushwick|ridgewood/i, [40.7035, -73.9225, "Bushwick, Brooklyn"]],
      [/greenpoint/i, [40.7282, -73.9542, "Greenpoint, Brooklyn"]],
      [/dumbo|brooklyn bridge park/i, [40.7033, -73.9916, "DUMBO, Brooklyn"]],
      [/red hook/i, [40.6765, -74.0108, "Red Hook, Brooklyn"]],
      [/park slope|gowanus/i, [40.6722, -73.9845, "Gowanus / Park Slope"]],
      [/bed-stuy|bedford/i, [40.6845, -73.9445, "Bed-Stuy, Brooklyn"]],
      [/crown heights/i, [40.6694, -73.9422, "Crown Heights, Brooklyn"]],
      [/seaport|pier 17|fidi|lower manhattan/i, [40.7061, -74.0033, "Seaport · Lower Manhattan"]],
      [/east village|tompkins|st\. marks/i, [40.7265, -73.9815, "East Village, NYC"]],
      [/lower east side|les|bowery/i, [40.7185, -73.9885, "Lower East Side, NYC"]],
      [/chelsea|soho|tribeca/i, [40.7233, -74.0030, "SoHo / Lower Manhattan"]],
      [/astoria|lic|queens/i, [40.7720, -73.9235, "Astoria, Queens"]],
      [/bronx|arthur ave|188th/i, [40.8548, -73.8884, "Arthur Ave, Bronx"]],
      [/central park|manhattan/i, [40.7644, -73.9735, "Manhattan, NYC"]],
    ];

    const bullets = contentMatch[1].split(/►|&#9658;/).slice(1, 22);
    const out = [];
    const seen = new Set();

    for (const raw of bullets) {
      const linkMatch = raw.match(/href="(https?:\/\/[^"]+)"/i);
      const boldMatch = raw.match(/<(?:b|strong)[^>]*>([\s\S]*?)<\/(?:b|strong)>/i);
      const plain = decodeHtml(raw);
      if (plain.length < 24) continue;

      const timePrefix = plain.split(":")[0]?.trim() || "THIS WEEK";
      const title = decodeHtml(boldMatch?.[1] || plain.split(":")[1] || plain).replace(/^[:\s-]+/, "");
      if (!title || title.length < 4 || seen.has(title.toLowerCase())) continue;
      seen.add(title.toLowerCase());

      let lat = 40.6945, lng = -73.9685, hood = "Brooklyn / NYC";
      for (const [rx, c] of hoodCoords) {
        if (rx.test(plain)) { lat = c[0]; lng = c[1]; hood = c[2]; break; }
      }
      // Subtle deterministic jitter so two Skint picks in the same hood don't stack on one pixel
      const hash = title.split("").reduce((a, ch) => ((a * 31 + ch.charCodeAt(0)) >>> 0), 7);
      lat += ((hash % 17) - 8) * 0.0005;
      lng += (((hash >> 4) % 17) - 8) * 0.0006;

      const extUrl = sanitizeHttpUrl(linkMatch?.[1]) || "https://theskint.com/";
      const pillar = inferPillar(plain);
      const isFree = /free|\$0|no cover/i.test(plain) || !/\$\d+/.test(plain);
      const priceM = plain.match(/\$\d+(?:-\$\d+)?/);

      const smartTitle = title.replace(/(^|[\s(\/-])([a-z])/g, (_, pre, ch) => pre + ch.toUpperCase());
      const isOngoingNow = /thru|today|tonight|daily|ongoing/i.test(timePrefix);
      out.push({
        id: `skint-${hash.toString(36)}`,
        horizon: isOngoingNow ? "now" : "soon",
        title: truncate(smartTitle, 76),
        shortTitle: truncate(smartTitle, 26),
        host: "Curated via The Skint",
        pillar,
        place: hood,
        shortPlace: truncate(hood, 30),
        window: truncate(timePrefix.toUpperCase(), 42),
        shortWindow: truncate(timePrefix.toUpperCase(), 18),
        statusLabel: isOngoingNow ? "LIVE NOW" : "THIS WEEK",
        lat,
        lng,
        intensity: 0.86,
        isFree,
        priceLabel: isFree ? "FREE · PUBLIC EVENT" : `${priceM ? priceM[0] : "LOW-COST"} · HOST LINK`,
        shortEntry: isFree ? "FREE" : (priceM ? priceM[0] : "TICKETS"),
        ticketUrl: extUrl,
        sourceUrl: extUrl,
        description: truncate(plain, 300),
        participation: "Details & RSVP hosted on external event link",
        imageUrl: null,
        flyerTheme: themeForPillar(pillar),
        flyerLines: [
          title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "NYC",
          title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "LIVE",
          pillar,
          truncate(hood, 20).toUpperCase(),
        ],
        sourceName: "THE SKINT",
      });
      if (out.length >= 6) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchNycParks(nowMs) {
  try {
    const res = await fetch("https://www.nycgovparks.org/xml/events_300_rss.xml", {
      signal: AbortSignal.timeout(4200),
      headers: { "User-Agent": UA },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
    const tag = (block, name) => {
      const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, "i"));
      return m ? decodeHtml(m[1]) : "";
    };

    const out = [];
    const seenTitle = new Set();
    for (const item of items) {
      const title = tag(item, "title");
      if (!title || seenTitle.has(title.toLowerCase())) continue;
      const cats = tag(item, "event:categories");
      if (/bodyweight|aerobics|zumba|shape up|cardio|core blast|bootcamp|fitness/i.test(`${title} ${cats}`)) continue;

      const parkId = tag(item, "event:parkids");
      const coords = tag(item, "event:coordinates");
      const mCoords = coords.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
      if (!mCoords) continue;
      const lat = Number(mCoords[1]);
      const lng = Number(mCoords[2]);
      const isBrooklynOrLower = /^B/i.test(parkId) || (lat >= 40.58 && lat <= 40.74 && lng >= -74.04 && lng <= -73.86);
      if (!isBrooklynOrLower) continue;

      seenTitle.add(title.toLowerCase());
      const startDate = tag(item, "event:startdate");
      const startTime = tag(item, "event:starttime");
      const endTime = tag(item, "event:endtime");
      const startMs = Date.parse(`${startDate} ${startTime || "12:00 pm"} EST`);
      const endMs = endTime ? Date.parse(`${startDate} ${endTime} EST`) : startMs + 2 * 3600 * 1000;
      const { horizon, statusLabel } = classifyHorizon(startMs, endMs, nowMs);

      const location = tag(item, "event:location") || tag(item, "event:parknames") || "Brooklyn Park";
      const parkName = tag(item, "event:parknames");
      const desc = tag(item, "description") || "Free public community gathering in New York City Parks.";
      const regUrl = sanitizeHttpUrl(tag(item, "registration_url"));
      const linkUrl = sanitizeHttpUrl(tag(item, "link"));
      const rawImg = sanitizeHttpUrl(tag(item, "event:image"));
      const pillar = inferPillar(`${title} ${cats}`);

      out.push({
        id: `nycp-${tag(item, "guid") || out.length}`,
        horizon,
        title,
        shortTitle: truncate(title, 26),
        host: parkName ? `NYC Parks · ${parkName}` : "NYC Parks",
        pillar,
        place: location,
        shortPlace: truncate(parkName || location, 32),
        window: `${startDate}${startTime ? ` · ${startTime}` : ""}${endTime ? ` — ${endTime}` : ""}`,
        shortWindow: truncate(`${startDate.slice(5)} ${startTime || ""}`.trim(), 18),
        statusLabel,
        lat,
        lng,
        intensity: horizon === "now" ? 0.90 : horizon === "soon" ? 0.74 : 0.60,
        isFree: true,
        priceLabel: regUrl ? "FREE · EXTERNAL RSVP" : "FREE · OPEN PARK",
        shortEntry: "FREE",
        ticketUrl: regUrl || linkUrl,
        sourceUrl: linkUrl,
        description: truncate(desc, 320),
        participation: regUrl ? "Free · Optional RSVP via NYC Parks link" : "Free · Open public gathering",
        imageUrl: rawImg,
        flyerTheme: themeForPillar(pillar),
        flyerLines: [
          title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "NYC",
          title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "PARK",
          pillar,
          truncate(parkName || "BROOKLYN", 20).toUpperCase(),
        ],
        sourceName: "NYC PARKS",
      });
      if (out.length >= 6) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchNyuEvents(nowMs) {
  try {
    const res = await fetch(
      "https://events.nyu.edu/live/json/events/response_fields/location,image,summary,event_types,group_title,registration/max/35",
      { signal: AbortSignal.timeout(4000), headers: { "User-Agent": UA } }
    );
    if (!res.ok) return [];
    const j = await res.json();
    const list = Array.isArray(j?.data) ? j.data : [];

    const venueCoords = [
      [/tandon|metrotech|jay st|brooklyn/i, [40.6942, -73.9866]],
      [/kimmel|washington sq/i, [40.7299, -73.9978]],
      [/skirball/i, [40.7296, -73.9980]],
      [/grey art|cooper/i, [40.7291, -73.9922]],
      [/tisch|broadway/i, [40.7294, -73.9936]],
      [/bobst/i, [40.7295, -73.9972]],
    ];

    const out = [];
    const seen = new Set();
    for (const ev of list) {
      if (!ev?.title || ev.is_canceled || ev.is_online) continue;
      const title = decodeHtml(ev.title);
      if (/last day of|first day of|classes begin|reading period|final exam|study period|academic calendar|deadline to drop|bible study|prayer|fellowship|info session|orientation|office hours|career fair/i.test(title)) continue;
      if (seen.has(title.toLowerCase())) continue;
      const types = Array.isArray(ev.event_types) ? ev.event_types.join(" ") : "";
      const isCultural = /art|film|concert|music|exhibit|gallery|lecture|talk|reading|screen|design|performance|poetry|theater|dance|symposium|book/i.test(`${title} ${types} ${ev.group_title || ""}`);
      if (!isCultural) continue;

      seen.add(title.toLowerCase());
      const loc = decodeHtml(ev.location || "NYU · New York");
      let coords = [40.7298, -73.9965];
      if (Number.isFinite(Number(ev.latitude)) && Number.isFinite(Number(ev.longitude))) {
        coords = [Number(ev.latitude), Number(ev.longitude)];
      } else {
        for (const [rx, c] of venueCoords) {
          if (rx.test(`${loc} ${ev.group_title || ""}`)) { coords = c; break; }
        }
      }

      const startMs = Date.parse(ev.date_iso || "");
      const endMs = Date.parse(ev.date2_iso || "");
      const { horizon, statusLabel } = classifyHorizon(startMs, endMs, nowMs);
      const pillar = inferPillar(`${title} ${types}`);
      const url = sanitizeHttpUrl(ev.url);
      const imgUrl = sanitizeHttpUrl(ev.image?.url || (typeof ev.image === "string" ? ev.image : null));

      out.push({
        id: `nyu-${ev.id}`,
        horizon,
        title,
        shortTitle: truncate(title, 26),
        host: decodeHtml(ev.group_title || "NYU Public Program"),
        pillar,
        place: truncate(loc, 78),
        shortPlace: truncate(loc.split("|")[0].trim(), 32),
        window: `${formatShortDate(ev.date_iso)}`,
        shortWindow: formatShortDate(ev.date_iso),
        statusLabel,
        lat: coords[0],
        lng: coords[1],
        intensity: horizon === "now" ? 0.88 : horizon === "soon" ? 0.74 : 0.60,
        isFree: !ev.cost || /free/i.test(String(ev.cost)),
        priceLabel: ev.cost && !/free/i.test(String(ev.cost)) ? `${decodeHtml(ev.cost)} · HOST LINK` : "FREE · PUBLIC EVENT",
        shortEntry: ev.cost && !/free/i.test(String(ev.cost)) ? "TICKETS" : "FREE",
        ticketUrl: url,
        sourceUrl: url,
        description: truncate(decodeHtml(ev.summary || ev.description || `Public arts & cultural event hosted by ${ev.group_title || "NYU"}.`), 320),
        participation: url ? "Details & RSVP hosted on event page" : "Open public event",
        imageUrl: imgUrl,
        flyerTheme: themeForPillar(pillar),
        flyerLines: [
          title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "NYC",
          title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "LIVE",
          pillar,
          "NYC PUBLIC PROGRAM",
        ],
        sourceName: "NYU PUBLIC",
      });
      if (out.length >= 5) break;
    }
    return out;
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// HIGH-TASTE ITHACA, LONDON & BERLIN FEEDS (ZERO API KEY)
// ---------------------------------------------------------------------------
async function fetchIthacaLive(nowMs) {
  try {
    const res = await fetch("https://events.cornell.edu/api/2/events?days=7&pp=25", {
      signal: AbortSignal.timeout(4000),
      headers: { "User-Agent": UA },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const list = Array.isArray(data?.events) ? data.events : [];

    const out = [];
    const seen = new Set();
    for (const wrap of list) {
      const ev = wrap?.event;
      if (!ev?.title) continue;
      const lat = Number(ev.geo?.latitude);
      const lng = Number(ev.geo?.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0) continue;

      const title = decodeHtml(ev.title);
      if (/last day of|first day of|classes begin|reading period|final exam|study period|academic calendar|deadline to drop/i.test(title)) continue;
      if (seen.has(title.toLowerCase())) continue;
      seen.add(title.toLowerCase());

      const inst = ev.event_instances?.[0]?.event_instance || {};
      const startMs = Date.parse(inst.start || "");
      const endMs = Date.parse(inst.end || "");
      const { horizon, statusLabel } = classifyHorizon(startMs, endMs, nowMs);
      const pillar = inferPillar(`${title} ${ev.description_text || ""}`);
      const ticketUrl = sanitizeHttpUrl(ev.ticket_url) || sanitizeHttpUrl(ev.localist_url);
      const sourceUrl = sanitizeHttpUrl(ev.localist_url);
      const imgUrl = sanitizeHttpUrl(ev.photo_url);
      const loc = decodeHtml([ev.location_name, ev.room_number].filter(Boolean).join(" · ") || "Ithaca, NY");
      const isFree = ev.free === true || /^free$/i.test(String(ev.ticket_cost || "").trim()) || !ev.ticket_cost;

      out.push({
        id: `ith-live-${ev.id}`,
        horizon,
        title,
        shortTitle: truncate(title, 26),
        host: decodeHtml(ev.department || ev.location_name || "Ithaca Public Calendar"),
        pillar,
        place: truncate(loc, 82),
        shortPlace: truncate(ev.location_name || loc, 32),
        window: formatShortDate(inst.start),
        shortWindow: formatShortDate(inst.start),
        statusLabel,
        lat,
        lng,
        intensity: horizon === "now" ? 0.92 : horizon === "soon" ? 0.76 : 0.62,
        isFree,
        priceLabel: isFree ? "FREE · PUBLIC LISTING" : `${decodeHtml(ev.ticket_cost)} · VENUE LINK`,
        shortEntry: isFree ? "FREE" : truncate(decodeHtml(ev.ticket_cost), 10),
        ticketUrl,
        sourceUrl,
        description: truncate(decodeHtml(ev.description_text || ev.description || "Public event in Ithaca."), 320),
        participation: isFree ? "Open public event · Full details on host page" : "Tickets hosted externally by venue",
        imageUrl: imgUrl,
        flyerTheme: themeForPillar(pillar),
        flyerLines: [
          title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "ITHACA",
          title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "LIVE",
          pillar,
          truncate(ev.location_name || "ITHACA", 20).toUpperCase(),
        ],
        sourceName: "ITHACA LIVE",
      });
      if (out.length >= 12) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchCafeOto(nowMs) {
  try {
    const res = await fetch("https://www.cafeoto.co.uk/events/", {
      signal: AbortSignal.timeout(4000),
      headers: { "User-Agent": UA },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const blocks = html.split(/class="each-activity[^"]*"/).slice(1, 12);
    const out = [];
    for (const blk of blocks) {
      const dateStr = decodeHtml(blk.match(/class="each-header"[\s\S]*?<p>([\s\S]*?)<\/p>/i)?.[1] || "");
      const linkM = blk.match(/href="(\/events\/[^"]+)"[^>]*>([^<]{3,140})<\/a>/i);
      if (!linkM) continue;
      const href = `https://www.cafeoto.co.uk${linkM[1]}`;
      const title = decodeHtml(linkM[2]);
      if (!title || /more info|tickets/i.test(title)) continue;
      const imgM = blk.match(/src="(\/media\/[^"]+|https:\/\/[^"]+\.(?:jpg|jpeg|png|webp))"/i);
      const imageUrl = imgM ? (imgM[1].startsWith("http") ? imgM[1] : `https://www.cafeoto.co.uk${imgM[1]}`) : null;
      const firstDate = dateStr.replace(/[–-]\d+/, "");
      const startMs = Date.parse(`${firstDate} 20:00 GMT`);
      const { horizon, statusLabel } = classifyHorizon(startMs, startMs + 3 * 3600 * 1000, nowMs);

      out.push({
        id: `oto-${out.length}-${slugifyCity(title).slice(0, 16)}`,
        horizon,
        title,
        shortTitle: truncate(title, 26),
        host: "Cafe OTO",
        pillar: "LISTENING",
        place: "Cafe OTO · 18–22 Ashwin St, Dalston",
        shortPlace: "Dalston · Cafe OTO",
        window: dateStr || "Upcoming · Dalston E8",
        shortWindow: truncate(dateStr || "UPCOMING", 18),
        statusLabel,
        lat: 51.5471,
        lng: -0.0748,
        intensity: 0.90,
        isFree: false,
        priceLabel: "TICKETS · CAFE OTO",
        shortEntry: "TICKETS",
        ticketUrl: href,
        sourceUrl: href,
        description: "Live experimental, jazz, and improvised sound programme at Cafe OTO in Dalston, East London. Tickets sold directly by the venue.",
        participation: "External tickets via Cafe OTO",
        imageUrl: sanitizeHttpUrl(imageUrl),
        flyerTheme: "sound",
        flyerLines: [
          title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "CAFE",
          title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "OTO",
          "LISTENING · E8",
          "DALSTON · LONDON",
        ],
        sourceName: "CAFE OTO",
      });
      if (out.length >= 6) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchSilentGreen(nowMs) {
  try {
    const res = await fetch("https://www.silent-green.net/en/programme", {
      signal: AbortSignal.timeout(4000),
      headers: { "User-Agent": UA },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const matches = [...html.matchAll(/href="(\/en\/programme\/detail\/[^"]+)"[^>]*>[\s\S]*?<span class="cat">([\s\S]*?)<\/span>[\s\S]*?<span class="title">([\s\S]*?)<\/span>/gi)];
    const out = [];
    const seen = new Set();

    for (const m of matches) {
      const rel = m[1].replace(/&amp;/g, "&");
      const cat = decodeHtml(m[2]);
      const title = decodeHtml(m[3]);
      if (!title || seen.has(title.toLowerCase())) continue;
      seen.add(title.toLowerCase());

      const day = Number(rel.match(/day(?:%5D|\])=(\d+)/i)?.[1]);
      const month = Number(rel.match(/month(?:%5D|\])=(\d+)/i)?.[1]);
      const year = Number(rel.match(/year(?:%5D|\])=(\d+)/i)?.[1]);
      let startMs = NaN;
      let dateStr = "Upcoming";
      if (day && month && year) {
        startMs = Date.UTC(year, month - 1, day, 18, 0, 0);
        if (startMs < nowMs - 86400000) continue;
        dateStr = formatShortDate(new Date(startMs).toISOString(), "Europe/Berlin");
      }
      const { horizon, statusLabel } = classifyHorizon(startMs, startMs + 3 * 3600 * 1000, nowMs);
      const pillar = inferPillar(`${cat} ${title}`);
      const href = `https://www.silent-green.net${rel}`;

      out.push({
        id: `sg-${out.length}-${slugifyCity(title).slice(0, 16)}`,
        horizon,
        title,
        shortTitle: truncate(title, 26),
        host: "silent green Kulturquartier",
        pillar,
        place: "silent green · Gerichtstraße 35, Berlin",
        shortPlace: "Wedding · silent green",
        window: `${dateStr} · ${cat || "Programme"}`,
        shortWindow: truncate(dateStr, 18),
        statusLabel,
        lat: 52.5504,
        lng: 13.3688,
        intensity: 0.88,
        isFree: false,
        priceLabel: "TICKETS · SILENT GREEN",
        shortEntry: "TICKETS",
        ticketUrl: href,
        sourceUrl: href,
        description: `${cat ? cat + " at " : ""}silent green Kulturquartier in Berlin-Wedding. Full programme notes and tickets are hosted directly on silent-green.net.`,
        participation: "External tickets & info via silent green",
        imageUrl: null,
        flyerTheme: themeForPillar(pillar),
        flyerLines: [
          title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "SILENT",
          title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "GREEN",
          pillar,
          "BERLIN · WEDDING",
        ],
        sourceName: "SILENT GREEN",
      });
      if (out.length >= 8) break;
    }
    return out;
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// GLOBAL LIVE BACKFILL: TICKETMASTER DISCOVERY API (ANY CITY ON EARTH!)
// ---------------------------------------------------------------------------
async function fetchTicketmasterGlobal(lat, lng, env, nowMs) {
  const apiKey = env?.TICKETMASTER_API_KEY;
  if (!apiKey) return [];
  try {
    const url =
      `https://app.ticketmaster.com/discovery/v2/events.json` +
      `?apikey=${encodeURIComponent(apiKey)}` +
      `&latlong=${lat.toFixed(3)},${lng.toFixed(3)}` +
      `&radius=25&unit=miles` +
      `&classificationName=Music,Arts%20%26%20Theatre,Film` +
      `&sort=date,asc&size=20`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000), headers: { "User-Agent": UA } });
    if (!res.ok) return [];
    const data = await res.json();
    const list = data?._embedded?.events;
    if (!Array.isArray(list)) return [];

    const out = [];
    const seen = new Set();
    for (const ev of list) {
      const title = decodeHtml(ev?.name);
      if (!title || seen.has(title.toLowerCase())) continue;
      const venue = ev?._embedded?.venues?.[0];
      const vLat = Number(venue?.location?.latitude);
      const vLng = Number(venue?.location?.longitude);
      if (!Number.isFinite(vLat) || !Number.isFinite(vLng)) continue;
      seen.add(title.toLowerCase());

      const startIso = ev?.dates?.start?.dateTime || (ev?.dates?.start?.localDate ? `${ev.dates.start.localDate}T19:00:00Z` : "");
      const startMs = Date.parse(startIso);
      const { horizon, statusLabel } = classifyHorizon(startMs, startMs + 3 * 3600 * 1000, nowMs);
      const seg = ev?.classifications?.[0]?.segment?.name || "";
      const genre = ev?.classifications?.[0]?.genre?.name || "";
      const pillar = inferPillar(`${seg} ${genre} ${title}`);
      const img = (ev.images || []).find((i) => i.width >= 500 && i.width <= 1200) || ev.images?.[0];
      const price = ev.priceRanges?.[0];
      const priceStr = price?.min ? `${price.currency === "USD" ? "$" : `${price.currency} `}${Math.round(price.min)}+ · VENUE TICKETS` : "TICKETS · EXTERNAL LINK";
      const extUrl = sanitizeHttpUrl(ev.url);
      const venueName = decodeHtml(venue?.name || "Local Venue");
      const cityName = decodeHtml(venue?.city?.name || "");

      out.push({
        id: `tm-${ev.id}`,
        horizon,
        title,
        shortTitle: truncate(title, 26),
        host: venueName,
        pillar,
        place: [venueName, venue?.address?.line1, cityName].filter(Boolean).join(" · "),
        shortPlace: truncate(venueName, 32),
        window: formatShortDate(startIso, ev?.dates?.timezone || "America/New_York"),
        shortWindow: formatShortDate(startIso, ev?.dates?.timezone || "America/New_York"),
        statusLabel,
        lat: vLat,
        lng: vLng,
        intensity: horizon === "now" ? 0.92 : horizon === "soon" ? 0.78 : 0.64,
        isFree: false,
        priceLabel: priceStr,
        shortEntry: price?.min ? `$${Math.round(price.min)}+` : "TICKETS",
        ticketUrl: extUrl,
        sourceUrl: extUrl,
        description: truncate(decodeHtml(ev.info || ev.pleaseNote || `${genre || seg || "Live event"} at ${venueName}${cityName ? ` in ${cityName}` : ""}. Tickets are sold directly through the external box office link.`), 300),
        participation: "Tickets sold externally via venue / box office",
        imageUrl: sanitizeHttpUrl(img?.url),
        flyerAspect: img?.width && img?.height ? img.width / img.height : null,
        flyerTheme: themeForPillar(pillar),
        flyerLines: [
          title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "LIVE",
          title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "EVENT",
          pillar,
          truncate(venueName, 20).toUpperCase(),
        ],
        sourceName: "LIVE DISCOVERY",
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchLiveFeedsForLocation(center, env) {
  const nowMs = Date.now();
  const [lat, lng] = center;
  const tasks = [];

  // High-taste regional packs matched by real geography (< 35 km)
  if (haversineMeters(lat, lng, 40.70, -73.97) < 38000) {
    tasks.push(
      fetchFilmForum(),
      fetchPioneerWorks(nowMs),
      fetchTheSkint(),
      fetchNycParks(nowMs),
      fetchNyuEvents(nowMs)
    );
  } else if (haversineMeters(lat, lng, 42.447, -76.484) < 38000) {
    tasks.push(fetchIthacaLive(nowMs));
  } else if (haversineMeters(lat, lng, 51.515, -0.09) < 38000) {
    tasks.push(fetchCafeOto(nowMs));
  } else if (haversineMeters(lat, lng, 52.52, 13.40) < 38000) {
    tasks.push(fetchSilentGreen(nowMs));
  }

  // Global Ticketmaster Discovery API (works in ANY city worldwide when env.TICKETMASTER_API_KEY is bound)
  if (env?.TICKETMASTER_API_KEY) {
    tasks.push(fetchTicketmasterGlobal(lat, lng, env, nowMs));
  }

  if (!tasks.length) return [];
  const results = await Promise.all(tasks);
  return results.flat();
}

async function getCachedLiveFeeds(center, env) {
  const cellLat = Math.round(center[0] * 50) / 50; // ~2 km grid cell
  const cellLng = Math.round(center[1] * 50) / 50;
  const hasTm = Boolean(env?.TICKETMASTER_API_KEY);
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = new Request(`https://cirkular-now-cache.internal/feeds/v3/${cellLat},${cellLng}/${hasTm ? "tm" : "open"}`);
  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) return await hit.json();
    } catch {}
  }
  const fresh = await fetchLiveFeedsForLocation(center, env);
  if (cache && fresh.length > 0) {
    try {
      await cache.put(
        cacheKey,
        new Response(JSON.stringify(fresh), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "public, max-age=900",
          },
        })
      );
    } catch {}
  }
  return fresh;
}

// ---------------------------------------------------------------------------
// SAME-ORIGIN POSTER IMAGE PROXY (FOR FLOYD-STEINBERG CANVAS DITHERING)
// ---------------------------------------------------------------------------
async function handleImageProxy(imgParam) {
  const safe = sanitizeHttpUrl(imgParam);
  if (!safe || !ALLOWED_IMG_HOSTS.some((rx) => rx.test(safe))) {
    return new Response("Forbidden image host", { status: 403, headers: CORS_HEADERS });
  }
  try {
    const upstream = await fetch(safe, {
      signal: AbortSignal.timeout(4500),
      headers: { "User-Agent": UA, Accept: "image/avif,image/webp,image/jpeg,image/png,*/*" },
    });
    if (!upstream.ok) {
      return new Response("Upstream image unavailable", { status: 502, headers: CORS_HEADERS });
    }
    const ct = upstream.headers.get("content-type") || "";
    if (!ct.toLowerCase().startsWith("image/")) {
      return new Response("Not an image", { status: 415, headers: CORS_HEADERS });
    }
    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": ct,
        "Cache-Control": "public, max-age=86400",
        ...CORS_HEADERS,
      },
    });
  } catch {
    return new Response("Image proxy timeout", { status: 504, headers: CORS_HEADERS });
  }
}

// ---------------------------------------------------------------------------
// KV PERSISTENCE FOR COMMUNITY + POST EVENTS (WORKS IN ANY CITY)
// ---------------------------------------------------------------------------
async function readPostedEvents(env, cityKey) {
  if (!env?.NOW_EVENTS) return [];
  try {
    const raw = await env.NOW_EVENTS.get(`city:${cityKey}`, "json");
    if (!Array.isArray(raw)) return [];
    const now = Date.now();
    return raw.filter((ev) => !ev.expiresAt || ev.expiresAt > now);
  } catch {
    return [];
  }
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...CORS_HEADERS,
    },
  });
}

// ---------------------------------------------------------------------------
// CLOUDFLARE PAGES FUNCTION HANDLERS
// ---------------------------------------------------------------------------
export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);

  // 1. Same-origin image proxy for Floyd-Steinberg flyer dithering
  const imgParam = url.searchParams.get("img");
  if (imgParam) return handleImageProxy(imgParam);

  // 2. Dynamic Any-City resolution (RAM-only request.cf, explicit preset, or rounded local query)
  const { zone, cfCenter, autoDetected } = resolveZone(url, request.cf);
  const horizon = (url.searchParams.get("horizon") || "all").toLowerCase();
  const refCenter = cfCenter || zone.center;

  // 3. 100% Real Events ONLY: KV community posts + cached live cultural/discovery feeds (ZERO fake baselines!)
  const [posted, live] = await Promise.all([
    readPostedEvents(env, zone.id),
    getCachedLiveFeeds(refCenter, env),
  ]);

  const seenTitles = new Set();
  const combined = [];
  for (const ev of [...posted, ...live]) {
    const key = String(ev.title || "").toLowerCase().trim();
    if (!key || seenTitles.has(key)) continue;
    seenTitles.add(key);
    combined.push(enrichSpatial({ ...ev, zone: zone.id }, refCenter));
  }

  const filtered = combined.filter((ev) => horizon === "all" || ev.horizon === horizon);
  filtered.sort((a, b) => (a.distanceFeet || 999999) - (b.distanceFeet || 999999));

  return json({
    zone,
    zones: Object.values(PRESET_ZONES),
    cfCenter,
    autoDetected,
    horizon,
    liveFeedCount: live.length,
    globalDiscoveryEnabled: Boolean(env?.TICKETMASTER_API_KEY),
    kvEnabled: Boolean(env?.NOW_EVENTS),
    privacy: "PUBLIC ACTIVITY ONLY · ZERO DATA COLLECTED",
    events: filtered,
  });
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON payload" }, 400);
  }

  const title = String(body.title || "").trim().slice(0, 90);
  const place = String(body.place || "").trim().slice(0, 90);
  if (!title || !place) {
    return json({ error: "Title and place are required." }, 400);
  }

  const zoneId = slugifyCity(body.zone || "brooklyn");
  const preset = PRESET_ZONES[zoneId];
  const fallbackCenter = preset ? preset.center : [40.6950, -73.9780];
  const horizon = ["now", "soon", "later"].includes(body.horizon) ? body.horizon : "now";
  const ticketUrl = sanitizeHttpUrl(body.ticketUrl);
  const entryNote = String(body.entryNote || "").trim().slice(0, 42);
  const isFree = !entryNote || /^free/i.test(entryNote) || /^\$?0\b/.test(entryNote);
  const nowMs = Date.now();
  const ttlHours = horizon === "now" ? 6 : horizon === "soon" ? 12 : 24;

  const rawLat = Number(body.lat);
  const rawLng = Number(body.lng);
  const lat = Number.isFinite(rawLat) && rawLat >= -85 && rawLat <= 85 ? rawLat : fallbackCenter[0];
  const lng = Number.isFinite(rawLng) && rawLng >= -180 && rawLng <= 180 ? rawLng : fallbackCenter[1];

  const baseEvent = {
    id: `post-${nowMs.toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    zone: zoneId,
    horizon,
    title,
    shortTitle: truncate(title, 26),
    host: String(body.host || "Community Host").trim().slice(0, 60),
    pillar: String(body.pillar || "COMMUNITY").trim().toUpperCase().slice(0, 24),
    place,
    shortPlace: truncate(place, 34),
    window: String(
      body.window || (horizon === "now" ? "Open now · Ends in 2h" : horizon === "soon" ? "Starts within 1h" : "Upcoming")
    ).trim().slice(0, 60),
    shortWindow: horizon === "now" ? "OPEN NOW" : horizon === "soon" ? "SOON" : "UPCOMING",
    statusLabel: horizon === "now" ? "LIVE NOW" : horizon === "soon" ? "SOON" : "UPCOMING",
    lat,
    lng,
    intensity: horizon === "now" ? 0.94 : horizon === "soon" ? 0.72 : 0.56,
    isFree,
    priceLabel: entryNote || (ticketUrl ? "TICKETS · EXTERNAL LINK" : "FREE · OPEN DOOR"),
    shortEntry: entryNote ? truncate(entryNote, 12) : ticketUrl ? "TICKETS" : "FREE",
    ticketUrl,
    sourceUrl: ticketUrl,
    description: String(
      body.description || "Public cultural gathering shared on CIRKULAR.now. Walk in and participate."
    ).trim().slice(0, 360),
    participation: ticketUrl ? "Tickets / RSVP via external host link" : "Open door · All welcome",
    flyerTheme: ["touki", "riso", "exchange", "sound", "talk"].includes(body.flyerTheme) ? body.flyerTheme : "riso",
    flyerAspect: Number.isFinite(Number(body.flyerAspect))
      ? Math.min(2.2, Math.max(0.45, Number(body.flyerAspect)))
      : null,
    flyerLines: [
      title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "LIVE",
      title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "NOW",
      String(body.pillar || "COMMUNITY").toUpperCase().slice(0, 22),
      place.toUpperCase().slice(0, 22),
    ],
    flyerDataUrl:
      typeof body.flyerDataUrl === "string" &&
      body.flyerDataUrl.startsWith("data:image/") &&
      body.flyerDataUrl.length < 180000
        ? body.flyerDataUrl
        : null,
    sourceName: "COMMUNITY POST",
    expiresAt: nowMs + ttlHours * 3600 * 1000,
    userPosted: true,
  };

  const event = enrichSpatial(baseEvent, [lat, lng]);

  if (env?.NOW_EVENTS) {
    try {
      const existing = await readPostedEvents(env, zoneId);
      const next = [event, ...existing].slice(0, 50);
      await env.NOW_EVENTS.put(`city:${zoneId}`, JSON.stringify(next), { expirationTtl: 86400 });
    } catch {}
  }

  return json({ ok: true, persisted: Boolean(env?.NOW_EVENTS), event }, 201);
}
