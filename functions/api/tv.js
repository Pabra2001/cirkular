const UA = "CIRKULAR-TV/3.0 (https://cirkular.pages.dev)";

const FALLBACK_CHANNELS = [
  { id: "un-chien-andalou_1929", title: "BUÑUEL & DALÍ — UN CHIEN ANDALOU", tag: "SURREALIST CINEMA" },
  { id: "Meshes_Of_The_Afternoon_Maya_Deren", title: "MAYA DEREN — MESHES OF THE AFTERNOON", tag: "TRANCE FILM" },
  { id: "BalletMecanique_1924_Man_Ray_Fernand_Leger_Dudley_Murphy_DADA_Visual_Poetry", title: "MAN RAY & LÉGER — BALLET MÉCANIQUE", tag: "DADA CINEMA" },
  { id: "le-sang-dun-poete-aka-the-blood-of-a-poet_1930", title: "JEAN COCTEAU — BLOOD OF A POET", tag: "POETIC SURREALISM" },
  { id: "ChelovekskinoapparatomManWithAMovieCamera", title: "DZIGA VERTOV — MOVIE CAMERA", tag: "SOVIET MONTAGE" },
  { id: "ArteReneClairwFrancisPicabiaErikSatieEntracte1924", title: "PICABIA & SATIE — ENTR'ACTE", tag: "DADA INTERLUDE" },
  { id: "1016-sam-anemic-cinema-4-184-030", title: "MARCEL DUCHAMP — ANÉMIC CINÉMA", tag: "OPTICAL KINETICS" },
  { id: "Rhythmus21", title: "HANS RICHTER — RHYTHMUS 21", tag: "ABSOLUTE FILM" },
  { id: "Vampyr_201612", title: "CARL DREYER — VAMPYR", tag: "GOTHIC EXPRESSIONISM" },
  { id: "1974SteinaAndWoodyVasulkaNoisefields1974", title: "STEINA & WOODY VASULKA — NOISEFIELDS", tag: "VIDEO SYNTHESIS" },
  { id: "1969OTTOPIENEELECTRICLIGHTBALLET", title: "OTTO PIENE — ELECTRIC LIGHT BALLET", tag: "LIGHT KINETICS" },
  { id: "a-movie-dir.-bruce-conner-1958.", title: "BRUCE CONNER — A MOVIE (1958)", tag: "FOUND FOOTAGE" }
];

