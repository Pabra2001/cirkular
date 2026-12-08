const UA = "CIRKULAR-TV/3.0 (https://cirkular.pages.dev)";

const FALLBACK_CHANNELS = [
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
  "how to ", "tutorial", "unboxing", "vlog", "tiktok", "shorts compilation"
].join("|"), "i");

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

// The series synopsis identifies the rivalry as the premise of these shorts.
// https://press.wbd.com/sg/media-release/cartoon-network/wbd-unveils-new-tom-and-jerry-series-set-asia
const ARCHIVE_THEME_OVERRIDES = new Map([
  ["tom-and-jerry-in-singapore", "RIVALRY"],
  ["t-js-ep.-02-skys-the-limit", "RIVALRY"],
  ["tj-singapore-special-shorts", "RIVALRY"]
]);

// Match what a synopsis or subject heading says the work explores, across story and form.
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
  ["DISTORTION", /\b(?:distort(?:ed|ion|ions|ing)|warped|warping|deformation)\b/gi],
  ["INTERFERENCE", /\b(?:interference|signal noise|feedback loops?|cross[- ]talk)\b/gi],
  ["ILLUSION", /\b(?:illusions?|misperception|hallucinations?|optical tricks?)\b/gi],
  ["REPETITION", /\b(?:repetition|repeating patterns?|repeated gestures?|cycles? of repetition)\b/gi],
  ["GEOMETRY", /\b(?:geometry|geometric forms?|symmetry|tessellation|geometric patterns?)\b/gi],
  ["RHYTHM", /\b(?:rhythms?|rhythmic|syncopation|polyrhythms?)\b/gi],
  ["IMPROVISATION", /\b(?:improvis(?:ation|ations|e|ed|ing)|free jazz|spontaneous composition)\b/gi],
  ["AFTERIMAGES", /\b(?:afterimages?|optography|retinal images?|visual persistence)\b/gi],
  ["LUMINOSITY", /\b(?:luminosity|luminous|light and shadow|phosphorescence)\b/gi],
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
  ["HANDWORK", /\b(?:handwork|manual craft|hand[- ]woven textiles?|weaving by hand|hand[- ]stitched)\b/gi],
  ["MACHINERY", /\b(?:machinery|automated assembly|assembly lines?|mechanisation|mechanization|industrial machines?)\b/gi],
  ["COLLAGE", /\b(?:collages?|found[- ]footage montage|cut[- ]up technique|photomontages?)\b/gi],
  ["CHOREOGRAPHY", /\b(?:choreograph(?:y|ic|ed)|coreografia|movement scores?|movement in unison|gestural scores?)\b/gi],
  ["DURATION", /\b(?:duration|durational|long takes?|real[- ]time observation|time passing in a single shot)\b/gi],
  ["ATTENTION", /\b(?:attention|sustained looking|close observation|trained attention|ways of looking)\b/gi],
  ["SILENCE", /\b(?:silence|silencio|enforced silence|wordlessness|silence as a form)\b/gi],
  ["LISTENING", /\b(?:listening|deep listening|acoustic attention|active listening|listening practices?)\b/gi],
  ["TRANSLATION", /\b(?:translation|traduccion|traducao|mistranslation|untranslatability|between languages)\b/gi],
  ["EMBODIMENT", /\b(?:embodiment|bodily autonomy|physical agency|bodily memory|lived experience of the body)\b/gi],
  ["DISGUISE", /\b(?:disguises?|masquerades?|costume as camouflage|concealing (?:one's|their) identity)\b/gi],
  ["GRAVITY", /\b(?:gravity|weightlessness|suspended bodies|defying gravity|microgravity)\b/gi],
  ["SCALE", /\b(?:changes? of scale|shifts? in scale|miniatures against|sense of scale|microscopic worlds?)\b/gi],
  ["EROSION", /\b(?:erosion|eroding landscapes?|coastal loss|wearing away of|weathering and decay)\b/gi],
];

function normalizeClues(text = "") {
  return text.normalize("NFKD").replace(/\p{M}/gu, "").replace(/[’‘]/g, "'").replace(/[‐‑–—]/g, "-");
}

function themeFor({ id, sourceTitle, title, subjects, description }) {
  const key = id.toLowerCase();
  const curated = FALLBACK_CHANNELS.find((channel) => channel.id.toLowerCase() === key);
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
  return theme;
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
  const cacheUrl = `https://cirkular.internal/ia-tv-lane/v2/${encodeURIComponent(`${sourceKind}|${sort}|${page}|${query.slice(0, 80)}`)}`;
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
  const data = await fetchJson(url, 6800);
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

function parseArchiveDocs(docs, sourceKind) {
  const flatten = (val) => (Array.isArray(val) ? val.join(" ") : String(val || ""));
  return (docs || [])
    .filter((d) => {
      if (!d?.identifier || !d?.title || !/^[A-Za-z0-9._-]{2,100}$/.test(d.identifier)) return false;
      const meta = `${d.identifier} ${d.title} ${flatten(d.subject)} ${flatten(d.creator)} ${flatten(d.description).slice(0, 260)}`;
      return !BLOCK_RE.test(meta);
    })
    .map((d) => ({
      id: d.identifier,
      title: String(d.title).replace(/\s+/g, " ").trim().toUpperCase().slice(0, 42),
      sourceTitle: String(d.title),
      subjects: Array.isArray(d.subject) ? d.subject.join("; ") : flatten(d.subject),
      creator: flatten(d.creator),
      date: String(d.date || ""),
      description: flatten(d.description).replace(/<[^>]+>|https?:\/\/\S+/gi, " ").replace(/\s+/g, " ").trim().slice(0, 1800),
      sourceKind
    }));
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);

  // 1. Fresh, deep, zero-junk avant-garde / cinema / video-art discovery
  if (url.searchParams.get("list") === "1") {
    const excludeParam = url.searchParams.get("exclude") || "";
    const excludedIds = new Set(
      excludeParam
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 300)
    );

    try {
      // Keep Solr queries lean (1-2 clauses, no bloated NOT subject chains — BLOCK_RE filters client-side in 0.01ms)
      // and run ONLY 2 parallel Archive.org searches so Archive.org never rate-throttles concurrent queries!
      const groupA = pickOne(AUTEUR_GROUPS);
      const creatorClause = groupA.map((name) => `"${name}"`).join(" OR ");

      const LANE_A_OPTIONS = [
        () => queryArchiveLane(
          `mediatype:movies AND format:"MPEG4" AND (creator:(${creatorClause}) OR title:(${creatorClause})) AND NOT collection:prelinger`,
          "auteur",
          { rows: 48, maxPage: 2, sorts: ["downloads desc", "avg_rating desc"] }
        ),
        () => queryArchiveLane(
          `mediatype:movies AND format:"MPEG4" AND subject:("experimental film" OR "avant-garde") AND NOT collection:prelinger`,
          "experimental",
          { rows: 48, maxPage: 30 }
        ),
        () => queryArchiveLane(
          `mediatype:movies AND format:"MPEG4" AND subject:("art film" OR "french new wave" OR "surrealism" OR "dada") AND NOT collection:prelinger`,
          "arthouse",
          { rows: 48, maxPage: 22 }
        )
      ];

      const LANE_B_OPTIONS = [
        () => queryArchiveLane(
          `mediatype:movies AND format:"MPEG4" AND subject:"video art" AND NOT collection:prelinger`,
          "videoArt",
          { rows: 48, maxPage: 45 }
        ),
        () => queryArchiveLane(
          `mediatype:movies AND format:"MPEG4" AND subject:("experimental animation" OR "stop motion" OR "abstract animation") AND NOT collection:prelinger`,
          "animation",
          { rows: 48, maxPage: 30 }
        ),
        () => queryArchiveLane(
          `mediatype:movies AND format:"MPEG4" AND subject:("avant garde" OR "underground film" OR "visual poetry") AND NOT collection:prelinger`,
          "experimental",
          { rows: 48, maxPage: 24 }
        )
      ];

      const [laneA, laneB] = await Promise.all([
        pickOne(LANE_A_OPTIONS)(),
        pickOne(LANE_B_OPTIONS)()
      ]);

      // Interleave both lanes cleanly while honoring seen-exclusions and strict title-stem / creator diversity
      const lanes = [shuffle(laneA), shuffle(laneB)];
      const unseenCandidates = [];
      const seenOverflow = [];
      const pickedIds = new Set();
      const pickedTitles = new Set();
      const creatorCounts = new Map();

      const titleStemKey = (t) =>
        String(t || "")
          .replace(/[\s_\-#.()]*\d+[\s_\-#.()]*$/g, "")
          .replace(/[^A-Z0-9]/g, "")
          .slice(0, 16);

      let progress = true;
      while (progress) {
        progress = false;
        for (const lane of lanes) {
          while (lane.length) {
            const item = lane.shift();
            if (!item?.id) continue;
            const theme = themeFor(item);
            if (!theme) continue;
            const tKey = titleStemKey(item.title);
            if (pickedIds.has(item.id) || (tKey && pickedTitles.has(tKey))) continue;
            const cKey = item.creator.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 24);
            if (cKey && (creatorCounts.get(cKey) || 0) >= 1) continue;

            pickedIds.add(item.id);
            if (tKey) pickedTitles.add(tKey);
            if (cKey) creatorCounts.set(cKey, (creatorCounts.get(cKey) || 0) + 1);

            if (excludedIds.has(item.id)) {
              seenOverflow.push({ ...item, theme });
            } else {
              unseenCandidates.push({ ...item, theme });
              progress = true;
              break;
            }
          }
        }
      }

      // Give each theme one playability check before using spare checks on alternates.
      const firstByTheme = new Map();
      const alternates = [];
      for (const item of [...unseenCandidates, ...seenOverflow]) {
        if (firstByTheme.has(item.theme)) alternates.push(item);
        else firstByTheme.set(item.theme, item);
      }
      const toResolve = [...firstByTheme.values(), ...alternates].slice(0, 16);
      const resolvedPool = await Promise.all(
        toResolve.map(async (item) => {
          const info = await resolveMp4Url(item.id);
          return info ? { ...item, file: info.file } : null;
        })
      );

      const unique = [];
      const finalIds = new Set();
      const finalTitles = new Set();
      const finalThemes = new Set();
      const titleKey = (title) => title.replace(/[^A-Z0-9]/g, "").slice(0, 22);
      const curatedTitleThemes = new Map(FALLBACK_CHANNELS.map((item) => [titleKey(item.title), item.tag]));
      const addFinal = (item) => {
        if (!item) return false;
        const theme = item.theme ?? item.tag;
        const tKey = titleKey(item.title);
        const curatedTheme = curatedTitleThemes.get(tKey);
        if (!theme || finalThemes.has(theme) || finalIds.has(item.id) || (tKey && finalTitles.has(tKey))) return false;
        if (curatedTheme && curatedTheme !== theme) return false;
        finalIds.add(item.id);
        if (tKey) finalTitles.add(tKey);
        finalThemes.add(theme);
        unique.push({ ...item, theme });
        return true;
      };

      for (const item of resolvedPool) {
        if (unique.length >= 12) break;
        addFinal(item);
      }
      // Fill remaining slots if discovery didn't find enough playable films.
      const freshFallbacks = shuffle(FALLBACK_CHANNELS.filter((c) => !excludedIds.has(c.id)));
      const restFallbacks = shuffle(FALLBACK_CHANNELS.filter((c) => excludedIds.has(c.id)));
      for (const item of [...freshFallbacks, ...restFallbacks]) {
        if (unique.length >= 12) break;
        addFinal(item);
      }

      const combined = shuffle(unique).slice(0, 12);

      const channels = combined.map((c, idx) => {
        const num = String(idx + 1).padStart(2, "0");
        const fileParam = c.file ? `&file=${encodeURIComponent(c.file)}` : "";
        return {
          id: num,
          identifier: c.id,
          theme: c.theme,
          label: `CH.${num} / ${c.title}`,
          src: `/api/tv?id=${encodeURIComponent(c.id)}${fileParam}`
        };
      });

      return new Response(JSON.stringify({ channels }), {
        status: 200,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "access-control-allow-origin": "*",
          "cache-control": "no-store"
        }
      });
    } catch {
      const channels = shuffle(FALLBACK_CHANNELS).slice(0, 12).map((c, idx) => {
        const num = String(idx + 1).padStart(2, "0");
        return {
          id: num,
          identifier: c.id,
          theme: c.tag,
          label: `CH.${num} / ${c.title}`,
          src: `/api/tv?id=${encodeURIComponent(c.id)}`
        };
      });
      return new Response(JSON.stringify({ channels }), {
        status: 200,
        headers: {
          "content-type": "application/json; charset=utf-8",
          "access-control-allow-origin": "*",
          "cache-control": "no-store"
        }
      });
    }
  }

  // 2. Stream any resolved Internet Archive identifier (also honor legacy ?ch= gracefully)
  let id = url.searchParams.get("id");
  if (!id) {
    const chParam = Number(url.searchParams.get("ch"));
    const fbIdx = Number.isFinite(chParam) && chParam >= 1 && chParam <= FALLBACK_CHANNELS.length ? chParam - 1 : 0;
    id = FALLBACK_CHANNELS[fbIdx].id;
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
