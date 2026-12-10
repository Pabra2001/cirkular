// CIRKULAR.now — Global Live Cultural Activity API
// Zero user tracking: serves 100% real, live, timestamped public cultural & community activities only.
// - Dynamic Any-City Mode: works in ANY location via Cloudflare request.cf in Worker RAM (never stored/logged)
//   or explicit preset / rounded local query.
// - Live Global Multi-Venue Feeds (zero API keys, real exact start/end timestamps & real venues):
//     * Luma City Discover (`lu.ma/<city>`): NYC, London, Berlin, LA, Chicago, SF, Tokyo, Paris, Toronto, Austin, Miami, Seattle, Lagos, etc.
//     * Eventbrite Public Today (`eventbrite.com/d/<region>--<city>/events--today/`): works for ANY city globally!
//     * High-Taste Local Cultural Supplements (capped per venue so NO venue ever duplicates):
//       Film Forum, Pioneer Works (NYC), Cornell Localist (Ithaca), Cafe OTO (London), silent green (Berlin)
//     * Optional Ticketmaster Discovery API (`env.TICKETMASTER_API_KEY`) for additional global coverage.
// - Strict Venue Diversity: deduplicates overlapping venue addresses so every card is a distinct place on the map.
// - Honest Real-Time Clock: only marks LIVE NOW when start <= now <= end; otherwise shows exact local time (e.g. TODAY · 18:00).
// - Same-origin allowlisted poster proxy (`/api/now?img=...`) for Floyd-Steinberg dithering.
// - Cloudflare KV (`env.NOW_EVENTS`) persists community `+ POST` listings in ANY city with auto-expiry TTL.

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const CIRKULAR_UA =
  "CIRKULAR/1.0 (https://cirkular.pages.dev; hello@cirkular.net)";

const ALLOWED_IMG_HOSTS = [
  /^https:\/\/images\.lumacdn\.com\//i,
  /^https:\/\/images\.ra\.co\//i,
  /^https:\/\/img\.evbuc\.com\//i,
  /^https:\/\/cdn\.evbuc\.com\//i,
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
  brooklyn: { id: "brooklyn", label: "BROOKLYN · NYC", shortLabel: "BROOKLYN", units: "imperial", center: [40.6950, -73.9780], zoom: 12.4, tz: "America/New_York", luma: "nyc", eb: "ny--brooklyn" },
  ithaca:   { id: "ithaca",   label: "ITHACA · NY",    shortLabel: "ITHACA",   units: "imperial", center: [42.4471, -76.4845], zoom: 13.8, tz: "America/New_York", luma: null,  eb: "ny--ithaca" },
  london:   { id: "london",   label: "LONDON · UK",    shortLabel: "LONDON",   units: "metric",   center: [51.5220, -0.0920],  zoom: 12.5, tz: "Europe/London",    luma: "london", eb: "united-kingdom--london" },
  berlin:   { id: "berlin",   label: "BERLIN · DE",    shortLabel: "BERLIN",   units: "metric",   center: [52.5180, 13.4020],  zoom: 12.5, tz: "Europe/Berlin",    luma: "berlin", eb: "germany--berlin" },
};

// Map major global metros to their live Luma discover slug
const LUMA_CITY_SLUGS = [
  ["nyc",        [40.7128, -74.0060]],
  ["la",         [34.0522, -118.2437]],
  ["sf",         [37.7749, -122.4194]],
  ["chicago",    [41.8781, -87.6298]],
  ["austin",     [30.2672, -97.7431]],
  ["miami",      [25.7617, -80.1918]],
  ["seattle",    [47.6062, -122.3321]],
  ["boston",     [42.3601, -71.0589]],
  ["atlanta",    [33.7490, -84.3880]],
  ["dc",         [38.9072, -77.0369]],
  ["toronto",    [43.6532, -79.3832]],
  ["london",     [51.5072, -0.1276]],
  ["berlin",     [52.5200, 13.4050]],
  ["paris",      [48.8566, 2.3522]],
  ["amsterdam",  [52.3676, 4.9041]],
  ["tokyo",      [35.6762, 139.6503]],
  ["lagos",      [6.5244,  3.3792]],
  ["singapore",  [1.3521,  103.8198]],
  ["sydney",     [-33.8688, 151.2093]],
];

// Map major global metros to Resident Advisor area IDs for curated sound/listening/club listings
const RA_AREA_METROS = [
  [8,   [40.7128, -74.0060]], // New York
  [13,  [51.5072, -0.1276]],  // London
  [34,  [52.5200, 13.4050]],  // Berlin
  [23,  [34.0522, -118.2437]],// Los Angeles
  [44,  [48.8566, 2.3522]],   // Paris
  [27,  [35.6762, 139.6503]], // Tokyo
  [17,  [41.8781, -87.6298]], // Chicago
  [218, [37.7749, -122.4194]],// San Francisco
  [38,  [25.7617, -80.1918]], // Miami
  [28,  [43.6532, -79.3832]], // Toronto
  [29,  [52.3676, 4.9041]],   // Amsterdam
];

function findRaArea(lat, lng) {
  for (const [areaId, [cLat, cLng]] of RA_AREA_METROS) {
    if (haversineMeters(lat, lng, cLat, cLng) < 55000) return areaId;
  }
  return null;
}

const IMPERIAL_COUNTRIES = new Set(["US", "LR", "MM"]);

const NOISE_FILTER_RX =
  /\b(webinar|virtual workshop|online event|zoom meeting|private equity|venture capital|fintech|vc late night|pitch night|pitch and run|applied ai|ai infrastructure|selling with ai|claude & coffee|mastering claude|build your human|ai \+ robotics|robotics hack|founder.*mixer|startup.*mixer|startup.*demo|real estate investor|mortgage|wealth management|b2b saas|sales mixer|career fair|job fair|resume|office hours|sample sale|sip\s*&\s*shop|presented by mastercard|food\s*&\s*history tour|pub crawl|bar crawl|vip bottle|bible study|prayer|apostolic|crypto trading|forex|day trading|prosecco.*cruise|booze cruise|speed dating|singles mixer|strip club|stripper|male revue|dentist|chiropractor|homeschool|playdate|mom\s*\+\s*baby|elementary school|toddler|preschool|last day of|first day of|classes begin|reading period|final exam|academic calendar|bodyweight|aerobics|zumba|shape up|bootcamp)\b/i;

// ---------------------------------------------------------------------------
// GEOMETRY, CITY SLUG & HONEST REAL-TIME CLOCK HELPERS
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

function enrichSpatial(ev, refCenter) {
  if (ev.lat == null || ev.lng == null) return ev;
  const lat = Number(ev.lat);
  const lng = Number(ev.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return ev;
  const meters = haversineMeters(refCenter[0], refCenter[1], lat, lng);
  const feet = Math.max(150, Math.round(meters * 3.28084));
  return { ...ev, lat, lng, distanceFeet: feet };
}

function slugifyCity(str) {
  return String(str || "brooklyn")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36) || "brooklyn";
}

function findLumaSlug(lat, lng) {
  for (const [slug, [cLat, cLng]] of LUMA_CITY_SLUGS) {
    if (haversineMeters(lat, lng, cLat, cLng) < 55000) return slug;
  }
  return null;
}

function buildEventbriteSlug(city, regionCode, country) {
  const cSlug = slugifyCity(city);
  if (!cSlug) return null;
  const cc = String(country || "").toUpperCase();
  const rc = String(regionCode || "").toLowerCase().replace(/[^a-z]/g, "");
  if (cc === "US" && rc) return `${rc}--${cSlug}`;
  const overrides = { GB: "united-kingdom", UK: "united-kingdom", KR: "south-korea", AE: "united-arab-emirates", CZ: "czech-republic" };
  if (overrides[cc]) return `${overrides[cc]}--${cSlug}`;
  if (cc.length === 2) {
    try {
      const dn = new Intl.DisplayNames(["en"], { type: "region" });
      const name = dn.of(cc);
      if (name && name !== cc) return `${slugifyCity(name)}--${cSlug}`;
    } catch {}
  }
  return null;
}

function resolveZone(url, cf) {
  const rawZone = (url.searchParams.get("zone") || "").toLowerCase().trim();
  if (rawZone && rawZone !== "auto" && PRESET_ZONES[rawZone]) {
    return { zone: PRESET_ZONES[rawZone], cfCenter: null, autoDetected: false };
  }

  const qLat = Number(url.searchParams.get("lat"));
  const qLng = Number(url.searchParams.get("lng"));
  if (Number.isFinite(qLat) && Number.isFinite(qLng) && (qLat !== 0 || qLng !== 0)) {
    const rLat = Math.round(qLat * 100) / 100;
    const rLng = Math.round(qLng * 100) / 100;
    const explicitCity = String(url.searchParams.get("city") || "").trim();
    if (!explicitCity) {
      for (const preset of Object.values(PRESET_ZONES)) {
        if (haversineMeters(rLat, rLng, preset.center[0], preset.center[1]) < 45000) {
          return { zone: preset, cfCenter: [rLat, rLng], autoDetected: true };
        }
      }
    }
    const city = String(explicitCity || cf?.city || "LOCAL AREA").trim();
    const region = String(url.searchParams.get("region") || (!explicitCity ? (cf?.regionCode || "") : "")).toUpperCase();
    const country = String(url.searchParams.get("country") || cf?.country || "US").toUpperCase();
    const tz = String(url.searchParams.get("tz") || (!explicitCity ? (cf?.timezone || "") : "") || "America/New_York");
    return {
      zone: {
        id: slugifyCity(`${city}-${country}`),
        label: region ? `${city.toUpperCase()} · ${region}` : `${city.toUpperCase()} · ${country}`,
        shortLabel: city.toUpperCase(),
        country,
        units: IMPERIAL_COUNTRIES.has(country) ? "imperial" : "metric",
        center: [rLat, rLng],
        zoom: 12.5,
        tz,
        luma: findLumaSlug(rLat, rLng),
        eb: buildEventbriteSlug(city, region, country),
      },
      cfCenter: [rLat, rLng],
      autoDetected: !explicitCity,
    };
  }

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
          tz: cf.timezone || "America/New_York",
          luma: findLumaSlug(rLat, rLng),
          eb: buildEventbriteSlug(city, cf.regionCode, country),
        },
        cfCenter: [rLat, rLng],
        autoDetected: true,
      };
    }
  }

  return { zone: PRESET_ZONES.brooklyn, cfCenter: null, autoDetected: false };
}

function readMapArea(url) {
  const edges = url.searchParams.get("bounds").split(",");
  const coordinates = [url.searchParams.get("lat"), url.searchParams.get("lng"), ...edges];
  if (edges.length !== 4 || coordinates.some((value) => !value?.trim() || !Number.isFinite(Number(value)))) return null;
  const [lat, lng, south, west, north, east] = coordinates.map(Number);
  if (Math.abs(lat) > 85.06 || Math.abs(lng) > 180 || south < -85.06 || north > 85.06 ||
      south >= north || Math.abs(west) > 180 || Math.abs(east) > 180 || west === east) return null;
  return { center: [Math.round(lat * 100) / 100, Math.round(lng * 100) / 100], south, west, north, east };
}

function eventInMapArea(event, area) {
  const { lat, lng } = event;
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < area.south || lat > area.north) return false;
  return area.west <= area.east ? lng >= area.west && lng <= area.east : lng >= area.west || lng <= area.east;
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
    .replace(/&lsquo;/g, "‘")
    .replace(/&rsquo;/g, "’")
    .replace(/&ldquo;/g, "“")
    .replace(/&rdquo;/g, "”")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function truncate(str, max) {
  const s = String(str || "").trim();
  return s.length > max ? `${s.slice(0, max - 1).trim()}…` : s;
}

