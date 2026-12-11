import seed from "../_shared/tv-seed.js";
import { normalizeWorkText, workKey } from "../_shared/work-key.js";
import { collectionVideo, openLicense, PRELINGER_PROGRAMS, PRELINGER_RIGHTS_QUERY, REVIEWED_FILMS, SOURCE_NAMES } from "../_shared/tv-sources.js";

const UA = "CIRKULAR-TV/3.0 (https://cirkular.pages.dev)";
const DEFAULT_LINEUP_SIZE = 12;
const MAX_LINEUP_SIZE = 14;


const LEGACY_CHANNELS = [
  { id: "un-chien-andalou_1929", title: "BUÑUEL & DALÍ — UN CHIEN ANDALOU", tag: "DESIRE" },
  { id: "Meshes_Of_The_Afternoon_Maya_Deren", title: "MAYA DEREN — MESHES OF THE AFTERNOON", tag: "DOUBLING" },
  { id: "BalletMecanique_1924_Man_Ray_Fernand_Leger_Dudley_Murphy_DADA_Visual_Poetry", title: "MAN RAY & LÉGER — BALLET MÉCANIQUE", tag: "RHYTHM" },
  { id: "le-sang-dun-poete-aka-the-blood-of-a-poet_1930", title: "JEAN COCTEAU — BLOOD OF A POET", tag: "CREATION" },
  { id: "ChelovekskinoapparatomManWithAMovieCamera", title: "DZIGA VERTOV — MOVIE CAMERA", tag: "LABOR" },
  { id: "ArteReneClairwFrancisPicabiaErikSatieEntracte1924", title: "PICABIA & SATIE — ENTR'ACTE", tag: "ABSURDITY" },
  { id: "1016-sam-anemic-cinema-4-184-030", title: "MARCEL DUCHAMP — ANÉMIC CINÉMA", tag: "ILLUSION" },
  { id: "Rhythmus21", title: "HANS RICHTER — RHYTHMUS 21", tag: "GEOMETRY" },
  { id: "Vampyr_201612", title: "CARL DREYER — VAMPYR", tag: "DREAD" },
  { id: "1974SteinaAndWoodyVasulkaNoisefields1974", title: "STEINA & WOODY VASULKA — NOISEFIELDS", tag: "INTERFERENCE" },
  { id: "1969OTTOPIENEELECTRICLIGHTBALLET", title: "OTTO PIENE — ELECTRIC LIGHT BALLET", tag: "LUMINOSITY" },
  { id: "a-movie-dir.-bruce-conner-1958.", title: "BRUCE CONNER — A MOVIE (1958)", tag: "CATASTROPHE" }
];

const BLOCK_RE = new RegExp([
  "\\bai\\b", "ai-generated", "ai art", "generative ai", "artificial intelligence", "deepfake",
  "midjourney", "sora", "runway", "stable diffusion", "kling", "bobsgame",
  "porn", "porno", "hentai", "onlyfans", "ポルノ", "エロ", "\\bxxx\\b", "softcore",
  "blowjob", "orgasmic", "salo", "120 days of sodom", "my hustler", "topless", "bikini",
  "fellatio", "menage a trois", "erotica", "nude", "nsfw", "sex tape", "bam margera", "where the fuck",
  "\\bvj\\b", "vj\\s*loops?", "vj\\s*set", "free\\s*loops?", "micology", "pixelpunx", "jal\\s*vj", "vjmission",
  "trailer", "podcast", "reaction", "review", "lecture", "webinar", "conference", "34c3", "\\bccc\\b",
  "gameplay", "let's play", "walkthrough", "charlie rose", "talk show", "interview", "q&a",
  "dvd\\s*transfer", "vhs\\s*transfer", "miscellaneous recordings", "commercials", "news broadcast",
  "wgn", "wavy-tv", "wvec", "wtvz", "700 club", "nba on nbc", "antique roadkill",
  "the wiggles", "barney", "sesame street", "the clangers", "snoopy come home", "cartoon network",
  "how to ", "tutorial", "unboxing", "vlog", "tiktok", "shorts compilation",
  "character breakdown", "filmography:", "film analysis", "video essay", "trivia quiz"
].join("|"), "i");

const BLOCK_TITLE_RE = /\b(?:when you are a pedestrian|nursing|news magazine of the screen|why play leap frog|physical aspects of puberty|as boys grow|better housing news flashes|operator toll dialing|cord signals|eyes and their care|body care and grooming|driver training|office procedures|principles of leadership|part\s+(?:[ivx]+|\d+)|outtakes?|compilations?|television commercials|tribute video|fan edit|supercut|season\s+\d+|excerpt|medley|remix|speed[ -]?paint|recites|set to song|soundtrack|character lore|backstory|full episode|prologue: a poem in images|ritual murder revisited|lyric video|adult swim dreams)\b/i;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function fetchJson(url, timeoutMs = 4200) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: ctrl.signal
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const ARCHIVE_THEME_OVERRIDES = new Map([
  // https://press.wbd.com/sg/media-release/cartoon-network/wbd-unveils-new-tom-and-jerry-series-set-asia
  ["tom-and-jerry-in-singapore", "RIVALRY"],
  ["t-js-ep.-02-skys-the-limit", "RIVALRY"],
  ["tj-singapore-special-shorts", "RIVALRY"],
  // https://www.bfi.org.uk/features/where-begin-hollis-frampton
  ["hollis_frampton_critical_mass", "MISCOMMUNICATION"]
]);

