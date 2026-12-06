const CHANNELS = {
  // === AFRICA ===
  oroko: {
    id: "oroko",
    name: "OROKO RADIO",
    city: "ACCRA, GHANA",
    country: "GH",
    region: "africa",
    url: "https://oroko.live/",
    streams: [
      "https://oroko-radio.radiocult.fm/stream",
      "https://listen.senemultimedia.net:8112/stream",
    ],
  },
  thiossane: {
    id: "thiossane",
    name: "RADIO THIOSSANE",
    city: "DAKAR, SENEGAL",
    country: "SN",
    region: "africa",
    url: "https://radiothiossane.net/",
    streams: [
      "https://listen.senemultimedia.net:8112/stream",
      "https://stream-154.zeno.fm/t8gcyq6ts0quv",
    ],
  },
  amapiano: {
    id: "amapiano",
    name: "AMAPIANO FM",
    city: "JOHANNESBURG, SOUTH AFRICA",
    country: "ZA",
    region: "africa",
    url: "https://radiosa.org/amapiano/",
    streams: [
      "https://stream.zeno.fm/xs6zeac1ts8uv",
      "https://streaming.coollective.nl:8443/UbuntuFM",
    ],
  },
  ubuntu: {
    id: "ubuntu",
    name: "UBUNTUFM",
    city: "CAPE TOWN, SOUTH AFRICA",
    country: "ZA",
    region: "africa",
    url: "https://www.ubuntu.fm/radio",
    streams: [
      "https://streaming.coollective.nl:8443/UbuntuFM",
      "https://stream.zeno.fm/xs6zeac1ts8uv",
    ],
  },
  gangan: {
    id: "gangan",
    name: "GANGAN RADIO",
    city: "LAGOS, NIGERIA",
    country: "NG",
    region: "africa",
    url: "https://liveonlineradio.net/gangan-radio",
    streams: [
      "https://stream.zeno.fm/9reuhyz8up8uv",
      "https://go.webgateready.com/metrofm/radio.mp3",
    ],
  },
  nairobi: {
    id: "nairobi",
    name: "EASY FM 101.5",
    city: "NAIROBI, KENYA",
    country: "KE",
    region: "africa",
    url: "https://zeno.fm/",
    streams: [
      "https://stream.zeno.fm/wvw02zaqpxquv",
      "https://oroko-radio.radiocult.fm/stream",
    ],
  },
  mars: {
    id: "mars",
    name: "RADIO MARS",
    city: "CASABLANCA, MOROCCO",
    country: "MA",
    region: "africa",
    url: "https://www.radiomars.ma/",
    streams: [
      "https://radiomars.ice.infomaniak.ch/radiomars-128.mp3",
      "https://radio.mosaiquefm.net/mosatarab",
    ],
  },

  // === SWANA / MIDDLE EAST & NORTH AFRICA ===
  alhara: {
    id: "alhara",
    name: "RADIO ALHARA",
    city: "BETHLEHEM, PALESTINE",
    country: "PS",
    region: "swana",
    url: "https://radioalhara.net/",
    streams: [
      "https://stream.radioalhara.net/ra",
      "https://radio.mosaiquefm.net/mosatarab",
    ],
  },
  mosaique: {
    id: "mosaique",
    name: "MOSAIQUE TARAB",
    city: "TUNIS, TUNISIA",
    country: "TN",
    region: "swana",
    url: "https://www.mosaiquefm.net/",
    streams: [
      "https://radio.mosaiquefm.net/mosatarab",
      "https://stream.radioalhara.net/ra",
    ],
  },
  nogoum: {
    id: "nogoum",
    name: "NOGOUM FM",
    city: "CAIRO, EGYPT",
    country: "EG",
    region: "swana",
    url: "https://www.nogoumfm.net/",
    streams: [
      "https://audio.nrpstream.com/listen/nogoumfm/radio.mp3",
      "https://radio.mosaiquefm.net/mosatarab",
    ],
  },
  siran: {
    id: "siran",
    name: "RADYO ŞİRAN",
    city: "ISTANBUL, TURKEY",
    country: "TR",
    region: "swana",
    url: "https://live.radyositesihazir.com/8078/stream",
    streams: [
      "https://live.radyositesihazir.com/8078/stream",
      "https://radiostreaming.ert.gr/ert-kosmos",
    ],
  },

  // === EAST, SOUTHEAST & SOUTH ASIA ===
  citypop: {
    id: "citypop",
    name: "JAPAN CITY POP",
    city: "TOKYO, JAPAN",
    country: "JP",
    region: "asia",
    url: "https://boxradio.net/",
    streams: [
      "https://play.streamafrica.net/japancitypop",
      "https://jenny.torontocast.com:8062/stream",
    ],
  },
  moonmission: {
    id: "moonmission",
    name: "MOON MISSION",
    city: "TOKYO, JAPAN",
    country: "JP",
    region: "asia",
    url: "https://www.moonmission.jp/",
    streams: [
      "https://uk5.internet-radio.com/proxy/mmr?mp=/stream;",
      "https://play.streamafrica.net/japancitypop",
    ],
  },
  seoul: {
    id: "seoul",
    name: "BIG B SEOUL",
    city: "SEOUL, SOUTH KOREA",
    country: "KR",
    region: "asia",
    url: "https://www.bigbradio.net/",
    streams: [
      "https://antares.dribbcast.com/proxy/kpop?mp=/s",
      "https://lhttp-hw.qtfm.cn/live/15318233/64k.mp3",
    ],
  },
  taipei: {
    id: "taipei",
    name: "VOS TAIPEI",
    city: "TAIPEI, TAIWAN",
    country: "TW",
    region: "asia",
    url: "https://www.vos.com.cn/",
    streams: [
      "https://lhttp-hw.qtfm.cn/live/20500139/64k.mp3",
      "https://stream.zeno.fm/w66d3dp6ynhvv",
    ],
  },
  bangkok: {
    id: "bangkok",
    name: "COOL FAHRENHEIT",
    city: "BANGKOK, THAILAND",
    country: "TH",
    region: "asia",
    url: "https://www.coolism.net/",
    streams: [
      "https://coolism-web3rd.cdn.byteark.com/stream/1/",
      "https://c14.radioboss.fm:8369/stream",
    ],
  },
  jakarta: {
    id: "jakarta",
    name: "I-RADIO 101.4",
    city: "JAKARTA, INDONESIA",
    country: "ID",
    region: "asia",
    url: "https://iradiofm.com/",
    streams: [
      "https://stream.radiojar.com/4ywdgup3bnzuv",
      "https://stream.zeno.fm/d16n50mkzhhvv",
    ],
  },
  mumbai: {
    id: "mumbai",
    name: "HINDI GOLD",
    city: "MUMBAI, INDIA",
    country: "IN",
    region: "asia",
    url: "https://vibesounds.in/",
    streams: [
      "https://azuracast.vibesounds.in:8010/radio.mp3",
      "https://stream.zeno.fm/6n6ewddtad0uv",
    ],
  },

  // === LATIN AMERICA & CARIBBEAN ===
  mpb: {
    id: "mpb",
    name: "RÁDIO JOLI MPB",
    city: "SÃO PAULO, BRAZIL",
    country: "BR",
    region: "latam",
    url: "https://zeno.fm/jolimpb",
    streams: [
      "https://stream-163.zeno.fm/mrutsyhkc3quv",
      "https://servidor32-3.brlogic.com:8230/live",
    ],
  },
  ibero: {
    id: "ibero",
    name: "IBERO 90.9",
    city: "MEXICO CITY, MEXICO",
    country: "MX",
    region: "latam",
    url: "https://ibero909.fm/",
    streams: [
      "https://noasrv.caster.fm:10182/live",
      "https://26283.live.streamtheworld.com:443/XEJP_AM_SC",
    ],
  },
  fonografo: {
    id: "fonografo",
    name: "EL FONÓGRAFO",
    city: "MEXICO CITY, MEXICO",
    country: "MX",
    region: "latam",
    url: "https://www.elfonografo.mx/",
    streams: [
      "https://26283.live.streamtheworld.com:443/XEJP_AM_SC",
      "https://noasrv.caster.fm:10182/live",
    ],
  },
  salsa: {
    id: "salsa",
    name: "LA SALSA MAESTRA",
    city: "LIMA, PERU",
    country: "PE",
    region: "latam",
    url: "https://www.facebook.com/lasalsamaestra/",
    streams: [
      "https://stream.zeno.fm/c1skkw28pfeuv",
      "https://emiteradio.com/proxy/cumbia90s?mp=/stream",
    ],
  },
  cumbia: {
    id: "cumbia",
    name: "RADIO CUMBIA",
    city: "LA PAZ, BOLIVIA",
    country: "BO",
    region: "latam",
    url: "https://cumbia90.emisora.info/",
    streams: [
      "https://emiteradio.com/proxy/cumbia90s?mp=/stream",
      "https://stream.zeno.fm/c1skkw28pfeuv",
    ],
  },
  fyah: {
    id: "fyah",
    name: "FYAH 105",
    city: "KINGSTON, JAMAICA",
    country: "JM",
    region: "latam",
    url: "https://fyah105.com/",
    streams: [
      "https://listen.radioking.com/radio/459389/stream/514595",
      "https://streamer.radio.co/s830ce6f36/listen",
    ],
  },
  la100: {
    id: "la100",
    name: "LA 100",
    city: "BUENOS AIRES, ARGENTINA",
    country: "AR",
    region: "latam",
    url: "https://la100.cienradios.com/",
    streams: [
      "https://playerservices.streamtheworld.com/api/livestream-redirect/FM999_56.mp3",
      "https://stream-163.zeno.fm/mrutsyhkc3quv",
    ],
  },
  medellin: {
    id: "medellin",
    name: "BRUTAL 91.9",
    city: "MEDELLÍN, COLOMBIA",
    country: "CO",
    region: "latam",
    url: "https://www.brutalfm.com.co/",
    streams: [
      "https://streamingmediaradio.live/8086/stream",
      "https://stream.zeno.fm/c1skkw28pfeuv",
    ],
  },

  // === EUROPE (PAN-EUROPEAN) ===
  batida: {
    id: "batida",
    name: "BATIDA FM",
    city: "LISBON, PORTUGAL",
    country: "PT",
    region: "europe",
    url: "https://batida.fm/",
    streams: [
      "https://stream-icy.rayo.pt/batidafm.mp3?direct=true",
      "https://libretime.radioquantica.com/main.mp3",
    ],
  },
  quantica: {
    id: "quantica",
    name: "RÁDIO QUÂNTICA",
    city: "LISBON, PORTUGAL",
    country: "PT",
    region: "europe",
    url: "https://www.radioquantica.com/",
    streams: [
      "https://libretime.radioquantica.com/main.mp3",
      "https://stream-icy.rayo.pt/batidafm.mp3?direct=true",
    ],
  },
  fado: {
    id: "fado",
    name: "FADO DE COIMBRA",
    city: "COIMBRA, PORTUGAL",
    country: "PT",
    region: "europe",
    url: "https://www.radiofadodecoimbra.pt/",
    streams: [
      "https://nl.digitalrm.pt:8048/stream",
      "https://libretime.radioquantica.com/main.mp3",
    ],
  },
  raheem: {
    id: "raheem",
    name: "RADIO RAHEEM",
    city: "MILAN, ITALY",
    country: "IT",
    region: "europe",
    url: "https://www.radioraheem.it/",
    streams: [
      "https://radioraheem.out.airtime.pro/radioraheem_a",
      "https://onair.armisa.it/listen/armisa/radio.mp3",
    ],
  },
  kosmos: {
    id: "kosmos",
    name: "ERT KOSMOS 93.6",
    city: "ATHENS, GREECE",
    country: "GR",
    region: "europe",
    url: "https://www.ertecho.gr/radio/kosmos/",
    streams: [
      "https://radiostreaming.ert.gr/ert-kosmos",
      "https://live.radioart.com/fSmooth_bossa_nova.mp3",
    ],
  },
  srp3: {
    id: "srp3",
    name: "SVERIGES RADIO P3",
    city: "STOCKHOLM, SWEDEN",
    country: "SE",
    region: "europe",
    url: "https://sverigesradio.se/p3",
    streams: [
      "https://live1.sr.se/p3-mp3-96",
      "https://bytefm.cast.addradio.de/bytefm/main/mid/stream",
    ],
  },
  refuge: {
    id: "refuge",
    name: "REFUGE WORLDWIDE",
    city: "BERLIN, GERMANY",
    country: "DE",
    region: "europe",
    url: "https://refugeworldwide.com/",
    streams: [
      "https://streaming.radio.co/s3699c5e49/listen",
      "https://cashmereradio.out.airtime.pro/cashmereradio_b",
    ],
  },
  cashmere: {
    id: "cashmere",
    name: "CASHMERE",
    city: "BERLIN, GERMANY",
    country: "DE",
    region: "europe",
    url: "https://cashmereradio.com/",
    streams: [
      "https://cashmereradio.out.airtime.pro/cashmereradio_b",
      "https://bytefm.cast.addradio.de/bytefm/main/mid/stream",
    ],
  },
  nova: {
    id: "nova",
    name: "RADIO NOVA",
    city: "PARIS, FRANCE",
    country: "FR",
    region: "europe",
    url: "https://www.nova.fr/",
    streams: [
      "https://novazz.ice.infomaniak.ch/novazz-128.mp3",
      "https://icecast.radiofrance.fr/fipworld-midfi.mp3?id=radiofrance",
    ],
  },
  fipmonde: {
    id: "fipmonde",
    name: "FIP MONDE",
    city: "PARIS, FRANCE",
    country: "FR",
    region: "europe",
    url: "https://www.radiofrance.fr/fip/radio-monde",
    streams: [
      "https://icecast.radiofrance.fr/fipworld-midfi.mp3?id=radiofrance",
      "https://icecast.radiofrance.fr/fipgroove-midfi.mp3?id=radiofrance",
    ],
  },
  nts1: {
    id: "nts1",
    name: "NTS 1",
    city: "LONDON, UK",
    country: "GB",
    region: "europe",
    url: "https://www.nts.live/",
    ntsChannel: "1",
    streams: [
      "https://stream-relay-geo.ntslive.net/stream",
      "https://stream-relay-geo.ntslive.net/stream2",
    ],
  },
  subcity: {
    id: "subcity",
    name: "SUBCITY RADIO",
    city: "GLASGOW, SCOTLAND",
    country: "GB",
    region: "europe",
    url: "https://www.subcity.org/",
    streams: [
      "https://stream.subcity.org/listen",
      "https://stream-relay-geo.ntslive.net/stream2",
    ],
  },

  // === OCEANIA ===
  fbi: {
    id: "fbi",
    name: "FBI RADIO 94.5",
    city: "SYDNEY, AUSTRALIA",
    country: "AU",
    region: "oceania",
    url: "https://fbiradio.com/",
    streams: [
      "https://streamer.fbiradio.com/stream",
      "https://s2.radio.co/s2b2b68744/listen",
    ],
  },
  badradio: {
    id: "badradio",
    name: "BAD RADIO",
    city: "AUCKLAND, NEW ZEALAND",
    country: "NZ",
    region: "oceania",
    url: "https://badradio.nz/",
    streams: [
      "https://s2.radio.co/s2b2b68744/listen",
      "https://streamer.fbiradio.com/stream",
    ],
  },

  // === NORTH AMERICA ===
  ckut: {
    id: "ckut",
    name: "CKUT 90.3",
    city: "MONTREAL, CANADA",
    country: "CA",
    region: "namerica",
    url: "https://ckut.ca/",
    streams: [
      "https://delray.ckut.ca:8001/ckut-live-128",
      "https://stream0.wfmu.org/freeform-128k",
    ],
  },
  dublab: {
    id: "dublab",
    name: "DUBLAB",
    city: "LOS ANGELES, USA",
    country: "US",
    region: "namerica",
    url: "https://www.dublab.com/",
    streams: [
      "https://dublab.out.airtime.pro/dublab_a",
      "https://stream-mixtape-geo.ntslive.net/mixtape3",
    ],
  },
  wfmu: {
    id: "wfmu",
    name: "WFMU",
    city: "NEW YORK, USA",
    country: "US",
    region: "namerica",
    url: "https://wfmu.org/",
    streams: [
      "https://stream0.wfmu.org/freeform-128k",
      "https://stream0.wfmu.org/drummer",
    ],
  },
  kexp: {
    id: "kexp",
    name: "KEXP 90.3",
    city: "SEATTLE, USA",
    country: "US",
    region: "namerica",
    url: "https://www.kexp.org/",
    streams: [
      "https://kexp-mp3-128.streamguys1.com/kexp128.mp3",
      "https://stream0.wfmu.org/freeform-128k",
    ],
  },
};