function eventDescription(raw, title = "") {
  if (typeof raw !== "string") return "";
  const paragraphs = raw
    .replace(/<\/?(?:p|div|li|h[1-6]|blockquote)\b[^>]*>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/[\r\u200b]/g, "")
    .split(/\n[^\S\n]*\n+/)
    .map((paragraph) => decodeHtml(paragraph.replace(/^\s*#{1,6}\s+/, "")))
    .filter((paragraph) => paragraph && paragraph.toLowerCase() !== title.trim().toLowerCase());
  const lead = paragraphs.find((paragraph) => paragraph.length >= 70) || paragraphs[0] || "";
  if (lead.length <= 700) return lead;
  return `${lead.slice(0, 699).replace(/\s+\S*$/, "").trimEnd()}…`;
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

function extractThemes(text, pillar = "CULTURE") {
  const t = String(text || "").toLowerCase();
  const themes = [];
  const rules = [
    [/\b(35mm|16mm|film|cinema|screening|documentary|short film|director|repertory)\b/, "CINEMA"],
    [/\b(architect|urban|city|building|gehry|stern|grid|housing|public space)\b/, "ARCHITECTURE"],
    [/\b(book|poetry|poet|reading|author|literature|zine|library|archive|municipal)\b/, "LITERATURE"],
    [/\b(vinyl|open decks|dj|techno|ambient|synth|jazz|listening|sound|acoustic|concert|choir|opera)\b/, "SOUND"],
    [/\b(print|riso|emboss|ceramic|pottery|knit|textile|craft|solder|workshop|repair|studio|maker)\b/, "CRAFT"],
    [/\b(gallery|exhibition|sculpture|painting|photo|photography|museum|curator|fine art)\b/, "VISUAL ART"],
    [/\b(theatre|theater|dance|choreograph|performance|comedy|standup|improv)\b/, "PERFORMANCE"],
    [/\b(supper|dinner|culinary|wine|tea|bake|cookie|chef|tasting|ferment)\b/, "CULINARY"],
    [/\b(breathwork|somatic|meditation|yoga|wellness|ritual|ecology|climate|garden|park)\b/, "ECOLOGY & BODY"],
    [/\b(history|memory|diaspora|black|queer|caribbean|brazilian|human rights|civic|community|mutual aid)\b/, "COMMUNITY"],
  ];
  for (const [rx, label] of rules) {
    if (rx.test(t) && !themes.includes(label)) themes.push(label);
    if (themes.length >= 3) break;
  }
  if (!themes.length) themes.push(String(pillar || "CULTURE").toUpperCase());
  return themes;
}

function inferPillar(text) {
  const t = String(text || "").toLowerCase();
  if (/film|screen|16mm|35mm|cinema|movie|short film|documentary/.test(t)) return "SCREENING";
  if (/music|concert|jazz|dub|dj|sound|listen|vinyl|band|orchestra|symphony|recital|residency|live!|quartet|acoustic/.test(t)) return "LISTENING";
  if (/studio|riso|print|zine|workshop|craft|ceramic|paint|draw|exhibit|gallery|art|museum|photo|sculpt/.test(t)) return "OPEN STUDIO";
  if (/swap|exchange|market|vintage|clothing|book|fair|record/.test(t)) return "EXCHANGE";
  if (/talk|lecture|reading|panel|salon|symposium|poetry|author|tour|walk|history|science|design|architecture|forum|book club/.test(t)) return "PUBLIC TALK";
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

function formatClock(ms, tz = "America/New_York") {
  try {
    return new Date(ms).toLocaleString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: tz,
    }).toUpperCase();
  } catch {
    return "";
  }
}

function formatDateAndTime(ms, tz = "America/New_York") {
  try {
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return "UPCOMING";
    const mon = d.toLocaleString("en-US", { month: "short", timeZone: tz }).toUpperCase();
    const day = d.toLocaleString("en-US", { day: "numeric", timeZone: tz });
    const tm = formatClock(ms, tz);
    return tm ? `${mon} ${day} · ${tm}` : `${mon} ${day}`;
  } catch {
    return "UPCOMING";
  }
}

function localDayKey(ms, tz = "America/New_York") {
  try {
    return new Date(ms).toLocaleDateString("en-CA", { timeZone: tz }); // YYYY-MM-DD
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

function formatWeekday(ms, tz = "America/New_York") {
  try {
    return new Date(ms).toLocaleString("en-US", { weekday: "short", timeZone: tz }).toUpperCase();
  } catch {
    return "";
  }
}

// 100% HONEST REAL-CLOCK CLASSIFICATION WITH EXACT START TIME:
// - LIVE NOW only when start <= now <= end
// - Later today -> TODAY · 6:00 PM (horizon: "now")
// - Tomorrow & next 2 days -> TOMORROW · 7:00 PM / WED · 1:00 PM (horizon: "soon")
// - 3+ days out -> THU · 6:30 PM / DEC 14 · 7:00 PM (horizon: "later")
function classifyRealTime(startMs, endMs, nowMs, tz = "America/New_York") {
  if (!Number.isFinite(startMs)) return { horizon: "soon", statusLabel: "UPCOMING", urgency: 3 };
  const effectiveEnd = Number.isFinite(endMs) && endMs > startMs ? endMs : startMs + 2.5 * 3600 * 1000;

  if (effectiveEnd < nowMs - 15 * 60 * 1000) {
    return { horizon: "expired", statusLabel: "ENDED", urgency: 99 };
  }
  if (startMs <= nowMs && nowMs <= effectiveEnd) {
    return { horizon: "now", statusLabel: "LIVE NOW", urgency: 0 };
  }

  const diffMin = Math.round((startMs - nowMs) / 60000);
  const clk = formatClock(startMs, tz);
  const todayStr = localDayKey(nowMs, tz);
  const startDayStr = localDayKey(startMs, tz);
  const wk = formatWeekday(startMs, tz);

  if (startDayStr === todayStr) {
    if (diffMin > 0 && diffMin <= 60) return { horizon: "now", statusLabel: `IN ${diffMin} MIN`, urgency: 1, dayKey: startDayStr };
    if (diffMin > 60 && diffMin <= 240) {
      const hours = Math.round(diffMin / 60);
      return { horizon: "now", statusLabel: hours === 1 ? "IN 1 HR" : `IN ${hours} HRS`, urgency: 1, dayKey: startDayStr };
    }
    return { horizon: "now", statusLabel: clk ? `TODAY · ${clk}` : "TODAY", urgency: 2, dayKey: startDayStr };
  }
  const dayDiff = Math.round((Date.parse(`${startDayStr}T12:00:00Z`) - Date.parse(`${todayStr}T12:00:00Z`)) / 86400000);
  if (dayDiff <= 2) {
    return { horizon: "soon", statusLabel: clk ? `${wk} · ${clk}` : wk, urgency: 2 + Math.max(1, dayDiff), dayKey: startDayStr };
  }
  if (dayDiff <= 6) {
    return { horizon: "later", statusLabel: clk ? `${wk} · ${clk}` : wk, urgency: 2 + dayDiff, dayKey: startDayStr };
  }
  return { horizon: "later", statusLabel: formatDateAndTime(startMs, tz), urgency: 10, dayKey: startDayStr };
}

// ---------------------------------------------------------------------------
// PRIMARY LIVE GLOBAL FEED #1: LUMA PUBLIC CITY & CULTURED DISCOVER API (ZERO API KEY!)
// Real timestamps, real distinct venues & coordinates, rich calendar/host copy, real flyers
// ---------------------------------------------------------------------------
function parseLumaEntries(list, nowMs, tz, fallbackSlug = "", maxItems = 28) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    const ev = item?.event;
    if (!ev?.name || ev.location_type === "online") continue;
    const title = decodeHtml(ev.name);
    if (NOISE_FILTER_RX.test(title)) continue;

    const lat = Number(ev.coordinate?.latitude ?? ev.geo_address_info?.place_coordinate?.latitude);
    const lng = Number(ev.coordinate?.longitude ?? ev.geo_address_info?.place_coordinate?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) continue;

    const startMs = Date.parse(ev.start_at || item.start_at || "");
    if (!Number.isFinite(startMs)) continue;
    const rawEnd = Date.parse(ev.end_at || "");
    const endMs = rawEnd > startMs ? rawEnd : null;
    const evTz = ev.timezone || tz || "America/New_York";
    const timing = classifyRealTime(startMs, endMs, nowMs, evTz);
    if (timing.horizon === "expired") continue;

    const geo = ev.geo_address_info || {};
    const venueName = decodeHtml(geo.address || geo.sublocality || geo.city_state || "Local Venue");
    const fullPlace = decodeHtml(geo.short_address || geo.full_address || venueName);
    const shortPlace = geo.address && geo.sublocality && !geo.address.toLowerCase().includes(geo.sublocality.toLowerCase())
      ? truncate(`${geo.address} · ${geo.sublocality}`, 32)
      : truncate(venueName, 32);

    const hostNames = Array.isArray(item.hosts)
      ? item.hosts.map((h) => decodeHtml(h?.name || "")).filter(Boolean).slice(0, 3)
      : [];
    const calName = decodeHtml(item.calendar?.name || "");
    const hostName = calName || hostNames.join(", ") || "Luma Community Host";
    const calBio = decodeHtml(item.calendar?.description_short || "");

    const pillar = inferPillar(`${title} ${hostName} ${calBio} ${geo.description || ""}`);
    const ticketInfo = item.ticket_info || {};
    const isFree = ticketInfo.is_free !== false && !ticketInfo.price;
    const priceCents = Number(ticketInfo.price?.cents || 0);
    const currency = String(ticketInfo.price?.currency || "USD").toUpperCase();
    const sym = currency === "USD" ? "$" : currency === "GBP" ? "£" : currency === "EUR" ? "€" : `${currency} `;
    const requireApproval = Boolean(ticketInfo.require_approval);
    const isSoldOut = Boolean(ticketInfo.is_sold_out);
    const priceStr = isSoldOut
      ? (ev.waitlist_enabled ? "WAITLIST · LUMA" : "SOLD OUT · LUMA")
      : isFree
        ? (requireApproval ? "FREE · APPROVAL ON LUMA" : "FREE · RSVP ON LUMA")
        : priceCents > 0
          ? `${sym}${Math.round(priceCents / 100)} · LUMA TICKETS`
          : "TICKETS · LUMA";

    const lumaUrl = ev.url ? `https://luma.com/${ev.url}` : `https://luma.com/${fallbackSlug}`;
    const imageUrl = sanitizeHttpUrl(ev.cover_url || ev.social_image_url);
    if (!imageUrl) continue;

    const hostCredit = hostNames.length && calName && !calName.toLowerCase().includes(hostNames[0].toLowerCase())
      ? `${calName} (${hostNames.slice(0, 2).join(", ")})`
      : hostName;
    const shortWindow = formatDateAndTime(startMs, evTz);
    const endLabel = endMs === null ? "" : localDayKey(startMs, evTz) === localDayKey(endMs, evTz)
      ? formatClock(endMs, evTz) : formatDateAndTime(endMs, evTz);
    out.push({
      id: `luma-${ev.api_id || ev.url || out.length}`,
      horizon: timing.horizon,
      urgency: timing.urgency,
      dayKey: timing.dayKey || localDayKey(startMs, evTz),
      startMs,
      endMs,
      timezone: evTz,
      title,
      shortTitle: truncate(title, 36),
      host: hostCredit,
      pillar,
      place: truncate(fullPlace, 84),
      shortPlace,
      window: endLabel ? `${shortWindow} — ${endLabel}` : shortWindow,
      shortWindow,
      statusLabel: timing.statusLabel,
      lat,
      lng,
      intensity: timing.urgency === 0 ? 1.0 : timing.urgency <= 2 ? 0.78 : 0.52,
      isFree,
      priceLabel: priceStr,
      shortEntry: isSoldOut ? "WAITLIST" : (isFree ? "FREE" : (priceCents > 0 ? `${sym}${Math.round(priceCents / 100)}` : "RSVP")),
      ticketUrl: lumaUrl,
      sourceUrl: lumaUrl,
      description: eventDescription(ev.description_md || ev.description, title),
      participation: isSoldOut
        ? "Waitlist & updates on Luma"
        : isFree
          ? (requireApproval ? "Free · Host approval via Luma" : "Free · RSVP via Luma link")
          : "Tickets hosted externally on Luma",
      imageUrl,
      flyerTheme: themeForPillar(pillar),
      flyerLines: [
        title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "LIVE",
        title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "NOW",
        pillar,
        truncate(venueName, 20).toUpperCase(),
      ],
      sourceName: "LUMA",
    });
    if (out.length >= maxItems) break;
  }
  return out;
}

async function fetchLumaCity(slug, nowMs, tz) {
  if (!slug) return [];
  try {
    const res = await fetch(`https://luma.com/${encodeURIComponent(slug)}`, {
      signal: AbortSignal.timeout(4500),
      headers: { "User-Agent": BROWSER_UA, Accept: "text/html,application/xhtml+xml" },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!m) return [];
    const j = JSON.parse(m[1]);
    const list = j?.props?.pageProps?.initialData?.data?.events || [];
    return parseLumaEntries(list, nowMs, tz, slug, 28);
  } catch {
    return [];
  }
}

async function fetchLumaDiscoverCategory(lat, lng, categorySlug, nowMs, tz) {
  try {
    const qs = new URLSearchParams({
      geo_latitude: String(lat),
      geo_longitude: String(lng),
      pagination_limit: "30",
    });
    if (categorySlug) qs.set("slug", categorySlug);
    const res = await fetch(`https://api.lu.ma/discover/get-paginated-events?${qs.toString()}`, {
      signal: AbortSignal.timeout(4500),
      headers: { "User-Agent": BROWSER_UA, Accept: "application/json" },
    });
    if (!res.ok) return [];
    const j = await res.json();
    return parseLumaEntries(j?.entries || [], nowMs, tz, categorySlug || "discover", 24);
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// PRIMARY LIVE GLOBAL FEED #1B: RESIDENT ADVISOR (RA.CO GRAPHQL — ZERO API KEY!)
// Curated underground electronic music, listening bars, open decks & sound art globally
// ---------------------------------------------------------------------------
async function fetchResidentAdvisor(areaId, nowMs, tz) {
  if (!areaId) return [];
  try {
    const startDay = localDayKey(nowMs, tz);
    const endDay = localDayKey(nowMs + 7 * 86400000, tz);
    const res = await fetch("https://ra.co/graphql", {
      method: "POST",
      signal: AbortSignal.timeout(4500),
      headers: {
        "User-Agent": BROWSER_UA,
        "Content-Type": "application/json",
        Referer: "https://ra.co/events",
      },
      body: JSON.stringify({
        query: `{
          eventListings(filters: { areas: { eq: ${areaId} }, listingDate: { gte: "${startDay}", lte: "${endDay}" } }, pageSize: 28, page: 1) {
            data {
              id
              event {
                title startTime endTime cost contentUrl content
                images { filename }
                venue { name address location { latitude longitude } }
              }
            }
          }
        }`,
      }),
    });
    if (!res.ok) return [];
    const j = await res.json();
    const list = j?.data?.eventListings?.data || [];
    const out = [];
    for (const row of list) {
      const ev = row?.event;
      if (!ev?.title) continue;
      const title = decodeHtml(ev.title);
      if (NOISE_FILTER_RX.test(title)) continue;

      const v = ev.venue || {};
      const lat = Number(v.location?.latitude);
      const lng = Number(v.location?.longitude);
      // Skip TBA / zeroed / integer-rounded placeholder venue coords
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) continue;
      if (Math.abs(lat - Math.round(lat)) < 1e-4 && Math.abs(lng - Math.round(lng)) < 1e-4) continue;

      const imageUrl = sanitizeHttpUrl(ev.images?.[0]?.filename);
      if (!imageUrl) continue;

      const tzOffsetHours = {
        "America/New_York": -5,
        "America/Chicago": -6,
        "America/Los_Angeles": -8,
        "Europe/London": 0,
        "Europe/Berlin": 1,
        "Europe/Paris": 1,
        "Europe/Amsterdam": 1,
        "Asia/Tokyo": 9,
      }[tz] ?? -5;
      const parseRaLocal = (iso) => {
        const m = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
        if (!m) return NaN;
        return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]) - tzOffsetHours, Number(m[5]), 0);
      };
      const startMs = parseRaLocal(ev.startTime);
      const endMs = parseRaLocal(ev.endTime) || (startMs + 4 * 3600 * 1000);
      const timing = classifyRealTime(startMs, endMs, nowMs, tz);
      if (timing.horizon === "expired") continue;

      const venueName = decodeHtml(v.name || "Club Venue");
      const fullPlace = decodeHtml([venueName, v.address].filter(Boolean).join(" · "));
      const rawCost = String(ev.cost || "").trim();
      const isFree = /^(0|\$0|£0|€0|free)$/i.test(rawCost);
      const shortEntry = isFree ? "FREE" : (rawCost && rawCost.length <= 10 ? rawCost.toUpperCase() : "TICKETS");
      const raUrl = ev.contentUrl ? `https://ra.co${ev.contentUrl}` : "https://ra.co/events";

      out.push({
        id: `ra-${row.id || out.length}`,
        horizon: timing.horizon,
        urgency: timing.urgency,
        dayKey: timing.dayKey || localDayKey(startMs, tz),
        startMs,
        title,
        shortTitle: truncate(title, 36),
        host: venueName,
        pillar: "LISTENING",
        place: truncate(fullPlace, 84),
        shortPlace: truncate(venueName, 32),
        window: `${formatDateAndTime(startMs, tz)}${Number.isFinite(endMs) ? ` — ${formatClock(endMs, tz)}` : ""}`,
        shortWindow: formatDateAndTime(startMs, tz),
        statusLabel: timing.statusLabel,
        lat,
        lng,
        intensity: timing.urgency === 0 ? 1.0 : timing.urgency <= 2 ? 0.82 : 0.58,
        isFree,
        priceLabel: isFree ? "FREE · RESIDENT ADVISOR" : `${shortEntry} · RA TICKETS`,
        shortEntry,
        ticketUrl: raUrl,
        sourceUrl: raUrl,
        description: eventDescription(ev.content, title),
        participation: "Lineup & tickets hosted on Resident Advisor",
        imageUrl,
        flyerTheme: "sound",
        flyerLines: [
          title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "SOUND",
          title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "NIGHT",
          "LISTENING",
          truncate(venueName, 20).toUpperCase(),
        ],
        sourceName: "RESIDENT ADVISOR",
      });
      if (out.length >= 18) break;
    }
    return out;
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// PRIMARY LIVE GLOBAL FEED #2: EVENTBRITE ARTS & COMMUNITY THIS WEEK (EXACT CLOCK TIMES!)
// Pulls curated arts & community-building listings across NOW, SOON, and LATER globally
// ---------------------------------------------------------------------------
function parseClockOffsetMs(dateYmd, timeStr, tz = "America/New_York") {
  if (!dateYmd) return NaN;
  const m = String(timeStr || "").match(/(\d{1,2}):(\d{2})\s*([AP]M)/i);
  let hh = 18, mm = 0;
  if (m) {
    hh = Number(m[1]) % 12;
    if (/pm/i.test(m[3])) hh += 12;
    mm = Number(m[2]);
  }
  // Determine timezone UTC offset cleanly for NY/LA/CHI/LON/BER
  const tzOffsetHours = {
    "America/New_York": -5,
    "America/Chicago": -6,
    "America/Denver": -7,
    "America/Los_Angeles": -8,
    "Europe/London": 0,
    "Europe/Berlin": 1,
    "Europe/Paris": 1,
    "Asia/Tokyo": 9,
  }[tz] ?? -5;
  const [y, mo, d] = dateYmd.split("-").map(Number);
  if (!y || !mo || !d) return NaN;
  return Date.UTC(y, mo - 1, d, hh - tzOffsetHours, mm, 0);
}

async function fetchEventbriteCategory(ebSlug, categoryPath, nowMs, tz, forceFree = false) {
  if (!ebSlug) return [];
  try {
    const res = await fetch(`https://www.eventbrite.com/d/${encodeURIComponent(ebSlug)}/${categoryPath}/`, {
      signal: AbortSignal.timeout(4500),
      headers: { "User-Agent": BROWSER_UA, Accept: "text/html,application/xhtml+xml" },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const lds = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)];
    let items = [];
    for (const m of lds) {
      try {
        const parsed = JSON.parse(m[1]);
        if (Array.isArray(parsed?.itemListElement) && parsed.itemListElement.length) {
          items = parsed.itemListElement;
          break;
        }
      } catch {}
    }
    if (!items.length) return [];

    const out = [];
    for (const wrap of items) {
      const ev = wrap?.item;
      if (!ev?.name || ev.eventAttendanceMode?.includes("Online")) continue;
      const title = decodeHtml(ev.name);
      if (NOISE_FILTER_RX.test(title)) continue;

      const geo = ev.location?.geo || {};
      const lat = Number(geo.latitude);
      const lng = Number(geo.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0)) continue;

      const url = sanitizeHttpUrl(ev.url);
      // Extract exact clock time from the card HTML near this event's numeric ID!
      let extractedTime = null;
      const ebId = url?.match(/(\d{8,})$/)?.[1];
      if (ebId) {
        const idx = html.indexOf(`data-event-id="${ebId}"`);
        const baseIdx = idx > 0 ? idx : html.indexOf(ebId);
        if (baseIdx > 0) {
          const cardSlice = html.slice(baseIdx, baseIdx + 5500).replace(/<[^>]+>/g, " ");
          const tm = cardSlice.match(/\b(\d{1,2}:\d{2}\s*[AP]M)\b/i);
          if (tm) extractedTime = tm[1].toUpperCase();
        }
      }

      const startRaw = String(ev.startDate || "").slice(0, 10);
      const hasIsoTime = /T\d{2}:\d{2}/.test(String(ev.startDate || ""));
      const startMs = hasIsoTime
        ? Date.parse(ev.startDate)
        : extractedTime
          ? parseClockOffsetMs(startRaw, extractedTime, tz)
          : parseClockOffsetMs(startRaw, "6:00 PM", tz);
      const endMs = startMs + 2.5 * 3600 * 1000;
      const timing = classifyRealTime(startMs, endMs, nowMs, tz);
      if (timing.horizon === "expired") continue;

      const locName = decodeHtml(ev.location?.name || "Local Venue");
      const addr = ev.location?.address || {};
      const fullPlace = decodeHtml([locName, addr.streetAddress, addr.addressLocality].filter(Boolean).join(" · "));
      const pillar = inferPillar(`${title} ${ev.description || ""}`);
      const imageUrl = sanitizeHttpUrl(ev.image);
      if (!imageUrl) continue;
      const isFree = forceFree || /free/i.test(`${title} ${ev.description || ""}`);

      out.push({
        id: `eb-${ebId || out.length}-${slugifyCity(title).slice(0, 14)}`,
        horizon: timing.horizon,
        urgency: timing.urgency,
        dayKey: timing.dayKey || localDayKey(startMs, tz),
        startMs,
        title,
        shortTitle: truncate(title, 36),
        host: locName,
        pillar,
        place: truncate(fullPlace, 84),
        shortPlace: truncate(locName, 32),
        window: formatDateAndTime(startMs, tz),
        shortWindow: formatDateAndTime(startMs, tz),
        statusLabel: timing.statusLabel,
        lat,
        lng,
        intensity: timing.urgency === 0 ? 0.96 : timing.urgency <= 2 ? 0.78 : 0.56,
        isFree,
        priceLabel: isFree ? "FREE · EVENTBRITE RSVP" : "TICKETS · EVENTBRITE",
        shortEntry: isFree ? "FREE" : "TICKETS",
        ticketUrl: url,
        sourceUrl: url,
        description: eventDescription(ev.description, title),
        participation: "Tickets & RSVP hosted externally on Eventbrite",
        imageUrl,
        flyerTheme: themeForPillar(pillar),
        flyerLines: [
          title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "LIVE",
          title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "ARTS",
          pillar,
          truncate(locName, 20).toUpperCase(),
        ],
        sourceName: "EVENTBRITE",
      });
      if (out.length >= 10) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchNycParksCommunity(nowMs, tz) {
  try {
    const res = await fetch("https://www.nycgovparks.org/xml/events_300_rss.xml", {
      signal: AbortSignal.timeout(4000),
      headers: { "User-Agent": BROWSER_UA },
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
    const tag = (block, name) => {
      const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, "i"));
      return m ? decodeHtml(m[1]) : "";
    };

    const out = [];
    for (const item of items) {
      const title = tag(item, "title");
      const cats = tag(item, "event:categories");
      if (!title || NOISE_FILTER_RX.test(`${title} ${cats}`)) continue;
      // Keep community gardens, open mics, arts, history, tours, nature, markets
      const coords = tag(item, "event:coordinates");
      const mCoords = coords.match(/(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/);
      if (!mCoords) continue;
      const lat = Number(mCoords[1]), lng = Number(mCoords[2]);
      const parkId = tag(item, "event:parkids");
      if (!/^B/i.test(parkId) && !(lat >= 40.60 && lat <= 40.74 && lng >= -74.03 && lng <= -73.86)) continue;

      const startDate = tag(item, "event:startdate");
      const startTime = tag(item, "event:starttime") || "12:00 pm";
      const endTime = tag(item, "event:endtime");
      const startMs = parseClockOffsetMs(startDate, startTime, tz);
      const endMs = endTime ? parseClockOffsetMs(startDate, endTime, tz) : startMs + 2 * 3600 * 1000;
      const timing = classifyRealTime(startMs, endMs, nowMs, tz);
      if (timing.horizon === "expired") continue;

      const location = tag(item, "event:location") || tag(item, "event:parknames") || "Brooklyn Park";
      const parkName = tag(item, "event:parknames");
      const regUrl = sanitizeHttpUrl(tag(item, "registration_url"));
      const linkUrl = sanitizeHttpUrl(tag(item, "link"));
      const pillar = inferPillar(`${title} ${cats}`);

      out.push({
        id: `nycp-${tag(item, "guid") || out.length}`,
        horizon: timing.horizon,
        urgency: timing.urgency,
        startMs,
        title,
        shortTitle: truncate(title, 36),
        host: parkName ? `NYC Parks · ${parkName}` : "NYC Parks",
        pillar,
        place: truncate(location, 84),
        shortPlace: truncate(parkName || location, 32),
        window: `${formatDateAndTime(startMs, tz)}${endTime ? ` — ${endTime.toUpperCase()}` : ""}`,
        shortWindow: formatDateAndTime(startMs, tz),
        statusLabel: timing.statusLabel,
        lat,
        lng,
        intensity: timing.urgency === 0 ? 0.92 : 0.64,
        isFree: true,
        priceLabel: regUrl ? "FREE · EXTERNAL RSVP" : "FREE · OPEN PARK",
        shortEntry: "FREE",
        ticketUrl: regUrl || linkUrl,
        sourceUrl: linkUrl,
        description: eventDescription(tag(item, "description"), title),
        participation: regUrl ? "Free · Optional RSVP via NYC Parks" : "Free · Open public gathering",
        imageUrl: sanitizeHttpUrl(tag(item, "event:image")),
        flyerTheme: themeForPillar(pillar),
        flyerLines: [
          title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "NYC",
          title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "PARK",
          pillar,
          truncate(parkName || "BROOKLYN", 20).toUpperCase(),
        ],
        sourceName: "NYC PARKS",
      });
      if (out.length >= 8) break;
    }
    return out;
  } catch {
    return [];
  }
}

// ---------------------------------------------------------------------------
// HIGH-TASTE LOCAL CULTURAL SUPPLEMENTS (STRICT MAX 1–2 PER VENUE!)
// ---------------------------------------------------------------------------
async function fetchFilmForumFeatured(nowMs, tz) {
  try {
    const res = await fetch("https://filmforum.org/now_playing", {
      signal: AbortSignal.timeout(3800),
      headers: { "User-Agent": BROWSER_UA },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const ldMatch = html.match(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/i);
    if (!ldMatch) return [];
    const item = JSON.parse(ldMatch[1])?.mainEntity?.itemListElement?.[0]?.item;
    if (!item?.name) return [];

    const title = decodeHtml(item.name);
    const filmLinks = [...html.matchAll(/href="(https:\/\/filmforum\.org\/film\/[^"]+)"[^>]*>([^<]{2,100})/gi)].map((m) => ({
      url: m[1],
      label: decodeHtml(m[2]).toLowerCase(),
    }));
    const keyWords = title.toLowerCase().split(/\s+/).filter((w) => w.length > 3);
    const matchedLink = filmLinks.find((l) => keyWords.some((w) => l.label.includes(w)))?.url || "https://filmforum.org/now_playing";

    // Honest theater hours check (12:00 PM – 11:00 PM ET) with accurate noon startMs
    const localHour = Number(new Date(nowMs).toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: tz }));
    const isTheaterOpen = localHour >= 12 && localHour < 23;
    const noonStartMs = parseClockOffsetMs(localDayKey(nowMs, tz), "12:00 PM", tz);

    return [{
      id: `ff-featured-${slugifyCity(title).slice(0, 18)}`,
      horizon: "now",
      urgency: isTheaterOpen ? 0 : 2,
      startMs: isTheaterOpen ? nowMs : (Number.isFinite(noonStartMs) ? noonStartMs : nowMs),
      title,
      shortTitle: truncate(title, 26),
      host: "Film Forum",
      pillar: "SCREENING",
      place: "Film Forum · 209 W Houston St",
      shortPlace: "West Village · Film Forum",
      window: "Daily showtimes · 12:00 PM — 10:30 PM",
      shortWindow: "12:00 PM — 10:30 PM",
      statusLabel: isTheaterOpen ? "LIVE NOW" : "TODAY · 12:00 PM",
      lat: 40.7285,
      lng: -74.0037,
      intensity: isTheaterOpen ? 0.94 : 0.80,
      isFree: false,
      priceLabel: "TICKETS · FILM FORUM",
      shortEntry: "TICKETS",
      ticketUrl: matchedLink,
      sourceUrl: matchedLink,
      description: eventDescription(item.description, title),
      participation: "Showtimes & tickets hosted by Film Forum",
      imageUrl: sanitizeHttpUrl(item.image),
      flyerTheme: "touki",
      flyerLines: [
        title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "FILM",
        title.split(/\s+/)[1]?.toUpperCase().slice(0, 8) || "FORUM",
        "35MM SCREENING",
        "209 W HOUSTON ST",
      ],
      sourceName: "FILM FORUM",
    }];
  } catch {
    return [];
  }
}

async function fetchPioneerWorksSoonest(nowMs, tz) {
  try {
    const res = await fetch("https://pioneerworks.org/programs", {
      signal: AbortSignal.timeout(3800),
      headers: { "User-Agent": BROWSER_UA },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!match) return [];
    const data = JSON.parse(match[1])?.props?.pageProps?.data;
    if (!Array.isArray(data)) return [];

    const todayIso = localDayKey(nowMs, tz);
    const maxIso = localDayKey(nowMs + 21 * 86400000, tz);
    const sorted = data
      .filter((p) => p?.title && !p.hideFromPage && !/\[cancelled\]/i.test(p.title))
      .filter((p) => {
        const d = p.calendar?.startDate || p.calendar?.endDate || "";
        return d >= todayIso && d <= maxIso;
      })
      .sort((a, b) => String(a.calendar?.startDate || "").localeCompare(String(b.calendar?.startDate || "")));

    // Max 2 upcoming Pioneer Works items so one venue never floods the strip
    const out = [];
    for (const p of sorted.slice(0, 2)) {
      const cal = p.calendar || {};
      const startDate = cal.startDate || cal.endDate;
      const startMs = Date.parse(`${startDate}T${cal.startTime || "19:00"}:00-05:00`);
      const endMs = Date.parse(`${cal.endDate || startDate}T${cal.endTime || "22:00"}:00-05:00`);
      const timing = classifyRealTime(startMs, endMs, nowMs, tz);
      if (timing.horizon === "expired") continue;

      let imageUrl = null, flyerAspect = null;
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
      const dateText = cal.maskDate ? decodeHtml(cal.maskDate) : `${startDate}${cal.startTime ? ` · ${cal.startTime}` : ""}`;

      out.push({
        id: `pw-${p._id || slug}`,
        horizon: timing.horizon,
        urgency: timing.urgency,
        startMs,
        title,
        shortTitle: truncate(title, 26),
        host: "Pioneer Works",
        pillar,
        place: "Pioneer Works · 159 Pioneer St, Red Hook",
        shortPlace: "Red Hook · Pioneer Works",
        window: dateText,
        shortWindow: truncate(dateText, 18),
        statusLabel: timing.statusLabel,
        lat: 40.6795,
        lng: -74.0102,
        intensity: timing.urgency <= 2 ? 0.90 : 0.72,
        isFree: /free|second sunday/i.test(title),
        priceLabel: /free|second sunday/i.test(title) ? "FREE · RSVP ON SITE" : "TICKETS · PIONEER WORKS",
        shortEntry: /free|second sunday/i.test(title) ? "FREE" : "TICKETS",
        ticketUrl: programUrl,
        sourceUrl: programUrl,
        description: eventDescription(p.description, title),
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
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchIthacaLive(nowMs, tz) {
  try {
    const res = await fetch("https://events.cornell.edu/api/2/events?days=7&pp=25", {
      signal: AbortSignal.timeout(4000),
      headers: { "User-Agent": BROWSER_UA },
    });
    if (!res.ok) return [];
    const list = (await res.json())?.events || [];
    const out = [];
    for (const wrap of list) {
      const ev = wrap?.event;
      if (!ev?.title) continue;
      const lat = Number(ev.geo?.latitude), lng = Number(ev.geo?.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat === 0) continue;
      const title = decodeHtml(ev.title);
      if (NOISE_FILTER_RX.test(title)) continue;

      const inst = ev.event_instances?.[0]?.event_instance || {};
      const startMs = Date.parse(inst.start || "");
      const endMs = Date.parse(inst.end || "");
      const timing = inst.all_day
        ? { horizon: localDayKey(startMs, tz) === localDayKey(nowMs, tz) ? "now" : "soon", statusLabel: localDayKey(startMs, tz) === localDayKey(nowMs, tz) ? "TODAY" : "UPCOMING", urgency: 2 }
        : classifyRealTime(startMs, endMs, nowMs, tz);
      if (timing.horizon === "expired") continue;

      const pillar = inferPillar(`${title} ${ev.description_text || ""}`);
      const ticketUrl = sanitizeHttpUrl(ev.ticket_url) || sanitizeHttpUrl(ev.localist_url);
      const loc = decodeHtml([ev.location_name, ev.room_number].filter(Boolean).join(" · ") || "Ithaca, NY");
      const isFree = ev.free === true || /^free$/i.test(String(ev.ticket_cost || "").trim()) || !ev.ticket_cost;

      out.push({
        id: `ith-live-${ev.id}`,
        horizon: timing.horizon,
        urgency: timing.urgency,
        startMs,
        title,
        shortTitle: truncate(title, 26),
        host: decodeHtml(ev.department || ev.location_name || "Ithaca Public Calendar"),
        pillar,
        place: truncate(loc, 82),
        shortPlace: truncate(ev.location_name || loc, 32),
        window: formatDateAndTime(startMs, tz),
        shortWindow: formatDateAndTime(startMs, tz),
        statusLabel: timing.statusLabel,
        lat,
        lng,
        intensity: timing.urgency === 0 ? 0.94 : 0.78,
        isFree,
        priceLabel: isFree ? "FREE · PUBLIC LISTING" : `${decodeHtml(ev.ticket_cost)} · VENUE LINK`,
        shortEntry: isFree ? "FREE" : truncate(decodeHtml(ev.ticket_cost), 10),
        ticketUrl,
        sourceUrl: sanitizeHttpUrl(ev.localist_url),
        description: eventDescription(ev.description_text || ev.description, title),
        participation: isFree ? "Open public event · Full details on host page" : "Tickets hosted externally by venue",
        imageUrl: sanitizeHttpUrl(ev.photo_url),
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

async function fetchCafeOtoFeatured(nowMs, tz) {
  try {
    const res = await fetch("https://www.cafeoto.co.uk/events/", {
      signal: AbortSignal.timeout(3800),
      headers: { "User-Agent": BROWSER_UA },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const blocks = html.split(/class="each-activity[^"]*"/).slice(1, 4);
    const out = [];
    for (const blk of blocks) {
      const dateStr = decodeHtml(blk.match(/class="each-header"[\s\S]*?<p>([\s\S]*?)<\/p>/i)?.[1] || "");
      const linkM = blk.match(/href="(\/events\/[^"]+)"[^>]*>([^<]{3,140})<\/a>/i);
      if (!linkM) continue;
      const href = `https://www.cafeoto.co.uk${linkM[1]}`;
      const title = decodeHtml(linkM[2]);
      if (!title || /more info|tickets/i.test(title)) continue;
      const firstDate = dateStr.replace(/[–-]\d+/, "");
      const startMs = Date.parse(`${firstDate} 20:00 GMT`);
      const timing = classifyRealTime(startMs, startMs + 3 * 3600 * 1000, nowMs, tz);
      if (timing.horizon === "expired") continue;

      out.push({
        id: `oto-${out.length}-${slugifyCity(title).slice(0, 16)}`,
        horizon: timing.horizon,
        urgency: timing.urgency,
        startMs,
        title,
        shortTitle: truncate(title, 26),
        host: "Cafe OTO",
        pillar: "LISTENING",
        place: "Cafe OTO · 18–22 Ashwin St, Dalston",
        shortPlace: "Dalston · Cafe OTO",
        window: dateStr || "Dalston E8",
        shortWindow: truncate(dateStr || "UPCOMING", 18),
        statusLabel: timing.statusLabel,
        lat: 51.5471,
        lng: -0.0748,
        intensity: 0.90,
        isFree: false,
        priceLabel: "TICKETS · CAFE OTO",
        shortEntry: "TICKETS",
        ticketUrl: href,
        sourceUrl: href,
        description: "",
        participation: "External tickets via Cafe OTO",
        imageUrl: null,
        flyerTheme: "sound",
        flyerLines: ["CAFE", "OTO", "LISTENING · E8", "DALSTON · LONDON"],
        sourceName: "CAFE OTO",
      });
      if (out.length >= 2) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchSilentGreenFeatured(nowMs, tz) {
  try {
    const res = await fetch("https://www.silent-green.net/en/programme", {
      signal: AbortSignal.timeout(3800),
      headers: { "User-Agent": BROWSER_UA },
    });
    if (!res.ok) return [];
    const html = await res.text();
    const matches = [...html.matchAll(/href="(\/en\/programme\/detail\/[^"]+)"[^>]*>[\s\S]*?<span class="cat">([\s\S]*?)<\/span>[\s\S]*?<span class="title">([\s\S]*?)<\/span>/gi)];
    const out = [];
    for (const m of matches) {
      const rel = m[1].replace(/&amp;/g, "&");
      const cat = decodeHtml(m[2]);
      const title = decodeHtml(m[3]);
      if (!title) continue;
      const day = Number(rel.match(/day(?:%5D|\])=(\d+)/i)?.[1]);
      const month = Number(rel.match(/month(?:%5D|\])=(\d+)/i)?.[1]);
      const year = Number(rel.match(/year(?:%5D|\])=(\d+)/i)?.[1]);
      if (!day || !month || !year) continue;
      const startMs = Date.UTC(year, month - 1, day, 18, 0, 0);
      const timing = classifyRealTime(startMs, startMs + 3 * 3600 * 1000, nowMs, tz);
      if (timing.horizon === "expired") continue;

      const pillar = inferPillar(`${cat} ${title}`);
      const href = `https://www.silent-green.net${rel}`;
      out.push({
        id: `sg-${out.length}-${slugifyCity(title).slice(0, 16)}`,
        horizon: timing.horizon,
        urgency: timing.urgency,
        startMs,
        title,
        shortTitle: truncate(title, 26),
        host: "silent green Kulturquartier",
        pillar,
        place: "silent green · Gerichtstraße 35, Berlin",
        shortPlace: "Wedding · silent green",
        window: `${formatDateAndTime(startMs, tz)} · ${cat || "Programme"}`,
        shortWindow: formatDateAndTime(startMs, tz),
        statusLabel: timing.statusLabel,
        lat: 52.5504,
        lng: 13.3688,
        intensity: 0.86,
        isFree: false,
        priceLabel: "TICKETS · SILENT GREEN",
        shortEntry: "TICKETS",
        ticketUrl: href,
        sourceUrl: href,
        description: "",
        participation: "External tickets via silent green",
        imageUrl: null,
        flyerTheme: themeForPillar(pillar),
        flyerLines: ["SILENT", "GREEN", pillar, "BERLIN · WEDDING"],
        sourceName: "SILENT GREEN",
      });
      if (out.length >= 2) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchTicketmasterGlobal(lat, lng, env, nowMs, tz) {
  const apiKey = env?.TICKETMASTER_API_KEY;
  if (!apiKey) return [];
  try {
    const url =
      `https://app.ticketmaster.com/discovery/v2/events.json` +
      `?apikey=${encodeURIComponent(apiKey)}` +
      `&latlong=${lat.toFixed(3)},${lng.toFixed(3)}` +
      `&radius=25&unit=miles` +
      `&classificationName=Music,Arts%20%26%20Theatre,Film` +
      `&sort=date,asc&size=16`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000), headers: { "User-Agent": BROWSER_UA } });
    if (!res.ok) return [];
    const list = (await res.json())?._embedded?.events || [];
    const out = [];
    for (const ev of list) {
      const title = decodeHtml(ev?.name);
      const venue = ev?._embedded?.venues?.[0];
      const vLat = Number(venue?.location?.latitude), vLng = Number(venue?.location?.longitude);
      if (!title || !Number.isFinite(vLat) || !Number.isFinite(vLng)) continue;
      const startIso = ev?.dates?.start?.dateTime || (ev?.dates?.start?.localDate ? `${ev.dates.start.localDate}T19:00:00Z` : "");
      const startMs = Date.parse(startIso);
      const evTz = ev?.dates?.timezone || tz;
      const timing = classifyRealTime(startMs, startMs + 3 * 3600 * 1000, nowMs, evTz);
      if (timing.horizon === "expired") continue;

      const seg = ev?.classifications?.[0]?.segment?.name || "";
      const genre = ev?.classifications?.[0]?.genre?.name || "";
      const pillar = inferPillar(`${seg} ${genre} ${title}`);
      const img = (ev.images || []).find((i) => i.width >= 500 && i.width <= 1200) || ev.images?.[0];
      const price = ev.priceRanges?.[0];
      const priceStr = price?.min ? `${price.currency === "USD" ? "$" : `${price.currency} `}${Math.round(price.min)}+ · VENUE TICKETS` : "TICKETS · BOX OFFICE";
      const extUrl = sanitizeHttpUrl(ev.url);
      const venueName = decodeHtml(venue?.name || "Local Venue");

      out.push({
        id: `tm-${ev.id}`,
        horizon: timing.horizon,
        urgency: timing.urgency,
        startMs,
        title,
        shortTitle: truncate(title, 26),
        host: venueName,
        pillar,
        place: [venueName, venue?.address?.line1, venue?.city?.name].filter(Boolean).join(" · "),
        shortPlace: truncate(venueName, 32),
        window: formatDateAndTime(startMs, evTz),
        shortWindow: formatDateAndTime(startMs, evTz),
        statusLabel: timing.statusLabel,
        lat: vLat,
        lng: vLng,
        intensity: timing.urgency <= 2 ? 0.90 : 0.72,
        isFree: false,
        priceLabel: priceStr,
        shortEntry: price?.min ? `$${Math.round(price.min)}+` : "TICKETS",
        ticketUrl: extUrl,
        sourceUrl: extUrl,
        description: eventDescription(ev.info, title),
        participation: "Tickets sold externally via box office",
        imageUrl: sanitizeHttpUrl(img?.url),
        flyerAspect: img?.width && img?.height ? img.width / img.height : null,
        flyerTheme: themeForPillar(pillar),
        flyerLines: [title.split(/\s+/)[0]?.toUpperCase().slice(0, 8) || "LIVE", "EVENT", pillar, truncate(venueName, 20).toUpperCase()],
        sourceName: "LIVE DISCOVERY",
      });
    }
    return out;
  } catch {
    return [];
  }
}

async function resolveRaAreaDynamic(zone, lat, lng) {
  const fast = findRaArea(lat, lng);
  if (fast) return fast;
  const cityQuery = String(zone?.shortLabel || "").trim();
  if (!cityQuery || cityQuery.length < 3 || /^local/i.test(cityQuery)) return null;
  const countryCode = String(zone?.country || "").toUpperCase();
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cKey = new Request(`https://cirkular-now-cache.internal/ra-area/v1/${slugifyCity(cityQuery)}-${countryCode || "any"}`);
  if (cache) {
    try {
      const hit = await cache.match(cKey);
      if (hit) {
        const d = await hit.json();
        return d.areaId || null;
      }
    } catch {}
  }
  try {
    const res = await fetch("https://ra.co/graphql", {
      method: "POST",
      signal: AbortSignal.timeout(3000),
      headers: { "User-Agent": BROWSER_UA, "Content-Type": "application/json", Referer: "https://ra.co/events" },
      body: JSON.stringify({
        query: `query($q: String!) { areas(searchTerm: $q) { id name country { urlCode } } }`,
        variables: { q: cityQuery },
      }),
    });
    if (!res.ok) return null;
    const list = (await res.json())?.data?.areas || [];
    const exact = list.find((a) => (!countryCode || String(a.country?.urlCode || "").toUpperCase() === countryCode))
      || list[0];
    const areaId = exact?.id ? Number(exact.id) : null;
    if (cache) {
      try {
        await cache.put(cKey, new Response(JSON.stringify({ areaId }), { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=86400" } }));
      } catch {}
    }
    return areaId;
  } catch {
    return null;
  }
}

async function fetchLiveFeedsForZone(zone, refCenter, env) {
  const nowMs = Date.now();
  const [lat, lng] = refCenter;
  const tz = zone.tz || "America/New_York";
  const lumaSlug = zone.luma || findLumaSlug(lat, lng);
  const ebSlug = zone.eb || null;

  const tasks = [
    // Deep cultured Luma Discover API verticals (work globally for ANY lat/lng!)
    fetchLumaDiscoverCategory(lat, lng, "arts", nowMs, tz),
    fetchLumaDiscoverCategory(lat, lng, "food", nowMs, tz),
    fetchLumaDiscoverCategory(lat, lng, "wellness", nowMs, tz),
    fetchLumaDiscoverCategory(lat, lng, "climate", nowMs, tz),
    // Dynamic Resident Advisor (200+ global cities across every continent!)
    resolveRaAreaDynamic(zone, lat, lng).then((areaId) => (areaId ? fetchResidentAdvisor(areaId, nowMs, tz) : [])),
  ];
  if (lumaSlug) tasks.push(fetchLumaCity(lumaSlug, nowMs, tz));
  if (ebSlug) {
    tasks.push(
      // True third-place FREE community & arts culture first!
      fetchEventbriteCategory(ebSlug, "free--arts--events--this-week", nowMs, tz, true),
      fetchEventbriteCategory(ebSlug, "free--community--events--this-week", nowMs, tz, true),
      fetchEventbriteCategory(ebSlug, "events--today", nowMs, tz, false),
      fetchEventbriteCategory(ebSlug, "events--tomorrow", nowMs, tz, false),
      fetchEventbriteCategory(ebSlug, "arts--events--this-week", nowMs, tz, false),
      fetchEventbriteCategory(ebSlug, "music--events--this-week", nowMs, tz, false)
    );
  }

  // Local high-taste venue supplements with verified real poster artwork (capped per venue!)
  if (haversineMeters(lat, lng, 40.70, -73.97) < 38000) {
    tasks.push(fetchFilmForumFeatured(nowMs, tz), fetchPioneerWorksSoonest(nowMs, tz));
  } else if (haversineMeters(lat, lng, 42.447, -76.484) < 38000) {
    tasks.push(fetchIthacaLive(nowMs, tz));
  } else if (haversineMeters(lat, lng, 51.515, -0.09) < 38000) {
    tasks.push(fetchCafeOtoFeatured(nowMs, tz));
  } else if (haversineMeters(lat, lng, 52.52, 13.40) < 38000) {
    tasks.push(fetchSilentGreenFeatured(nowMs, tz));
  }

  if (env?.TICKETMASTER_API_KEY) {
    tasks.push(fetchTicketmasterGlobal(lat, lng, env, nowMs, tz));
  }

  if (!tasks.length) return [];
  const results = await Promise.all(tasks);
  const scheduleChecks = new Map();
  return Promise.all(results.flat().map(async (event) => {
    if (event.sourceName !== "LUMA" || !Number.isFinite(event.endMs)) return event;
    const sameDayEnd = lumaEndOnStartDay(event);
    if (!Number.isFinite(sameDayEnd)) return event;
    // Keep a feed refresh within the worker's upstream request budget.
    if (!scheduleChecks.has(event.id) && scheduleChecks.size < 8) {
      const reference = event.id.startsWith("luma-evt-") ? event.id.slice(5) : event.sourceUrl;
      scheduleChecks.set(event.id, handleEventDescription(reference, true).then(async (response) =>
        response.ok ? (await response.json()).description : null
      ).catch(() => null));
    }
    const description = await scheduleChecks.get(event.id);
    if (description && !lumaDescriptionConfirmsSameDay(description, event, sameDayEnd)) return event;
    // If the organizer's schedule cannot be checked, do not extend an ambiguous window into a later day.
    return { ...event, endMs: sameDayEnd, window: `${event.shortWindow} — ${formatClock(sameDayEnd, event.timezone)}` };
  }));
}

function lumaEndOnStartDay({ startMs, endMs, timezone }) {
  const startDay = localDayKey(startMs, timezone);
  if (startDay === localDayKey(endMs, timezone)) return NaN;
  const endClock = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(endMs);
  const sameDayEnd = postLocalInstant(startDay, endClock, timezone);
  return sameDayEnd > startMs ? sameDayEnd : NaN;
}

function lumaDescriptionConfirmsSameDay(description, { startMs, timezone }, endMs) {
  const dates = ["long", "short"].map((month) =>
    new Intl.DateTimeFormat("en-US", { timeZone: timezone, month, day: "numeric" }).format(startMs).toLowerCase()
  );
  const start = formatClock(startMs, timezone).replace(":00 ", " ");
  const end = formatClock(endMs, timezone).replace(":00 ", " ");
  const normalizeClock = (clock) => clock.toUpperCase().replace(":00", "").replace(/\s*([AP]M)$/, " $1");
  return description.split("\n").some((line) => {
    const match = decodeHtml(line.replace(/[\u200b-\u200d*]/g, "")).match(
      /^([a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?\s*(?:[|·,:–—])\s*(\d{1,2}(?::\d{2})?\s*[ap]m)\s*(?:[-–—]|\bto\b)\s*(\d{1,2}(?::\d{2})?\s*[ap]m)$/i
    );
    if (!match) return false;
    return dates.includes(match[1].toLowerCase() + " " + Number(match[2]))
      && normalizeClock(match[3]) === start && normalizeClock(match[4]) === end;
  });
}

function lumaEventAt(event, now) {
  const { startMs, endMs, timezone } = event;
  if (now >= (endMs ?? startMs)) return null;
  const timing = classifyRealTime(startMs, endMs, now, timezone);
  return {
    ...event,
    ...timing,
    intensity: timing.urgency === 0 ? 1.0 : timing.urgency <= 2 ? 0.78 : 0.52,
  };
}

async function getCachedLiveFeeds(zone, refCenter, env) {
  const cellLat = Math.round(refCenter[0] * 50) / 50;
  const cellLng = Math.round(refCenter[1] * 50) / 50;
  const hasTm = Boolean(env?.TICKETMASTER_API_KEY);
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cacheKey = new Request(`https://cirkular-now-cache.internal/feeds/v14/${zone.id}/${cellLat},${cellLng}/${hasTm ? "tm" : "open"}`);
  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) return await hit.json();
    } catch {}
  }
  const fresh = await fetchLiveFeedsForZone(zone, refCenter, env);
  if (cache && fresh.length > 0) {
    try {
      await cache.put(
        cacheKey,
        new Response(JSON.stringify(fresh), {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "public, max-age=600", // 10-min live freshness
          },
        })
      );
    } catch {}
  }
  return fresh;
}

// ---------------------------------------------------------------------------
// SAME-ORIGIN POSTER IMAGE PROXY
// ---------------------------------------------------------------------------
async function handleImageProxy(imgParam) {
  const safe = sanitizeHttpUrl(imgParam);
  if (!safe || !ALLOWED_IMG_HOSTS.some((rx) => rx.test(safe))) {
    return new Response("Forbidden image host", { status: 403, headers: CORS_HEADERS });
  }
  try {
    const upstream = await fetch(safe, {
      signal: AbortSignal.timeout(4500),
      headers: { "User-Agent": BROWSER_UA, Accept: "image/avif,image/webp,image/jpeg,image/png,*/*" },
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

const POST_ID_PATTERN = /^post-\d{13}-[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const POST_SECRET_PATTERN = /^[a-f\d]{64}$/i;
const COMMUNITY_CACHE_SECONDS = 120;
const COMMUNITY_CACHE_AFTER_WRITE_SECONDS = 5;
const COMMUNITY_KV_SYNC_WINDOW_MS = 75_000;

function postedEventPrefix(zoneID) {
  return `event:${zoneID}:`;
}

async function hashPostSecret(secret) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function communityEventAt(event, now, timezone) {
  if (!Number.isFinite(event.endMs)) {
    return { ...event, lat: null, lng: null, distanceFeet: null, startMs: null, urgency: 3, statusLabel: "TIME UNCONFIRMED" };
  }
  const timing = classifyRealTime(event.startMs, event.endMs, now, timezone);
  return { ...event, ...timing, dayKey: timing.dayKey || localDayKey(event.startMs, timezone) };
}

function postedEventsCachePath(request, zoneId) {
  const { hostname } = new URL(request.url);
  return `https://cirkular-now-cache.internal/community/v1/${hostname}/${encodeURIComponent(zoneId)}`;
}

async function loadPostedEvents(store, request, zoneId) {
  const cache = typeof caches !== "undefined" ? caches.default : null;
  let cacheKey;
  let maxAge = COMMUNITY_CACHE_SECONDS;
  if (cache) {
    try {
      const path = postedEventsCachePath(request, zoneId);
      const revision = await cache.match(new Request(`${path}/revision`));
      const version = revision ? await revision.text() : "initial";
      // A fresh snapshot can still see the old KV contents during replication.
      if (Date.now() - Number.parseInt(version, 10) < COMMUNITY_KV_SYNC_WINDOW_MS) {
        maxAge = COMMUNITY_CACHE_AFTER_WRITE_SECONDS;
      }
      cacheKey = new Request(`${path}/events/${version}`);
      const hit = await cache.match(cacheKey);
      if (hit) return { events: await hit.json(), cacheStatus: "hit" };
    } catch {}
  }

  const [legacy, latest] = await Promise.all([
    store.get(`city:${zoneId}`, "json"),
    store.list({ prefix: postedEventPrefix(zoneId), limit: 100 }),
  ]);
  const names = latest.keys.map(({ name }) => name);
  const records = names.length ? await store.get(names, "json") : new Map();
  // Keep the private deletion hashes in KV. Only public event records belong in the snapshot.
  const events = [...Array.from(records.values(), (record) => record?.event), ...(Array.isArray(legacy) ? legacy : [])]
    .filter(Boolean);
  if (cacheKey) {
    try {
      await cache.put(cacheKey, Response.json(events, {
        headers: { "Cache-Control": `public, max-age=${maxAge}` },
      }));
    } catch {}
  }
  return { events, cacheStatus: cache ? "miss" : "skip" };
}

async function invalidatePostedEvents(request, zoneId) {
  if (typeof caches === "undefined") return;
  // Advance the snapshot key so a read racing this mutation cannot refill the current snapshot.
  const key = new Request(`${postedEventsCachePath(request, zoneId)}/revision`);
  try {
    await caches.default.put(key, new Response(`${Date.now()}-${crypto.randomUUID()}`, {
      headers: { "Cache-Control": `public, max-age=${2 * COMMUNITY_CACHE_SECONDS}` },
    }));
  } catch {}
}

async function readPostedEvents(env, request, zone) {
  if (!env?.NOW_EVENTS) return { events: [], cacheStatus: "skip" };
  try {
    const { events, cacheStatus } = await loadPostedEvents(env.NOW_EVENTS, request, zone.id);
    const now = Date.now();
    return {
      events: events.filter((event) => !event.expiresAt || event.expiresAt > now)
        .map((event) => communityEventAt(event, now, zone.tz)),
      cacheStatus,
    };
  } catch {
    return { events: [], cacheStatus: "error" };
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

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

// ---------------------------------------------------------------------------
// ZERO-TRACKING GLOBAL CITY SEARCH, LINK AUTO-FILL & CIRKULAR CULTURAL CONTEXT
// ---------------------------------------------------------------------------
async function handleCitySearch(rawQ) {
  const q = String(rawQ || "").trim().slice(0, 64);
  if (q.length < 2) return json({ cities: [] });
  try {
    const res = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=8&language=en&format=json`,
      { signal: AbortSignal.timeout(4000), headers: { "User-Agent": CIRKULAR_UA } }
    );
    if (!res.ok) return json({ cities: [] });
    const data = await res.json();
    const seen = new Set();
    const cities = [];
    for (const r of data.results || []) {
      if (!Number.isFinite(r.latitude) || !Number.isFinite(r.longitude)) continue;
      const cc = String(r.country_code || "").toUpperCase();
      const admin = String(r.admin1 || "").trim();
      const key = `${r.name}|${admin}|${cc}`.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      cities.push({
        name: r.name,
        admin1: admin,
        country: r.country || cc,
        countryCode: cc,
        lat: Number(r.latitude.toFixed(4)),
        lng: Number(r.longitude.toFixed(4)),
        tz: r.timezone || "UTC",
        label: admin && cc === "US"
          ? `${r.name.toUpperCase()} · ${admin.toUpperCase()}`
          : `${r.name.toUpperCase()} · ${cc || String(r.country || "").toUpperCase()}`,
      });
      if (cities.length >= 6) break;
    }
    return json({ cities });
  } catch {
    return json({ cities: [] });
  }
}

function isSafePublicUrl(raw) {
  const safe = sanitizeHttpUrl(raw);
  if (!safe) return null;
  try {
    const u = new URL(safe);
    const h = u.hostname.toLowerCase();
    if (
      h === "localhost" ||
      h.endsWith(".local") ||
      h.endsWith(".internal") ||
      /^(\d{1,3}\.){3}\d{1,3}$/.test(h) ||
      h.includes(":")
    ) return null;
    return safe;
  } catch {
    return null;
  }
}

const EVENT_PAGE_PATHS = {
  "ra.co": /^\/events\/\d{1,12}\/?$/,
  "luma.com": /^\/[\w-]+\/?$/,
  "lu.ma": /^\/[\w-]+\/?$/,
  "www.eventbrite.com": /^\/e\/[\w-]+\/?$/,
  "filmforum.org": /^\/film\/[\w-]+\/?$/,
  "pioneerworks.org": /^\/programs\/[\w-]+\/?$/,
  "www.cafeoto.co.uk": /^\/events\/[\w-]+\/?$/,
  "www.silent-green.net": /^\/(?:en\/)?programme\/detail\/[\w/-]+$/,
  "events.cornell.edu": /^\/event\/[\w-]+\/?$/,
  "www.ticketmaster.com": /^\/(?:[\w-]+\/)?event\/[a-z\d]+\/?$/i,
};

function eventPageUrl(rawUrl) {
  const safe = sanitizeHttpUrl(rawUrl);
  if (!safe) return null;
  const url = new URL(safe);
  if (url.protocol !== "https:" || url.username || url.password || url.port ||
      !Object.hasOwn(EVENT_PAGE_PATHS, url.hostname) || !EVENT_PAGE_PATHS[url.hostname].test(url.pathname)) return null;
  url.hash = "";
  if (url.hostname !== "www.silent-green.net") url.search = "";
  return url;
}

function eventPageData(html) {
  const events = [];
  for (const match of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(match[1]);
      const list = Array.isArray(data) ? data : (Array.isArray(data?.["@graph"]) ? data["@graph"] : [data]);
      events.push(...list.filter((item) => /event/i.test(String(item?.["@type"] || ""))));
    } catch {}
  }
  const meta = (prop) => {
    const match = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]+content=(?:"([^"]*)"|'([^']*)')`, "i"))
      || html.match(new RegExp(`<meta[^>]+content=(?:"([^"]*)"|'([^']*)')[^>]+(?:property|name)=["']${prop}["']`, "i"));
    return match?.[1] || match?.[2] || "";
  };
  return { events, meta };
}

function descriptionFromPage(html, hostname, data) {
  const { events, meta } = data;
  const title = String(events[0]?.name || decodeHtml(meta("og:title")));
  let body = "";
  if (hostname === "www.eventbrite.com") {
    try {
      const next = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)?.[1];
      const modules = next && JSON.parse(next)?.props?.pageProps?.context?.structuredContent?.modules;
      if (Array.isArray(modules)) body = modules.map((module) => module.text || "").join("\n\n");
    } catch {}
  } else if (hostname === "filmforum.org") {
    body = html.match(/<div class="copy">\s*((?:<p\b[^>]*>[\s\S]*?<\/p>\s*)+)/i)?.[1] || "";
  }
  // Some publishers emit both a truncated social teaser and the full event text as structured data.
  const descriptions = events.map((event) => event.description).filter((text) => typeof text === "string");
  const structured = descriptions.find((text) => !/(?:\.{3}|…)$/.test(text.trim())) || descriptions[0];
  return eventDescription(body, title) || eventDescription(structured, title) || eventDescription(meta("description") || meta("og:description"), title);
}

function lumaDescriptionText(node) {
  if (!node) return "";
  if (typeof node.text === "string") return node.text;
  if (node.type === "hardBreak") return "\n";
  if (!Array.isArray(node.content)) return "";
  return node.content.map(lumaDescriptionText).join(node.type === "doc" ? "\n\n" : "");
}

async function handleEventDescription(reference, fullLumaDescription = false) {
  const lumaId = /^evt-[\da-z]{4,40}$/i.test(reference) ? reference : null;
  const url = lumaId ? null : eventPageUrl(reference);
  if (!lumaId && !url) return json({ description: "" }, 400);
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cachePath = fullLumaDescription ? "luma-schedule" : "description";
  const key = new Request(`https://cirkular-now-cache.internal/${cachePath}/v1/${encodeURIComponent(lumaId || url.href)}`);
  try {
    const cached = await cache?.match(key);
    if (cached) return cached;
  } catch {}

  try {
    const isLuma = Boolean(lumaId || url.hostname === "luma.com" || url.hostname === "lu.ma");
    const isRa = url?.hostname === "ra.co";
    const upstream = lumaId ? `https://api.lu.ma/event/get?event_api_id=${lumaId}`
      : isLuma ? `https://api.lu.ma/url?url=${encodeURIComponent(url.pathname.split("/")[1])}`
      : isRa ? "https://ra.co/graphql" : url.href;
    const res = await fetch(upstream, {
      signal: AbortSignal.timeout(4500),
      redirect: "manual",
      headers: { "User-Agent": BROWSER_UA, Accept: isLuma || isRa ? "application/json" : "text/html,application/xhtml+xml" },
      ...(isRa && {
        method: "POST",
        headers: { "User-Agent": BROWSER_UA, "Content-Type": "application/json", Referer: "https://ra.co/events" },
        body: JSON.stringify({
          query: "query GetEvent($id: ID!) { event(id: $id) { title content } }",
          variables: { id: url.pathname.split("/")[2] },
        }),
      }),
    });
    if (!res.ok) return json({ description: "" }, 502);
    let description;
    if (isLuma) {
      const payload = await res.json();
      const data = lumaId ? payload : payload?.data;
      const text = lumaDescriptionText(data?.description_mirror);
      description = fullLumaDescription ? text : eventDescription(text, String(data?.event?.name || ""));
    } else if (isRa) {
      const event = (await res.json())?.data?.event;
      description = eventDescription(event?.content, String(event?.title || ""));
    } else {
      const html = (await res.text()).slice(0, 420000);
      description = descriptionFromPage(html, url.hostname, eventPageData(html));
    }
    const response = new Response(JSON.stringify({ description }), {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": description ? "public, max-age=3600" : "public, max-age=300",
        ...CORS_HEADERS,
      },
    });
    try { await cache?.put(key, response.clone()); } catch {}
    return response;
  } catch {
    return json({ description: "" }, 502);
  }
}

async function handleLinkExtract(rawUrl) {
  const safe = isSafePublicUrl(rawUrl);
  if (!safe) return json({ error: "Enter a valid public https:// event link" }, 400);
  try {
    const res = await fetch(safe, {
      signal: AbortSignal.timeout(4500),
      headers: { "User-Agent": BROWSER_UA, Accept: "text/html,application/xhtml+xml" },
      redirect: "follow",
    });
    if (!res.ok) return json({ error: "Could not load page" }, 502);
    const html = (await res.text()).slice(0, 260000);

    const pageData = eventPageData(html);
    const { events: [ldEv], meta } = pageData;

    const title = decodeHtml(ldEv?.name || meta("og:title") || html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || "")
      .replace(/\s*[|\-·]\s*(Luma|Eventbrite|Partiful|Resident Advisor|RA).*$/i, "")
      .trim()
      .slice(0, 90);
    const desc = descriptionFromPage(html, new URL(res.url || safe).hostname, pageData);
    const loc = ldEv?.location;
    const place = decodeHtml(
      typeof loc === "string"
        ? loc
        : [loc?.name, loc?.address?.streetAddress, loc?.address?.addressLocality].filter(Boolean).join(", ")
    ).slice(0, 90);
    const startRaw = ldEv?.startDate ? Date.parse(ldEv.startDate) : NaN;
    const endRaw = ldEv?.endDate ? Date.parse(ldEv.endDate) : NaN;
    const win = Number.isFinite(startRaw) ? formatDateAndTime(startRaw, "America/New_York") : "";
    const rawImg = sanitizeHttpUrl(
      (typeof ldEv?.image === "string" ? ldEv.image : ldEv?.image?.[0]) || decodeHtml(meta("og:image"))
    );
    const imageUrl = rawImg && ALLOWED_IMG_HOSTS.some((rx) => rx.test(rawImg)) ? rawImg : null;
    const pillar = inferPillar(`${title} ${desc}`);
    const isFree = ldEv?.isAccessibleForFree === true || /\bfree\b/i.test(`${title} ${desc}`);

    return json({
      ok: true,
      title,
      place,
      window: win,
      startAt: Number.isFinite(startRaw) ? startRaw : null,
      endAt: Number.isFinite(endRaw) ? endRaw : null,
      description: desc,
      entryNote: isFree ? "FREE" : "",
      pillar,
      imageUrl,
    });
  } catch {
    return json({ error: "Timed out reading event link" }, 504);
  }
}

function buildContextQuery(title, host, themes) {
  const clean = String(title || "")
    .replace(/\b(202\d|19\d\d|nyc|new york|brooklyn|london|berlin|holiday edition|annual|anniversary|special|presents|hosted by|night of|in memory|at|the|with|and|for|of|a|an|in|on|to)\b/gi, " ")
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = clean.split(" ").filter((w) => w.length > 2).slice(0, 4).join(" ");
  if (words.length >= 5) return words;
  const hostClean = String(host || "").replace(/\b(luma|community|host|eventbrite|resident advisor)\b/gi, "").trim();
  if (hostClean.length >= 4) return hostClean;
  return String(themes || "").split(",")[0]?.trim() || "";
}

async function handleCulturalContext(title, host, pillar, themesParam) {
  const query = buildContextQuery(title, host, themesParam);
  if (!query || query.length < 3) return json({ context: null });

  const cache = typeof caches !== "undefined" ? caches.default : null;
  const cKey = new Request(`https://cirkular-now-cache.internal/context/v1/${encodeURIComponent(query.toLowerCase())}`);
  if (cache) {
    try {
      const hit = await cache.match(cKey);
      if (hit) return hit;
    } catch {}
  }

  let wiki = null;
  let archiveItem = null;

  await Promise.all([
    // 1. Wikipedia cultural primer
    (async () => {
      try {
        const sr = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json`,
          { signal: AbortSignal.timeout(3500), headers: { "User-Agent": CIRKULAR_UA } }
        );
        if (!sr.ok) return;
        const hits = (await sr.json())?.query?.search || [];
        const qTokens = query.toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
        const pick = hits.find((h) => {
          if (/disambiguation|list of /i.test(h.title)) return false;
          const tLow = h.title.toLowerCase();
          return qTokens.some((tok) => tLow.includes(tok));
        });
        if (!pick?.title) return;
        const sumRes = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(pick.title.replace(/ /g, "_"))}`,
          { signal: AbortSignal.timeout(3500), headers: { "User-Agent": CIRKULAR_UA } }
        );
        if (!sumRes.ok) return;
        const s = await sumRes.json();
        if (s?.type === "standard" && s?.extract && s.extract.length > 45) {
          // Keep crisp complete sentences (never chopped mid-word!)
          const sentences = (s.extract.match(/[^.!?]+[.!?]+/g) || [s.extract]).map((x) => x.trim());
          let excerpt = sentences[0] || "";
          if (excerpt.length < 95 && sentences[1] && (excerpt.length + sentences[1].length) <= 210) {
            excerpt = `${excerpt} ${sentences[1]}`;
          }
          wiki = {
            subject: s.title,
            summary: excerpt,
            url: s.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(s.title.replace(/ /g, "_"))}`,
          };
        }
      } catch {}
    })(),
    // 2. Internet Archive cultural artifact (films, recordings, texts)
    (async () => {
      try {
        const iaRes = await fetch(
          `https://archive.org/advancedsearch.php?q=${encodeURIComponent(`title:(${query}) AND mediatype:(movies OR audio OR texts)`)}&fl[]=identifier,title,mediatype,year&sort[]=downloads+desc&rows=2&output=json`,
          { signal: AbortSignal.timeout(3500), headers: { "User-Agent": CIRKULAR_UA } }
        );
        if (!iaRes.ok) return;
        const doc = (await iaRes.json())?.response?.docs?.[0];
        if (doc?.identifier && doc?.title) {
          archiveItem = {
            title: truncate(doc.title, 64),
            year: doc.year ? String(doc.year).slice(0, 4) : "",
            mediaType: String(doc.mediatype || "").toUpperCase(),
            url: `https://archive.org/details/${encodeURIComponent(doc.identifier)}`,
          };
        }
      } catch {}
    })(),
  ]);

  const payload = {
    context: wiki || archiveItem ? { query, wiki, archiveItem, pillar } : null,
  };
  const resp = new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
      ...CORS_HEADERS,
    },
  });
  if (cache && payload.context) {
    try { await cache.put(cKey, resp.clone()); } catch {}
  }
  return resp;
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const imgParam = url.searchParams.get("img");
  if (imgParam) return handleImageProxy(imgParam);
  const citiesQ = url.searchParams.get("cities");
  if (citiesQ !== null) return handleCitySearch(citiesQ);
  const extractUrl = url.searchParams.get("extract");
  if (extractUrl) return handleLinkExtract(extractUrl);
  const descriptionRef = url.searchParams.get("describe");
  if (descriptionRef) return handleEventDescription(descriptionRef);
  const ctxTitle = url.searchParams.get("context");
  if (ctxTitle) {
    return handleCulturalContext(
      ctxTitle,
      url.searchParams.get("host") || "",
      url.searchParams.get("pillar") || "",
      url.searchParams.get("themes") || ""
    );
  }

  const area = url.searchParams.has("bounds") ? readMapArea(url) : null;
  if (url.searchParams.has("bounds") && !area) return json({ error: "Invalid map area." }, 400);
  if (area) url.searchParams.delete("zone");
  let { zone, cfCenter, autoDetected } = resolveZone(url, area ? null : request.cf);
  // Area searches use the map's public coordinates. The visitor's network location is irrelevant here.
  if (area && (!cfCenter || (!url.searchParams.get("city") && !PRESET_ZONES[zone.id]))) {
    zone = { id: "map-area", label: "MAP AREA", shortLabel: "Map area", center: area.center, units: "metric", tz: "UTC" };
  }
  const horizon = (url.searchParams.get("horizon") || "all").toLowerCase();
  const refCenter = area?.center || cfCenter || zone.center;

  const [community, live] = await Promise.all([
    readPostedEvents(env, request, zone),
    getCachedLiveFeeds(zone, refCenter, env),
  ]);

  // Deduplicate by title AND cap per exact venue coordinate (max 1 per ~80m spot per horizon!)
  // so no single building can ever repeat across the map or bottom strip.
  const seenTitles = new Set();
  const enrichedAll = [];
  const now = Date.now();
  for (const cached of [...community.events, ...live]) {
    const ev = cached.sourceName === "LUMA" ? lumaEventAt(cached, now) : cached;
    if (!ev) continue;
    if (area && !eventInMapArea(ev, area)) continue;
    const key = String(ev.title || "").toLowerCase().trim();
    if (!key || (!ev.userPosted && seenTitles.has(key))) continue;
    const description = ev.userPosted && /^Public cultural gathering shared on CIRKULAR\.now\.(?: Walk in and participate\.)?$/.test(ev.description)
      ? ""
      : ev.description;
    const hasAuthoredDescription = Boolean(description && (ev.userPosted || ev.sourceName === "RESIDENT ADVISOR"));
    const sourceRef = ev.sourceName === "LUMA" && ev.id?.startsWith("luma-evt-")
      ? ev.id.slice("luma-".length)
      : eventPageUrl(ev.sourceUrl)?.href;
    const enriched = enrichSpatial({
      ...ev,
      zone: zone.id,
      description,
      descriptionRef: hasAuthoredDescription ? null : (sourceRef || null),
      themes: Array.isArray(ev.themes) && ev.themes.length
        ? ev.themes
        : extractThemes(`${ev.title || ""} ${ev.description || ""} ${ev.host || ""} ${ev.place || ""}`, ev.pillar),
    }, refCenter);
    // Discard mis-geocoded remote events (> 35 miles from city center)
    if (!area && !ev.userPosted && enriched.distanceFeet > 185000) continue;
    seenTitles.add(key);
    enrichedAll.push(enriched);
  }

  enrichedAll.sort((a, b) => {
    // 1. LIVE NOW right this moment always first (closest -> farther)
    const liveA = a.urgency === 0 ? 0 : 1;
    const liveB = b.urgency === 0 ? 0 : 1;
    if (liveA !== liveB) return liveA - liveB;
    if (liveA === 0) return (a.distanceFeet || 999999) - (b.distanceFeet || 999999);
    // 2. Earlier calendar day first (TODAY -> TUE -> WED -> THU -> FRI -> SAT -> SUN)
    const dayA = a.dayKey || (Number.isFinite(a.startMs) ? localDayKey(a.startMs, zone.tz || "America/New_York") : "9999-99-99");
    const dayB = b.dayKey || (Number.isFinite(b.startMs) ? localDayKey(b.startMs, zone.tz || "America/New_York") : "9999-99-99");
    if (dayA !== dayB) return dayA.localeCompare(dayB);
    // 3. Default TIME order: exact chronological start time ascending, then closest distance at same time
    const minA = Number.isFinite(a.startMs) ? Math.floor(a.startMs / 60000) : 9e12;
    const minB = Number.isFinite(b.startMs) ? Math.floor(b.startMs / 60000) : 9e12;
    if (minA !== minB) return minA - minB;
    return (a.distanceFeet || 999999) - (b.distanceFeet || 999999);
  });

  // Keep distinct geographic venues per horizon so cards never repeat one address
  const venueSeenByHorizon = new Map();
  const diverse = [];
  for (const ev of enrichedAll) {
    if (ev.userPosted) { diverse.push(ev); continue; }
    const hKey = ev.horizon || "now";
    const geoCell = `${hKey}:${Math.round(ev.lat * 1000)},${Math.round(ev.lng * 1000)}`;
    if (venueSeenByHorizon.has(geoCell)) continue;
    venueSeenByHorizon.set(geoCell, true);
    diverse.push(ev);
  }

  const filtered = diverse.filter((ev) => horizon === "all" || ev.horizon === horizon);

  const response = json({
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
  response.headers.set("Server-Timing", `community-cache;desc="${community.cacheStatus}"`);
  return response;
}

async function findPostPlaces(rawQuery, zone) {
  const query = typeof rawQuery === "string" ? rawQuery.trim().slice(0, 150) : "";
  if (query.length < 4) return [];
  const [latitude, longitude] = zone.center;
  const fromNYC = haversineMeters(latitude, longitude, 40.71, -74.0) < 50000;
  const lookup = async (url, nyc) => {
    const res = await fetch(url, { signal: AbortSignal.timeout(3800), headers: { Accept: "application/json", "User-Agent": CIRKULAR_UA } });
    if (!res.ok) throw new Error("Address provider unavailable");
    const { features = [] } = await res.json();
    const places = [];
    const seen = new Set();
    for (const feature of features) {
      const p = feature.properties || {};
      const [lng, lat] = feature.geometry?.coordinates || [];
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || haversineMeters(latitude, longitude, lat, lng) > 50000) continue;
      if (!p.housenumber && (nyc ? p.layer !== "venue" || p.accuracy !== "point"
        : !["amenity", "leisure", "tourism", "shop", "building", "office", "railway"].includes(p.osm_key))) continue;
      const street = [p.housenumber, p.street].filter(Boolean).join(" ");
      const localName = nyc ? (p.name || street).toLowerCase().replace(/(^|[\s-])([a-z])/g, (_, prefix, ch) => prefix + ch.toUpperCase())
        .replace(/^(\d+)([a-z])\b/, (_, number, suffix) => number + suffix.toUpperCase()) : (p.name || street);
      const city = nyc ? (p.borough || p.locality) : (p.district || p.city || p.locality || p.county);
      const address = [localName, nyc || street === localName ? "" : street, city, nyc ? p.region_a : p.state, p.postalcode || p.postcode, p.country]
        .filter(Boolean).join(", ");
      const id = nyc ? p.gid : `${p.osm_type}:${p.osm_id}`;
      if (!localName || !id || seen.has(address.toLowerCase())) continue;
      seen.add(address.toLowerCase());
      places.push({ id, name: localName, address, lat, lng });
      if (places.length === 5) break;
    }
    return places;
  };
  if (fromNYC) {
    const params = new URLSearchParams({ text: query, size: "7", "focus.point.lat": latitude, "focus.point.lon": longitude });
    const local = await lookup(`https://geosearch.planninglabs.nyc/v2/autocomplete?${params}`, true).catch(() => []);
    if (local.length) return local;
  }
  const params = new URLSearchParams({ q: query, limit: "8", lat: latitude, lon: longitude });
  return lookup(`https://photon.komoot.io/api/?${params}`, false);
}

function nextPostDate(date) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + 86400000).toISOString().slice(0, 10);
}

function postLocalInstant(date, time, timezone) {
  if (typeof date !== "string" || typeof time !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
  const wall = `${date}T${time}`;
  const nominal = Date.parse(`${wall}:00Z`);
  if (!Number.isFinite(nominal) || new Date(nominal).toISOString().slice(0, 16) !== wall) return NaN;
  const formatter = new Intl.DateTimeFormat("sv-SE", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const asLocal = (instant) => formatter.format(instant).replace(" ", "T");
  // Check both sides of the date so skipped DST times are rejected and repeated times use the earlier occurrence.
  const candidates = [-86400000, 0, 86400000].map((offset) => {
    const probe = nominal + offset;
    return nominal - (Date.parse(`${asLocal(probe)}:00Z`) - probe);
  }).filter((candidate) => Number.isFinite(candidate) && asLocal(candidate) === wall);
  return candidates.length ? Math.min(...candidates) : NaN;
}

export async function onRequestPost({ request, env }) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON payload" }, 400);
  }

  if (!body || typeof body !== "object") return json({ error: "Invalid post." }, 400);
  const { zone } = resolveZone(new URL(request.url), request.cf);
  if (body.action === "find-address") {
    try { return json({ places: await findPostPlaces(body.query, zone) }); }
    catch { return json({ error: "Address search is temporarily unavailable. Try again." }, 503); }
  }

  const store = env?.NOW_EVENTS;
  if (!store) return json({ error: "Public posting is temporarily unavailable." }, 503);
  const title = String(body.title || "").trim().slice(0, 90);
  if (!title || !POST_ID_PATTERN.test(body.id || "") || !POST_SECRET_PATTERN.test(body.postKey || "")) {
    return json({ error: "Enter an event title and reload the posting form if needed." }, 400);
  }
  const storageKey = postedEventPrefix(zone.id) + body.id;
  const keyHash = await hashPostSecret(body.postKey);
  const previous = await store.get(storageKey, "json").catch(() => null);
  if (previous?.event && previous.keyHash === keyHash) return json({ ok: true, event: previous.event });
  if (previous) return json({ error: "This posting attempt is no longer available. Reopen the form to start again." }, 409);

  let startMs;
  let endMs;
  try {
    startMs = postLocalInstant(body.date, body.startTime, zone.tz);
    const endDate = body.endTime < body.startTime ? nextPostDate(body.date) : body.date;
    endMs = body.endTime ? postLocalInstant(endDate, body.endTime, zone.tz) : startMs + 2 * 3600000;
  } catch {}
  const nowMs = Date.now();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs || endMs <= nowMs) {
    return json({ error: "Choose a valid date and time that ends in the future." }, 400);
  }
  let location;
  try {
    location = (await findPostPlaces(body.addressQuery, zone)).find((option) => option.id === body.addressId);
  } catch {
    return json({ error: "Could not confirm the address. Try again." }, 503);
  }
  if (!location) return json({ error: "Choose a verified address from the search results." }, 400);
  const { address: place, name: shortPlace, lat, lng } = location;
  const timing = classifyRealTime(startMs, endMs, nowMs, zone.tz);
  const start = formatDateAndTime(startMs, zone.tz);
  const end = localDayKey(startMs, zone.tz) === localDayKey(endMs, zone.tz)
    ? formatClock(endMs, zone.tz) : formatDateAndTime(endMs, zone.tz);
  const ticketUrl = sanitizeHttpUrl(body.ticketUrl);
  const entryNote = String(body.entryNote || "").trim().slice(0, 42);
  const isFree = !entryNote || /^free/i.test(entryNote) || /^\$?0\b/.test(entryNote);
  const baseEvent = {
    id: body.id,
    zone: zone.id,
    ...timing,
    dayKey: localDayKey(startMs, zone.tz),
    startMs,
    endMs,
    title,
    shortTitle: truncate(title, 26),
    host: String(body.host || "Community Host").trim().slice(0, 60),
    pillar: String(body.pillar || "COMMUNITY").trim().toUpperCase().slice(0, 24),
    place,
    shortPlace: truncate(shortPlace, 34),
    window: `${start} — ${end}`,
    shortWindow: start,
    addressVerified: true,
    lat,
    lng,
    intensity: timing.urgency === 0 ? 0.94 : timing.horizon === "now" ? 0.78 : 0.56,
    isFree,
    priceLabel: entryNote || (ticketUrl ? "TICKETS · EXTERNAL LINK" : "FREE · OPEN DOOR"),
    shortEntry: entryNote ? truncate(entryNote, 12) : ticketUrl ? "TICKETS" : "FREE",
    ticketUrl,
    sourceUrl: ticketUrl,
    description: String(body.description || "").trim().slice(0, 700),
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
    expiresAt: endMs,
    userPosted: true,
  };

  try {
    await store.put(storageKey, JSON.stringify({ event: baseEvent, keyHash }), {
      expiration: Math.ceil(Math.max(endMs, nowMs + 120000) / 1000),
    });
  } catch {
    return json({ error: "Could not publish the event. Your draft is still here; try again." }, 503);
  }
  await invalidatePostedEvents(request, zone.id);
  return json({ ok: true, event: baseEvent }, 201);
}

export async function onRequestDelete({ request, env }) {
  const { id, zone, postKey } = await request.json().catch(() => ({})) || {};
  if (!POST_ID_PATTERN.test(id || "") || !POST_SECRET_PATTERN.test(postKey || "") ||
      typeof zone !== "string" || !zone || zone !== slugifyCity(zone)) {
    return json({ error: "This browser does not have the deletion key for that post." }, 403);
  }
  if (!env?.NOW_EVENTS) return json({ error: "Public posting is temporarily unavailable." }, 503);
  try {
    const key = postedEventPrefix(zone) + id;
    const record = await env.NOW_EVENTS.get(key, "json");
    if (!record) return json({ ok: true });
    const candidate = await hashPostSecret(postKey);
    const expected = record.keyHash || "";
    let different = expected.length ^ candidate.length;
    for (let i = 0; i < candidate.length; i++) different |= (expected.charCodeAt(i) || 0) ^ candidate.charCodeAt(i);
    if (different) return json({ error: "This browser does not have the deletion key for that post." }, 403);
    await env.NOW_EVENTS.delete(key);
    await invalidatePostedEvents(request, zone);
    return json({ ok: true });
  } catch {
    return json({ error: "Could not delete the post. Try again." }, 503);
  }
}
