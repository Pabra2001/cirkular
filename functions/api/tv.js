const FALLBACK_CHANNELS = [
  { id: "un-chien-andalou_1929", title: "BUÑUEL & DALÍ — UN CHIEN ANDALOU", theme: "SUBCONSCIOUS" },
  { id: "Meshes_Of_The_Afternoon_Maya_Deren", title: "MAYA DEREN — MESHES OF THE AFTERNOON", theme: "DREAMSTATE" },
  { id: "BalletMecanique_1924_Man_Ray_Fernand_Leger_Dudley_Murphy_DADA_Visual_Poetry", title: "MAN RAY & LÉGER — BALLET MÉCANIQUE", theme: "MECHANISM" },
  { id: "le-sang-dun-poete-aka-the-blood-of-a-poet_1930", title: "JEAN COCTEAU — BLOOD OF A POET", theme: "MYTHOS" },
  { id: "ChelovekskinoapparatomManWithAMovieCamera", title: "DZIGA VERTOV — MOVIE CAMERA", theme: "METROPOLIS" },
  { id: "ArteReneClairwFrancisPicabiaErikSatieEntracte1924", title: "PICABIA & SATIE — ENTR'ACTE", theme: "ABSURDITY" },
  { id: "1016-sam-anemic-cinema-4-184-030", title: "MARCEL DUCHAMP — ANÉMIC CINÉMA", theme: "OPTICS" },
  { id: "Rhythmus21", title: "HANS RICHTER — RHYTHMUS 21", theme: "GEOMETRY" },
  { id: "Vampyr_201612", title: "CARL DREYER — VAMPYR", theme: "LIMINALITY" }
];