// Canonical film-history movement / form tags (real cinema traditions, not generic mood buckets)
const CANONICAL_MOVEMENTS = [
  [/un\s*chien\s*andalou|andalusian\s*dog/i, "SURREALIST CINEMA"],
  [/meshes\s*of\s*the\s*afternoon/i, "TRANCE FILM"],
  [/ballet\s*m[eé]canique/i, "DADA CINEMA"],
  [/blood\s*of\s*a\s*poet|sang\s*d['’]?un\s*po[eè]te/i, "POETIC SURREALISM"],
  [/movie\s*camera|chelovek\s*s\s*kino/i, "SOVIET MONTAGE"],
  [/entr['’]?acte/i, "DADA INTERLUDE"],
  [/an[eé]mic\s*cin[eé]ma/i, "OPTICAL KINETICS"],
  [/rhythmus\s*21/i, "ABSOLUTE FILM"],
  [/\bvampyr\b/i, "GOTHIC EXPRESSIONISM"],
  [/\bstalker\b|\bsolaris\b|\bmirror\b|zerkalo|andrei\s*rublev/i, "POETIC SLOW CINEMA"],
  [/\bpersona\b|seventh\s*seal|wild\s*strawberries/i, "CHAMBER CINEMA"],
  [/breathless|[aà]\s*bout\s*de\s*souffle|contempt|m[eé]pris|pierrot\s*le\s*fou|alphaville/i, "FRENCH NEW WAVE"],
  [/la\s*jet[eé]e|sans\s*soleil/i, "ESSAY FILM"],
  [/cl[eé]o\s*(from|de)\s*5|vagabond|sans\s*toit/i, "LEFT BANK CINEMA"],
  [/jeanne\s*dielman/i, "STRUCTURAL FEMINISM"],
  [/chungking\s*express|in\s*the\s*mood\s*for\s*love|fallen\s*angels/i, "HONG KONG NEW WAVE"],
  [/tokyo\s*story|tokyo\s*monogatari|good\s*morning/i, "SHOMIN-GEKI"],
  [/\brashomon\b|seven\s*samurai|\bikiru\b|high\s*and\s*low/i, "POSTWAR JAPANESE CINEMA"],
  [/eraserhead|mulholland|blue\s*velvet/i, "NEO-SURREALISM"],
  [/\btetsuo\b|964\s*pinocchio/i, "JAPANESE CYBERPUNK"],
  [/\bvideodrome\b|\bcrash\b|\bdead\s*ringers\b/i, "BODY HORROR"],
  [/\bdaisies\b|sedmikr[aá]sky/i, "CZECH NEW WAVE"],
  [/pomegranates|sayat\s*nova/i, "POETIC TABLEAU"],
  [/paris,?\s*texas|wings\s*of\s*desire/i, "NEW GERMAN CINEMA"],
  [/beau\s*travail/i, "SENSORY CINEMA"],
  [/le\s*samoura[iï]|elevator\s*to\s*the\s*gallows|ascenseur/i, "FRENCH NEO-NOIR"],
  [/close[-\s]?up|taste\s*of\s*cherry/i, "IRANIAN NEW WAVE"],
  [/\byi\s*yi\b/i, "TAIWAN NEW CINEMA"],
  [/satantango|s[aá]t[aá]ntang[oó]/i, "SLOW CINEMA"],
  [/l['’]?avventura|blow[-\s]?up/i, "ITALIAN MODERNISM"],
  [/la\s*dolce\s*vita|8\s*1\/2|otto\s*e\s*mezzo/i, "ITALIAN AUTEUR"],
  [/aguirre|fitzcarraldo/i, "ECSTATIC TRUTH"],
  [/\bsuspiria\b|kill\s*baby/i, "ITALIAN GIALLO"],
  [/woman\s*in\s*the\s*dunes/i, "JAPANESE NEW WAVE"],
  [/passion\s*of\s*joan/i, "SILENT TRANSCENDENTAL"],
  [/holy\s*mountain|el\s*topo/i, "PSYCHOMAGIC CINEMA"],
  [/scorpio\s*rising|lucifer\s*rising|demon\s*brother/i, "UNDERGROUND MYTH"],
  [/\bwavelength\b/i, "STRUCTURAL FILM"],
  [/\bkoj?y?aanisqatsi\b/i, "CITY SYMPHONY"],
  [/noisefields|vasulka/i, "VIDEO SYNTHESIS"],
  [/electric\s*light\s*ballet|otto\s*piene/i, "LIGHT KINETICS"],
  [/calculated\s*movements|larry\s*cuba|googolplex|lillian\s*schwartz/i, "COMPUTER ANIMATION"],
  [/a\s*movie.*bruce\s*conner|bruce\s*conner/i, "FOUND FOOTAGE"],
  [/flying\s*luna\s*clipper/i, "PIXEL ANIMATION"],
  [/san\s*yuan\s*li/i, "URBAN DOCUMENTARY"]
];

const AUTEUR_MOVEMENTS = [
  [/maya\s*deren/i, "TRANCE FILM"],
  [/man\s*ray|marcel\s*duchamp|fernand\s*l[eé]ger|picabia|ren[eé]\s*clair/i, "DADA CINEMA"],
  [/bu[nñ]uel|dal[ií]/i, "SURREALIST CINEMA"],
  [/jean\s*cocteau/i, "POETIC SURREALISM"],
  [/stan\s*brakhage|hollis\s*frampton|michael\s*snow|paul\s*sharits|tony\s*conrad/i, "STRUCTURAL FILM"],
  [/kenneth\s*anger/i, "UNDERGROUND CINEMA"],
  [/jonas\s*mekas/i, "DIARY FILM"],
  [/bruce\s*conner|christian\s*marclay/i, "FOUND FOOTAGE"],
  [/nam\s*june\s*paik|steina|woody\s*vasulka|bill\s*viola|peter\s*campus|gary\s*hill/i, "EARLY VIDEO ART"],
  [/oskar\s*fischinger|norman\s*mclaren|len\s*lye|hans\s*richter|harry\s*smith|jordan\s*belson|james\s*whitney/i, "VISUAL MUSIC"],
  [/chris\s*marker|harun\s*farocki|agn[eè]s\s*varda/i, "ESSAY FILM"],
  [/godard|truffaut|rohmer|rivette|resnais|demy|louis\s*malle/i, "FRENCH NEW WAVE"],
  [/tarkovsky/i, "POETIC SLOW CINEMA"],
  [/dziga\s*vertov/i, "SOVIET MONTAGE"],
  [/dreyer|bresson/i, "TRANSCENDENTAL STYLE"],
  [/jodorowsky/i, "PSYCHOMAGIC CINEMA"],
  [/derek\s*jarman/i, "QUEER AVANT-GARDE"],
  [/chantal\s*akerman/i, "STRUCTURAL CINEMA"],
  [/barbara\s*hammer|carolee\s*schneemann|valie\s*export|martha\s*rosler|joan\s*jonas|pipilotti\s*rist|dara\s*birnbaum|ana\s*mendieta/i, "FEMINIST VIDEO ART"],
  [/vito\s*acconci|bruce\s*nauman|chris\s*burden|john\s*baldessari|gordon\s*matta-?clark|richard\s*serra|robert\s*smithson/i, "CONCEPTUAL FILM"],
  [/hito\s*steyerl|ryan\s*trecartin|ed\s*atkins|jon\s*rafman|camille\s*henrot|cao\s*fei|agnieszka\s*polska|c[eé]cile\s*b\.\s*evans/i, "POST-INTERNET VIDEO"],
  [/svankmajer|trnka|karel\s*zeman|chytilov|milos\s*forman/i, "CZECH NEW WAVE"],
  [/satyajit\s*ray|ritwik\s*ghatak/i, "PARALLEL CINEMA"],
  [/semb[eè]ne|mamb[eé]ty/i, "AFRICAN NEW WAVE"],
  [/kiarostami|makhmalbaf|panahi/i, "IRANIAN NEW WAVE"],
  [/edward\s*yang|hou\s*hsiao|tsai\s*ming/i, "TAIWAN NEW CINEMA"],
  [/apichatpong|bela\s*tarr/i, "SLOW CINEMA"],
  [/visconti|de\s*sica|rossellini/i, "ITALIAN NEOREALISM"],
  [/antonioni|fellini|bertolucci|pasolini/i, "ITALIAN MODERNISM"],
  [/argento|mario\s*bava/i, "ITALIAN GIALLO"],
  [/fassbinder|wim\s*wenders|werner\s*herzog|ottinger|schroeter/i, "NEW GERMAN CINEMA"],
  [/mizoguchi|ozu|kurosawa|kobayashi/i, "JAPANESE GOLDEN AGE"],
  [/teshigahara|seijun\s*suzuki|oshima/i, "JAPANESE NEW WAVE"],
  [/almodovar|victor\s*erice|carlos\s*saura/i, "SPANISH AUTEUR"],
  [/glauber\s*rocha/i, "CINEMA NOVO"],
  [/guy\s*debord/i, "SITUATIONIST FILM"],
  [/shirley\s*clarke/i, "NEW AMERICAN CINEMA"],
  [/trinh\s*t\./i, "ETHNOGRAPHIC ESSAY"],
  [/arthur\s*jafa|kahlil\s*joseph|garrett\s*bradley|martine\s*syms|sondra\s*perry/i, "BLACK MOVING IMAGE"],
  [/tacita\s*dean|william\s*kentridge|shirin\s*neshat|isaac\s*julien|steve\s*mcqueen|douglas\s*gordon/i, "GALLERY FILM"]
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

// Junk archival subject tags that should NEVER become channel tags
const JUNK_SUBJECT_RE = new RegExp([
  "^(public domain|archive\\.org|internet archive|video|videos|movie|movies|film|films|cinema|motion picture|short|shorts|short film|short films|feature|feature film|full movie|free|classic|art|arts|visual|media|clip|clips|footage|digital|analog|hd|sd|1080p|720p|480p|240p|mp4|mpeg4|youtube|vimeo|english|french|german|japanese|italian|spanish|russian|color|colour|black and white|b&w|sound|silent|silent movie|silent movies|gen x|millennial|dvd|vhs|tv|television|broadcast|live|reading|documentary|experimental|independent|indie|underground|weird|strange|cool|trippy|psychedelic|abstract|music|song|audio|performance|project|series|episode|part \\d+|vol\\.? \\d+|new york|new york city|usa|united states|america|american|europe|european|france|germany|japan|italy|uk|britain|british|canada|canadian|cb[sc]|bbc|pbs|nyc)$",
  "^\\d{4}s?$",
  "^(19|20)\\d{2}[-–](19|20)\\d{2}$",
  "\\.(mp4|mov|avi|mkv|wmv|flv|mpg|mpeg)$",
  "^(http|www\\.)",
  "\\b(archive|collection|upload|transfer|rip|remaster|restored|subtitle|subtitled|dubbed|english dub|public domain|cc0|creative commons)\\b"
].join("|"), "i");

// High-value film/art movement/form patterns inside Internet Archive subjects & Wikipedia categories
const MOVEMENT_BOOST_RE = /\b(wave|montage|surreal|dada|trance|structural|kinetic|cyberpunk|neorealism|expressionism|giallo|noir|minimal|fluxus|constructiv|futuris|synthesis|feedback|stop[- ]motion|claymation|cutout|animation|cinematography|verite|vérité|essay|diary|found footage|collage|glitch|optography|hyperlapse|time[- ]lapse|psychodrama|tableaux?|symphony|avant[- ]garde|video art|media art|sound art|light art|land art|conceptual|installation|choreography|ethnograph|slow cinema|poetic|expanded cinema|direct film|16mm|super 8|8mm|35mm|cameraless|scratch film|flicker|pixel|computer art|electronic|modular|analog|crt|cathode|projection|shadow play|silhouette|puppet|marionette|opera|butoh|noh|kabuki|punk|post[- ]punk|industrial|ambient|krautrock|dub|drone|brutalis|modernis|bauhaus|situationis|lettris|fluxus|abstract)\b/i;

const STOPWORDS = new Set([
  "the", "and", "for", "with", "from", "that", "this", "into", "over", "under", "about", "after",
  "before", "between", "through", "during", "without", "within", "along", "across", "behind",
  "beyond", "around", "above", "below", "near", "upon", "against", "among", "towards", "toward",
  "made", "make", "making", "film", "films", "movie", "movies", "video", "videos", "short", "feature",
  "directed", "director", "produced", "producer", "starring", "featuring", "presents", "present",
  "work", "works", "piece", "pieces", "part", "edition", "version", "series", "volume", "episode",
  "original", "official", "full", "complete", "rare", "vintage", "classic", "new", "old", "first",
  "second", "third", "last", "final", "early", "late", "best", "great", "little", "big", "long",
  "short", "high", "low", "very", "more", "most", "some", "many", "much", "such", "other", "another",
  "same", "different", "various", "several", "both", "each", "every", "all", "any", "only", "just",
  "also", "even", "still", "well", "back", "down", "here", "there", "where", "when", "what", "which",
  "who", "whom", "whose", "while", "being", "been", "have", "has", "had", "does", "did", "done",
  "will", "would", "could", "should", "might", "must", "can", "may", "not", "but", "yet", "nor",
  "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "man", "woman",
  "men", "women", "people", "person", "life", "world", "time", "day", "night", "year", "years",
  "way", "thing", "things", "place", "story", "history", "show", "scene", "scenes", "image", "images",
  "shot", "shots", "footage", "archive", "public", "domain", "english", "french", "german", "italian",
  "japanese", "spanish", "american", "british", "watch", "online", "free", "download", "stream",
  "created", "recorded", "filmed", "released", "based", "inspired", "using", "used", "uses", "takes"
]);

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

function normalizeTag(raw) {
  let s = String(raw || "")
    .replace(/[_/|]+/g, " ")
    .replace(/\([^)]*\)/g, " ")
    .replace(/["'“”‘’[\]{}:;,.!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return "";
  // Drop leading decade/nationality noise from Wikipedia categories: "1940s American experimental films" -> "experimental film"
  s = s
    .replace(/^(19|20)\d0s\s+/i, "")
    .replace(/^(american|french|british|german|italian|japanese|soviet|russian|czech|polish|swedish|danish|canadian|mexican|brazilian|iranian|taiwanese|chinese|korean|spanish|austrian|belgian|dutch|swiss|australian|indian|hong kong)\s+(?=.*(film|cinema|animation|video|art|wave|noir|horror|drama|comedy|documentary|montage|surreal|dada|avant))/i, "")
    .replace(/\b(films|movies|videos|works)\b$/i, (m) => (m.toLowerCase() === "videos" ? "video" : "film"))
    .replace(/\s+/g, " ")
    .trim();
  const words = s.split(" ").filter(Boolean);
  if (words.length === 0 || words.length > 3) return "";
  if (s.length < 4 || s.length > 24) return "";
  if (/[a-z]\d|\d[a-z]/i.test(s) && !/\b(16mm|8mm|35mm|3d|70s|80s|90s|60s)\b/i.test(s)) return "";
  if (/^(switzerland|germany|france|italy|japan|spain|poland|russia|soviet|filmovat|visuals)$/i.test(s)) return "";
  if (JUNK_SUBJECT_RE.test(s)) return "";
  if (words.every((w) => STOPWORDS.has(w.toLowerCase()) || /^\d+$/.test(w))) return "";
  return s.toUpperCase();
}

function splitSubjectArray(rawSubject) {
  if (Array.isArray(rawSubject)) {
    return rawSubject.flatMap((s) => String(s || "").split(/[;,]/));
  }
  if (typeof rawSubject === "string") {
    return rawSubject.split(/[;,]/);
  }
  return [];
}

function extractArchiveSubjectTags(item) {
  const titleLower = String(item.title || "").toLowerCase();
  const creatorLower = String(item.creator || "").toLowerCase();
  const rawList = splitSubjectArray(item.rawSubjects);
  const scored = [];
  const seen = new Set();

  for (const raw of rawList) {
    const clean = normalizeTag(raw);
    if (!clean || seen.has(clean)) continue;
    const lower = clean.toLowerCase();
    // Skip tags that just parrot the film title or director name
    if (titleLower.includes(lower) && lower.length >= 6) continue;
    if (creatorLower && lower.length >= 5 && creatorLower.includes(lower)) continue;
    // Skip multi-word person names (e.g. "JACK SMITH", "JEANNE MOREAU") unless they're movement/form terms
    const words = lower.split(" ");
    const looksLikeMovement = MOVEMENT_BOOST_RE.test(lower);
    if (!looksLikeMovement && words.length === 2 && /^[a-z]+ [a-z]+$/.test(lower)) {
      // Check if it looks like a proper person name (neither word is a known art/film noun or suffix)
      if (!/(ism|ist|art|film|cinema|wave|music|video|photo|sound|light|space|time|city|urban|body|dream|myth|ritual|machine|glitch|noise|loop|tape|synth|color|form|motion|dance|poet|vision|optic|lens|shadow|mirror|memory|archive|essay|diary|punk|noir|horror|sci|cyber|media|digital|analog|abstract|surreal|kinetic|visual|sonic|plastic|organic|modern|minimal|folk|myth|magic|occult|neon|street|night|water|nature|forest|desert|ocean|sky|earth|glass|iron|steel|paper|ink|paint|draw|print|sculpt|stage|theater|theatre|circus|cabaret|jazz|techno|ambient|drone)/i.test(lower)) {
        continue;
      }
    }
    seen.add(clean);
    let score = 1;
    if (looksLikeMovement) score += 6;
    if (words.length === 2) score += 2.5;
    if (words.length === 3) score += 1.5;
    if (/^(experimental film|avant-garde|video art|art film|short film)$/i.test(lower)) score -= 2.5;
    scored.push({ tag: clean, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.map((x) => x.tag);
}

// Open-vocabulary bigram/unigram extractor from title + description (zero AI)
function extractTextTagCandidates(item) {
  const text = `${item.title || ""} ${item.description || ""}`
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .toLowerCase();
  const tokens = text.split(/\s+/).filter(Boolean);
  const scores = new Map();

  for (let i = 0; i < tokens.length; i++) {
    const w1 = tokens[i];
    if (w1.length < 4 || STOPWORDS.has(w1) || /^\d+$/.test(w1)) continue;
    const isBoost1 = MOVEMENT_BOOST_RE.test(w1);
    if (isBoost1) {
      const u = normalizeTag(w1);
      if (u) scores.set(u, (scores.get(u) || 0) + 2.5);
    }
    if (i + 1 < tokens.length) {
      const w2 = tokens[i + 1];
      if (w2.length >= 4 && !STOPWORDS.has(w2) && !/^\d+$/.test(w2) && w2 !== w1) {
        const phrase = `${w1} ${w2}`;
        if (MOVEMENT_BOOST_RE.test(phrase)) {
          const p = normalizeTag(phrase);
          if (p) scores.set(p, (scores.get(p) || 0) + 5.5);
        }
      }
    }
  }
  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([tag]) => tag)
    .slice(0, 4);
}

// Zero-AI edge-cached Wikipedia category lookup for film movements & genres
async function lookupWikipediaFilmTag(query) {
  const cleanQ = String(query || "").replace(/[^a-zA-Z0-9\s'-]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  if (cleanQ.length < 4) return [];
  const cacheUrl = `https://cirkular.internal/wp-tv-tag/v1/${encodeURIComponent(cleanQ.toLowerCase())}`;
  try {
    const cache = typeof caches !== "undefined" ? caches.default : null;
    if (cache) {
      const hit = await cache.match(cacheUrl);
      if (hit) return await hit.json();
    }
    const url =
      `https://en.wikipedia.org/w/api.php?action=query&generator=search` +
      `&gsrsearch=${encodeURIComponent(`${cleanQ} film`)}&gsrlimit=1` +
      `&prop=categories&cllimit=16&clshow=!hidden&format=json`;
    const data = await fetchJson(url, 1500);
    const page = Object.values(data?.query?.pages || {})[0];
    const cats = (page?.categories || []).map((c) => String(c.title || "").replace(/^Category:/i, ""));
    const tags = [];
    for (const cat of cats) {
      if (/\b(stubs|articles|pages|wikipedia|commons|directed by|screenplays|scored by|produced by|shot in|set in|language|black-and-white|silent short|independent films|all films|decade)\b/i.test(cat)) {
        continue;
      }
      if (!MOVEMENT_BOOST_RE.test(cat) && !/\b(cinema|film|animation|documentary|video|art)\b/i.test(cat)) continue;
      // Extract sharp phrase from category: e.g., "1940s avant-garde and experimental films" -> "AVANT-GARDE"
      const parts = cat.split(/\band\b/i);
      for (const part of parts) {
        const cleaned = normalizeTag(part);
        if (cleaned && !tags.includes(cleaned)) tags.push(cleaned);
      }
      if (tags.length >= 4) break;
    }
    if (cache) {
      await cache.put(
        cacheUrl,
        new Response(JSON.stringify(tags), {
          headers: { "content-type": "application/json", "cache-control": "public, max-age=604800" }
        })
      ).catch(() => {});
    }
    return tags;
  } catch {
    return [];
  }
}

function buildTagCandidates(item, wikiTags = []) {
  if (item.tag) return { canonical: item.tag, candidates: [item.tag] };
  const titleText = String(item.title || "");
  const fullText = `${titleText} ${item.creator || ""} ${item.subjects || ""} ${item.description || ""}`;
  const candidates = [];
  const push = (t) => {
    const clean = String(t || "").trim().toUpperCase();
    if (clean && !candidates.includes(clean)) candidates.push(clean);
  };

  let canonical = null;
  for (const [re, tag] of CANONICAL_MOVEMENTS) {
    if (re.test(`${titleText} ${item.id || ""}`)) {
      canonical = tag;
      push(tag);
      break;
    }
  }

  // 1. Real human-cataloged Internet Archive subject headings (strongest open-vocabulary signal!)
  const archiveTags = extractArchiveSubjectTags(item);
  for (const t of archiveTags.slice(0, 5)) push(t);

  // 2. Real human-cataloged Wikipedia movement/genre categories
  for (const t of wikiTags) push(t);

  // 3. Auteur cinema movement
  for (const [re, tag] of AUTEUR_MOVEMENTS) {
    if (re.test(fullText)) {
      push(tag);
      break;
    }
  }

  // 4. Open-vocabulary phrase extraction from title & description
  for (const t of extractTextTagCandidates(item)) push(t);

  // 5. Era + lane fallback (still real archival classification, never empty mood words like SIGNAL/TEXTURE)
  const yearMatch = `${item.date || ""} ${titleText}`.match(/\b(19[1-9]\d|20[0-2]\d)\b/);
  const decade = yearMatch ? `${yearMatch[1].slice(0, 3)}0S` : "";
  const laneFallbacks = {
    videoArt: [decade ? `${decade} VIDEO ART` : "VIDEO ART", "MOVING IMAGE", "ELECTRONIC ART", "MEDIA ART"],
    experimental: [decade ? `${decade} AVANT-GARDE` : "AVANT-GARDE", "EXPERIMENTAL FILM", "UNDERGROUND FILM", "ARTISTS' FILM"],
    arthouse: [decade ? `${decade} ARTHOUSE` : "WORLD CINEMA", "AUTEUR CINEMA", "ART FILM", "MODERNIST CINEMA"],
    animation: [decade ? `${decade} ANIMATION` : "EXPERIMENTAL ANIMATION", "ABSTRACT ANIMATION", "STOP MOTION", "VISUAL MUSIC"],
    auteur: [decade ? `${decade} AUTEUR` : "AUTEUR CINEMA", "ARCHIVAL CINEMA", "MOVING IMAGE", "ARTISTS' FILM"]
  };
  for (const t of (laneFallbacks[item.sourceKind] || laneFallbacks.experimental)) push(t);

  return { canonical, candidates };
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
  const cacheUrl = `https://cirkular.internal/ia-tv-lane/v1/${encodeURIComponent(`${sourceKind}|${sort}|${page}|${query.slice(0, 80)}`)}`;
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
      rawSubjects: d.subject,
      subjects: flatten(d.subject),
      creator: flatten(d.creator),
      date: String(d.date || ""),
      description: flatten(d.description).replace(/<[^>]+>/g, " ").slice(0, 500),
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
      while (unseenCandidates.length < 18 && progress) {
        progress = false;
        for (const lane of lanes) {
          while (lane.length) {
            const item = lane.shift();
            if (!item?.id) continue;
            const tKey = titleStemKey(item.title);
            if (pickedIds.has(item.id) || (tKey && pickedTitles.has(tKey))) continue;
            const cKey = item.creator.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 24);
            if (cKey && (creatorCounts.get(cKey) || 0) >= 1) continue;

            pickedIds.add(item.id);
            if (tKey) pickedTitles.add(tKey);
            if (cKey) creatorCounts.set(cKey, (creatorCounts.get(cKey) || 0) + 1);

            if (excludedIds.has(item.id)) {
              seenOverflow.push(item);
            } else {
              unseenCandidates.push(item);
              progress = true;
              break;
            }
          }
          if (unseenCandidates.length >= 18) break;
        }
      }

      const toResolve = [...unseenCandidates, ...seenOverflow].slice(0, 16);
      const resolvedPool = await Promise.all(
        toResolve.map(async (item) => {
          const info = await resolveMp4Url(item.id);
          return info ? { ...item, file: info.file } : null;
        })
      );

      const unique = [];
      const finalIds = new Set();
      const finalTitles = new Set();
      const addFinal = (item) => {
        if (!item) return false;
        const tKey = item.title.replace(/[^A-Z0-9]/g, "").slice(0, 22);
        if (finalIds.has(item.id) || (tKey && finalTitles.has(tKey))) return false;
        finalIds.add(item.id);
        if (tKey) finalTitles.add(tKey);
        unique.push(item);
        return true;
      };

      for (const item of resolvedPool) {
        if (unique.length >= 12) break;
        addFinal(item);
      }
      // Only use verified fallbacks (preferring unseen ones) if Archive.org is severely degraded
      const freshFallbacks = shuffle(FALLBACK_CHANNELS.filter((c) => !excludedIds.has(c.id)));
      const restFallbacks = shuffle(FALLBACK_CHANNELS.filter((c) => excludedIds.has(c.id)));
      for (const item of [...freshFallbacks, ...restFallbacks]) {
        if (unique.length >= 12) break;
        addFinal(item);
      }

      const combined = shuffle(unique).slice(0, 12);

      // Zero-AI Wikipedia category enrichment for up to 4 films whose archival subjects are sparse
      const wikiLookups = new Map();
      const needsWiki = combined
        .filter((c) => !c.tag && extractArchiveSubjectTags(c).length === 0)
        .slice(0, 4);
      if (needsWiki.length) {
        await Promise.all(
          needsWiki.map(async (c) => {
            const tags = await lookupWikipediaFilmTag(c.title);
            if (tags.length) wikiLookups.set(c.id, tags);
          })
        );
      }

      const classified = combined.map((c) => buildTagCandidates(c, wikiLookups.get(c.id) || []));
      const usedTagKeys = new Set();
      const assignedTags = new Array(combined.length);
      const tagKey = (t) => String(t || "").toUpperCase().replace(/\b(FILM|VIDEO|CINEMA|ART)\b/g, "").replace(/[^A-Z0-9]/g, "") || String(t || "").toUpperCase().replace(/[^A-Z0-9]/g, "");

      // Reserve canonical film-history tags first
      classified.forEach((info, idx) => {
        if (info.canonical && !usedTagKeys.has(tagKey(info.canonical))) {
          assignedTags[idx] = info.canonical;
          usedTagKeys.add(tagKey(info.canonical));
        }
      });
      classified.forEach((info, idx) => {
        if (assignedTags[idx]) return;
        const unused = info.candidates.find((t) => !usedTagKeys.has(tagKey(t)));
        const chosen = unused || info.canonical || info.candidates[0] || "MOVING IMAGE";
        assignedTags[idx] = chosen;
        usedTagKeys.add(tagKey(chosen));
      });

      const channels = combined.map((c, idx) => {
        const num = String(idx + 1).padStart(2, "0");
        const fileParam = c.file ? `&file=${encodeURIComponent(c.file)}` : "";
        return {
          id: num,
          identifier: c.id,
          theme: assignedTags[idx],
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