const LEGACY_MAP = {
  drone: "alhara",
  dub: "fyah",
  punk: "wfmu",
  jazz: "kosmos",
  nts2: "nts1",
  fipgroove: "fipmonde",
  fipelectro: "nova",
  fipjazz: "fipmonde",
  fipreggae: "fyah",
  fiphiphop: "nova",
  rap: "batida",
  club: "quantica",
  expansions: "kosmos",
  lowkey: "citypop",
  poolside: "raheem",
  slowfocus: "alhara",
  islandtime: "fyah",
  rinsefr: "nova",
  bytefm: "cashmere",
  tsfjazz: "nova",
  somagroove: "dublab",
  somalush: "kexp",
  somagoa: "mumbai",
  somasonic: "ubuntu",
  wfmudrummer: "wfmu",
  wfmusheena: "wfmu",
};

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range, Content-Type",
};

function decodeEntities(str) {
  return String(str || "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

async function fetchNtsLiveShows() {
  try {
    const res = await fetch("https://www.nts.live/api/v2/live", {
      headers: { "User-Agent": "CIRKULAR-RADIO/3.0", Accept: "application/json" },
    });
    if (!res.ok) return {};
    const data = await res.json();
    const shows = {};
    for (const item of data?.results || []) {
      const ch = String(item?.channel_name || "");
      const title = decodeEntities(item?.now?.broadcast_title || "");
      const details = item?.now?.embeds?.details || {};
      const showAlias = details.show_alias || "";
      const epAlias = details.episode_alias || "";
      const showUrl = showAlias
        ? (epAlias ? `https://www.nts.live/shows/${showAlias}/episodes/${epAlias}` : `https://www.nts.live/shows/${showAlias}`)
        : "https://www.nts.live/";
      if (ch && title) shows[ch] = { title, url: showUrl };
    }
    return shows;
  } catch {
    return {};
  }
}

const RADIO_BROWSER_HOSTS = [
  "https://de1.api.radio-browser.info",
  "https://fi1.api.radio-browser.info",
  "https://at1.api.radio-browser.info",
];

const REGION_COUNTRIES = {
  africa: ["GH", "SN", "ZA", "NG", "KE", "MA", "ET", "CI", "TZ", "CM", "UG", "CV", "ZW"],
  swana: ["LB", "TN", "EG", "TR", "JO", "DZ", "AE", "MA", "GR"],
  asia: ["JP", "KR", "TW", "TH", "ID", "IN", "VN", "PH", "MY", "SG", "HK"],
  latam: ["BR", "MX", "CO", "AR", "PE", "CL", "JM", "DO", "PR", "UY", "EC", "BO"],
  europe: ["PT", "IT", "GR", "FR", "DE", "GB", "SE", "NL", "ES", "BE", "PL", "IE", "DK", "NO", "CH", "AT", "FI"],
  oceania: ["AU", "NZ"],
  namerica: ["CA", "US"],
};

const COUNTRY_NAMES = {
  GH: "GHANA", SN: "SENEGAL", ZA: "SOUTH AFRICA", NG: "NIGERIA", KE: "KENYA", MA: "MOROCCO",
  ET: "ETHIOPIA", CI: "CÔTE D'IVOIRE", TZ: "TANZANIA", CM: "CAMEROON", UG: "UGANDA", CV: "CAPE VERDE", ZW: "ZIMBABWE",
  LB: "LEBANON", PS: "PALESTINE", TN: "TUNISIA", EG: "EGYPT", TR: "TURKEY", JO: "JORDAN", DZ: "ALGERIA", AE: "UAE",
  JP: "JAPAN", KR: "SOUTH KOREA", TW: "TAIWAN", TH: "THAILAND", ID: "INDONESIA", IN: "INDIA",
  VN: "VIETNAM", PH: "PHILIPPINES", MY: "MALAYSIA", SG: "SINGAPORE", HK: "HONG KONG",
  BR: "BRAZIL", MX: "MEXICO", CO: "COLOMBIA", AR: "ARGENTINA", PE: "PERU", CL: "CHILE",
  JM: "JAMAICA", DO: "DOMINICAN REPUBLIC", PR: "PUERTO RICO", UY: "URUGUAY", EC: "ECUADOR", BO: "BOLIVIA",
  PT: "PORTUGAL", IT: "ITALY", GR: "GREECE", FR: "FRANCE", DE: "GERMANY", GB: "UK", SE: "SWEDEN",
  NL: "NETHERLANDS", ES: "SPAIN", BE: "BELGIUM", PL: "POLAND", IE: "IRELAND", DK: "DENMARK",
  NO: "NORWAY", CH: "SWITZERLAND", AT: "AUSTRIA", FI: "FINLAND", AU: "AUSTRALIA", NZ: "NEW ZEALAND",
  CA: "CANADA", US: "USA",
};

const SKIP_RADIO_RE = /\b(news|talk|sport|sports|bible|gospel|church|christian|quran|koran|islamic|sermon|prayer|jesus|christ|catholic|baptist|pentecostal|scanner|police|weather|traffic|airport|atc|test|silence|parliament|business|finance|stock|economy|comedy|audiobook|christmas|xmas|holiday|kids|children|lullaby|sleep|asmr)\b/i;

function shuffleList(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function isSafePublicAudioUrl(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const h = u.hostname.toLowerCase();
    if (!h || h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) return false;
    if (/^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?|\[?fc|\[?fd|\[?fe80)/i.test(h)) return false;
    if (/\.m3u8?(\?|$)|\.pls(\?|$)/i.test(u.pathname)) return false;
    return true;
  } catch {
    return false;
  }
}

async function fetchRadioBrowser(path, timeoutMs = 3800) {
  const hosts = shuffleList(RADIO_BROWSER_HOSTS);
  for (const host of hosts) {
    try {
      const res = await fetch(`${host}${path}`, {
        headers: { "User-Agent": "CIRKULAR-RADIO/3.0 (https://cirkular.pages.dev)", Accept: "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) return await res.json();
    } catch {}
  }
  return null;
}

function formatDiscoveredStation(s, region) {
  const uuid = String(s.stationuuid || "").trim().toLowerCase();
  const rawName = decodeEntities(String(s.name || "")).replace(/\s+/g, " ").trim();
  const name = rawName.length > 26 ? rawName.slice(0, 25).trimEnd() + "…" : rawName;
  const cc = String(s.countrycode || "").toUpperCase();
  const state = decodeEntities(String(s.state || "")).replace(/\s+/g, " ").trim();
  const countryLabel = COUNTRY_NAMES[cc] || String(s.country || cc || region).toUpperCase();
  const city = state && state.length <= 18 && state.toUpperCase() !== countryLabel
    ? `${state.toUpperCase()}, ${countryLabel}`
    : countryLabel;

  const rawTags = String(s.tags || "")
    .split(",")
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && t.length <= 20 && !SKIP_RADIO_RE.test(t) && !/^\d+$/.test(t));
  const uniqueTags = [];
  const seenT = new Set();
  for (const t of rawTags) {
    const k = t.toLowerCase();
    if (seenT.has(k)) continue;
    seenT.add(k);
    const label = t.replace(/\b\w/g, (m) => m.toUpperCase());
    uniqueTags.push({
      label,
      url: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(label + " music")}`,
    });
    if (uniqueTags.length >= 3) break;
  }
  if (!uniqueTags.length) {
    uniqueTags.push(
      { label: countryLabel.replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase()), url: `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent("Music of " + countryLabel)}` },
      { label: "Live Radio", url: "https://en.wikipedia.org/wiki/Internet_radio" }
    );
  }

  let homepage = String(s.homepage || "").trim();
  if (!/^https?:\/\//i.test(homepage)) {
    homepage = `https://www.radio-browser.info/history/${uuid}`;
  }

  return {
    id: `rb:${uuid}`,
    name: name.toUpperCase(),
    city,
    country: cc || region.toUpperCase(),
    region,
    url: homepage,
    tags: uniqueTags,
    discovered: true,
  };
}

async function discoverGlobalStations(excludeSet) {
  const regions = shuffleList(Object.keys(REGION_COUNTRIES));
  const perRegion = await Promise.all(
    regions.map(async (region) => {
      const ccList = shuffleList(REGION_COUNTRIES[region]);
      // Pick 2 distinct countries per region (or all if only 2 like Oceania/North America)
      const chosenCC = ccList.slice(0, 2);
      const bucket = [];
      for (const cc of chosenCC) {
        const offset = Math.floor(Math.random() * 25);
        const rows = await fetchRadioBrowser(
          `/json/stations/search?countrycode=${cc}&hidebroken=true&is_https=true&order=clickcount&reverse=true&offset=${offset}&limit=16`
        );
        if (!Array.isArray(rows)) continue;
        for (const s of shuffleList(rows)) {
          const uuid = String(s?.stationuuid || "").trim().toLowerCase();
          if (!/^[0-9a-f-]{36}$/.test(uuid)) continue;
          if (excludeSet.has(`rb:${uuid}`) || excludeSet.has(uuid)) continue;
          if (s.lastcheckok !== 1 || s.hls !== 0) continue;
          const codec = String(s.codec || "").toUpperCase();
          if (!/^(MP3|AAC|AAC\+)$/.test(codec)) continue;
          if ((s.bitrate || 0) < 64) continue;
          const stream = String(s.url_resolved || s.url || "").trim();
          if (!isSafePublicAudioUrl(stream)) continue;
          const checkText = `${s.name || ""} ${s.tags || ""}`;
          if (!s.name || s.name.trim().length < 2 || SKIP_RADIO_RE.test(checkText)) continue;
          bucket.push(formatDiscoveredStation(s, region));
          if (bucket.length >= 3) break;
        }
        if (bucket.length >= 3) break;
      }
      return bucket;
    })
  );

  // Interleave across all 7 regions so every consecutive jump crosses regions & countries
  const interleaved = [];
  const usedIds = new Set();
  const usedNames = new Set();
  let added = true;
  while (interleaved.length < 21 && added) {
    added = false;
    for (const bucket of perRegion) {
      while (bucket.length) {
        const st = bucket.shift();
        const nameKey = st.name.toLowerCase().slice(0, 20);
        if (usedIds.has(st.id) || usedNames.has(nameKey)) continue;
        usedIds.add(st.id);
        usedNames.add(nameKey);
        interleaved.push(st);
        added = true;
        break;
      }
      if (interleaved.length >= 21) break;
    }
  }
  return interleaved;
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);

  if (url.searchParams.get("discover") === "1") {
    const excludeParam = url.searchParams.get("exclude") || "";
    const excludeSet = new Set(
      excludeParam.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean).slice(0, 250)
    );
    const discovered = await discoverGlobalStations(excludeSet);
    return new Response(JSON.stringify({ stations: discovered }), {
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  }

  if (url.searchParams.get("meta") === "1") {
    const ntsShows = await fetchNtsLiveShows();
    const list = Object.values(CHANNELS).map(({ streams, ntsChannel, ...rest }) => {
      const live = ntsChannel ? ntsShows[ntsChannel] : null;
      return {
        ...rest,
        nowPlaying: live ? live.title : null,
        nowPlayingUrl: live ? live.url : null,
      };
    });
    return new Response(JSON.stringify({ channels: list }), {
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, max-age=45",
      },
    });
  }

  const rawKey = (url.searchParams.get("ch") || "oroko").toLowerCase();

  // Proxy verified live-discovered Radio Browser station by UUID (no arbitrary open-proxy URLs!)
  if (rawKey.startsWith("rb:")) {
    const uuid = rawKey.slice(3);
    if (!/^[0-9a-f-]{36}$/.test(uuid)) {
      return new Response(JSON.stringify({ error: "Invalid station UUID" }), {
        status: 400,
        headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
      });
    }
    const rows = await fetchRadioBrowser(`/json/stations/byuuid?uuids=${uuid}`, 3500);
    const hit = Array.isArray(rows) ? rows[0] : null;
    const streamUrl = String(hit?.url_resolved || hit?.url || "").trim();
    if (streamUrl && isSafePublicAudioUrl(streamUrl)) {
      try {
        const upstream = await fetch(streamUrl, {
          headers: {
            "User-Agent": "CIRKULAR-RADIO/3.0",
            Accept: "audio/mpeg, audio/*;q=0.9, */*;q=0.8",
          },
          redirect: "follow",
        });
        if (upstream.ok && upstream.body) {
          const contentType = upstream.headers.get("content-type") || "audio/mpeg";
          return new Response(upstream.body, {
            status: 200,
            headers: {
              ...CORS_HEADERS,
              "Content-Type": contentType,
              "Cache-Control": "no-store, no-cache, must-revalidate",
              "X-Cirkular-Channel": rawKey,
            },
          });
        }
      } catch {}
    }
    return new Response(JSON.stringify({ error: "Discovered station unavailable" }), {
      status: 502,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json; charset=utf-8" },
    });
  }

  const chKey = LEGACY_MAP[rawKey] || rawKey;
  const channel = CHANNELS[chKey] || CHANNELS.oroko;

  for (const streamUrl of channel.streams) {
    try {
      const upstream = await fetch(streamUrl, {
        headers: {
          "User-Agent": "CIRKULAR-RADIO/3.0",
          Accept: "audio/mpeg, audio/*;q=0.9, */*;q=0.8",
        },
        redirect: "follow",
      });

      if (upstream.ok && upstream.body) {
        const contentType = upstream.headers.get("content-type") || "audio/mpeg";
        return new Response(upstream.body, {
          status: 200,
          headers: {
            ...CORS_HEADERS,
            "Content-Type": contentType,
            "Cache-Control": "no-store, no-cache, must-revalidate",
            "X-Cirkular-Channel": channel.id,
          },
        });
      }
    } catch {
      // Try next fallback stream
    }
  }

  return new Response(JSON.stringify({ error: "Stream temporarily unavailable" }), {
    status: 502,
    headers: {
      ...CORS_HEADERS,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}