// Direct one-word thematic lenses for canonical films and series
const TITLE_THEMES = [
  [/visitor\s*q/i, "DOMESTICITY"],
  [/un\s*chien\s*andalou|andalusian\s*dog/i, "SUBCONSCIOUS"],
  [/meshes\s*of\s*the\s*afternoon/i, "DREAMSTATE"],
  [/ballet\s*m[eé]canique/i, "MECHANISM"],
  [/blood\s*of\s*a\s*poet|sang\s*d['’]?un\s*po[eè]te/i, "MYTHOS"],
  [/movie\s*camera|chelovek\s*s\s*kino/i, "METROPOLIS"],
  [/entr['’]?acte/i, "ABSURDITY"],
  [/an[eé]mic\s*cin[eé]ma/i, "OPTICS"],
  [/rhythmus\s*21/i, "GEOMETRY"],
  [/\bvampyr\b/i, "LIMINALITY"],
  [/\belephant\b/i, "ALIENATION"],
  [/mysterious\s*skin/i, "TRAUMA"],
  [/mpd\s*psycho/i, "PSYCHOSIS"],
  [/happiness\s*of\s*the\s*katakuris/i, "ABSURDITY"],
  [/\baudition\b/i, "OBSESSION"],
  [/ichi\s*the\s*killer/i, "VIOLENCE"],
  [/\bstalker\b/i, "PILGRIMAGE"],
  [/\bsolaris\b/i, "MEMORY"],
  [/\bmirror\b|zerkalo/i, "REMEMBRANCE"],
  [/andrei\s*rublev/i, "DEVOTION"],
  [/\bpersona\b/i, "IDENTITY"],
  [/seventh\s*seal/i, "MORTALITY"],
  [/wild\s*strawberries/i, "NOSTALGIA"],
  [/breathless|[aà]\s*bout\s*de\s*souffle/i, "REBELLION"],
  [/contempt|m[eé]pris/i, "ESTRANGEMENT"],
  [/pierrot\s*le\s*fou/i, "WANDERING"],
  [/alphaville/i, "DYSTOPIA"],
  [/la\s*jet[eé]e/i, "TEMPORALITY"],
  [/sans\s*soleil/i, "MEMORY"],
  [/cl[eé]o\s*(from|de)\s*5/i, "MORTALITY"],
  [/vagabond|sans\s*toit/i, "SOLITUDE"],
  [/jeanne\s*dielman/i, "ROUTINE"],
  [/chungking\s*express/i, "LONGING"],
  [/in\s*the\s*mood\s*for\s*love/i, "YEARNING"],
  [/fallen\s*angels/i, "NOCTURNE"],
  [/tokyo\s*story/i, "PERMANENCE"],
  [/\brashomon\b/i, "PERCEPTION"],
  [/seven\s*samurai/i, "DUTY"],
  [/\bikiru\b/i, "MORTALITY"],
  [/eraserhead/i, "ANXIETY"],
  [/mulholland/i, "ILLUSION"],
  [/blue\s*velvet/i, "SUBURBIA"],
  [/\btetsuo\b/i, "MUTATION"],
  [/\bvideodrome\b/i, "TRANSMISSION"],
  [/\bcrash\b/i, "FETISH"],
  [/\bdead\s*ringers\b/i, "DUALITY"],
  [/\bdaisies\b|sedmikr[aá]sky/i, "DEFIANCE"],
  [/pomegranates|sayat\s*nova/i, "DEVOTION"],
  [/paris,?\s*texas/i, "WANDERING"],
  [/wings\s*of\s*desire/i, "SOLITUDE"],
  [/beau\s*travail/i, "DISCIPLINE"],
  [/\bgummo\b/i, "DECAY"],
  [/le\s*samoura[iï]/i, "ISOLATION"],
  [/close[-\s]?up/i, "SIMULATION"],
  [/taste\s*of\s*cherry/i, "EXISTENCE"],
  [/\boldboy\b/i, "VENGEANCE"],
  [/\bparasite\b/i, "HIERARCHY"],
  [/\byi\s*yi\b/i, "INHERITANCE"],
  [/satantango|s[aá]t[aá]ntang[oó]/i, "STAGNATION"],
  [/l['’]?avventura/i, "ABSENCE"],
  [/blow[-\s]?up/i, "OBSERVATION"],
  [/la\s*dolce\s*vita|8\s*1\/2|otto\s*e\s*mezzo/i, "DECADENCE"],
  [/aguirre|fitzcarraldo/i, "OBSESSION"],
  [/\bsuspiria\b/i, "DREAD"],
  [/woman\s*in\s*the\s*dunes/i, "CONFINEMENT"],
  [/passion\s*of\s*joan/i, "FAITH"],
  [/holy\s*mountain|el\s*topo/i, "MYSTICISM"],
  [/scorpio\s*rising|lucifer\s*rising/i, "RITUAL"],
  [/\bwavelength\b/i, "PERCEPTION"],
  [/\bkoj?y?aanisqatsi\b/i, "ENTROPY"],
  [/groundhog|palindrome/i, "REVERSAL"]
];

// Weighted thematic vocabulary derived from title, subjects, and description
const THEME_LEXICON = [
  { theme: "DREAMSTATE", terms: ["dream", "dreams", "dreaming", "dreamscape", "surreal", "surrealism", "surrealist", "unconscious", "trance", "nightmare", "hallucination", "somnambulism", "oneiric", "hypnotic"] },
  { theme: "TEMPORALITY", terms: ["palindrome", "palindromic", "reverse", "loop", "loops", "loopable", "duration", "clock", "clocks", "timelapse", "ephemeral", "eternity", "chronicle"] },
  { theme: "MEMORY", terms: ["memory", "memories", "nostalgia", "nostalgic", "childhood", "diary", "remembrance", "reminiscence", "photograph", "photographs", "amnesia", "memoir"] },
  { theme: "METROPOLIS", terms: ["city", "cities", "urban", "street", "streets", "subway", "metro", "skyscraper", "downtown", "traffic", "architecture", "neon", "nightlife", "borough", "avenue", "metropolis"] },
  { theme: "SOLITUDE", terms: ["solitude", "alone", "lonely", "loneliness", "isolation", "isolated", "exile", "silence", "silent", "hermit", "drifter", "estranged"] },
  { theme: "IDENTITY", terms: ["identity", "mirror", "mirrors", "self-portrait", "portrait", "persona", "gender", "queer", "lgbt", "lgbtq", "mask", "masks", "alter ego", "doppelganger"] },
  { theme: "DESIRE", terms: ["desire", "erotic", "erotica", "romance", "romantic", "longing", "passion", "seduction", "intimacy", "intimate", "lover", "lovers", "sensual", "lust", "yearning", "affair"] },
  { theme: "ALIENATION", terms: ["alienation", "alienated", "suburb", "suburbs", "suburban", "teenage", "teenager", "youth", "disaffected", "outsider", "angst", "malaise", "anomie", "boredom"] },
  { theme: "TRANSGRESSION", terms: ["transgression", "transgressive", "taboo", "grotesque", "anarchy", "anarchist", "punk", "trash art", "madness", "chaos", "subversive", "provocative", "outrage"] },
  { theme: "MECHANISM", terms: ["machine", "machines", "mechanical", "industrial", "factory", "factories", "engine", "engines", "motor", "kinetic", "clockwork", "gear", "robot", "robots", "automaton", "cybernetic"] },
  { theme: "TRANSMISSION", terms: ["television", "broadcast", "broadcasting", "commercials", "signal", "static", "glitch", "crt", "feedback", "cathode", "telemetry", "transmission"] },
  { theme: "GEOMETRY", terms: ["abstract", "abstraction", "geometric", "geometry", "pattern", "patterns", "grid", "symmetry", "minimalist", "minimalism", "shapes", "sphere", "fractal", "polygonal"] },
  { theme: "PERCEPTION", terms: ["vision", "optical", "optics", "gaze", "illusion", "illusions", "lens", "ontology", "reflexive", "apparatus", "perception", "visual poetry", "flicker"] },
  { theme: "RITUAL", terms: ["ritual", "rituals", "ceremony", "occult", "magic", "magical", "crowley", "mystic", "mystical", "myth", "mythology", "tarot", "esoteric", "liturgy", "shaman", "alchemy", "sacred"] },
  { theme: "DREAD", terms: ["horror", "uncanny", "dread", "ghost", "ghosts", "vampire", "haunted", "haunting", "terror", "macabre", "gothic", "psycho", "suspense", "sinister", "eerie"] },
  { theme: "MORTALITY", terms: ["death", "dying", "grief", "mourning", "funeral", "elegy", "tomb", "grave", "mortality", "suicide", "afterlife", "requiem", "corpse"] },
  { theme: "CONFINEMENT", terms: ["prison", "prisoner", "captive", "trapped", "claustrophobia", "claustrophobic", "cage", "cell", "lockdown", "quarantine", "bunker", "asylum"] },
  { theme: "WANDERING", terms: ["journey", "road", "travel", "odyssey", "desert", "voyage", "horizon", "migration", "nomad", "pilgrimage", "train", "highway", "wanderer"] },
  { theme: "REBELLION", terms: ["rebel", "rebellion", "revolution", "revolutionary", "protest", "revolt", "uprising", "radical", "activist", "dissent", "manifesto", "resistance", "anti-war"] },
  { theme: "ECOLOGY", terms: ["nature", "forest", "ocean", "river", "earth", "botanical", "landscape", "landscapes", "wildlife", "ecology", "ecological", "water", "climate", "mountain", "sunset", "rain", "biological"] },
  { theme: "CORPOREALITY", terms: ["body", "bodies", "flesh", "dance", "dancing", "choreography", "movement", "gesture", "gestures", "performance", "skin", "anatomy", "somatic", "embodied"] },
  { theme: "RHYTHM", terms: ["music", "musical", "rhythm", "tempo", "club", "nightclub", "symphony", "acoustic", "synth", "synthesizer", "sonic", "soundscape", "jazz", "techno", "vj"] },
  { theme: "ABSURDITY", terms: ["absurd", "absurdism", "dada", "dadaism", "satire", "satirical", "parody", "farce", "irony", "ironic", "nonsense", "whimsy", "burlesque", "slapstick", "mockumentary"] },
  { theme: "SURVEILLANCE", terms: ["surveillance", "spy", "detective", "noir", "crime", "conspiracy", "investigation", "police", "witness", "espionage", "murder", "assassin"] },
  { theme: "DECAY", terms: ["ruin", "ruins", "decay", "entropy", "erosion", "wasteland", "abandoned", "dust", "rust", "collapse", "apocalypse", "apocalyptic", "post-industrial"] },
  { theme: "DEVOTION", terms: ["faith", "religion", "religious", "prayer", "saint", "church", "spiritual", "soul", "monk", "cathedral", "theology", "transcendence", "god"] },
  { theme: "LABOR", terms: ["labor", "labour", "worker", "workers", "working-class", "routine", "craft", "toil", "proletariat", "factory", "nurse", "nurses", "army"] },
  { theme: "EMPIRE", terms: ["war", "warfare", "empire", "colonial", "colonialism", "military", "soldier", "soldiers", "battle", "occupation", "propaganda", "regime", "dictatorship", "cold war"] },
  { theme: "OBSESSION", terms: ["obsession", "obsessive", "mania", "compulsion", "stalking", "fixation", "paranoia", "paranoid", "psychosis", "fever", "delusion", "madman"] },
  { theme: "KINSHIP", terms: ["family", "mother", "father", "sibling", "marriage", "domestic", "household", "ancestry", "lineage", "inheritance"] },
  { theme: "LIMINALITY", terms: ["threshold", "liminal", "twilight", "dusk", "border", "passage", "fog", "void", "phantom", "in-between", "shadow", "shadows", "darkness"] },
  { theme: "MUTATION", terms: ["mutation", "cyborg", "transformation", "metamorphosis", "hybrid", "parasite", "monster", "synthetic", "biotech", "sci-fi", "science fiction", "atom", "atomic"] },
  { theme: "SPECTACLE", terms: ["circus", "carnival", "theater", "theatre", "cabaret", "spectacle", "pageant", "opera", "vaudeville", "world's fair", "exposition"] },
  { theme: "REMIX", terms: ["remix", "found footage", "collage", "montage", "mashup", "appropriation", "archival", "cut-up", "recycling", "re-mix"] }
];

// Auteur thematic signatures when Archive.org item metadata is sparse
const AUTEUR_THEMES = [
  [/takashi\s*miike|takeshi\s*miike/i, "TRANSGRESSION"],
  [/gus\s*van\s*sant/i, "ALIENATION"],
  [/gregg\s*araki/i, "ANOMIE"],
  [/claire\s*denis/i, "CORPOREALITY"],
  [/harmony\s*korine/i, "DECAY"],
  [/jean-?pierre\s*melville/i, "SOLITUDE"],
  [/abbas\s*kiarostami/i, "OBSERVATION"],
  [/maya\s*deren/i, "DREAMSTATE"],
  [/man\s*ray|marcel\s*duchamp/i, "OPTICS"],
  [/bu[nñ]uel|dal[ií]/i, "SUBCONSCIOUS"],
  [/jean\s*cocteau/i, "MYTHOS"],
  [/fernand\s*l[eé]ger/i, "MECHANISM"],
  [/andy\s*warhol|tony\s*conrad/i, "DURATION"],
  [/stan\s*brakhage/i, "PERCEPTION"],
  [/kenneth\s*anger/i, "RITUAL"],
  [/jonas\s*mekas|hou\s*hsiao/i, "MEMORY"],
  [/bruce\s*conner|christian\s*marclay/i, "MONTAGE"],
  [/nam\s*june\s*paik|vasulka/i, "TRANSMISSION"],
  [/oskar\s*fischinger/i, "SYNESTHESIA"],
  [/chris\s*marker|douglas\s*gordon/i, "TEMPORALITY"],
  [/agn[eè]s\s*varda/i, "OBSERVATION"],
  [/godard/i, "DIALECTIC"],
  [/tarkovsky/i, "TRANSCENDENCE"],
  [/jean\s*vigo|chytilov/i, "DEFIANCE"],
  [/dziga\s*vertov/i, "METROPOLIS"],
  [/dreyer/i, "DEVOTION"],
  [/jodorowsky/i, "MYSTICISM"],
  [/derek\s*jarman|kahlil\s*joseph/i, "ELEGY"],
  [/chantal\s*akerman/i, "ROUTINE"],
  [/norman\s*mclaren/i, "RHYTHM"],
  [/len\s*lye/i, "KINETICS"],
  [/hans\s*richter/i, "GEOMETRY"],
  [/ren[eé]\s*clair|lanthimos/i, "ABSURDITY"],
  [/kusama/i, "INFINITY"],
  [/abramovi[cć]|chris\s*burden/i, "ENDURANCE"],
  [/basquiat|keith\s*haring/i, "VERNACULAR"],
  [/david\s*lynch/i, "UNCANNY"],
  [/tsukamoto|cronenberg|chris\s*cunningham/i, "MUTATION"],
  [/bill\s*viola/i, "CONTEMPLATION"],
  [/wong\s*kar/i, "LONGING"],
  [/akira\s*kurosawa/i, "HONOR"],
  [/yasujir[oō]\s*ozu/i, "PERMANENCE"],
  [/fellini|guy\s*debord/i, "SPECTACLE"],
  [/antonioni|jonathan\s*glazer/i, "ESTRANGEMENT"],
  [/ingmar\s*bergman/i, "SILENCE"],
  [/truffaut/i, "YOUTH"],
  [/louis\s*malle/i, "TRANSITION"],
  [/parajanov/i, "ICONOGRAPHY"],
  [/wim\s*wenders/i, "WANDERING"],
  [/fassbinder|almod[oó]var/i, "MELODRAMA"],
  [/pasolini/i, "HERESY"],
  [/werner\s*herzog/i, "OBSESSION"],
  [/cassavetes/i, "INTIMACY"],
  [/jim\s*jarmusch/i, "DRIFT"],
  [/hal\s*hartley/i, "DEADPAN"],
  [/todd\s*haynes/i, "ARTIFICE"],
  [/john\s*waters/i, "CAMP"],
  [/terry\s*gilliam/i, "BUREAUCRACY"],
  [/mizoguchi/i, "SACRIFICE"],
  [/kobayashi/i, "CONSCIENCE"],
  [/teshigahara/i, "CONFINEMENT"],
  [/seijun\s*suzuki/i, "STYLIZATION"],
  [/oshima/i, "DESIRE"],
  [/sion\s*sono/i, "EXCESS"],
  [/kiyoshi\s*kurosawa|argento|mario\s*bava/i, "DREAD"],
  [/edward\s*yang/i, "MODERNITY"],
  [/tsai\s*ming|philippe\s*garrel/i, "SOLITUDE"],
  [/apichatpong/i, "LIMINALITY"],
  [/park\s*chan/i, "VENGEANCE"],
  [/bong\s*joon/i, "HIERARCHY"],
  [/hong\s*sang|bruce\s*nauman/i, "REPETITION"],
  [/bresson/i, "GRACE"],
  [/rohmer/i, "MORALITY"],
  [/rivette|ra[uú]l\s*ruiz/i, "LABYRINTH"],
  [/jacques\s*demy/i, "ENCHANTMENT"],
  [/resnais/i, "AMNESIA"],
  [/duras/i, "ABSENCE"],
  [/leos\s*carax/i, "FEVER"],
  [/visconti/i, "DECADENCE"],
  [/de\s*sica|rossellini/i, "NEOREALISM"],
  [/bertolucci/i, "IDEOLOGY"],
  [/elio\s*petri/i, "PARANOIA"],
  [/b[eé]la\s*tarr|robert\s*smithson/i, "ENTROPY"],
  [/kie[sś]lowski/i, "CHANCE"],
  [/[zż]u[lł]awski/i, "HYSTERIA"],
  [/milo[sš]\s*forman/i, "CONFORMITY"],
  [/[sš]vankmajer/i, "TACTILITY"],
  [/trnka|karel\s*zeman/i, "FABLE"],
  [/v[ií]ctor\s*erice/i, "WONDER"],
  [/carlos\s*saura/i, "MEMORY"],
  [/lucrecia\s*martel/i, "STAGNATION"],
  [/glauber\s*rocha/i, "UPRISING"],
  [/patricio\s*guzm[aá]n/i, "REMEMBRANCE"],
  [/satyajit\s*ray/i, "PASSAGE"],
  [/ritwik\s*ghatak/i, "DISPLACEMENT"],
  [/semb[eè]ne/i, "SOVEREIGNTY"],
  [/mamb[eé]ty/i, "EXODUS"],
  [/youssef\s*chahine/i, "FATE"],
  [/makhmalbaf|panahi|alfredo\s*jaar/i, "WITNESS"],
  [/michael\s*snow|harun\s*farocki/i, "APPARATUS"],
  [/hollis\s*frampton/i, "STRUCTURE"],
  [/paul\s*sharits/i, "FLICKER"],
  [/harry\s*smith|jordan\s*belson|james\s*whitney/i, "COSMOS"],
  [/shirley\s*clarke/i, "IMPROVISATION"],
  [/barbara\s*hammer|schneemann/i, "EMBODIMENT"],
  [/valie\s*export/i, "INTERVENTION"],
  [/martha\s*rosler/i, "DOMESTICITY"],
  [/joan\s*jonas/i, "REFLECTION"],
  [/pipilotti\s*rist/i, "SENSORY"],
  [/vito\s*acconci/i, "PROXIMITY"],
  [/baldessari/i, "SEMIOTICS"],
  [/matta-?clark/i, "ARCHITECTURE"],
  [/richard\s*serra/i, "GRAVITY"],
  [/matthew\s*barney/i, "MYTHOLOGY"],
  [/steve\s*mcqueen/i, "GRAVITAS"],
  [/isaac\s*julien/i, "DIASPORA"],
  [/arthur\s*jafa/i, "CADENCE"],
  [/hito\s*steyerl/i, "CIRCULATION"],
  [/trecartin/i, "HYPERREALITY"],
  [/gondry/i, "WHIMSY"],
  [/spike\s*jonze/i, "EMPATHY"],
  [/gaspar\s*no[eé]/i, "VERTIGO"],
  [/refn/i, "NOCTURNE"],
  [/mika\s*rottenberg/i, "LABOR"],
  [/cao\s*fei|jon\s*rafman/i, "VIRTUALITY"],
  [/camille\s*henrot/i, "TAXONOMY"],
  [/ed\s*atkins/i, "ARTIFICE"],
  [/wu\s*tsang/i, "BELONGING"],
  [/korakrit/i, "SYNCRETISM"],
  [/prouvost/i, "TRANSLATION"],
  [/agnieszka\s*polska|pierre\s*huyghe/i, "ECOLOGY"],
  [/c[eé]cile\s*b\.\s*evans/i, "POSTHUMAN"],
  [/satterwhite/i, "UTOPIA"],
  [/sadie\s*benning|su\s*friedrich/i, "DIARY"],
  [/leslie\s*thornton|gary\s*hill/i, "LANGUAGE"],
  [/peggy\s*ahwesh|garrett\s*bradley/i, "ARCHIVE"],
  [/yvonne\s*rainer/i, "CHOREOGRAPHY"],
  [/trinh\s*t\./i, "ETHNOGRAPHY"],
  [/coco\s*fusco/i, "BORDER"],
  [/ana\s*mendieta/i, "EARTHWORK"],
  [/adrian\s*piper/i, "CONFRONTATION"],
  [/dara\s*birnbaum/i, "DECONSTRUCTION"],
  [/hershman\s*leeson/i, "PERSONA"],
  [/peter\s*campus/i, "PRESENCE"],
  [/tony\s*oursler/i, "PROJECTION"],
  [/paul\s*mccarthy/i, "GROTESQUE"],
  [/mike\s*kelley/i, "REGRESSION"],
  [/sophie\s*calle/i, "VOYEURISM"],
  [/francis\s*al[yÿ]s/i, "PARABLE"],
  [/santiago\s*sierra/i, "EXPLOITATION"],
  [/margolles/i, "AFTERMATH"],
  [/martine\s*syms/i, "GESTURE"],
  [/sondra\s*perry/i, "INTERFACE"],
  [/kara\s*walker/i, "SILHOUETTE"],
  [/carrie\s*mae\s*weems/i, "LINEAGE"],
  [/theaster\s*gates/i, "RECLAMATION"],
  [/ai\s*weiwei/i, "DISSENT"],
  [/tino\s*sehgal/i, "ENCOUNTER"],
  [/tacita\s*dean/i, "ANALOG"],
  [/kentridge/i, "ERASURE"],
  [/shirin\s*neshat/i, "EXILE"],
  [/olafur\s*eliasson/i, "PHENOMENA"],
  [/ottinger/i, "VOYAGE"],
  [/schroeter/i, "OPERA"],
  [/eustache/i, "CONFESSION"],
  [/pialat/i, "FRICTION"]
];

const VIDEO_ART_FALLBACK_THEMES = ["SIGNAL", "TEXTURE", "OPTICS", "SURFACE", "FREQUENCY", "FORM", "MONTAGE"];
const CINEMA_FALLBACK_THEMES = ["POETICS", "PRESENCE", "ATMOSPHERE", "SOLITUDE", "MEMORY", "PERCEPTION"];

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function classifyThemes(item) {
  if (item.theme) return { canonicalTheme: item.theme, candidates: [item.theme] };
  const titleText = String(item.title || "");
  const subjectText = String(item.subjects || "");
  const creatorText = String(item.creator || "");
  const descText = String(item.description || "");
  const fullText = `${titleText} ${subjectText} ${creatorText} ${descText}`;
  const candidates = [];
  const pushUnique = (word) => {
    if (word && !candidates.includes(word)) candidates.push(word);
  };

  let canonicalTheme = null;
  for (const [re, word] of TITLE_THEMES) {
    if (re.test(`${titleText} ${item.id || ""}`)) {
      canonicalTheme = word;
      pushUnique(word);
      break;
    }
  }

  let auteurTheme = null;
  for (const [re, word] of AUTEUR_THEMES) {
    if (re.test(fullText)) {
      auteurTheme = word;
      break;
    }
  }

  const titleLower = titleText.toLowerCase();
  const subjectLower = subjectText.toLowerCase();
  const descLower = descText.toLowerCase();
  const scored = [];
  for (const entry of THEME_LEXICON) {
    let score = 0;
    for (const term of entry.terms) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const re = new RegExp(`\\b${escaped}\\b`, "i");
      if (re.test(titleLower)) score += 4;
      if (re.test(subjectLower)) score += 3;
      if (re.test(descLower)) score += 1.5;
    }
    if (score > 0) scored.push({ theme: entry.theme, score });
  }
  scored.sort((a, b) => b.score - a.score);

  // Strong textual signals (title or subject match, score >= 3) go first; otherwise trust the auteur signature before weak description mentions
  for (const s of scored.filter((x) => x.score >= 3).slice(0, 3)) pushUnique(s.theme);
  if (auteurTheme) pushUnique(auteurTheme);
  for (const s of scored.filter((x) => x.score < 3).slice(0, 3)) pushUnique(s.theme);

  const pool = item.sourceKind === "videoArt" ? VIDEO_ART_FALLBACK_THEMES : CINEMA_FALLBACK_THEMES;
  const start = hashString(String(item.id || titleText)) % pool.length;
  for (let i = 0; i < pool.length; i++) {
    pushUnique(pool[(start + i) % pool.length]);
  }
  return { canonicalTheme, candidates };
}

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

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);

  // 1. Tight, high-taste avant-garde & video-art discovery (strictly excluding Prelinger corporate/old-timey reels)
  if (url.searchParams.get("list") === "1") {
    try {
      const ARTIST_GROUPS = [
        '("Maya Deren" OR "Man Ray" OR "Luis Bunuel" OR "Salvador Dali" OR "Jean Cocteau" OR "Marcel Duchamp" OR "Fernand Leger")',
        '("Andy Warhol" OR "Stan Brakhage" OR "Kenneth Anger" OR "Jonas Mekas" OR "Bruce Conner" OR "Nam June Paik" OR "Oskar Fischinger")',
        '("Chris Marker" OR "Agnes Varda" OR "Jean-Luc Godard" OR "Andrei Tarkovsky" OR "Jean Vigo" OR "Dziga Vertov" OR "Carl Theodor Dreyer")',
        '("Alejandro Jodorowsky" OR "Derek Jarman" OR "Chantal Akerman" OR "Norman McLaren" OR "Len Lye" OR "Hans Richter" OR "Rene Clair")',
        '("Yayoi Kusama" OR "Marina Abramovic" OR "Basquiat" OR "Keith Haring" OR "David Lynch" OR "Shinya Tsukamoto" OR "Bill Viola")',
        '("Wong Kar-wai" OR "Akira Kurosawa" OR "Yasujiro Ozu" OR "Federico Fellini" OR "Michelangelo Antonioni" OR "Ingmar Bergman" OR "Francois Truffaut")',
        '("Louis Malle" OR "Vera Chytilova" OR "Sergei Parajanov" OR "Wim Wenders" OR "Fassbinder" OR "Pasolini" OR "Werner Herzog")',
        '("Claire Denis" OR "Harmony Korine" OR "Gregg Araki" OR "Jean-Pierre Melville" OR "Abbas Kiarostami" OR "Takashi Miike" OR "Gus Van Sant")',
        '("John Cassavetes" OR "Jim Jarmusch" OR "Hal Hartley" OR "Todd Haynes" OR "John Waters" OR "David Cronenberg" OR "Terry Gilliam")',
        '("Kenji Mizoguchi" OR "Masaki Kobayashi" OR "Hiroshi Teshigahara" OR "Seijun Suzuki" OR "Nagisa Oshima" OR "Sion Sono" OR "Kiyoshi Kurosawa")',
        '("Edward Yang" OR "Hou Hsiao-hsien" OR "Tsai Ming-liang" OR "Apichatpong Weerasethakul" OR "Park Chan-wook" OR "Bong Joon-ho" OR "Hong Sang-soo")',
        '("Robert Bresson" OR "Eric Rohmer" OR "Jacques Rivette" OR "Jacques Demy" OR "Alain Resnais" OR "Marguerite Duras" OR "Leos Carax")',
        '("Luchino Visconti" OR "Vittorio De Sica" OR "Roberto Rossellini" OR "Bernardo Bertolucci" OR "Dario Argento" OR "Mario Bava" OR "Elio Petri")',
        '("Bela Tarr" OR "Krzysztof Kieslowski" OR "Andrzej Zulawski" OR "Milos Forman" OR "Jan Svankmajer" OR "Jiri Trnka" OR "Karel Zeman")',
        '("Pedro Almodovar" OR "Victor Erice" OR "Carlos Saura" OR "Lucrecia Martel" OR "Glauber Rocha" OR "Raul Ruiz" OR "Patricio Guzman")',
        '("Satyajit Ray" OR "Ritwik Ghatak" OR "Ousmane Sembene" OR "Djibril Diop Mambety" OR "Youssef Chahine" OR "Mohsen Makhmalbaf" OR "Jafar Panahi")',
        '("Michael Snow" OR "Hollis Frampton" OR "Paul Sharits" OR "Tony Conrad" OR "Harry Smith" OR "Jordan Belson" OR "James Whitney")',
        '("Shirley Clarke" OR "Barbara Hammer" OR "Carolee Schneemann" OR "Valie Export" OR "Martha Rosler" OR "Joan Jonas" OR "Pipilotti Rist")',
        '("Vito Acconci" OR "Bruce Nauman" OR "Chris Burden" OR "John Baldessari" OR "Gordon Matta-Clark" OR "Richard Serra" OR "Robert Smithson")',
        '("Matthew Barney" OR "Douglas Gordon" OR "Steve McQueen" OR "Isaac Julien" OR "Arthur Jafa" OR "Hito Steyerl" OR "Ryan Trecartin")',
        '("Chris Cunningham" OR "Michel Gondry" OR "Spike Jonze" OR "Jonathan Glazer" OR "Gaspar Noe" OR "Nicolas Winding Refn" OR "Yorgos Lanthimos")',
        '("Mika Rottenberg" OR "Cao Fei" OR "Camille Henrot" OR "Ed Atkins" OR "Jon Rafman" OR "Wu Tsang" OR "Korakrit Arunanondchai")',
        '("Laure Prouvost" OR "Agnieszka Polska" OR "Cecile B. Evans" OR "Jacolby Satterwhite" OR "Sadie Benning" OR "Leslie Thornton" OR "Peggy Ahwesh")',
        '("Su Friedrich" OR "Yvonne Rainer" OR "Trinh T. Minh-ha" OR "Coco Fusco" OR "Ana Mendieta" OR "Adrian Piper" OR "Dara Birnbaum")',
        '("Lynn Hershman Leeson" OR "Steina Vasulka" OR "Woody Vasulka" OR "Peter Campus" OR "Gary Hill" OR "Tony Oursler" OR "Paul McCarthy")',
        '("Mike Kelley" OR "Sophie Calle" OR "Francis Alys" OR "Santiago Sierra" OR "Teresa Margolles" OR "Alfredo Jaar" OR "Pierre Huyghe")',
        '("Kahlil Joseph" OR "Garrett Bradley" OR "Martine Syms" OR "Sondra Perry" OR "Kara Walker" OR "Carrie Mae Weems" OR "Theaster Gates")',
        '("Ai Weiwei" OR "Tino Sehgal" OR "Christian Marclay" OR "Tacita Dean" OR "William Kentridge" OR "Shirin Neshat" OR "Olafur Eliasson")',
        '("Guy Debord" OR "Harun Farocki" OR "Ulrike Ottinger" OR "Werner Schroeter" OR "Philippe Garrel" OR "Jean Eustache" OR "Maurice Pialat")'
      ];
      const group = ARTIST_GROUPS[Math.floor(Math.random() * ARTIST_GROUPS.length)];
      const videoArtPage = 1 + Math.floor(Math.random() * 5);
      const qArtist = encodeURIComponent(
        `mediatype:movies AND format:"MPEG4" AND ${group} AND NOT collection:prelinger AND NOT subject:("ai-generated" OR "ai art" OR "generative art" OR "porn" OR "porno" OR "hentai" OR "trailer" OR "review" OR "podcast")`
      );
      const qVideoArt = encodeURIComponent(
        `mediatype:movies AND format:"MPEG4" AND subject:"video art" AND NOT collection:prelinger AND NOT subject:("ai-generated" OR "ai art" OR "generative art" OR "porn" OR "porno" OR "hentai" OR "trailer" OR "review" OR "podcast")`
      );
      const [resArtist, resVideoArt] = await Promise.all([
        fetch(`https://archive.org/advancedsearch.php?q=${qArtist}&fl[]=identifier&fl[]=title&fl[]=subject&fl[]=description&fl[]=creator&rows=40&sort[]=downloads+desc&output=json`),
        fetch(`https://archive.org/advancedsearch.php?q=${qVideoArt}&fl[]=identifier&fl[]=title&fl[]=subject&fl[]=description&fl[]=creator&rows=40&page=${videoArtPage}&sort[]=downloads+desc&output=json`)
      ]);
      const dataArtist = resArtist.ok ? await resArtist.json() : null;
      const dataVideoArt = resVideoArt.ok ? await resVideoArt.json() : null;
      const BLOCK_RE = /(\bai\b|ai-generated|ai art|generative|artificial intelligence|deepfake|midjourney|sora|runway|stable diffusion|kling|bobsgame|porn|porno|hentai|onlyfans|ポルノ|エロ|trailer|podcast|reaction|review|lecture|webinar|gameplay)/i;

      const flattenField = (val) => Array.isArray(val) ? val.join(" ") : String(val || "");
      const parseDocs = (docs, sourceKind) => (docs || [])
        .filter((d) => {
          if (!d?.identifier || !d?.title || !/^[A-Za-z0-9._-]{2,100}$/.test(d.identifier)) return false;
          const meta = `${d.title} ${flattenField(d.subject)}`;
          return !BLOCK_RE.test(meta);
        })
        .map((d) => ({
          id: d.identifier,
          title: String(d.title).replace(/\s+/g, " ").trim().toUpperCase().slice(0, 38),
          subjects: flattenField(d.subject),
          creator: flattenField(d.creator),
          description: flattenField(d.description).replace(/<[^>]+>/g, " ").slice(0, 600),
          sourceKind
        }));

      // Pre-resolve and verify that every returned channel actually has a playable MP4 file
      const videoArtDocs = shuffle(parseDocs(dataVideoArt?.response?.docs, "videoArt")).slice(0, 8);
      const artistDocs = shuffle(parseDocs(dataArtist?.response?.docs, "artist")).slice(0, 8);
      const candidates = shuffle([...videoArtDocs, ...artistDocs]);
      const resolvedPool = await Promise.all(
        candidates.slice(0, 14).map(async (item) => {
          const info = await resolveMp4Url(item.id);
          return info ? { ...item, file: info.file } : null;
        })
      );

      const seenIds = new Set();
      const seenTitles = new Set();
      const unique = [];
      const addUnique = (item) => {
        if (!item) return false;
        const tKey = item.title.replace(/[^A-Z0-9]/g, "").slice(0, 20);
        if (seenIds.has(item.id) || (tKey && seenTitles.has(tKey))) return false;
        seenIds.add(item.id);
        if (tKey) seenTitles.add(tKey);
        unique.push(item);
        return true;
      };

      for (const item of resolvedPool) {
        if (unique.length >= 12) break;
        addUnique(item);
      }
      for (const item of shuffle(FALLBACK_CHANNELS)) {
        if (unique.length >= 12) break;
        addUnique(item);
      }
      const combined = shuffle(unique).slice(0, 12);
      const classified = combined.map((c) => classifyThemes(c));
      const usedThemes = new Set();
      const assignedThemes = new Array(combined.length);
      // Reserve canonical title themes first so iconic works always keep their exact theme
      classified.forEach((info, idx) => {
        if (info.canonicalTheme && !usedThemes.has(info.canonicalTheme)) {
          assignedThemes[idx] = info.canonicalTheme;
          usedThemes.add(info.canonicalTheme);
        }
      });
      classified.forEach((info, idx) => {
        if (assignedThemes[idx]) return;
        const unused = info.candidates.find((w) => !usedThemes.has(w));
        const chosen = unused || info.canonicalTheme || info.candidates[0] || "SIGNAL";
        assignedThemes[idx] = chosen;
        usedThemes.add(chosen);
      });

      const channels = combined.map((c, idx) => {
        const num = String(idx + 1).padStart(2, "0");
        const fileParam = c.file ? `&file=${encodeURIComponent(c.file)}` : "";
        return {
          id: num,
          identifier: c.id,
          theme: assignedThemes[idx],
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
      const channels = shuffle(FALLBACK_CHANNELS).map((c, idx) => {
        const num = String(idx + 1).padStart(2, "0");
        return {
          id: num,
          identifier: c.id,
          theme: c.theme,
          label: `CH.${num} / ${c.title}`,
          src: `/api/tv?id=${encodeURIComponent(c.id)}`
        };
      });
      return new Response(JSON.stringify({ channels }), {
        status: 200,
        headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*" }
      });
    }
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
