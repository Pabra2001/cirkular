import { normalizeWorkText, workKey } from "../_shared/work-key.js";

const UA = "CIRKULAR-TV/3.0 (https://cirkular.pages.dev)";
const DEFAULT_LINEUP_SIZE = 12;
const MAX_LINEUP_SIZE = 14;
const MAX_PLAYABILITY_CHECKS = 36;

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

// Curated filmmaker/artist groups for strict creator:/title: Archive.org discovery
const AUTEUR_GROUPS = [
  ['Maya Deren', 'Man Ray', 'Luis Bunuel', 'Jean Cocteau', 'Marcel Duchamp', 'Fernand Leger'],
  ['Stan Brakhage', 'Kenneth Anger', 'Jonas Mekas', 'Bruce Conner', 'Nam June Paik', 'Oskar Fischinger'],
  ['Chris Marker', 'Agnes Varda', 'Jean-Luc Godard', 'Andrei Tarkovsky', 'Jean Vigo', 'Dziga Vertov'],
  ['Derek Jarman', 'Chantal Akerman', 'Norman McLaren', 'Len Lye', 'Hans Richter', 'Rene Clair'],
  ['Bill Viola', 'Steina Vasulka', 'Woody Vasulka', 'Peter Campus', 'Gary Hill', 'Tony Oursler'],
  ['Akira Kurosawa', 'Yasujiro Ozu', 'Federico Fellini', 'Michelangelo Antonioni', 'Ingmar Bergman', 'Francois Truffaut'],
  ['Louis Malle', 'Vera Chytilova', 'Sergei Parajanov', 'Wim Wenders', 'Werner Herzog', 'Carl Theodor Dreyer'],
  ['Robert Bresson', 'Eric Rohmer', 'Jacques Rivette', 'Jacques Demy', 'Alain Resnais', 'Marguerite Duras'],
  ['Luchino Visconti', 'Vittorio De Sica', 'Roberto Rossellini', 'Mario Bava', 'Dario Argento', 'Elio Petri'],
  ['Jan Svankmajer', 'Jiri Trnka', 'Karel Zeman', 'Bela Tarr', 'Krzysztof Kieslowski', 'Andrzej Zulawski'],
  ['Michael Snow', 'Hollis Frampton', 'Paul Sharits', 'Tony Conrad', 'Harry Smith', 'Jordan Belson'],
  ['Shirley Clarke', 'Barbara Hammer', 'Carolee Schneemann', 'Martha Rosler', 'Joan Jonas', 'Pipilotti Rist'],
  ['Vito Acconci', 'Bruce Nauman', 'John Baldessari', 'Gordon Matta-Clark', 'Richard Serra', 'Robert Smithson'],
  ['Satyajit Ray', 'Ritwik Ghatak', 'Ousmane Sembene', 'Youssef Chahine', 'Abbas Kiarostami', 'Jafar Panahi'],
  ['Edward Yang', 'Hou Hsiao-hsien', 'Tsai Ming-liang', 'Hiroshi Teshigahara', 'Kenji Mizoguchi', 'Seijun Suzuki'],
  ['Guy Debord', 'Harun Farocki', 'Ulrike Ottinger', 'Ana Mendieta', 'Dara Birnbaum', 'Tacita Dean'],
  ['Lillian Schwartz', 'Larry Cuba', 'Otto Piene', 'John Whitney', 'James Whitney', 'Stan VanDerBeek']
];

const ART_FILM_SUBJECTS = [
  "experimental film", "avant-garde", "art film", "video art", "visual poetry",
  "experimental animation", "abstract animation", "surrealism",
];

const DISCOVERY_THEMES = [
  ["memory", "dreaming", "grief", "mourning", "mortality", "spirituality", "ritual", "metamorphosis"],
  ["kinship", "intimacy", "romance", "longing", "rivalry", "friendship", "betrayal", "reconciliation"],
  ["identity", "alienation", "displacement", "colonialism", "solidarity", "resistance", "dissent", "censorship"],
  ["surveillance", "propaganda", "consumerism", "automation", "ecology", "labor", "confinement", "warfare"],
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
  "prelinger", "world'?s fair", "army nurse", "jr\\.?\\s*the\\s*raindrop", "american revolution",
  "coronet", "encyclopaedia britannica", "u\\.?s\\.?\\s*army", "department of", "promotional dvd",
  "advertising campaign", "dodge motor cars", "burglar's dilemma", "educational film", "safety film",
  "how to ", "tutorial", "unboxing", "vlog", "tiktok", "shorts compilation",
  "character breakdown", "filmography:", "film analysis", "video essay", "trivia quiz"
].join("|"), "i");

const BLOCK_TITLE_RE = /\b(?:tribute video|fan edit|supercut|season\s+\d+|excerpt|medley|remix|speed[ -]?paint|recites|set to song|soundtrack|character lore|backstory|full episode|prologue: a poem in images|ritual murder revisited|lyric video|adult swim dreams)\b/i;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function randInt(min, max) {
  return min + Math.floor(Math.random() * Math.max(1, max - min + 1));
}

