const CHANNELS = {
  nts1: {
    id: "nts1",
    index: "01",
    name: "NTS 1",
    subtitle: "Live Underground · Leftfield · Club",
    city: "LONDON",
    freq: "88.1 FM",
    url: "https://www.nts.live/",
    ntsChannel: "1",
    streams: [
      "https://stream-relay-geo.ntslive.net/stream",
      "https://stream-relay-geo.ntslive.net/stream2",
    ],
  },
  nts2: {
    id: "nts2",
    index: "02",
    name: "NTS 2",
    subtitle: "Deep Cuts · Dub · Experimental",
    city: "LONDON",
    freq: "89.3 FM",
    url: "https://www.nts.live/",
    ntsChannel: "2",
    streams: [
      "https://stream-relay-geo.ntslive.net/stream2",
      "https://stream-relay-geo.ntslive.net/stream",
    ],
  },
  fipgroove: {
    id: "fipgroove",
    index: "03",
    name: "FIP GROOVE",
    subtitle: "Soul · Funk · Rare Groove · R&B",
    city: "PARIS",
    freq: "91.5 FM",
    url: "https://www.radiofrance.fr/fip/radio-groove",
    streams: [
      "https://icecast.radiofrance.fr/fipgroove-midfi.mp3?id=radiofrance",
      "https://icecast.radiofrance.fr/fip-midfi.mp3?id=radiofrance",
    ],
  },
  fipelectro: {
    id: "fipelectro",
    index: "04",
    name: "FIP ELECTRO",
    subtitle: "House · Breaks · Deep Electronic",
    city: "PARIS",
    freq: "93.2 FM",
    url: "https://www.radiofrance.fr/fip/radio-electro",
    streams: [
      "https://icecast.radiofrance.fr/fipelectro-midfi.mp3?id=radiofrance",
      "https://icecast.radiofrance.fr/fip-midfi.mp3?id=radiofrance",
    ],
  },
  dublab: {
    id: "dublab",
    index: "05",
    name: "DUBLAB",
    subtitle: "Future Roots · Beats · Leftfield",
    city: "LOS ANGELES",
    freq: "95.7 FM",
    url: "https://www.dublab.com/",
    streams: [
      "https://dublab.out.airtime.pro/dublab_a",
      "https://stream-mixtape-geo.ntslive.net/mixtape3",
    ],
  },
  cashmere: {
    id: "cashmere",
    index: "06",
    name: "CASHMERE",
    subtitle: "Experimental · Underground Berlin",
    city: "BERLIN",
    freq: "97.4 FM",
    url: "https://cashmereradio.com/",
    streams: [
      "https://cashmereradio.out.airtime.pro/cashmereradio_b",
      "https://stream-mixtape-geo.ntslive.net/mixtape31",
    ],
  },
  rap: {
    id: "rap",
    index: "07",
    name: "NTS RAP HOUSE",
    subtitle: "Underground Rap · Grime · Bass",
    city: "LONDON",
    freq: "99.1 FM",
    url: "https://www.nts.live/infinite-mixtapes/rap-house",
    streams: [
      "https://stream-mixtape-geo.ntslive.net/mixtape22",
      "https://stream-relay-geo.ntslive.net/stream",
    ],
  },
  club: {
    id: "club",
    index: "08",
    name: "NTS 4 TO THE FLOOR",
    subtitle: "Underground House · Techno · Club",
    city: "LONDON",
    freq: "100.8 FM",
    url: "https://www.nts.live/infinite-mixtapes/four-to-the-floor",
    streams: [
      "https://stream-mixtape-geo.ntslive.net/mixtape5",
      "https://stream-mixtape-geo.ntslive.net/mixtape24",
    ],
  },
  expansions: {
    id: "expansions",
    index: "09",
    name: "NTS EXPANSIONS",
    subtitle: "Cosmic Jazz · Broken Beat · Fusion",
    city: "LONDON",
    freq: "102.4 FM",
    url: "https://www.nts.live/infinite-mixtapes/expansions",
    streams: [
      "https://stream-mixtape-geo.ntslive.net/mixtape3",
      "https://icecast.radiofrance.fr/fipgroove-midfi.mp3?id=radiofrance",
    ],
  },
  lowkey: {
    id: "lowkey",
    index: "10",
    name: "NTS LOW KEY",
    subtitle: "Late-Night Beats · Lo-Fi · Alt R&B",
    city: "LONDON",
    freq: "104.1 FM",
    url: "https://www.nts.live/infinite-mixtapes/low-key",
    streams: [
      "https://stream-mixtape-geo.ntslive.net/mixtape2",
      "https://stream-mixtape-geo.ntslive.net/mixtape4",
    ],
  },
  poolside: {
    id: "poolside",
    index: "11",
    name: "NTS POOLSIDE",
    subtitle: "Balearic · Boogie · Warm Grooves",
    city: "LONDON",
    freq: "105.9 FM",
    url: "https://www.nts.live/infinite-mixtapes/poolside",
    streams: [
      "https://stream-mixtape-geo.ntslive.net/mixtape4",
      "https://icecast.radiofrance.fr/fip-midfi.mp3?id=radiofrance",
    ],
  },
  wfmu: {
    id: "wfmu",
    index: "12",
    name: "WFMU",
    subtitle: "Freeform Underground · Rare Cuts",
    city: "NYC",
    freq: "91.1 FM",
    url: "https://wfmu.org/",
    streams: [
      "https://stream0.wfmu.org/freeform-128k",
      "https://stream-relay-geo.ntslive.net/stream2",
    ],
  },
  refuge: {
    id: "refuge",
    index: "13",
    name: "REFUGE WORLDWIDE",
    subtitle: "Berlin Community · Club · Dub · Soul",
    city: "BERLIN",
    freq: "98.2 FM",
    url: "https://refugeworldwide.com/",
    streams: [
      "https://streaming.radio.co/s3699c5e49/listen",
      "https://cashmereradio.out.airtime.pro/cashmereradio_b",
    ],
  },
  rinsefr: {
    id: "rinsefr",
    index: "14",
    name: "RINSE FRANCE",
    subtitle: "Paris Underground · Club · Bass · Rap",
    city: "PARIS",
    freq: "94.6 FM",
    url: "https://rinse.fr/",
    streams: [
      "https://radio10.pro-fhi.net/flux-trmqtiat/stream",
      "https://icecast.radiofrance.fr/fipelectro-midfi.mp3?id=radiofrance",
    ],
  },
  kexp: {
    id: "kexp",
    index: "15",
    name: "KEXP",
    subtitle: "Independent · Post-Punk · Global · Electronic",
    city: "SEATTLE",
    freq: "90.3 FM",
    url: "https://www.kexp.org/",
    streams: [
      "https://kexp-mp3-128.streamguys1.com/kexp128.mp3",
      "https://stream0.wfmu.org/freeform-128k",
    ],
  },
  nova: {
    id: "nova",
    index: "16",
    name: "RADIO NOVA",
    subtitle: "Le Grand Mix · Afrobeat · French Touch",
    city: "PARIS",
    freq: "101.5 FM",
    url: "https://www.nova.fr/",
    streams: [
      "https://novazz.ice.infomaniak.ch/novazz-128.mp3",
      "https://icecast.radiofrance.fr/fipgroove-midfi.mp3?id=radiofrance",
    ],
  },
  fipmonde: {
    id: "fipmonde",
    index: "17",
    name: "FIP MONDE",
    subtitle: "Afrobeat · Tropicalia · Cumbia · Ethio-Jazz",
    city: "PARIS",
    freq: "92.1 FM",
    url: "https://www.radiofrance.fr/fip/radio-monde",
    streams: [
      "https://icecast.radiofrance.fr/fipworld-midfi.mp3?id=radiofrance",
      "https://icecast.radiofrance.fr/fip-midfi.mp3?id=radiofrance",
    ],
  },
  fipjazz: {
    id: "fipjazz",
    index: "18",
    name: "FIP JAZZ",
    subtitle: "Spiritual Jazz · Modal · Hard Bop",
    city: "PARIS",
    freq: "96.4 FM",
    url: "https://www.radiofrance.fr/fip/radio-jazz",
    streams: [
      "https://icecast.radiofrance.fr/fipjazz-midfi.mp3?id=radiofrance",
      "https://tsfjazz.ice.infomaniak.ch/tsfjazz-high.mp3",
    ],
  },
  fipreggae: {
    id: "fipreggae",
    index: "19",
    name: "FIP REGGAE",
    subtitle: "Roots Dub · Rocksteady · Sound System",
    city: "PARIS",
    freq: "97.8 FM",
    url: "https://www.radiofrance.fr/fip/radio-reggae",
    streams: [
      "https://icecast.radiofrance.fr/fipreggae-midfi.mp3?id=radiofrance",
      "https://stream-mixtape-geo.ntslive.net/mixtape26",
    ],
  },
  fiphiphop: {
    id: "fiphiphop",
    index: "20",
    name: "FIP HIP-HOP",
    subtitle: "Boom Bap · Underground Beats · Abstract Rap",
    city: "PARIS",
    freq: "99.7 FM",
    url: "https://www.radiofrance.fr/fip/radio-hip-hop",
    streams: [
      "https://icecast.radiofrance.fr/fiphiphop-midfi.mp3?id=radiofrance",
      "https://stream-mixtape-geo.ntslive.net/mixtape22",
    ],
  },
  bytefm: {
    id: "bytefm",
    index: "21",
    name: "BYTEFM",
    subtitle: "Indie · Krautrock · Shoegaze · Leftfield",
    city: "HAMBURG",
    freq: "91.7 FM",
    url: "https://www.byte.fm/",
    streams: [
      "https://bytefm.cast.addradio.de/bytefm/main/mid/stream",
      "https://kexp-mp3-128.streamguys1.com/kexp128.mp3",
    ],
  },
  tsfjazz: {
    id: "tsfjazz",
    index: "22",
    name: "TSF JAZZ",
    subtitle: "Parisian Jazz · Deep Cuts · Live Sessions",
    city: "PARIS",
    freq: "89.9 FM",
    url: "https://www.tsfjazz.com/",
    streams: [
      "https://tsfjazz.ice.infomaniak.ch/tsfjazz-high.mp3",
      "https://icecast.radiofrance.fr/fipjazz-midfi.mp3?id=radiofrance",
    ],
  },
  somagroove: {
    id: "somagroove",
    index: "23",
    name: "SOMAFM GROOVE SALAD",
    subtitle: "Downtempo · Ambient Beats · Chill",
    city: "SAN FRANCISCO",
    freq: "103.3 FM",
    url: "https://somafm.com/groovesalad/",
    streams: [
      "https://ice4.somafm.com/groovesalad-128-mp3",
      "https://ice4.somafm.com/lush-128-mp3",
    ],
  },
  somalush: {
    id: "somalush",
    index: "24",
    name: "SOMAFM LUSH",
    subtitle: "Dream Pop · Shoegaze · Ethereal Electronics",
    city: "SAN FRANCISCO",
    freq: "104.7 FM",
    url: "https://somafm.com/lush/",
    streams: [
      "https://ice4.somafm.com/lush-128-mp3",
      "https://ice4.somafm.com/groovesalad-128-mp3",
    ],
  },
  somagoa: {
    id: "somagoa",
    index: "25",
    name: "SUBURBS OF GOA",
    subtitle: "Desi Asian World Beats · Dub · Electronica",
    city: "SAN FRANCISCO",
    freq: "106.1 FM",
    url: "https://somafm.com/suburbsofgoa/",
    streams: [
      "https://ice4.somafm.com/suburbsofgoa-128-mp3",
      "https://icecast.radiofrance.fr/fipworld-midfi.mp3?id=radiofrance",
    ],
  },
  somasonic: {
    id: "somasonic",
    index: "26",
    name: "SONIC UNIVERSE",
    subtitle: "Nu-Jazz · Avant-Garde · Transcending Jazz",
    city: "SAN FRANCISCO",
    freq: "107.1 FM",
    url: "https://somafm.com/sonicuniverse/",
    streams: [
      "https://ice4.somafm.com/sonicuniverse-128-mp3",
      "https://stream-mixtape-geo.ntslive.net/mixtape3",
    ],
  },
  wfmudrummer: {
    id: "wfmudrummer",
    index: "27",
    name: "WFMU DRUMMER",
    subtitle: "Give the Drummer · Soul · Funk · Global",
    city: "NYC",
    freq: "91.3 FM",
    url: "https://wfmu.org/drummer",
    streams: [
      "https://stream0.wfmu.org/drummer",
      "https://stream0.wfmu.org/freeform-128k",
    ],
  },
  wfmusheena: {
    id: "wfmusheena",
    index: "28",
    name: "WFMU JUNGLE ROOM",
    subtitle: "Garage · Psych · Punk · Outsider Vinyl",
    city: "NYC",
    freq: "91.5 FM",
    url: "https://wfmu.org/sheena",
    streams: [
      "https://stream0.wfmu.org/sheena",
      "https://stream0.wfmu.org/freeform-128k",
    ],
  },
  slowfocus: {
    id: "slowfocus",
    index: "29",
    name: "NTS SLOW FOCUS",
    subtitle: "Ambient · Drone · Fourth World · Meditative",
    city: "LONDON",
    freq: "106.7 FM",
    url: "https://www.nts.live/infinite-mixtapes/slow-focus",
    streams: [
      "https://stream-mixtape-geo.ntslive.net/mixtape",
      "https://ice4.somafm.com/dronezone-128-mp3",
    ],
  },
  islandtime: {
    id: "islandtime",
    index: "30",
    name: "NTS ISLAND TIME",
    subtitle: "Dub · Reggae · Lovers Rock · Tropical",
    city: "LONDON",
    freq: "107.5 FM",
    url: "https://www.nts.live/infinite-mixtapes/island-time",
    streams: [
      "https://stream-mixtape-geo.ntslive.net/mixtape26",
      "https://icecast.radiofrance.fr/fipreggae-midfi.mp3?id=radiofrance",
    ],
  },
};

const LEGACY_MAP = {
  drone: "lowkey",
  dub: "nts1",
  punk: "wfmu",
  jazz: "expansions",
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
      headers: { "User-Agent": "CIRKULAR-RADIO/2.0", Accept: "application/json" },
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

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet(context) {
  const url = new URL(context.request.url);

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

  const rawKey = (url.searchParams.get("ch") || "nts1").toLowerCase();
  const chKey = LEGACY_MAP[rawKey] || rawKey;
  const channel = CHANNELS[chKey] || CHANNELS.nts1;

  for (const streamUrl of channel.streams) {
    try {
      const upstream = await fetch(streamUrl, {
        headers: {
          "User-Agent": "CIRKULAR-RADIO/2.0",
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