// Match what a synopsis or subject heading says the work explores.
const THEMES_BY_CONTENT = [
  ["DOUBLING", /\b(?:doppelg[aä]ngers?|double identity|split identity|mirror images?|twins?)\b/gi],
  ["MEMORY", /\b(?:memor(?:y|ies|ia|oire)|remember(?:ing|s)?|recollections?|amnesia|flashbacks?)\b/gi],
  ["DESIRE", /\b(?:desire[sd]?|longing|lust|yearning|obsession|unrequited)\b/gi],
  ["DISPLACEMENT", /\b(?:displacement|exiles?|exiled|refugees?|diasporas?|forced migration)\b/gi],
  ["ALIENATION", /\b(?:alienation|loneliness|isolation|estrangement|solitude)\b/gi],
  ["LABOR", /\b(?:labor|labour|workers|class struggle|workforces?)\b/gi],
  ["RESISTANCE", /\b(?:resistance|rebellions?|protest(?:s|ers|ing)?|uprisings?|civil disobedience)\b/gi],
  ["SURVEILLANCE", /\b(?:surveillance|panopticon|voyeurism|spying|being watched|wiretap)\b/gi],
  ["GRIEF", /\b(?:grief|mourning|bereavement|widowhood|grieving)\b/gi],
  ["MORTALITY", /\b(?:mortality|death|dying|afterlife|impermanence)\b/gi],
  ["IDENTITY", /\b(?:identit(?:y|ies|e|ad)|selfhood|self[- ]portraits?|assimilation)\b/gi],
  ["RITUAL", /\b(?:rituals?|ceremonies|sacraments?|devotion|pilgrimages?)\b/gi],
  ["KINSHIP", /\b(?:kinship|motherhood|fatherhood|parenthood|familial|family bonds?)\b/gi],
  ["SPIRITUALITY", /\b(?:spirituality|spiritual practices?|religious devotion|transcendence)\b/gi],
  ["SPECTACLE", /\b(?:spectacle|televised warfare|war as entertainment|public execution|the peace game)\b/gi],
  ["COLLABORATION", /\b(?:collaborat(?:ion|ive|ively)|collective practice|artist[- ]run)\b/gi],
  ["CONSUMPTION", /\b(?:consumerism|consumption|commodification|mass consumption|materialism)\b/gi],
  ["CATASTROPHE", /\b(?:catastrophes?|calamity|disasters?|destruction|annihilation)\b/gi],
  ["METAMORPHOSIS", /\b(?:metamorphosis|metamorphoses|mutations?|transfigurations?|morphing)\b/gi],
  ["ILLUSION", /\b(?:illusions?|misperception|hallucinations?|mistaking appearance for reality)\b/gi],
  ["DREAMING", /\b(?:dreams?|dreaming|dreamlike|nightmares?|oneiric|subconscious)\b/gi],
  ["RIVALRY", /\b(?:rivalr(?:y|ies)|arch[- ]rivals?|cat[- ]and[- ]mouse|rivalite|rivalidad)\b/gi],
  ["MISCHIEF", /\b(?:mischief|practical jokes?|comic sabotage|playful trickery)\b/gi],
  ["PLAY", /\b(?:playfulness|rules of play|make[- ]believe|pretend play|jeu d'enfance)\b/gi],
  ["CONFINEMENT", /\b(?:confinement|imprisonment|captivity|solitary confinement|trapped in a room)\b/gi],
  ["BELONGING", /\b(?:belonging|finding community|feeling at home|search for a home|sentiment d'appartenance)\b/gi],
  ["HOMECOMING", /\b(?:homecoming|returns? to (?:the|their|her|his) hometown|return from exile|returns? home after)\b/gi],
  ["SOLIDARITY", /\b(?:solidarity|solidarite|solidaridad|solidariedade|mutual aid|collective action)\b/gi],
  ["CARE", /\b(?:caregiving|care work|looking after one another|caring for (?:an aging parent|the sick))\b/gi],
  ["INTIMACY", /\b(?:intimacy|intimite|intimidad|emotional closeness|physical closeness|tenderness)\b/gi],
  ["ROMANCE", /\b(?:romance|courtship|follies of love|falling in love|romantic relationships?)\b/gi],
  ["INHERITANCE", /\b(?:inheritance|intergenerational|family legacy|passed down through generations)\b/gi],
  ["ABSENCE", /\b(?:absence|vanishing presence|empty rooms? left behind|conspicuous absence)\b/gi],
  ["WAITING", /\b(?:waiting|anticipation|time spent waiting|waiting for someone who never comes)\b/gi],
  ["BORDERS", /\b(?:border crossings?|border regimes?|checkpoints?|contested borders?|fronteras?)\b/gi],
  ["COLONIALISM", /\b(?:colonialism[oe]?|decolonisation|decolonization|colonial rule|colonial violence|settler colonialism)\b/gi],
  ["CENSORSHIP", /\b(?:censorship|censure|censura|banned by the state|suppression of speech|state censorship)\b/gi],
  ["PROPAGANDA", /\b(?:propaganda|manufactured consent|wartime messaging|state messaging)\b/gi],
  ["DISSENT", /\b(?:dissent|dissidence|disidencia|acts of defiance|refusal to comply)\b/gi],
  ["GENTRIFICATION", /\b(?:gentrificacion|gentrification|displacement of tenants|demolition of public housing)\b/gi],
  ["EXTRACTION", /\b(?:resource extraction|strip mining|clear[- ]cut logging|extractivism|extractivismo)\b/gi],
  ["ECOLOGY", /\b(?:ecology|ecologia|ecologie|ecosystems?|ecological interdependence|more[- ]than[- ]human worlds?)\b/gi],
  ["EXTINCTION", /\b(?:extinction|extincion|disappearance of a species|last surviving population)\b/gi],
  ["REPAIR", /\b(?:repair|mending|repairing broken objects|visible mending|acts of repair)\b/gi],
  ["AUTOMATION", /\b(?:automation|mechanised labo[u]?r|mechanized labo[u]?r|workers replaced by machines|replacement of workers by machines)\b/gi],
  ["MISCOMMUNICATION", /\b(?:miscommunication|misunderstandings?|breakdown in communication|talking past each other)\b/gi],
  ["RECONCILIATION", /\b(?:reconciliation|making amends|seeking forgiveness|forgiving one another)\b/gi],
  ["VULNERABILITY", /\b(?:vulnerability|emotional exposure|afraid to be seen|fear of intimacy|lowering their guard)\b/gi],
  ["CONTROL", /\b(?:coercive control|need for control|struggle for control|controlling relationship|loss of agency)\b/gi],
  ["COMPULSION", /\b(?:compulsions?|compulsive behavior|unable to stop|cycle of compulsion)\b/gi],
  ["SEPARATION", /\b(?:forced separation|separated from their family|separated by war|marital separation)\b/gi],
  ["TIME", /\b(?:perception of time|experience of time|time consciousness|passage of time|time slips away)\b/gi],
  ["ATTENTION", /\b(?:attention|sustained looking|close observation|trained attention|ways of looking)\b/gi],
  ["SILENCE", /\b(?:silence|silencio|enforced silence|wordlessness|silence as a form)\b/gi],
  ["LISTENING", /\b(?:listening|deep listening|acoustic attention|active listening|listening practices?)\b/gi],
  ["TRANSLATION", /\b(?:translation|traduccion|traducao|mistranslation|untranslatability|between languages)\b/gi],
  ["EMBODIMENT", /\b(?:embodiment|bodily autonomy|physical agency|bodily memory|lived experience of the body)\b/gi],
  ["DISGUISE", /\b(?:disguises?|masquerades?|costume as camouflage|concealing (?:one's|their) identity)\b/gi],
  ["EROSION", /\b(?:erosion|eroding landscapes?|coastal loss|wearing away of|weathering and decay)\b/gi],
];

// These plot terms can name a subject directly even in a plain plot summary.
const PLOT_THEMES = [
  ["BETRAYAL", /\b(?:betrayal|betrays? (?:his|her|their) (?:friend|family|partner|people))\b/i],
  ["VENGEANCE", /\b(?:revenge|vengeance|avenges? (?:his|her|their))\b/i],
  ["FRIENDSHIP", /\b(?:friendship|unlikely friends?|become close friends)\b/i],
  ["AMBITION", /\b(?:ruthless ambition|political ambition|personal ambition|ambitious pursuit)\b/i],
  ["CORRUPTION", /\b(?:corruption|corrupt (?:police|officials?|politicians?|government)|accepts? a bribe)\b/i],
  ["GREED", /\b(?:greed|greedy for money|obsessed with wealth)\b/i],
  ["JEALOUSY", /\b(?:jealousy|jealous lover|in a jealous rage|driven by jealousy)\b/i],
  ["DECEPTION", /\b(?:deception|elaborate ruse|elaborate lie|under false pretenses)\b/i],
  ["SURVIVAL", /\b(?:struggle for survival|struggle to survive|fight for survival|fight to survive)\b/i],
  ["LIBERATION", /\b(?:liberation|breaks free from|fight for freedom|struggle for freedom)\b/i],
  ["WARFARE", /\b(?:trench warfare|a film about war|life during (?:the )?war|lives during (?:the )?war)\b/i],
];

function normalizeClues(text = "") {
  return text.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[’‘]/g, "'").replace(/[‐‑–—]/g, "-");
}

function themeFor({ id, sourceTitle, title, subjects, description }) {
  const key = id.toLowerCase();
  const curated = LEGACY_CHANNELS.find((channel) => channel.id.toLowerCase() === key);
  if (curated) return curated.tag;
  const override = ARCHIVE_THEME_OVERRIDES.get(key);
  if (override) return override;

  const name = normalizeClues(sourceTitle || title);
  const topics = normalizeClues(subjects).split(/[;,|]/).map((topic) => topic.trim());
  const synopsis = normalizeClues(description)
    .split(/\b(?:content list|footage sources|music credits|soundtrack credits)\b/i, 1)[0]
    .replace(/\bin (?:loving )?memory of[^.!?;]*/gi, "")
    .replace(/\blabou?r of love\b/gi, "");
  const framing = synopsis.match(/\b(?:about|explor(?:e[sd]?|ing)|examin(?:e[sd]?|ing)|meditation on|study of|themes? of|(?:s')?interroge|aborde|trata de|reflexion sobre)\s+[^.!?;]{1,96}/gi) || [];

  let theme = "";
  let bestScore = 0;
  for (const [word, pattern] of THEMES_BY_CONTENT) {
    const inTitle = Boolean(name.match(pattern));
    const inSubjects = topics.some((topic) => topic.match(pattern)?.some((clue) => clue.length === topic.length || clue.includes(" ")));
    const framed = framing.some((clause) => clause.match(pattern));
    const mentions = new Set(synopsis.toLowerCase().match(pattern));
    const distinctPhrase = [...mentions].some((clue) => clue.includes(" "));
    if (!inSubjects && !framed && !distinctPhrase && mentions.size < 2 && !(inTitle && mentions.size)) continue;
    const score = Number(inTitle) * 2 + Number(inSubjects) * 4 + Number(framed) * 5 + Math.min(mentions.size, 3) * 2;
    if (score > bestScore) {
      bestScore = score;
      theme = word;
    }
  }
  if (theme) return theme;
  return PLOT_THEMES.find(([, pattern]) => pattern.test(synopsis)
    || topics.some((topic) => pattern.test(topic)))?.[0] || "";
}

const MP4_CACHE = new Map();

async function resolveMp4Url(identifier, requestedFile, forDiscovery = false) {
  if (!/^[A-Za-z0-9._-]{2,120}$/.test(identifier)) return null;
  const cacheKey = [identifier, requestedFile || "", forDiscovery].join("/");
  if (MP4_CACHE.has(cacheKey)) return MP4_CACHE.get(cacheKey);
  try {
    const data = await fetchJson(`https://archive.org/metadata/${encodeURIComponent(identifier)}/files`, 3500);
    const files = data?.result || [];
    if (!files.length) return null;

    const allMp4s = files.filter((f) => /\.mp4$/i.test(f.name || "") && (!forDiscovery || (
      !/trailer|teaser|preview|featurette|sample|deleted.scene|_edit\.mp4$/i.test(f.name)
      && Number(f.size) >= 3_000_000
      && (!f.length || Number(f.length) >= 85)
    )));
    if (!allMp4s.length) return null;

    // Prefer clean non-.ia.mp4 H.264 derivatives in the streamable sweet spot (3MB–240MB):
    // skips 400KB promos/bumpers inside multi-file bundles AND skips 1.8GB stalls on mobile!
    const cleanMp4s = allMp4s.filter((f) => !/\.ia\.mp4$/i.test(f.name));
    const pool = cleanMp4s.length ? cleanMp4s : allMp4s;

    let mp4 = null;
    if (requestedFile) {
      mp4 = allMp4s.find((f) => f.name === requestedFile);
      if (forDiscovery && !mp4) return null;
    }
    if (!mp4) {
      const sweetSpot = pool
        .filter((f) => {
          const sz = Number(f.size || 0);
          return sz >= 3_000_000 && sz <= 240_000_000;
        })
        .sort((a, b) => Number(a.size || 0) - Number(b.size || 0));
      const medium = pool
        .filter((f) => {
          const sz = Number(f.size || 0);
          return sz >= 1_000_000 && sz <= 520_000_000;
        })
        .sort((a, b) => Number(a.size || 0) - Number(b.size || 0));
      // Pick median of sweet spot so multi-file collections don't always pick the smallest intro bumper
      const mainVersions = forDiscovery ? medium.filter(f => Number(f.height) >= 360) : [];
      mp4 = mainVersions[0] || sweetSpot[Math.floor(sweetSpot.length / 2)]
        || medium[0]
        || pool.slice().sort((a, b) => Number(a.size || 9e12) - Number(b.size || 9e12)).find((f) => Number(f.size || 0) >= 400_000)
        || pool[0];
    }
    if (!mp4) return null;

    const stem = mp4.name.slice(0, -4).toLowerCase();
    const subtitleNames = [".en.srt", ".eng.srt", ".en-us.srt", ".en-gb.srt", ".srt"];
    const srt = subtitleNames
      .map((suffix) => files.find((f) => f.name?.toLowerCase() === stem + suffix && !/asr|automatic speech/i.test(f.format || "")))
      .find(Boolean);

    const out = {
      file: mp4.name,
      mp4: `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(mp4.name)}`,
      srt: srt ? `https://archive.org/download/${encodeURIComponent(identifier)}/${encodeURIComponent(srt.name)}` : ""
    };
    if (MP4_CACHE.size > 250) MP4_CACHE.clear();
    MP4_CACHE.set(cacheKey, out);
    return out;
  } catch {
    return null;
  }
}

const PRELINGER_EDITORIAL = /\b(?:design|architecture|city planning|public housing|urban|animation|cartoons|futurism|world.s fair|fashion|consumerism|avant.garde|propaganda|cold war|atomic|nuclear|segregation|civil rights|race relations|racial|labor relations|labor unions|labor strikes|automation|ecology|pollution|conservation|citizenship|community|dance|jazz|choreography|performance|documentary|world war ii|railroad|subway|aviation|highway|space|computer|television|electronic|experimental|art|cinema|music)\b/i;

const TITLE_EMOJI = /\p{RGI_Emoji}|[#*0-9]\u20E3|[[\p{Emoji}&&\p{Extended_Pictographic}]--[©®™]]/v;
const titleGraphemes = new Intl.Segmenter();

function normalizeArchiveTitle(title) {
  return Array.from(titleGraphemes.segment(String(title)), ({ segment }) =>
    TITLE_EMOJI.test(segment) ? "" : segment
  ).join("").replace(/\s+/g, " ").trim().toUpperCase().slice(0, 42);
}

const flatten = value => Array.isArray(value) ? value.join("; ") : String(value || "");
const rejectedWorks = new Set([
  "duck and cover", "master hands", "within our gates", "the memphis belle", "trance and dance in bali",
  "seder masochism",
].map(workKey));
const openVideoById = new Map(REVIEWED_FILMS.filter(film => film.media).map(film => [film.id, film]));

function parseOpenRecords(docs, sourceKind, program) {
  return docs.flatMap(doc => {
    if (!/^[A-Za-z0-9._-]{2,100}$/.test(doc?.identifier || "") || !doc.title || BLOCK_TITLE_RE.test(doc.title)) return [];
    if (sourceKind !== "internet-archive" && !(Array.isArray(doc.collection) ? doc.collection : [doc.collection]).includes(sourceKind)) return [];
    if (sourceKind === "internet-archive" && (Number(doc.downloads) < 300 || flatten(doc.description).length < 80)) return [];
    const license = openLicense(doc.licenseurl, sourceKind);
    if (!license) return [];
    const subjects = flatten(doc.subject);
    const creator = flatten(doc.creator);
    const description = flatten(doc.description).replace(/<[^>]+>|https?:\/\/\S+/gi, " ").replace(/\s+/g, " ").trim().slice(0, 1800);
    if (BLOCK_RE.test([doc.identifier, doc.title, subjects, creator].join(" "))) return [];
    if (sourceKind === "prelinger" && !PRELINGER_EDITORIAL.test([doc.title, subjects, description].join(" "))) return [];
    return [{
      id: doc.identifier, title: normalizeArchiveTitle(doc.title), sourceTitle: doc.title,
      subjects, creator, description, sourceKind, license, program,
    }];
  });
}

async function cachedResult(key, seconds, load) {
  const cache = globalThis.caches?.default;
  const request = new Request("https://cirkular.internal/open-tv/v2/" + key);
  try {
    const hit = await cache?.match(request);
    if (hit) return await hit.json();
  } catch {}
  const data = await load();
  if (data && (!Array.isArray(data) || data.length)) {
    try {
      await cache?.put(request, Response.json(data, { headers: { "cache-control": "public, max-age=" + seconds } }));
    } catch {}
  }
  return data;
}

async function discoverArchive(collection, program, clause, page = 1) {
  const query = [
    "mediatype:movies",
    "collection:" + collection,
    collection === "prelinger" && PRELINGER_RIGHTS_QUERY,
    clause,
  ].filter(Boolean).join(" AND ");
  const order = Math.floor(Date.now() / 86400000) % 2 === 0 ? "downloads desc" : "publicdate desc";
  const params = new URLSearchParams({ q: query, rows: "110", page: String(page), "sort[]": order, output: "json" });
  for (const field of ["identifier", "title", "subject", "description", "creator", "collection", "licenseurl"]) params.append("fl[]", field);
  return cachedResult(encodeURIComponent(collection + "|" + program + "|" + page + "|" + order), 900, async () => {
    const data = await fetchJson("https://archive.org/advancedsearch.php?" + params, 3600);
    return parseOpenRecords(data?.response?.docs || [], collection, program);
  });
}

async function verifyRange(mediaUrl, external = false) {
  try {
    return await cachedResult("stream/" + encodeURIComponent(mediaUrl), 3600, async () => {
      const res = await fetch(mediaUrl, {
        headers: { Range: "bytes=0-1023", "User-Agent": UA },
        cache: "no-store",
        signal: AbortSignal.timeout(external ? 7000 : 3000),
        redirect: external ? "error" : "follow",
      });
      const valid = res.status === 206 && /^video\//i.test(res.headers.get("content-type") || "")
        && /^bytes 0-\d+\/\d+$/i.test(res.headers.get("content-range") || "");
      await res.body?.cancel().catch(() => {});
      return valid ? { ok: true } : null;
    });
  } catch {
    return null;
  }
}

async function resolveOpenFilm(item) {
  if (item.media) return await verifyRange(item.media, true) ? item : null;
  const image = await resolveMp4Url(item.id, item.file, true);
  if (!image || !await verifyRange(image.mp4)) return null;
  return { ...item, file: image.file };
}

function filmWorkKey({ id, sourceTitle, title }, removeEdition = false) {
  const raw = sourceTitle || title;
  const name = normalizeWorkText(removeEdition ? withoutEdition(raw) : raw);
  const clues = `${name} ${normalizeWorkText(id)}`;
  // Archive.org has multiple uploads and title spellings for these films.
  if (/\b(?:rhythmus|rhythm)\s*(?:21|xxi)\b/.test(clues)) return workKey("rhythmus 21");
  if (/\bmeshes (?:of|in) the afternoon\b/.test(clues)) return workKey("meshes of the afternoon");
  const stem = name.replace(/\b(?:18|19|20)\d{2}\b$/, "").trim();
  return workKey(stem || name || id);
}

function withoutEdition(title) {
  return title
    .replace(/\s*(?:[-–—|:]+\s*)?\b(?:blender\s+)?open movie\b.*$/i, "")
    .replace(/\s*[|/]\s*vodo\b.*$/i, "")
    .replace(/\s+(?:\d{3,4}p|4k|hd)\s*$/i, "")
    .replace(/\s*[([\-–—]\s*(?:(?:full |restored |remastered |colorized |complete )?version|\d{3,4}p|4k|hd|sd|trailer|with english subtitles|eng sub|english dub|digitally restored|restored)\s*[)\]]?\s*$/gi, "")
    .replace(/\s*\((?:18|19|20)\d{2}\)\s*$/g, "");
}

export async function collectTvCatalog(additionalFilms = [], { deep = false } = {}) {
  const searches = [];
  if (deep) {
    for (const [program, clause] of PRELINGER_PROGRAMS) {
      searches.push(discoverArchive("prelinger", program, clause, 1));
    }
    // Sweep broad deep pages across all 1,872+ public-domain Prelinger works (not just top 110!)
    const startPage = 2 + Math.floor(Math.random() * 4);
    for (const offset of [0, 2, 4, 7, 10]) {
      searches.push(discoverArchive("prelinger", "ARCHIVE", "", startPage + offset));
    }
    searches.push(discoverArchive("open-film-trust", "INDEPENDENCE", "", 1));
    searches.push(discoverArchive("open-film-trust", "INDEPENDENCE", "", 2));
  } else {
    for (const [program, clause] of PRELINGER_PROGRAMS) {
      searches.push(discoverArchive("prelinger", program, clause));
    }
    searches.push(discoverArchive("open-film-trust", "INDEPENDENCE", ""));
  }
  const batches = await Promise.all(searches);
  const candidates = new Map();
  const reviewed = REVIEWED_FILMS.map(film => ({ ...film, sourceTitle: film.title, title: normalizeArchiveTitle(film.title) }));
  const extra = additionalFilms.flatMap(film => {
    const item = collectionVideo(film);
    return item && film.title && !BLOCK_TITLE_RE.test(film.title)
      ? [{ ...item, sourceTitle: film.title, title: normalizeArchiveTitle(film.title) }]
      : [];
  });
  for (const item of [...reviewed, ...extra, ...batches.flat()]) {
    const key = filmWorkKey(item, true);
    if (rejectedWorks.has(key)) continue;
    if (!candidates.has(key)) candidates.set(key, []);
    const editions = candidates.get(key);
    if (editions.some(edition => edition.id === item.id)) continue;
    const theme = item.theme || themeFor(item) || item.program;
    if (!theme) continue;
    const creator = normalizeWorkText(item.creator);
    const creatorKey = creator && !/^(unknown|unidentified|anonymous|n a|none)$/.test(creator) ? workKey(creator) : "";
    editions.push({ ...item, theme, workKey: key, creatorKey });
  }
  const films = [];
  const pool = [...candidates.values()];
  for (let start = 0; start < pool.length; start += 6) {
    const resolved = await Promise.all(pool.slice(start, start + 6).map(async editions => {
      for (const item of editions) {
        const available = await resolveOpenFilm(item);
        if (available) return available;
      }
      return null;
    }));
    for (const item of resolved) {
      if (!item) continue;
      const { id, title, sourceTitle, theme, creator, creatorKey, workKey, sourceKind, license, file, media, sourceUrl } = item;
      films.push({
        id, title, sourceTitle, theme, creator, creatorKey, workKey, sourceKind, license,
        ...(file ? { file } : { media, sourceUrl }),
      });
    }
  }
  return films;
}

const ART_FILM_SUBJECTS = '"avant-garde" OR "experimental film" OR "video art" OR surrealism OR dada OR expressionism OR "abstract film" OR "essay film" OR "film poetry"';
const IA_BASE = 'mediatype:movies AND format:"MPEG4" AND NOT collection:prelinger AND ' + PRELINGER_RIGHTS_QUERY;

// Live, rights-gated discovery across the Internet Archive. Every candidate must pass the same blocklists,
// editorial/theme gates and a real playback check as the saved catalog, so breadth never means slop.
async function discoverLane(query, sourceKind, program, page, sort) {
  const params = new URLSearchParams({ q: query, rows: "60", page: String(page), "sort[]": sort, output: "json" });
  for (const field of ["identifier", "title", "subject", "description", "creator", "collection", "licenseurl", "downloads"]) params.append("fl[]", field);
  return cachedResult("lane/" + encodeURIComponent([sourceKind, program, page, sort, query].join("|")), 900, async () => {
    const data = await fetchJson("https://archive.org/advancedsearch.php?" + params, 3600);
    return parseOpenRecords(data?.response?.docs || [], sourceKind, program);
  });
}

async function liveDiscover(excludedIds) {
  const rand = max => 1 + Math.floor(Math.random() * max);
  const programs = shuffle(PRELINGER_PROGRAMS).slice(0, 3);
  const lanes = [
    ...programs.map(([program, clause]) => discoverLane(
      ["mediatype:movies", "collection:prelinger", PRELINGER_RIGHTS_QUERY, clause].join(" AND "),
      "prelinger", program, rand(6), "downloads desc")),
    discoverLane(IA_BASE + " AND subject:(" + ART_FILM_SUBJECTS + ")", "internet-archive", "", rand(2), "downloads desc"),
    discoverLane("mediatype:movies AND collection:(feature_films OR silent_films) AND NOT collection:prelinger AND " + PRELINGER_RIGHTS_QUERY + " AND avg_rating:[3.5 TO 5] AND num_reviews:[2 TO *]",
      "internet-archive", "", rand(10), "downloads desc"),
    discoverLane("mediatype:movies AND collection:open-film-trust AND " + PRELINGER_RIGHTS_QUERY, "open-film-trust", "INDEPENDENCE", rand(2), "downloads desc"),
  ];
  const seen = new Set();
  const candidates = [];
  for (const item of shuffle((await Promise.all(lanes)).flat())) {
    const key = filmWorkKey(item, true);
    const theme = themeFor(item) || item.program;
    if (!theme || seen.has(key) || rejectedWorks.has(key) || excludedIds.has(item.id) || excludedIds.has(key)) continue;
    seen.add(key);
    const creator = normalizeWorkText(item.creator);
    candidates.push({ ...item, theme, workKey: key, creatorKey: creator && !/^(unknown|unidentified|anonymous|n a|none)$/.test(creator) ? workKey(creator) : "" });
  }
  const verified = [];
  for (let i = 0; i < Math.min(candidates.length, 12); i += 12) {
    const batch = await Promise.all(candidates.slice(i, i + 12).map(item => resolveOpenFilm(item)));
    verified.push(...batch.filter(Boolean));
  }
  return verified;
}

const SNAPSHOT_URL = "https://raw.githubusercontent.com/Pabra2001/cirkular/open-tv-data/films-v2.json";

async function publishedTvCatalog(requestUrl) {
  const localCatalogUrl = requestUrl ? new URL("/tv-catalog.json", requestUrl).href : "";
  const [remote, local] = await Promise.all([
    cachedResult("published-v2", 900, () => fetchJson(SNAPSHOT_URL, 2600)),
    localCatalogUrl ? cachedResult("local-tv-v1", 900, () => fetchJson(localCatalogUrl, 1500)) : null,
  ]);
  const merged = [];
  const seen = new Set();
  for (const list of [local, remote]) {
    if (!Array.isArray(list)) continue;
    for (const film of list) {
      if (!film?.id || seen.has(film.id)) continue;
      seen.add(film.id);
      merged.push(film);
    }
  }
  return merged.length ? merged : seed;
}

export async function onRequestGet({ request, waitUntil }) {
  const url = new URL(request.url);

  // 1. Fresh, deep, zero-junk avant-garde / cinema / video-art discovery
  if (url.searchParams.get("list") === "1") {
    const requested = Number(url.searchParams.get("count"));
    const target = Number.isInteger(requested) && requested >= 1 && requested <= MAX_LINEUP_SIZE
      ? requested : DEFAULT_LINEUP_SIZE;
    const excludedThemes = new Set((url.searchParams.get("themes") || "").split(",").slice(0, MAX_LINEUP_SIZE - 1));
    const excludedCreators = new Set((url.searchParams.get("creators") || "").split(",").slice(0, MAX_LINEUP_SIZE - 1));
    const excludeParam = url.searchParams.get("exclude") || "";
    const excludedIds = new Set(
      excludeParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(-540)
    );

    for (const film of LEGACY_CHANNELS) {
      if (excludedIds.has(film.id)) {
        excludedIds.add(filmWorkKey(film));
        excludedIds.add(filmWorkKey(film, true));
      }
    }

    const livePromise = liveDiscover(excludedIds).catch(() => []);
    const live = await Promise.race([livePromise, new Promise(resolve => setTimeout(() => resolve([]), 4000))]);
    // A slow first pull keeps verifying in the background so the next open finds it cached.
    if (!live.length) waitUntil?.(livePromise);
    const stored = await publishedTvCatalog(request.url);
    const liveIds = new Set(live.map(film => film.id));
    const catalog = [...live, ...stored.filter(film => !liveIds.has(film.id))];
    const groups = new Map();
    for (const film of shuffle(catalog)) {
      if (excludedIds.has(film.id) || excludedIds.has(film.workKey) || rejectedWorks.has(film.workKey)) continue;
      const fixed = openVideoById.get(film.id);
      const external = fixed ? { ...film, media: fixed.media, sourceUrl: fixed.sourceUrl, license: fixed.license } : collectionVideo(film);
      if (external?.media.endsWith(".webm") && url.searchParams.get("webm") === "0") continue;
      if (!external && (!film.file || !openLicense(film.license, film.sourceKind) || !["prelinger", "open-film-trust", "internet-archive"].includes(film.sourceKind))) continue;
      const item = external || film;
      if (!groups.has(item.sourceKind)) groups.set(item.sourceKind, []);
      groups.get(item.sourceKind).push(item);
    }

    // Pool-size-weighted ordering so tiny 3-10 film buckets appear occasionally instead of repeating every pull,
    // while preserving full source diversity when 5 or fewer sources are present.
    const ordered = [];
    const bucketEntries = shuffle([...groups.entries()].map(([kind, list]) => ({ kind, list: [...list] })));
    if (bucketEntries.length <= 5) {
      const maxLen = Math.max(0, ...bucketEntries.map(b => b.list.length));
      for (let i = 0; i < maxLen; i++) {
        for (const b of bucketEntries) if (b.list[i]) ordered.push(b.list[i]);
      }
    } else {
      const queues = bucketEntries.map(b => ({ kind: b.kind, items: b.list, cursor: 0 }));
      let remaining = queues.reduce((sum, q) => sum + q.items.length, 0);
      while (remaining > 0) {
        const active = queues.filter(q => q.cursor < q.items.length);
        const totalWeight = active.reduce((sum, q) => sum + Math.sqrt(q.items.length - q.cursor), 0);
        let roll = Math.random() * totalWeight;
        let chosen = active[active.length - 1];
        for (const q of active) {
          roll -= Math.sqrt(q.items.length - q.cursor);
          if (roll <= 0) { chosen = q; break; }
        }
        ordered.push(chosen.items[chosen.cursor++]);
        remaining -= 1;
      }
    }
    const usedWorks = new Set();
    const usedThemes = new Set();
    const usedCreators = new Set();
    const unique = [];
    const sourceCounts = new Map();
    const sourceCaps = {
      prelinger: 4,
      commons: 1,
      blender: 1,
      "open-film-trust": 1,
      "media-art-institute": 1,
    };
    function hasSourceRoom(item) {
      return (sourceCounts.get(item.sourceKind) || 0) < (sourceCaps[item.sourceKind] || 3);
    }
    function take(item) {
      unique.push(item);
      sourceCounts.set(item.sourceKind, (sourceCounts.get(item.sourceKind) || 0) + 1);
      usedWorks.add(item.workKey);
      usedThemes.add(item.theme);
      if (item.creatorKey) usedCreators.add(item.creatorKey);
    }
    for (const item of ordered) {
      if (!hasSourceRoom(item) || usedWorks.has(item.workKey) || usedThemes.has(item.theme) || excludedThemes.has(item.theme)) continue;
      if (item.creatorKey && (usedCreators.has(item.creatorKey) || excludedCreators.has(item.creatorKey))) continue;
      take(item);
      if (unique.length === target) break;
    }
    // Fill with fresh works on a shared subject before increasing a smaller source's share.
    for (const balance of [true, false]) {
      for (const item of ordered) {
        if (unique.length === target) break;
        if (!usedWorks.has(item.workKey) && (!balance || hasSourceRoom(item))) take(item);
      }
    }

    const channels = shuffle(unique).map((item, idx) => {
      const num = String(idx + 1).padStart(2, "0");
      return {
        id: num, identifier: item.id, workKey: item.workKey, creatorKey: item.creatorKey, theme: item.theme,
        label: `CH.${num} / ${item.title}`,
        source: SOURCE_NAMES[item.sourceKind],
        sourceUrl: item.sourceUrl || `https://archive.org/details/${encodeURIComponent(item.id)}`,
        credit: item.creator, licenseUrl: item.license,
        ...(item.media ? { captioned: false } : {}),
        src: item.media ? `/api/tv?open=${encodeURIComponent(item.id)}`
          : `/api/tv?id=${encodeURIComponent(item.id)}&file=${encodeURIComponent(item.file)}`,
      };
    });
    return Response.json({ channels }, {
      headers: { "access-control-allow-origin": "*", "cache-control": "no-store" }
    });
  }

  // Existing Internet Archive links and the reviewed outside-source media share the native player.
  const externalId = url.searchParams.get("open");
  let id = url.searchParams.get("id");
  if (!id) {
    const chParam = Number(url.searchParams.get("ch"));
    const fbIdx = Number.isFinite(chParam) && chParam >= 1 && chParam <= LEGACY_CHANNELS.length ? chParam - 1 : 0;
    id = LEGACY_CHANNELS[fbIdx].id;
  }
  const directFile = url.searchParams.get("file");
  let resolved;
  if (externalId) {
    const fixed = openVideoById.get(externalId);
    const catalog = !fixed && /^(?:oi|wm)-\d{1,12}$/.test(externalId) ? await publishedTvCatalog() : [];
    const item = fixed || collectionVideo(catalog.find(film => film.id === externalId));
    resolved = item ? { mp4: item.media, srt: "" } : null;
  } else if (directFile && !url.searchParams.get("subs") && /^[A-Za-z0-9._-]{2,120}$/.test(id)) {
    resolved = {
      mp4: `https://archive.org/download/${encodeURIComponent(id)}/${encodeURIComponent(directFile)}`,
      srt: "",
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

  const headers = new Headers({ "User-Agent": UA });
  const range = request.headers.get("range");
  if (range) headers.set("range", range);

  // Fetch explicit byte ranges from the archive instead of reusing an edge-cached full response.
  const upstream = await fetch(resolved.mp4, {
    headers, redirect: externalId ? "manual" : "follow", ...(range ? { cache: "no-store" } : {}),
  }).catch(() => null);
  if (!upstream || (externalId && upstream.status >= 300 && upstream.status < 400)) {
    await upstream?.body?.cancel().catch(() => {});
    return new Response("Stream temporarily unavailable", { status: 502, headers: { "cache-control": "no-store" } });
  }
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