function pickOne(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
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

async function resolveMp4Url(identifier, requestedFile) {
  if (!/^[A-Za-z0-9._-]{2,120}$/.test(identifier)) return null;
  const cacheKey = requestedFile ? `${identifier}/${requestedFile}` : identifier;
  if (MP4_CACHE.has(cacheKey)) return MP4_CACHE.get(cacheKey);
  try {
    const data = await fetchJson(`https://archive.org/metadata/${encodeURIComponent(identifier)}/files`, 3500);
    const files = data?.result || [];
    if (!files.length) return null;

    const allMp4s = files.filter((f) => /\.mp4$/i.test(f.name || ""));
    if (!allMp4s.length) return null;

    // Prefer clean non-.ia.mp4 H.264 derivatives in the streamable sweet spot (3MB–240MB):
    // skips 400KB promos/bumpers inside multi-file bundles AND skips 1.8GB stalls on mobile!
    const cleanMp4s = allMp4s.filter((f) => !/\.ia\.mp4$/i.test(f.name));
    const pool = cleanMp4s.length ? cleanMp4s : allMp4s;

    let mp4 = null;
    if (requestedFile) {
      mp4 = files.find((f) => f.name === requestedFile && /\.mp4$/i.test(f.name));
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
      mp4 = sweetSpot[Math.floor(sweetSpot.length / 2)]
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

async function queryArchiveLane(query, sourceKind, { rows = 48, maxPage = 25, sorts = ["downloads desc", "avg_rating desc", "week desc", "publicdate desc"] } = {}) {
  const sort = pickOne(sorts);
  const page = randInt(1, maxPage);
  const url =
    `https://archive.org/advancedsearch.php?q=${encodeURIComponent(query)}` +
    `&fl[]=identifier&fl[]=title&fl[]=subject&fl[]=description&fl[]=creator&fl[]=date` +
    `&rows=${rows}&page=${page}&sort[]=${encodeURIComponent(sort)}&output=json`;
  const cacheUrl = `https://cirkular.internal/ia-tv-lane/v5/${encodeURIComponent(`${sourceKind}|${sort}|${page}|${rows}|${query}`)}`;
  const cache = typeof caches !== "undefined" ? caches.default : null;
  if (cache) {
    try {
      const hit = await cache.match(cacheUrl);
      if (hit) {
        const cached = await hit.json();
        if (Array.isArray(cached) && cached.length) return cached;
      }
    } catch {}
  }
  const data = await fetchJson(url, 3200);
  const parsed = parseArchiveDocs(data?.response?.docs || [], sourceKind);
  if (cache && parsed.length) {
    await cache.put(
      cacheUrl,
      new Response(JSON.stringify(parsed), {
        headers: { "content-type": "application/json", "cache-control": "public, max-age=900" }
      })
    ).catch(() => {});
  }
  return parsed;
}

const TITLE_EMOJI = /\p{RGI_Emoji}|[#*0-9]\u20E3|[[\p{Emoji}&&\p{Extended_Pictographic}]--[©®™]]/v;
const titleGraphemes = new Intl.Segmenter();

function normalizeArchiveTitle(title) {
  return Array.from(titleGraphemes.segment(String(title)), ({ segment }) =>
    TITLE_EMOJI.test(segment) ? "" : segment
  ).join("").replace(/\s+/g, " ").trim().toUpperCase().slice(0, 42);
}

function parseArchiveDocs(docs, sourceKind) {
  const flatten = (val) => (Array.isArray(val) ? val.join(" ") : String(val || ""));
  return (docs || [])
    .filter((d) => {
      if (!d?.identifier || !d?.title || !/^[A-Za-z0-9._-]{2,100}$/.test(d.identifier)) return false;
      const meta = `${d.identifier} ${d.title} ${flatten(d.subject)} ${flatten(d.creator)} ${flatten(d.description).slice(0, 260)}`;
      return !BLOCK_TITLE_RE.test(d.title) && !BLOCK_RE.test(meta);
    })
    .map((d) => ({
      id: d.identifier,
      title: normalizeArchiveTitle(d.title),
      sourceTitle: String(d.title),
      subjects: Array.isArray(d.subject) ? d.subject.join("; ") : flatten(d.subject),
      creator: flatten(d.creator),
      date: String(d.date || ""),
      description: flatten(d.description).replace(/<[^>]+>|https?:\/\/\S+/gi, " ").replace(/\s+/g, " ").trim().slice(0, 1800),
      sourceKind
    }))
    .filter((item) => item.title);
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
    .replace(/\s*[([\-–—]\s*(?:(?:full |restored |remastered |colorized |complete )?version|\d{3,4}p|4k|hd|sd|trailer|with english subtitles|eng sub|english dub|digitally restored|restored)\s*[)\]]?\s*$/gi, "")
    .replace(/\s*\((?:18|19|20)\d{2}\)\s*$/g, "");
}

export async function onRequestGet({ request }) {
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

    let channels = [];
    try {
      const creatorClause = pickOne(AUTEUR_GROUPS).map((name) => `"${name}"`).join(" OR ");
      const subjectClause = ART_FILM_SUBJECTS.map((subject) => `"${subject}"`).join(" OR ");
      const media = 'mediatype:movies AND format:"MPEG4" AND NOT collection:prelinger';
      const artFilm = `subject:(${subjectClause})`;
      const screenedFilm = `(${artFilm} OR collection:(feature_films OR silent_films))`;
      const themeLanes = shuffle(DISCOVERY_THEMES).map((terms) => {
        const clause = terms.map((term) => `"${term}"`).join(" OR ");
        return () => queryArchiveLane(
          `${media} AND ${screenedFilm} AND (subject:(${clause}) OR description:(${clause}))`,
          "theme", { rows: 128, maxPage: 3 }
        );
      });
      const archiveLanes = shuffle([
        () => queryArchiveLane(`${media} AND ${artFilm}`, "artFilm", { rows: 128, maxPage: 20 }),
        () => queryArchiveLane(`${media} AND (creator:(${creatorClause}) OR title:(${creatorClause}))`,
          "auteur", { rows: 100, maxPage: 2, sorts: ["downloads desc", "avg_rating desc"] }),
        () => queryArchiveLane(`${media} AND collection:(feature_films OR silent_films)`,
          "cinema", { rows: 128, maxPage: 20, sorts: ["downloads desc", "avg_rating desc", "date asc"] }),
      ]);

      const candidates = new Map();
      const candidateThemes = new Set();
      for (const round of [
        [archiveLanes[0], themeLanes[0], themeLanes[1]],
        [...archiveLanes.slice(1), ...themeLanes.slice(2)],
      ]) {
        const batches = await Promise.all(round.map((search) => search()));
        for (const item of shuffle(batches.flat())) {
          if (excludedIds.has(item.id) || candidates.has(item.id)) continue;
          const theme = themeFor(item);
          if (!theme || excludedThemes.has(theme)) continue;
          const key = filmWorkKey(item, true);
          if (excludedIds.has(key) || excludedIds.has(filmWorkKey(item))) continue;
          const creator = normalizeWorkText(item.creator);
          const creatorKey = creator ? workKey(creator) : "";
          if (creatorKey && excludedCreators.has(creatorKey)) continue;
          candidates.set(item.id, { ...item, workKey: key, theme, creatorKey });
          candidateThemes.add(theme);
        }
        if (candidateThemes.size >= Math.max(6, target * 2)) break;
      }

      // Check at least one film per theme before spending spare checks on alternate uploads.
      const firstByTheme = new Map();
      const alternates = [];
      for (const item of candidates.values()) {
        if (firstByTheme.has(item.theme)) alternates.push(item);
        else firstByTheme.set(item.theme, item);
      }
      const checks = Math.min(MAX_PLAYABILITY_CHECKS, Math.max(DEFAULT_LINEUP_SIZE, target * 3));
      const toResolve = [...firstByTheme.values(), ...alternates].slice(0, checks);
      const resolvedPool = await Promise.all(
        toResolve.map(async (item) => {
          const info = await resolveMp4Url(item.id);
          return info ? { ...item, file: info.file } : null;
        })
      );

      const unique = [];
      const usedWorks = new Set();
      const usedThemes = new Set();
      const usedCreators = new Set();
      for (const item of resolvedPool) {
        if (!item || usedWorks.has(item.workKey) || usedThemes.has(item.theme)) continue;
        if (item.creatorKey && usedCreators.has(item.creatorKey)) continue;
        unique.push(item);
        usedWorks.add(item.workKey);
        usedThemes.add(item.theme);
        if (item.creatorKey) usedCreators.add(item.creatorKey);
        if (unique.length >= target) break;
      }

      channels = shuffle(unique).map((item, idx) => {
        const num = String(idx + 1).padStart(2, "0");
        return {
          id: num,
          identifier: item.id,
          workKey: item.workKey,
          creatorKey: item.creatorKey,
          theme: item.theme,
          label: `CH.${num} / ${item.title}`,
          src: `/api/tv?id=${encodeURIComponent(item.id)}&file=${encodeURIComponent(item.file)}`
        };
      });
    } catch {
      // Discovery may be unavailable. Legacy channels are only for explicit legacy channel links.
    }
    return Response.json({ channels }, {
      headers: { "access-control-allow-origin": "*", "cache-control": "no-store" }
    });
  }

  // 2. Stream any resolved Internet Archive identifier (also honor legacy ?ch= gracefully)
  let id = url.searchParams.get("id");
  if (!id) {
    const chParam = Number(url.searchParams.get("ch"));
    const fbIdx = Number.isFinite(chParam) && chParam >= 1 && chParam <= LEGACY_CHANNELS.length ? chParam - 1 : 0;
    id = LEGACY_CHANNELS[fbIdx].id;
  }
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
