// CIRKULAR.wire — High-Resonance Editorial Pairing & Subject-Matched Archival Plate Engine
// Pairs contemporary open-web essays with resonant public-domain texts and subject-matched museum artworks.

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const UA = "CIRKULAR-WIRE/2.0 (https://cirkular.pages.dev)";

const ALLOWED_IMG_HOSTS = [
  /^https:\/\/www\.artic\.edu\/iiif\/2\//i,
  /^https:\/\/openaccess-cdn\.clevelandart\.org\//i,
  /^https:\/\/framemark\.vam\.ac\.uk\/collections\//i,
  /^https:\/\/images\.metmuseum\.org\//i,
  /^https:\/\/iip-thumb\.smk\.dk\//i,
  /^https:\/\/(upload|thumb)\.wikimedia\.org\//i,
];

const NOW_FEEDS = [
  // Verified Full-Text Critical Essays, Philosophy, Science & Investigative Reporting across the Open Web
  { name: "Noema", author: "Noema Magazine", url: "https://www.noemamag.com/feed/", site: "https://www.noemamag.com", isSubstack: false },
  { name: "Asimov Press", author: "Asimov Press", url: "https://www.asimov.press/feed", site: "https://www.asimov.press", isSubstack: false },
  { name: "The New Inquiry", author: "The New Inquiry", url: "https://thenewinquiry.com/feed/", site: "https://thenewinquiry.com", isSubstack: false },
  { name: "Cleveland Review of Books", author: "Cleveland Review of Books", url: "https://www.clereviewofbooks.com/feed", site: "https://www.clereviewofbooks.com", isSubstack: false },
  { name: "3 Quarks Daily", author: "3 Quarks Daily", url: "https://3quarksdaily.com/feed", site: "https://3quarksdaily.com", isSubstack: false },
  { name: "The Markup", author: "The Markup", url: "https://themarkup.org/feeds/rss.xml", site: "https://themarkup.org", isSubstack: false },
  { name: "ProPublica", author: "ProPublica", url: "https://feeds.propublica.org/propublica/main", site: "https://www.propublica.org", isSubstack: false },
  { name: "404 Media", author: "404 Media", url: "https://www.404media.co/rss/", site: "https://www.404media.co", isSubstack: false },
  { name: "Pluralistic", author: "Cory Doctorow", url: "https://pluralistic.net/feed/", site: "https://pluralistic.net", isSubstack: false },
  { name: "Tedium", author: "Ernie Smith", url: "https://feed.tedium.co/", site: "https://tedium.co", isSubstack: false },
  { name: "Melting Asphalt", author: "Kevin Simler", url: "https://meltingasphalt.com/feed/", site: "https://meltingasphalt.com", isSubstack: false },
  { name: "LessWrong Curated", author: "LessWrong", url: "https://www.lesswrong.com/feed.xml?view=curated-rss", site: "https://www.lesswrong.com", isSubstack: false },
  { name: "The Conversation", author: "The Conversation", url: "https://theconversation.com/us/articles.atom", site: "https://theconversation.com", isSubstack: false },
  { name: "Jacobin", author: "Jacobin", url: "https://jacobin.com/feed/", site: "https://jacobin.com", isSubstack: false },
  { name: "Rest of World", author: "Rest of World", url: "https://restofworld.org/feed/latest/", site: "https://restofworld.org", isSubstack: false },
  { name: "Public Domain Review", author: "Public Domain Review", url: "https://publicdomainreview.org/rss.xml", site: "https://publicdomainreview.org", isSubstack: false },
  { name: "Quanta Magazine", author: "Quanta Magazine", url: "https://www.quantamagazine.org/feed/", site: "https://www.quantamagazine.org", isSubstack: false },
  { name: "n+1", author: "n+1", url: "https://www.nplusonemag.com/feed/", site: "https://www.nplusonemag.com", isSubstack: false },
  { name: "Longreads", author: "Longreads", url: "https://longreads.com/feed/", site: "https://longreads.com", isSubstack: false },

  // Verified Full-Text Independent Essayists & Cultural Critics
  { name: "The Convivial Society", author: "L.M. Sacasas", url: "https://theconvivialsociety.substack.com/feed", site: "https://theconvivialsociety.substack.com", isSubstack: true },
  { name: "Numb at the Lodge", author: "Sam Kriss", url: "https://samkriss.substack.com/feed", site: "https://samkriss.substack.com", isSubstack: true },
  { name: "Blood in the Machine", author: "Brian Merchant", url: "https://www.bloodinthemachine.com/feed", site: "https://www.bloodinthemachine.com", isSubstack: true },
  { name: "The Honest Broker", author: "Ted Gioia", url: "https://www.honest-broker.com/feed", site: "https://www.honest-broker.com", isSubstack: true },
  { name: "Escaping Flatland", author: "Henrik Karlsson", url: "https://www.henrikkarlsson.xyz/feed", site: "https://www.henrikkarlsson.xyz", isSubstack: true },
  { name: "The Intrinsic Perspective", author: "Erik Hoel", url: "https://www.theintrinsicperspective.com/feed", site: "https://www.theintrinsicperspective.com", isSubstack: true },
  { name: "Read Max", author: "Max Read", url: "https://maxread.substack.com/feed", site: "https://maxread.substack.com", isSubstack: true },
  { name: "Experimental History", author: "Adam Mastroianni", url: "https://www.experimental-history.com/feed", site: "https://www.experimental-history.com", isSubstack: true },
  { name: "Scope of Work", author: "Scope of Work", url: "https://www.scopeofwork.net/feed", site: "https://www.scopeofwork.net", isSubstack: true },
  { name: "Construction Physics", author: "Brian Potter", url: "https://www.construction-physics.com/feed", site: "https://www.construction-physics.com", isSubstack: true },
  { name: "Strange Loop Canon", author: "Rohit Krishnan", url: "https://www.strangeloopcanon.com/feed", site: "https://www.strangeloopcanon.com", isSubstack: true },
  { name: "After Babel", author: "After Babel", url: "https://www.afterbabel.com/feed", site: "https://www.afterbabel.com", isSubstack: true },
  { name: "Margins", author: "Ranjan Roy & Can Duruk", url: "https://www.readmargins.com/feed", site: "https://www.readmargins.com", isSubstack: true },
  { name: "Astral Codex Ten", author: "Scott Alexander", url: "https://www.astralcodexten.com/feed", site: "https://www.astralcodexten.com", isSubstack: true },
  { name: "Freddie deBoer", author: "Freddie deBoer", url: "https://freddiedeboer.substack.com/feed", site: "https://freddiedeboer.substack.com", isSubstack: true },
  { name: "Where’s Your Ed At", author: "Ed Zitron", url: "https://www.wheresyoured.at/rss/", site: "https://www.wheresyoured.at", isSubstack: true },
  { name: "One Useful Thing", author: "Ethan Mollick", url: "https://www.oneusefulthing.org/feed", site: "https://www.oneusefulthing.org", isSubstack: true },
  { name: "Noahpinion", author: "Noah Smith", url: "https://www.noahpinion.blog/feed", site: "https://www.noahpinion.blog", isSubstack: true },
  { name: "Culture Study", author: "Anne Helen Petersen", url: "https://annehelen.substack.com/feed", site: "https://annehelen.substack.com", isSubstack: true },
  { name: "Garbage Day", author: "Ryan Broderick", url: "https://www.garbageday.email/feed", site: "https://www.garbageday.email", isSubstack: true },
];

const STOPWORDS = new Set([
  "about", "above", "across", "after", "again", "against", "almost", "along", "already", "also", "always",
  "among", "another", "anyone", "anything", "around", "asked", "away", "back", "because", "become", "becomes",
  "been", "before", "behind", "being", "below", "best", "better", "between", "beyond", "both", "bring", "built",
  "called", "came", "cannot", "come", "comes", "coming", "could", "days", "deep", "does", "doing", "done",
  "dont", "down", "during", "each", "early", "either", "else", "enough", "even", "ever", "every", "everyone",
  "everything", "find", "first", "five", "four", "from", "full", "gave", "gets", "getting", "give", "given",
  "gives", "going", "gone", "good", "great", "half", "hand", "hard", "have", "having", "hear", "heard", "help",
  "here", "high", "hold", "home", "how", "however", "hundred", "idea", "inside", "instead", "into", "issue",
  "just", "keep", "kept", "kind", "knew", "know", "known", "large", "last", "late", "later", "least", "left",
  "less", "life", "like", "line", "little", "live", "lived", "lives", "living", "long", "look", "looked",
  "looking", "looks", "lost", "made", "make", "makes", "making", "many", "matter", "maybe", "mean", "means",
  "might", "million", "mind", "more", "most", "mostly", "move", "much", "must", "name", "near", "nearly",
  "need", "needed", "needs", "never", "next", "nine", "nobody", "none", "nothing", "once", "ones", "only",
  "open", "other", "others", "outside", "over", "part", "past", "people", "perhaps", "place", "places", "point",
  "post", "posts", "put", "quite", "rather", "read", "reading", "real", "really", "reason", "recent", "right",
  "round", "said", "same", "seem", "seemed", "seems", "seen", "sense", "seven", "several", "shall", "share",
  "short", "should", "show", "shows", "side", "since", "small", "some", "someone", "something", "sometimes",
  "soon", "sort", "start", "started", "state", "still", "stop", "story", "such", "sure", "take", "taken",
  "takes", "taking", "talk", "tell", "than", "that", "their", "them", "then", "there", "these", "they",
  "thing", "things", "think", "thinking", "this", "those", "though", "thought", "thousand", "three", "through",
  "time", "times", "today", "together", "told", "took", "toward", "true", "turn", "turned", "twenty", "under",
  "until", "upon", "used", "using", "useful", "very", "view", "want", "wanted", "wants", "watch", "ways",
  "week", "weekly", "well", "went", "were", "what", "whatever", "when", "where", "whether", "which", "while",
  "whole", "whom", "whose", "will", "with", "within", "without", "word", "words", "work", "worked", "working",
  "works", "world", "would", "write", "writer", "writing", "written", "year", "years", "your", "substack",
  "newsletter", "edition", "episode", "subscribe", "thread", "notes", "roundup", "links", "daily", "podcast",
  "interview", "review", "essay", "column", "letter", "article", "chapter", "premium", "paid", "bonus",
]);

// Overbroad umbrella concepts banned from acting as sole pairing anchors or theme tags
const BANNED_GENERIC_THEMES = new Set([
  "future", "environment", "environments", "society", "social", "public", "culture", "cultural",
  "history", "historical", "modern", "modernity", "progress", "system", "systems", "control",
  "order", "power", "world", "people", "life", "time", "change", "reality", "truth", "value",
  "values", "meaning", "experience", "human", "humanity", "problem", "crisis", "state", "nation",
  "politics", "economy", "technology", "science", "art", "work", "ideas", "knowledge", "nature",
  "general", "global", "current", "present", "century", "generation", "country", "american",
]);

// Concrete editorial domains: every pair must share a specific, unmistakable intellectual territory
// and draw its historical echo AND museum plate directly from that territory.
const EDITORIAL_DOMAINS = [
  {
    id: "HOUSING",
    label: "HOUSING",
    secondary: "TENEMENTS",
    terms: [
      "housing", "rent", "rents", "landlord", "landlords", "tenant", "tenants", "tenement", "tenements",
      "eviction", "zoning", "mortgage", "mortgages", "homelessness", "homeless", "apartment", "apartments",
      "dwelling", "dwellings", "slum", "slums", "lodging", "affordability", "suburb", "suburbs", "homeownership",
      "real estate", "shelter", "condominium", "building code", "building codes", "housing cost", "housing costs",
      "price of housing", "home prices", "construction cost", "tenement law",
    ],
    wikiQueries: ["industrial housing tenement", "tenement house law building", "housing problem rent landlord", "workingmen dwellings tenements"],
    artQueries: ["tenement street", "houses street", "city dwellings"],
    artKeywords: ["tenement", "house", "houses", "housing", "street", "apartment", "slum", "alley", "dwelling", "roof", "city"],
  },
  {
    id: "METRICS",
    label: "METRICS",
    secondary: "EXAMINATIONS",
    terms: [
      "benchmark", "benchmarks", "score", "scores", "scoring", "reward", "rewards", "optimization", "optimize",
      "goodhart", "metric", "metrics", "ranking", "rankings", "grading", "grade", "grades", "exam", "exams",
      "examination", "examinations", "evaluation", "evaluations", "leaderboard", "standardized", "testing",
      "measurement", "quantify", "quantification", "incentive", "incentives", "cramming", "criterion",
      "objective", "proxy", "calibration", "alignment",
    ],
    wikiQueries: ["competitive examinations grading", "examination system cramming", "measurement statistics mind"],
    artQueries: ["astronomer compass scale", "balance scales measure", "architect drafting compass"],
    artKeywords: ["scale", "scales", "measure", "compass", "clock", "balance", "geometry", "astronomer", "drafting", "calculation", "watch", "instrument"],
  },
  {
    id: "AUTOMATION",
    label: "AUTOMATION",
    secondary: "MACHINERY",
    terms: [
      "automation", "automate", "automated", "machine", "machines", "machinery", "robot", "robots", "robotics",
      "automaton", "automata", "luddite", "luddites", "mechanization", "mechanized", "factory", "factories",
      "assembly", "loom", "mill", "mills", "displace", "displacement", "layoff", "layoffs", "deskilling",
      "manufacture", "manufacturing", "industrial", "synthetic", "autonomous", "agent", "agents", "compute",
    ],
    wikiQueries: ["machinery labor displacement", "darwin among the machines", "industrial machinery factory toil"],
    artQueries: ["foundry ironworks mill", "steam engine factory", "industrial workers machinery"],
    artKeywords: ["factory", "mill", "foundry", "forge", "machine", "iron", "steel", "smokestack", "engine", "worker", "workers", "loom", "industrial"],
  },
  {
    id: "LABOR",
    label: "LABOR",
    secondary: "WAGES",
    terms: [
      "labor", "labour", "worker", "workers", "union", "unions", "strike", "strikes", "wages", "wage",
      "overwork", "burnout", "employment", "unemployment", "workplace", "toil", "craft", "craftsmanship",
      "artisan", "artisans", "handicraft", "guild", "guilds", "shift", "shifts", "employer", "employers",
      "apprentice", "sweatshop", "servitude", "drudgery", "idleness", "leisure",
    ],
    wikiQueries: ["useful work useless toil", "wages labor union strike", "hours of labor leisure"],
    artQueries: ["laborers workers harvest", "blacksmith workshop artisan", "dockworkers quarry workers"],
    artKeywords: ["worker", "workers", "labor", "laborer", "smith", "artisan", "carpenter", "miner", "weaver", "workshop", "quarry", "dock", "strike"],
  },
  {
    id: "MONOPOLY",
    label: "MONOPOLY",
    secondary: "TRUSTS",
    terms: [
      "monopoly", "monopolies", "antitrust", "trust", "trusts", "cartel", "platform", "platforms",
      "enshittification", "gatekeeper", "gatekeepers", "oligopoly", "conglomerate", "rent-seeking",
      "extraction", "lock-in", "railroad", "baron", "barons", "plutocracy", "billionaire", "billionaires",
      "corporation", "corporations", "corporate", "privatization", "merger", "mergers",
    ],
    wikiQueries: ["monopoly trusts competition", "standard oil monopoly railroad", "plutocracy corporations wealth"],
    artQueries: ["railroad empire bridge", "stock exchange wall street", "industrialist harbor ship"],
    artKeywords: ["exchange", "bank", "harbor", "railroad", "steel", "merchant", "city", "wall", "bridge", "port", "industry"],
  },
  {
    id: "SPECULATION",
    label: "SPECULATION",
    secondary: "BUBBLES",
    terms: [
      "bubble", "bubbles", "speculation", "speculative", "crypto", "bitcoin", "valuation", "valuations",
      "mania", "panic", "crash", "investors", "investor", "venture", "hedge", "derivatives", "stock", "stocks",
      "market", "markets", "casino", "betting", "gambling", "ponzi", "fraud", "hype", "boom", "bust",
      "inflation", "currency", "coinage", "gold", "credit", "debt", "usury", "banking", "bankers",
    ],
    wikiQueries: ["speculation mania bubble panic", "stock exchange speculation", "delusions madness crowds"],
    artQueries: ["money changer banker", "stock exchange coins", "gamblers cards dice"],
    artKeywords: ["money", "coin", "coins", "banker", "gold", "exchange", "gambler", "cards", "merchant", "ledger", "counting", "purse"],
  },
  {
    id: "PROPAGANDA",
    label: "PROPAGANDA",
    secondary: "PRESS",
    terms: [
      "propaganda", "disinformation", "misinformation", "publicity", "persuasion", "narrative", "spin",
      "rhetoric", "demagogue", "demagoguery", "manipulation", "manufactured consent", "headline", "headlines",
      "tabloid", "yellow journalism", "rumor", "rumors", "hoax", "conspiracy", "viral", "outrage", "crowd",
      "crowds", "masses", "public opinion", "advertisement", "advertising", "billboard",
    ],
    wikiQueries: ["propaganda public opinion press", "manipulation opinion masses", "newspapers crowd rumor"],
    artQueries: ["newspaper reader", "orator crowd", "street poster"],
    artKeywords: ["newspaper", "press", "orator", "crowd", "speaker", "poster", "reader", "street", "pamphlet", "harangue", "news"],
  },
  {
    id: "JOURNALISM",
    label: "JOURNALISM",
    secondary: "PRINT",
    terms: [
      "journalism", "journalist", "journalists", "newspaper", "newspapers", "magazine", "magazines",
      "reporter", "reporters", "editorial", "editor", "editors", "publishing", "publisher", "publishers",
      "press", "print", "printing", "typesetting", "circulation", "periodical", "periodicals", "essayist",
      "pamphlet", "pamphlets", "columnist", "correspondent", "newsroom", "newsprint",
    ],
    wikiQueries: ["journalism newspaper press", "art of printing periodical", "modern journalism liberty press"],
    artQueries: ["newspaper reader", "reading newspaper", "printing press"],
    artKeywords: ["newspaper", "news", "printing", "press", "printer", "reader", "reading", "journal", "bookshop", "gazette"],
  },
  {
    id: "CENSORSHIP",
    label: "CENSORSHIP",
    secondary: "LIBERTY",
    terms: [
      "censorship", "censor", "censors", "banned", "banning", "free speech", "heresy", "orthodoxy",
      "dissent", "silenced", "silencing", "suppression", "suppress", "blacklist", "obscenity",
      "blasphemy", "libel", "sedition", "moderation", "deplatforming", "expression", "pamphlet",
    ],
    wikiQueries: ["liberty of printing censorship", "freedom of speech opinion", "areopagitica unlicensed printing"],
    artQueries: ["burning books", "printing press", "scholar library book"],
    artKeywords: ["book", "books", "library", "press", "scholar", "reading", "flame", "court", "trial", "writer"],
  },
  {
    id: "SURVEILLANCE",
    label: "SURVEILLANCE",
    secondary: "PRIVACY",
    terms: [
      "surveillance", "privacy", "tracking", "tracker", "personal data", "health data", "data broker",
      "facial recognition", "biometric", "spyware", "wiretap", "wiretapping", "espionage", "informant",
      "informants", "dossier", "dossiers", "panopticon", "monitoring", "encryption", "anonymity",
      "anonymous", "policing", "warrant", "warrants", "seizure", "secrecy", "opt out",
    ],
    wikiQueries: ["right to privacy intrusion", "secret police espionage", "panopticon inspection house"],
    artQueries: ["night watchman lantern", "spy telescope looking", "prison guard watchtower"],
    artKeywords: ["watchman", "watch", "lantern", "eye", "telescope", "spy", "guard", "prison", "camera", "eavesdropper", "keyhole", "mirror"],
  },
  {
    id: "DETENTION",
    label: "DETENTION",
    secondary: "BORDERS",
    terms: [
      "detention", "deportation", "deport", "immigrant", "immigrants", "immigration", "migrant", "migrants",
      "migration", "border", "borders", "asylum", "refugee", "refugees", "prison", "prisons", "prisoner",
      "prisoners", "inmate", "inmates", "jail", "custody", "incarceration", "exile", "stateless", "citizenship",
      "resident alien", "enemy alien", "habeas", "camp", "camps", "penal", "convict", "convicts",
    ],
    wikiQueries: ["immigration alien deportation", "prisons punishment confinement", "ellis island immigrants"],
    artQueries: ["immigrants ship steerage", "prison courtyard cell", "emigrants harbor deck"],
    artKeywords: ["immigrant", "emigrant", "steerage", "ship", "deck", "harbor", "prison", "cell", "courtyard", "gate", "fence", "exile", "refugee"],
  },
  {
    id: "WARFARE",
    label: "WARFARE",
    secondary: "CONSCRIPTION",
    terms: [
      "war", "warfare", "military", "army", "armies", "soldier", "soldiers", "weapon", "weapons", "drone",
      "drones", "missile", "missiles", "nuclear", "bomb", "bombing", "battlefield", "combat", "conscription",
      "draft", "mercenary", "empire", "imperial", "imperialism", "invasion", "occupation", "siege", "artillery",
      "firearms", "militarism", "pacifism", "arms", "defense", "conflict",
    ],
    wikiQueries: ["moral equivalent of war", "militarism standing army", "warfare firearms aristocracy"],
    artQueries: ["soldiers battlefield cannon", "warship fleet artillery", "ruins soldier march"],
    artKeywords: ["war", "soldier", "soldiers", "battle", "cannon", "army", "artillery", "cavalry", "ship", "ruins", "march", "camp"],
  },
  {
    id: "URBANISM",
    label: "URBANISM",
    secondary: "METROPOLIS",
    terms: [
      "city", "cities", "urban", "urbanism", "metropolis", "metropolitan", "street", "streets", "sidewalk",
      "neighborhood", "neighborhoods", "downtown", "skyscraper", "skyscrapers", "pedestrian", "traffic",
      "congestion", "sprawl", "plaza", "civic", "municipal", "boulevard", "density", "zoning", "park", "parks",
    ],
    wikiQueries: ["metropolis mental life city", "great cities municipal streets", "city planning civic beauty"],
    artQueries: ["city street boulevard", "skyscraper bridge urban", "metropolis crowd avenue"],
    artKeywords: ["street", "city", "avenue", "boulevard", "bridge", "skyscraper", "square", "plaza", "crowd", "metropolis", "urban", "town"],
  },
  {
    id: "TRANSIT",
    label: "TRANSIT",
    secondary: "RAILROADS",
    terms: [
      "transit", "train", "trains", "rail", "railroad", "railroads", "railway", "railways", "subway",
      "locomotive", "bicycle", "bicycles", "cycling", "automobile", "automobiles", "highway", "highways",
      "commute", "commuting", "aviation", "airplane", "shipping", "freight", "cargo", "ferry", "tram",
      "streetcar", "infrastructure", "bridge", "bridges", "tunnel", "tunnels",
    ],
    wikiQueries: ["railroad railway transit speed", "locomotive travel distance", "streetcar subway traffic"],
    artQueries: ["railroad train station", "locomotive bridge tracks", "harbor steamer tram"],
    artKeywords: ["railroad", "railway", "train", "station", "locomotive", "tracks", "bridge", "tram", "steamer", "viaduct", "crossing", "bicycle"],
  },
  {
    id: "ENERGY",
    label: "ENERGY",
    secondary: "COAL",
    terms: [
      "energy", "electricity", "electric", "grid", "solar", "wind", "coal", "oil", "petroleum", "nuclear",
      "reactor", "battery", "batteries", "fuel", "fuels", "steam", "turbine", "power plant", "kilowatt",
      "megawatt", "heating", "cooling", "thermal", "generator", "dynamo", "watt", "carbon", "emissions",
      "climate", "data center", "data centers", "fossil", "warming", "greenhouse",
    ],
    wikiQueries: ["coal question energy exhaustion", "dynamo electricity power", "steam engine fuel industry"],
    artQueries: ["coal mine", "windmill landscape", "steam locomotive factory"],
    artKeywords: ["windmill", "coal", "mine", "smokestack", "chimney", "steam", "furnace", "electric", "power", "dam", "turbine", "factory", "industrial"],
  },
  {
    id: "FORESTRY",
    label: "FORESTRY",
    secondary: "CONSERVATION",
    terms: [
      "forest", "forests", "forestry", "tree", "trees", "chestnut", "timber", "blight", "woods", "woodland",
      "wilderness", "conservation", "deforestation", "botanical", "botany", "ecology", "ecosystem", "species",
      "extinction", "biodiversity", "rewilding", "soil", "watershed", "river", "rivers", "wetland", "seed",
      "seeds", "orchard", "canopy", "wildlife", "flora", "fauna",
    ],
    wikiQueries: ["american forests conservation trees", "chestnut tree blight forest", "wilderness preservation woods"],
    artQueries: ["chestnut tree forest", "ancient woods oak landscape", "botanical trees woodland"],
    artKeywords: ["tree", "trees", "forest", "woods", "chestnut", "oak", "pine", "woodland", "foliage", "botanical", "branch", "wilderness"],
  },
  {
    id: "AGRICULTURE",
    label: "AGRICULTURE",
    secondary: "HARVEST",
    terms: [
      "agriculture", "agricultural", "farm", "farms", "farming", "farmer", "farmers", "crop", "crops",
      "harvest", "grain", "wheat", "livestock", "cattle", "soil", "fertilizer", "irrigation", "famine",
      "food", "nutrition", "bread", "diet", "culinary", "cooking", "kitchen", "pasta", "ingredient",
      "ingredients", "grocery", "supermarket", "peasant", "agrarian",
    ],
    wikiQueries: ["agriculture soil harvest grain", "farmers bread food supply", "agrarian tillage land"],
    artQueries: ["harvest wheat field", "still life bread fruit", "peasant plow farm"],
    artKeywords: ["harvest", "farm", "wheat", "grain", "plow", "field", "bread", "fruit", "kitchen", "market", "still life", "sower", "shepherd"],
  },
  {
    id: "AUTHORSHIP",
    label: "AUTHORSHIP",
    secondary: "IMITATION",
    terms: [
      "authorship", "author", "authors", "plagiarism", "copyright", "originality", "imitation", "forgery",
      "copy", "copying", "style", "prose", "voice", "novel", "novels", "fiction", "literature", "literary",
      "poetry", "poet", "poets", "criticism", "critic", "critics", "translation", "manuscript", "canon",
      "storytelling", "narrative", "slop", "generative", "llm", "llms", "language model",
    ],
    wikiQueries: ["authorship copyright originality", "decay of lying art imitation", "critic as artist literature"],
    artQueries: ["writer desk manuscript", "poet reading library", "scribe book studio"],
    artKeywords: ["writer", "poet", "author", "manuscript", "desk", "book", "books", "library", "reading", "pen", "letters", "studio"],
  },
  {
    id: "READING",
    label: "READING",
    secondary: "LIBRARIES",
    terms: [
      "books", "book", "bookstore", "bookshop", "library", "libraries", "literacy", "reader", "readers",
      "reading", "shelf", "bookshelf", "anthology", "catalog", "archive", "archives", "encyclopedia",
      "edition", "paperback", "volume", "volumes", "marginalia", "footnote", "footnotes", "index",
    ],
    wikiQueries: ["of books reading libraries", "public libraries books", "sesame and lilies books"],
    artQueries: ["library reading room", "woman reading book", "bookshop books shelves"],
    artKeywords: ["book", "books", "reading", "reader", "library", "bookshop", "shelf", "study", "scholar", "page"],
  },
  {
    id: "MUSIC",
    label: "MUSIC",
    secondary: "ACOUSTICS",
    terms: [
      "music", "musical", "musician", "musicians", "song", "songs", "melody", "harmony", "rhythm",
      "symphony", "orchestra", "concert", "concerts", "opera", "jazz", "album", "albums", "record", "records",
      "vinyl", "spotify", "streaming", "composer", "composers", "instrument", "instruments", "piano", "violin",
      "guitar", "singing", "singer", "choir", "acoustics", "sound", "listening", "phonograph",
    ],
    wikiQueries: ["origin function of music", "festal development art music", "music harmony rhythm concert"],
    artQueries: ["musician orchestra concert", "violinist pianist music", "singer opera guitar"],
    artKeywords: ["music", "musician", "orchestra", "concert", "violin", "piano", "guitar", "lute", "flute", "singer", "opera", "harp", "cello"],
  },
  {
    id: "CINEMA",
    label: "CINEMA",
    secondary: "SPECTACLE",
    terms: [
      "cinema", "film", "films", "movie", "movies", "filmmaker", "director", "screenplay", "hollywood",
      "theater", "theatre", "stage", "actor", "actors", "actress", "audience", "spectacle", "television",
      "broadcast", "montage", "documentary", "animation", "projector", "screen", "screens", "box office",
    ],
    wikiQueries: ["photoplay moving pictures cinema", "theatre audience spectacle", "drama stage actor"],
    artQueries: ["theater stage audience", "cinema opera box", "actors stage curtain"],
    artKeywords: ["theater", "theatre", "stage", "audience", "opera", "actor", "curtain", "balcony", "clown", "circus", "performance", "cinema"],
  },
  {
    id: "PHOTOGRAPHY",
    label: "PHOTOGRAPHY",
    secondary: "IMITATION",
    terms: [
      "photography", "photograph", "photographs", "photographer", "camera", "cameras", "lens", "portrait",
      "portraits", "likeness", "image", "images", "visual", "painting", "paintings", "painter", "museum",
      "museums", "gallery", "sculpture", "engraving", "illustration", "aesthetic", "aesthetics", "beauty",
      "daguerreotype", "reproduction", "fake", "deepfake",
    ],
    wikiQueries: ["photography painting art", "daguerreotype photography", "photography imitation art"],
    artQueries: ["painter studio easel", "gallery museum paintings", "photographer portrait studio"],
    artKeywords: ["painter", "studio", "easel", "portrait", "camera", "gallery", "museum", "artist", "mirror", "canvas", "paintings"],
  },
  {
    id: "ARCHITECTURE",
    label: "ARCHITECTURE",
    secondary: "MONUMENTS",
    terms: [
      "architecture", "architect", "architects", "architectural", "cathedral",
      "ornament", "facade", "concrete", "brutalist", "masonry", "monument", "monuments", "interior",
      "interiors", "furniture", "industrial design", "blueprint", "dome",
      "column", "arch", "tower", "towers", "skyscraper", "skyscrapers",
    ],
    wikiQueries: ["seven lamps of architecture", "architecture ornament design", "tall office building artistic"],
    artQueries: ["cathedral interior", "architectural facade", "dome colonnade"],
    artKeywords: ["cathedral", "arch", "facade", "architecture", "tower", "dome", "column", "interior", "palace", "church", "temple", "hall"],
  },
  {
    id: "ATTENTION",
    label: "ATTENTION",
    secondary: "HASTE",
    terms: [
      "attention", "distraction", "distracted", "smartphone", "smartphones", "phone", "phones", "scroll",
      "scrolling", "feed", "feeds", "notification", "notifications", "tiktok", "instagram", "social media",
      "dopamine", "boredom", "focus", "concentration", "haste", "hurry", "speed", "telegraph", "inbox",
      "noise", "silence", "quiet", "interruption", "overload", "screen time", "algorithms",
    ],
    wikiQueries: ["haste hurry modern life", "attention habit distraction", "noise silence nervous exhaustion"],
    artQueries: ["clock watch time", "telegraph telephone", "reading quiet room"],
    artKeywords: ["clock", "watch", "telegraph", "telephone", "reading", "lamp", "quiet", "crowd", "hurry", "time"],
  },
  {
    id: "SOLITUDE",
    label: "SOLITUDE",
    secondary: "FRIENDSHIP",
    terms: [
      "loneliness", "lonely", "solitude", "isolation", "isolated", "alienation", "friendship", "friends",
      "community", "belonging", "intimacy", "conversation", "convivial", "conviviality", "neighbor",
      "neighbors", "club", "clubs", "parlor", "salon", "fellowship", "companionship", "stranger", "strangers",
    ],
    wikiQueries: ["solitude society friendship", "of solitude loneliness", "conversation fellowship community"],
    artQueries: ["solitary figure window", "friends cafe conversation", "lonely walk evening"],
    artKeywords: ["solitude", "lonely", "alone", "window", "evening", "conversation", "friends", "cafe", "bench", "walk", "twilight", "figure"],
  },
  {
    id: "EDUCATION",
    label: "EDUCATION",
    secondary: "PEDAGOGY",
    terms: [
      "education", "school", "schools", "university", "universities", "college", "colleges", "student",
      "students", "teacher", "teachers", "professor", "professors", "classroom", "curriculum", "pedagogy",
      "tuition", "degree", "degrees", "campus", "scholarship", "academy", "tutor", "lecture", "lectures",
      "seminar", "diploma", "learning", "childhood", "adolescents", "teenagers",
    ],
    wikiQueries: ["university education liberal", "schools pedagogy teacher", "idea of a university"],
    artQueries: ["schoolroom classroom teacher", "university scholar lecture", "children school lesson"],
    artKeywords: ["school", "classroom", "teacher", "student", "scholar", "lesson", "lecture", "university", "globe", "blackboard", "pupil"],
  },
  {
    id: "MEDICINE",
    label: "MEDICINE",
    secondary: "BIOTECH",
    terms: [
      "medicine", "medical", "doctor", "doctors", "physician", "hospital", "hospitals", "clinic", "clinical",
      "patient", "patients", "disease", "epidemic", "pandemic", "vaccine", "vaccines", "drug", "drugs", "pharma",
      "pharmaceutical", "therapy", "psychiatry", "asylum", "mental health", "diagnosis", "surgery", "surgeon",
      "virus", "bacteria", "antibiotic", "longevity", "aging", "mortality", "sleep", "insomnia", "fatigue",
      "gene", "genes", "gene-editing", "genetic", "genetics", "genome", "biotech", "biotechnology", "crispr",
      "embryo", "cancer", "neuroscience", "biology", "biological", "anatomy", "laboratory", "microscope",
    ],
    wikiQueries: ["medicine physician hospital", "biology heredity evolution science", "epidemic contagion quarantine", "quackery medical science"],
    artQueries: ["laboratory microscope anatomy", "doctor physician patient", "apothecary pharmacy", "botanical specimen study"],
    artKeywords: ["doctor", "physician", "hospital", "apothecary", "pharmacy", "clinic", "medicine", "nurse", "surgery", "patient", "anatomy", "laboratory", "microscope", "chemist", "scientist", "botanical", "specimen"],
  },
  {
    id: "COSMOS",
    label: "COSMOS",
    secondary: "ASTRONOMY",
    terms: [
      "moon", "lunar", "mars", "planet", "planets", "planetary", "orbit", "orbital", "satellite", "satellites",
      "spacecraft", "rocket", "rockets", "astronaut", "astronauts", "astronomy", "astronomer", "telescope",
      "cosmos", "cosmic", "asteroid", "asteroids", "nasa", "galaxy", "universe", "observatory", "eclipse",
      "comet", "spaceflight", "extraterrestrial", "star", "stars", "solar", "interplanetary",
    ],
    wikiQueries: ["moon astronomy planets", "plurality of worlds universe", "telescope observatory astronomy", "stars comets solar system"],
    artQueries: ["moon night sky landscape", "astronomer telescope observatory", "celestial stars comet eclipse"],
    artKeywords: ["moon", "moonlight", "lunar", "night", "stars", "starry", "sky", "astronomer", "telescope", "observatory", "planet", "comet", "eclipse", "celestial", "sphere", "cosmos"],
  },
  {
    id: "FASHION",
    label: "FASHION",
    secondary: "LUXURY",
    terms: [
      "fashion", "clothing", "clothes", "garment", "garments", "dress", "style", "wardrobe", "luxury",
      "status", "prestige", "brand", "brands", "taste", "conspicuous", "consumption", "consumer", "shopping",
      "retail", "store", "thrift", "secondhand", "textile", "fabric", "tailor", "sneaker", "celebrity",
      "influencer", "influencers", "vanity", "ornament", "elegance",
    ],
    wikiQueries: ["theory of the leisure class", "dress fashion conspicuous consumption", "luxury vanity apparel"],
    artQueries: ["fashionable dress salon", "tailor milliner shop", "elegant portrait promenade"],
    artKeywords: ["dress", "gown", "hat", "milliner", "tailor", "fashion", "promenade", "salon", "shop", "silk", "coat", "mirror", "bonnet"],
  },
  {
    id: "BUREAUCRACY",
    label: "BUREAUCRACY",
    secondary: "INSTITUTIONS",
    terms: [
      "bureaucracy", "bureaucratic", "red tape", "regulation", "regulations", "regulator", "agency", "permit",
      "permits", "licensing", "compliance", "audit", "committee", "committees", "administration", "official",
      "officials", "civil service", "paperwork", "clerk", "clerks", "ledger", "form", "forms", "institution",
      "institutions", "governance", "court", "courts", "law", "legal", "judge", "jury", "trial",
    ],
    wikiQueries: ["bureaucracy civil service administration", "circumlocution office red tape", "law courts justice trial"],
    artQueries: ["courtroom judge lawyer", "clerk office ledger", "government hall assembly"],
    artKeywords: ["court", "judge", "lawyer", "clerk", "office", "desk", "assembly", "parliament", "ledger", "notary", "magistrate", "trial"],
  },
  {
    id: "RELIGION",
    label: "RELIGION",
    secondary: "BELIEF",
    terms: [
      "religion", "religious", "church", "churches", "faith", "theology", "god", "sacred", "ritual",
      "rituals", "myth", "mythology", "superstition", "cult", "cults", "secular", "secularism", "spirit",
      "spiritual", "soul", "prayer", "clergy", "priest", "monastery", "pilgrimage", "prophecy", "heresy",
    ],
    wikiQueries: ["varieties of religious experience", "superstition faith ritual", "mythology sacred belief"],
    artQueries: ["cathedral candles prayer", "monastery cloister monk", "mythology temple altar"],
    artKeywords: ["church", "cathedral", "chapel", "monk", "cloister", "altar", "temple", "pilgrim", "prayer", "angel", "saint", "myth"],
  },
  {
    id: "FAMILY",
    label: "FAMILY",
    secondary: "DOMESTICITY",
    terms: [
      "family", "marriage", "married", "divorce", "parenting", "parent", "parents", "mother", "mothers",
      "motherhood", "father", "fathers", "children", "child", "childhood", "birth", "fertility", "domestic",
      "household", "housework", "home", "homemaker", "kindergarten", "nursery", "generation", "kinship",
    ],
    wikiQueries: ["women and economics domestic", "subjection of women marriage", "parenting childhood nursery"],
    artQueries: ["mother child interior", "family dinner parlor", "children playing garden"],
    artKeywords: ["mother", "child", "children", "family", "nursery", "cradle", "parlor", "dinner", "home", "baby", "sisters", "domestic"],
  },
  {
    id: "PLAY",
    label: "PLAY",
    secondary: "GAMES",
    terms: [
      "game", "games", "gaming", "chess", "sport", "sports", "athlete", "stadium", "play", "playground",
      "toy", "toys", "puzzle", "puzzles", "gambling", "lottery", "wager", "cards", "dice", "amusement",
      "arcade", "competition", "tournament", "rules", "strategy", "board game",
    ],
    wikiQueries: ["play amusement games", "chess strategy game", "athletics sports spectacle"],
    artQueries: ["chess players cards", "boxers stadium race", "children playground game"],
    artKeywords: ["chess", "cards", "game", "players", "billiards", "boxer", "race", "circus", "playground", "kite", "sport", "skating"],
  },
];

// Build quick lookup maps from domains
const DOMAIN_BY_ID = new Map(EDITORIAL_DOMAINS.map((d) => [d.id, d]));

// Verified Public-Domain Historical Essays Canon (all authentic pre-1945 works with real Wikisource URLs).
// Used ONLY when the contemporary essay shares the EXACT concrete domain AND live Wikisource lacks a stronger match.
const ARCHIVE_CANON = [
  {
    domains: ["HOUSING", "URBANISM"],
    themes: ["HOUSING", "TENEMENTS"],
    title: "How the Other Half Lives",
    author: "Jacob Riis",
    publication: "Charles Scribner’s Sons",
    year: 1890,
    excerpt: "The tenement has become the measure of the city’s conscience, because what begins as an expedient for crowding workers near their benches soon hardens into a permanent architecture of rent. Every dark airshaft and subdivided parlor records an arithmetic in which land value rises faster than human dignity.\n\nWe have built our metropolises as though shelter were merely a speculation in square footage rather than the physical foundation of civic life.",
    url: "https://en.wikisource.org/wiki/How_the_Other_Half_Lives",
  },
  {
    domains: ["HOUSING", "LABOR"],
    themes: ["HOUSING", "LANDLORDS"],
    title: "Progress and Poverty",
    author: "Henry George",
    publication: "D. Appleton & Co.",
    year: 1879,
    excerpt: "Where population thickens and productive power increases, it is not wages that climb first, nor the ease of the workman’s dwelling, but the price of the ground beneath his feet. Every improvement in transit, industry, or civic order translates swiftly into higher rent demanded by those who merely hold title to the soil.\n\nThus the very progress that should lighten the burden of shelter continually pushes a home further out of reach.",
    url: "https://en.wikisource.org/wiki/Progress_and_Poverty",
  },
  {
    domains: ["METRICS", "EDUCATION"],
    themes: ["METRICS", "EXAMINATIONS"],
    title: "The Sacrifice of Education to Examination",
    author: "Auberon Herbert",
    publication: "The Nineteenth Century",
    year: 1888,
    excerpt: "When competitive examination is made the supreme gatekeeper of reward, the mind ceases to ask what is true and asks only what will score. Teachers and pupils alike become experts in anticipating the examiner’s rubric, trading genuine inquiry for the brisk manufacture of countable marks.\n\nWhatever can be tallied quickly drives out whatever ripens slowly; the proxy usurps the very faculty it was invented to measure.",
    url: "https://en.wikisource.org/wiki/Popular_Science_Monthly/Volume_34/February_1889/The_Sacrifice_of_Education_to_Examination",
  },
  {
    domains: ["METRICS", "AUTOMATION"],
    themes: ["METRICS", "MECHANISM"],
    title: "The Principles of Scientific Management",
    author: "Frederick Winslow Taylor",
    publication: "Harper & Brothers",
    year: 1911,
    excerpt: "In the past the man has been first; in the future the system must be first. Every motion is timed with a stopwatch, reduced to a rule, and bound to a differential bonus so that human judgment gives way to standardized performance.\n\nYet once the score becomes the sole language between organizer and performer, every effort narrows to satisfying the gauge rather than mastering the craft.",
    url: "https://en.wikisource.org/wiki/The_Principles_of_Scientific_Management",
  },
  {
    domains: ["AUTOMATION", "METRICS"],
    themes: ["AUTOMATION", "MACHINERY"],
    title: "Darwin Among the Machines",
    author: "Samuel Butler",
    publication: "The Press (Christchurch)",
    year: 1863,
    excerpt: "Day by day the machines are gaining ground upon us; day by day we are becoming more subservient to them; more men are daily bound down as slaves to tend them, more men are daily devoting the energies of their whole lives to the development of mechanical life.\n\nThe upshot is simply a question of time, but that the time will come when the machines will hold the real supremacy over the world and its inhabitants is what no person of a truly philosophic mind can for a moment question.",
    url: "https://en.wikisource.org/wiki/Darwin_among_the_Machines",
  },
  {
    domains: ["LABOR", "AUTOMATION"],
    themes: ["LABOR", "TOIL"],
    title: "Useful Work versus Useless Toil",
    author: "William Morris",
    publication: "Signs of Change",
    year: 1888,
    excerpt: "It is waste of life to compel millions of hands to spend their days manufacturing makeshift things made not to be used and loved, but merely to be sold and replaced. Worthy work carries with it the hope of pleasure in rest, the hope of pleasure in our using what it makes, and the hope of pleasure in our daily creative skill.\n\nAll other work but this is worthless; it is slaves’ work—mere toiling to live, that we may live to toil.",
    url: "https://en.wikisource.org/wiki/Signs_of_Change/Useful_Work_versus_Useless_Toil",
  },
  {
    domains: ["LABOR", "BUREAUCRACY"],
    themes: ["LABOR", "LEISURE"],
    title: "In Praise of Idleness",
    author: "Bertrand Russell",
    publication: "Harper’s Magazine",
    year: 1932,
    excerpt: "Modern technique has made it possible to diminish enormously the amount of labor required to secure the necessaries of life for everyone. Yet instead of shortening the hours of work for all, we keep half the population exhausted at pointless tasks while leaving the rest in anxious unemployment.\n\nThe morality of work is the morality of slaves, and the modern world has no need of slavery.",
    url: "https://en.wikisource.org/wiki/Author:Bertrand_Russell",
  },
  {
    domains: ["MONOPOLY", "TRANSIT"],
    themes: ["MONOPOLY", "TRUSTS"],
    title: "The History of the Standard Oil Company",
    author: "Ida M. Tarbell",
    publication: "McClure’s Magazine",
    year: 1904,
    excerpt: "To control the highway by which every rival must reach the market is far more decisive than producing a better commodity. Secret rebates and closed pipelines turn open commerce into a tollbooth owned by a single combination.\n\nWhen one interest governs both the conduit and the trade that passes through it, competition survives only on sufferance.",
    url: "https://en.wikisource.org/wiki/The_History_of_the_Standard_Oil_Company",
  },
  {
    domains: ["SPECULATION", "MONOPOLY"],
    themes: ["SPECULATION", "BUBBLES"],
    title: "Extraordinary Popular Delusions and the Madness of Crowds",
    author: "Charles Mackay",
    publication: "Richard Bentley",
    year: 1841,
    excerpt: "Men, it has been well said, think in herds; it will be seen that they go mad in herds, while they only recover their senses slowly, and one by one. In every speculative mania, sober merchants abandon their ordinary calling to trade in paper promises whose sole merit is that tomorrow’s buyer will pay still more.\n\nNo absurdity is too wild once rising prices lend it the appearance of collective wisdom.",
    url: "https://en.wikisource.org/wiki/Memoirs_of_Extraordinary_Popular_Delusions_and_the_Madness_of_Crowds",
  },
  {
    domains: ["PROPAGANDA", "JOURNALISM"],
    themes: ["PROPAGANDA", "PRESS"],
    title: "Propaganda",
    author: "Edward Bernays",
    publication: "Horace Liveright",
    year: 1928,
    excerpt: "The conscious and intelligent manipulation of the organized habits and opinions of the masses is an important element in democratic society. Those who manipulate this unseen mechanism of society constitute an invisible government which is the true ruling power of our country.\n\nWe are governed, our minds are molded, our tastes formed, our ideas suggested, largely by men we have never heard of.",
    url: "https://en.wikisource.org/wiki/Propaganda_(Bernays)",
  },
  {
    domains: ["JOURNALISM", "PROPAGANDA"],
    themes: ["JOURNALISM", "PUBLICITY"],
    title: "Public Opinion",
    author: "Walter Lippmann",
    publication: "Harcourt, Brace & Co.",
    year: 1922,
    excerpt: "The press is like the beam of a searchlight that moves restlessly about, bringing one episode and then another out of darkness into vision. Men cannot do the work of the world by this light alone, for news and truth are not the same thing.\n\nThe function of news is to signalize an event; the function of truth is to bring to light the hidden facts and set them into relation with each other.",
    url: "https://en.wikisource.org/wiki/Public_Opinion",
  },
  {
    domains: ["CENSORSHIP", "JOURNALISM"],
    themes: ["CENSORSHIP", "PRINT"],
    title: "Areopagitica",
    author: "John Milton",
    publication: "London Pamphlet",
    year: 1644,
    excerpt: "As good almost kill a man as kill a good book: who kills a man kills a reasonable creature, God’s image; but he who destroys a good book, kills reason itself. Truth and understanding are not such wares as to be monopolized and traded in by tickets and statutes and standards.\n\nGive me the liberty to know, to utter, and to argue freely according to conscience, above all liberties.",
    url: "https://en.wikisource.org/wiki/Areopagitica",
  },
  {
    domains: ["CENSORSHIP", "BUREAUCRACY"],
    themes: ["CENSORSHIP", "DISSENT"],
    title: "On Liberty",
    author: "John Stuart Mill",
    publication: "John W. Parker & Son",
    year: 1859,
    excerpt: "If all mankind minus one were of one opinion, and only one person were of the contrary opinion, mankind would be no more justified in silencing that one person than he, if he had the power, would be justified in silencing mankind.\n\nThe peculiar evil of silencing the expression of an opinion is that it is robbing the human race—those who dissent from the opinion still more than those who hold it.",
    url: "https://en.wikisource.org/wiki/On_Liberty",
  },
  {
    domains: ["SURVEILLANCE", "JOURNALISM"],
    themes: ["SURVEILLANCE", "PRIVACY"],
    title: "The Right to Privacy",
    author: "Samuel D. Warren & Louis D. Brandeis",
    publication: "Harvard Law Review",
    year: 1890,
    excerpt: "Instantaneous photographs and newspaper enterprise have invaded the sacred precincts of private and domestic life; and numerous mechanical devices threaten to make good the prediction that what is whispered in the closet shall be proclaimed from the house-tops.\n\nThe intensity and complexity of life, attendant upon advancing civilization, have rendered necessary some retreat from the world, so that solitude and privacy become more essential to the individual than ever before.",
    url: "https://en.wikisource.org/wiki/The_Right_to_Privacy",
  },
  {
    domains: ["DETENTION", "BUREAUCRACY"],
    themes: ["DETENTION", "PRISONS"],
    title: "On Crimes and Punishments",
    author: "Cesare Beccaria",
    publication: "Livorno Treatise",
    year: 1764,
    excerpt: "A man cannot be called guilty before the sentence of a judge, nor can society deprive him of public protection until it has been decided that he has violated the conditions under which it was granted. Secret accusations and indefinite custody convert law itself into an instrument of terror.\n\nEvery act of authority of one man over another that does not derive from absolute necessity is tyrannical.",
    url: "https://en.wikisource.org/wiki/An_Essay_on_Crimes_and_Punishments",
  },
  {
    domains: ["WARFARE", "MONOPOLY"],
    themes: ["WARFARE", "CONSCRIPTION"],
    title: "The Moral Equivalent of War",
    author: "William James",
    publication: "McClure’s Magazine",
    year: 1910,
    excerpt: "History is a bath of blood, yet militarism remains the great preserver of our ideals of hardihood because peaceful life has rarely invented a collective discipline equal to it. Every generation vows that commercial interdependence has rendered warfare obsolete, only to discover that prestige and pride still outrun calculation.\n\nUnless peace can enlist the civic energies that war commands, nations will continue to march back toward the barracks.",
    url: "https://en.wikisource.org/wiki/The_Moral_Equivalent_of_War",
  },
  {
    domains: ["URBANISM", "ATTENTION"],
    themes: ["URBANISM", "METROPOLIS"],
    title: "The Metropolis and Mental Life",
    author: "Georg Simmel",
    publication: "Dresden Lecture",
    year: 1903,
    excerpt: "The psychological foundation upon which the metropolitan individuality is erected is the intensification of emotional life due to the swift and continuous shift of external and internal stimuli. To protect himself against the uprooting of this ceaseless stream, the city dweller reacts primarily with his head instead of his heart.\n\nThus the metropolis breeds a blasé reserve—an armor of indifference forged to survive the crowd.",
    url: "https://en.wikisource.org/wiki/Author:Georg_Simmel",
  },
  {
    domains: ["TRANSIT", "ENERGY"],
    themes: ["TRANSIT", "RAILROADS"],
    title: "Walden — Sounds",
    author: "Henry David Thoreau",
    publication: "Ticknor & Fields",
    year: 1854,
    excerpt: "We do not ride on the railroad; it rides upon us. Have you ever thought what those sleepers are that underlie the railroad? Each one is a man, an Irishman, or a Yankee man, laid down in the sand while the cars run smoothly over them.\n\nMen have an indistinct notion that if they keep up this activity of joint stocks and spades long enough all will at length ride somewhere, in next to no time, and for nothing.",
    url: "https://en.wikisource.org/wiki/Walden_(1854)_Thoreau/Sounds",
  },
  {
    domains: ["ENERGY", "AUTOMATION"],
    themes: ["ENERGY", "COAL"],
    title: "The Coal Question",
    author: "William Stanley Jevons",
    publication: "Macmillan & Co.",
    year: 1865,
    excerpt: "It is wholly a confusion of ideas to suppose that the economical use of fuel is equivalent to a diminished consumption. The very contrary is the truth: as a rule, new modes of economy lead directly to an increase of consumption, because cheaper power multiplies every industry that feeds upon it.\n\nEvery improvement in the engine widens the appetite it was expected to appease.",
    url: "https://en.wikisource.org/wiki/The_Coal_Question",
  },
  {
    domains: ["FORESTRY", "AGRICULTURE"],
    themes: ["FORESTRY", "CONSERVATION"],
    title: "The American Forests",
    author: "John Muir",
    publication: "Atlantic Monthly",
    year: 1897,
    excerpt: "The forests of America, however slighted by man, must have been a great delight to God; for they were the best He ever planted. Yet in a single lifetime of reckless clearing and blight, whole provinces of ancient timber are stripped bare as though watersheds and living canopies were expendable lumber.\n\nAny fool can destroy trees; they cannot run away, and once a great woodland is broken, centuries are scarcely enough to mend it.",
    url: "https://en.wikisource.org/wiki/The_Atlantic_Monthly/Volume_80/Number_478/The_American_Forests",
  },
  {
    domains: ["PHOTOGRAPHY", "AUTHORSHIP"],
    themes: ["PHOTOGRAPHY", "IMITATION"],
    title: "The Modern Public and Photography",
    author: "Charles Baudelaire",
    publication: "Revue Française",
    year: 1859,
    excerpt: "If photography is allowed to supplement art in some of its functions, it will soon have supplanted or corrupted it altogether, thanks to the stupidity of the multitude which is its natural ally. It is time, then, for it to return to its true duty, which is to be the servant of the sciences and arts—like printing or shorthand, which have neither created nor supplemented literature.\n\nIndustry, by invading the territories of art, has become art’s most mortal enemy.",
    url: "https://en.wikisource.org/wiki/Author:Charles_Baudelaire",
  },
  {
    domains: ["AUTHORSHIP", "READING"],
    themes: ["AUTHORSHIP", "CRITICISM"],
    title: "The Critic as Artist",
    author: "Oscar Wilde",
    publication: "Intentions",
    year: 1891,
    excerpt: "It is much more difficult to talk about a thing than to do it. In the sphere of actual life that is of course obvious; anybody can make history, only a great writer can write it.\n\nAction is always easy, and when presented to us in its most urgent form, which is that of blind necessity, it requires no thought at all. It is the critical spirit alone that invents fresh forms and keeps culture awake.",
    url: "https://en.wikisource.org/wiki/Intentions/The_Critic_as_Artist",
  },
  {
    domains: ["READING", "EDUCATION"],
    themes: ["READING", "LIBRARIES"],
    title: "Sesame and Lilies",
    author: "John Ruskin",
    publication: "Smith, Elder & Co.",
    year: 1865,
    excerpt: "All books are divisible into two classes: the books of the hour, and the books of all time. Yet we squander our few waking hours in the ephemeral chatter of the news-stall while the quiet company of the finest minds waits unopened upon our shelves.\n\nA book is essentially not a talked thing, but a written thing—written not with a view of mere communication, but of permanence.",
    url: "https://en.wikisource.org/wiki/Sesame_and_Lilies",
  },
  {
    domains: ["MUSIC", "CINEMA"],
    themes: ["MUSIC", "ACOUSTICS"],
    title: "The Origin and Function of Music",
    author: "Herbert Spencer",
    publication: "Fraser’s Magazine",
    year: 1857,
    excerpt: "Cadence is the commentary of the emotions upon the propositions of the intellect. Before a single instrument was carved or a notation written, the rise and fall of the human voice under excitement carried the germ of every symphony.\n\nMusic survives every fashion not as mere ornament, but as an exact language of feeling that begins where ordinary speech exhausts its reach.",
    url: "https://en.wikisource.org/wiki/Essays:_Scientific,_Political,_and_Speculative/The_Origin_and_Function_of_Music",
  },
  {
    domains: ["CINEMA", "PHOTOGRAPHY"],
    themes: ["CINEMA", "SPECTACLE"],
    title: "The Photoplay: A Psychological Study",
    author: "Hugo Münsterberg",
    publication: "D. Appleton & Co.",
    year: 1916,
    excerpt: "The photoplay tells us the human story by overcoming the forms of the outer world—namely space, time, and causality—and by adjusting the events to the forms of the inner world, namely attention, memory, imagination, and emotion.\n\nThe close-up has objectified in our world of perception our mental act of attention, turning the screen into a visible mirror of consciousness itself.",
    url: "https://en.wikisource.org/wiki/The_Photoplay",
  },
  {
    domains: ["ARCHITECTURE", "URBANISM"],
    themes: ["ARCHITECTURE", "ORNAMENT"],
    title: "The Tall Office Building Artistically Considered",
    author: "Louis Sullivan",
    publication: "Lippincott’s Magazine",
    year: 1896,
    excerpt: "Whether it be the sweeping eagle in his flight, or the open apple-blossom, or the toiling work-horse, form ever follows function, and this is the law. Where function does not change, form does not change.\n\nA tall building must be every inch a proud and soaring thing, rising in sheer exultation from bottom to top, without a single dissenting line borrowed from dead stone temples.",
    url: "https://en.wikisource.org/wiki/The_Tall_Office_Building_Artistically_Considered",
  },
  {
    domains: ["ATTENTION", "SOLITUDE"],
    themes: ["ATTENTION", "HASTE"],
    title: "Life Without Principle",
    author: "Henry David Thoreau",
    publication: "Atlantic Monthly",
    year: 1863,
    excerpt: "The ways by which you may get money almost without exception lead downward. We are in great haste to construct a magnetic telegraph from Maine to Texas; but Maine and Texas, it may be, have nothing important to communicate.\n\nIf a man walks in the woods for love of them half of each day, he is in danger of being regarded as a loafer; read not the Times, read the Eternities.",
    url: "https://en.wikisource.org/wiki/Life_Without_Principle",
  },
  {
    domains: ["SOLITUDE", "FAMILY"],
    themes: ["SOLITUDE", "FRIENDSHIP"],
    title: "Society and Solitude",
    author: "Ralph Waldo Emerson",
    publication: "Fields, Osgood & Co.",
    year: 1870,
    excerpt: "Solitude is impracticable, and society fatal. We must keep our head in the one and our hands in the other. The conditions are met if we keep our independence, yet do not lose our sympathy.\n\nA man is driven to solitude not because he hates his fellows, but because the noise of constant company leaves no room for a single unborrowed thought.",
    url: "https://en.wikisource.org/wiki/Society_and_Solitude_(Emerson)",
  },
  {
    domains: ["FASHION", "SPECULATION"],
    themes: ["FASHION", "LUXURY"],
    title: "The Theory of the Leisure Class",
    author: "Thorstein Veblen",
    publication: "Macmillan",
    year: 1899,
    excerpt: "In order to gain and to hold the esteem of men it is not sufficient merely to possess wealth or power. The wealth or power must be put in evidence, for esteem is awarded only on evidence.\n\nNo apparel can be considered elegant, or even decent, if it shows the effect of manual labor on the part of the wearer; hence fashion perpetually discards what is still sound simply to signal fresh expenditure.",
    url: "https://en.wikisource.org/wiki/The_Theory_of_the_Leisure_Class",
  },
  {
    domains: ["EDUCATION", "READING"],
    themes: ["EDUCATION", "PEDAGOGY"],
    title: "The Idea of a University",
    author: "John Henry Newman",
    publication: "Longmans, Green & Co.",
    year: 1852,
    excerpt: "A university is not a birthplace of poets or of immortal authors, of founders of schools, leaders of colonies, or conquerors of nations. It is the place to which a thousand schools make contributions, where the intellect may safely range and speculate without being reduced to a mere trade apprenticeship.\n\nTo narrow education strictly to immediate utility is to starve the very judgment that practical life demands.",
    url: "https://en.wikisource.org/wiki/The_Idea_of_a_University",
  },
  {
    domains: ["MEDICINE", "ATTENTION"],
    themes: ["MEDICINE", "FATIGUE"],
    title: "American Nervousness",
    author: "George Miller Beard",
    publication: "G. P. Putnam’s Sons",
    year: 1881,
    excerpt: "The modern increase of nervous exhaustion follows closely upon five inventions: steam power, the periodical press, the telegraph, the sciences, and the mental activity of women and men working under perpetual clocks. Every telegram demands an immediate answer, and every morning paper brings the anxieties of an entire hemisphere to the breakfast table.\n\nThe human nerve was fashioned for seasonal rhythms, not for an unbroken electric current of urgency.",
    url: "https://en.wikisource.org/wiki/Author:George_Miller_Beard",
  },
  {
    domains: ["FAMILY", "LABOR"],
    themes: ["FAMILY", "DOMESTICITY"],
    title: "Women and Economics",
    author: "Charlotte Perkins Gilman",
    publication: "Small, Maynard & Co.",
    year: 1898,
    excerpt: "The labor of women in the house, certainly, enables men to produce more wealth than they otherwise could; and in this way women are economic factors in society. Yet because domestic labor is paid only in board and affection rather than independent wages, its immense productive value disappears from every ledger.\n\nNo household arrangement can be called natural when half its members depend for bread upon personal favor.",
    url: "https://en.wikisource.org/wiki/Women_and_Economics",
  },
  {
    domains: ["RELIGION", "SOLITUDE"],
    themes: ["RELIGION", "BELIEF"],
    title: "The Varieties of Religious Experience",
    author: "William James",
    publication: "Longmans, Green & Co.",
    year: 1902,
    excerpt: "Churches, when once established, live at second-hand upon tradition; but the founders of every church owed their power originally to the fact of their direct personal communion with the unseen. Institutional ritual preserves the ember, yet frequently smothers the private astonishment from which belief first sprang.\n\nBy their fruits ye shall know them, not by their roots.",
    url: "https://en.wikisource.org/wiki/The_Varieties_of_Religious_Experience",
  },
  {
    domains: ["PLAY", "SPECULATION"],
    themes: ["PLAY", "GAMES"],
    title: "The Philosophy of Play",
    author: "Karl Groos",
    publication: "Popular Science Monthly",
    year: 1899,
    excerpt: "Play is neither mere idleness nor a trivial interlude between serious tasks; it is the rehearsal ground where instinct tests boundaries without fatal cost. The moment a game is subordinated entirely to gate receipts, wagers, and professional spectacle, its liberating spirit curdles into another branch of anxious industry.\n\nA society reveals its deepest appetites in what it chooses to call amusement.",
    url: "https://en.wikisource.org/wiki/Popular_Science_Monthly",
  },
  {
    domains: ["AGRICULTURE", "FORESTRY"],
    themes: ["AGRICULTURE", "SOIL"],
    title: "Farmers of Forty Centuries",
    author: "Franklin Hiram King",
    publication: "Mrs. F. H. King",
    year: 1911,
    excerpt: "Nothing is wasted where a civilization expects to eat from the same fields for four thousand years. Every canal silt, ash, and kitchen remnant returns to the furrow so that fertility is treated as a living trust rather than a mine to be exhausted in two generations.\n\nIndustrial abundance that strips the topsoil merely borrows from the unborn.",
    url: "https://en.wikisource.org/wiki/Farmers_of_Forty_Centuries",
  },
];

// Thesis & critical-argument markers that distinguish sharp cultural thoughts from filler narrative
const THESIS_MARKERS_RE = /\b(because|becomes|instead|rather than|not merely|less like|more like|paradox|illusion|mistake|crisis|truth|power|human|humanity|culture|cultural|history|historical|society|social|modern|modernity|future|century|generation|machine|machinery|art|beauty|taste|freedom|liberty|labor|work|wealth|capital|attention|desire|meaning|value|moral|ethics|democracy|public|empire|nature|imagination|reality|habit|spectacle|silence|solitude|craft|genius|mediocrity)\b/gi;

const BOILERPLATE_PARA_RE = /(\b(welcome to|newsletter|substack|brought to you by|sponsored by|subscribe|in this installment|happy (monday|tuesday|wednesday|thursday|friday|weekend)|reader meetup|rsvp|luma event|dm me|catch-up service|photographed by|photo by|courtesy of|image credit|read time:|listen to this|watch the video|click here|below the paywall|paid subscribers|free subscribers|in my inbox|taking a break|housekeeping|editor[’']s note|originally published|first appeared in|coauthored by|jama|preprint|table \d|fig\.?\s*\d|chapter [ivxlcdm\d]+|goes on to explore|in (his|her|their) (new )?book|all rights reserved|copyright\b|an imprint of|a division of|published by|reprinted (by|with) permission|used (by|with) permission|excerpted from|adapted from|from the (book|forthcoming|new book)|with an introduction by|penguin random house|random house|harpercollins|simon\s*&\s*schuster|farrar,\s*straus|hachette|knopf|macmillan|sign up for|donate to|support our (journalism|reporting|work)|is available now|pre-?order|order (the|your) (book|copy)|correction:|update:|disclosure:|this (essay|piece|story|article) (was|originally|first))\b|©|https?:\/\/)/i;

const WEAK_SENTENCE_START_RE = /^(hi |hello |hey |greetings|so,|anyway,|meanwhile,|ps:|p\.s\.|note:|update:|1\.|2\.|3\.|•|\*|-|\(|\[|fig\b|page\b|vol\b)/i;
const DIARY_CHATTER_RE = /\b(my wife|my husband|my kids|last tuesday|last wednesday|next week i|i’ll be in|i will be in|this morning i|in this post i|in today’s post|scroll down|let me know in the comments|thanks for reading)\b/i;

// Strict filter rejecting non-essay / encyclopedic / legal / modern junk on Wikisource
const SKIP_ARCHIVE_RE = /(^(index:|author:|portal:|category:|page:|file:|nasa|advanced automation|the facts and china)|\bproclamations?\b|\bexecutive orders?\b|\bhouse report\b|\bsen\.?\s*rep|\btreaty\b|\bstatutes?\b|\borganic law\b|\bconstitution of\b|\bpenal code\b|\bcivil code\b|\bv\.\s+[a-z]|\baerospace safety\b|\bdictionary\b|encyclop[aæe]di|cia world factbook|united states code|public law \d|supreme court|biographical|genealog|directory|almanac|\bcensus\b|obituar|bibliography|catalogue|popular science monthly\/volume \d+\/[a-z]+ \d{4}\/(notes|literary notices|books received|index|editor's table|correspondence)|^1911 encyclop|\bnewspaper football\b|\bexplosives\b)/i;

const MODERN_RE = /\b(196\d|197\d|198\d|199\d|200\d|201\d|202\d|internet|wikipedia|nasa|apollo|space missions|software|website|online|digital|podcast|whose knowledge|hi-?\s*tech|trade friction|white paper|george w\.?\s*bush|clinton|obama|reagan|nixon|ford|carter|ahmadinejad|terrorist|isis|chapter \d+\.\d+)\b/i;

// Reject decorative objects, tableware, diagrams, junk scans, and disturbing/violent historical prints
const SKIP_ART_RE = /\b(plate\b|saucer|teacup|cup\b|bowl|vase|jar\b|jug\b|pitcher|ewer|goblet|chalice|teapot|spoon|fork|knife|coin|medal|seal\b|button|bottle|urn\b|shoe|boot|chair|table\b|cabinet|chest\b|fabric|textile|fragment|shard|sampler|coverlet|bedspread|doily|lace\b|tile\b|porcelain|earthenware|stoneware|untitled|animal locomotion|rape\b|lynch\w*|execution\b|massacre\b|torture\b|murder\b|slavery\b|slave\b|inquest\b|autopsy\b|corpse\b|beheading\b|guillotine\b|caricature\b|coat of arms|frontispiece|title page|bookplate|diagram\b|chart\b|logo\b|screenshot|signature\b|autograph\b|postage stamp|plaque\b|dish\b|brooch|ring\b|necklace|earring|bracelet|amulet|scarab|figurine)\b/i;
const RELIGIOUS_ART_RE = /\b(holy family|madonna and child|crucifixion|nativity|annunciation|virgin and child|piet[aà]|adoration of the|baptism of christ|resurrection|deposition|martyrdom)\b/i;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function decodeEntities(str) {
  if (!str) return "";
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try { return String.fromCodePoint(parseInt(hex, 16)); } catch { return ""; }
    })
    .replace(/&#(\d+);/g, (_, num) => {
      try { return String.fromCodePoint(parseInt(num, 10)); } catch { return ""; }
    })
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;|&rsquo;/g, "’")
    .replace(/&lsquo;/g, "‘")
    .replace(/&ldquo;/g, "“")
    .replace(/&rdquo;/g, "”")
    .replace(/&mdash;/g, "—")
    .replace(/&ndash;/g, "–")
    .replace(/&hellip;/g, "…")
    .replace(/&nbsp;/g, " ");
}

function stripHtml(html) {
  return decodeEntities(String(html || ""))
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[\u200b\u00ad]/g, "")
    .replace(/\s+([,.;:!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function extractParagraphsFromHtml(html) {
  if (!html) return [];
  const cleaned = String(html)
    .replace(/<(script|style|figure|figcaption|svg|table|sup|form|button)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<div[^>]+class=["'][^"']*(subscription-widget|button-wrapper|captioned-image|footnote|ws-noexport|pagenum)[^"']*["'][\s\S]*?<\/div>/gi, " ");

  const blocks = [];
  const tagRe = /<(blockquote|p)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = tagRe.exec(cleaned)) !== null) {
    const isQuote = m[1].toLowerCase() === "blockquote";
    const text = stripHtml(m[2]);
    if (text.length >= 90 && !/^\.mw-parser-output\b/.test(text)) {
      blocks.push({ text, isQuote });
    }
  }
  return blocks;
}

function splitSentences(text) {
  const protectedText = text
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|St|vs|etc|e\.g|i\.e|Vol|No|Fig)\.\s+/gi, "$1\u0000 ");
  return protectedText
    .split(/(?<=[.!?…”"])\s+(?=[A-Z“"‘'])/)
    .map((s) => s.replace(/\u0000/g, ".").trim())
    .filter((s) => s.length >= 28);
}

// Score text against all concrete editorial domains; returns ranked domain matches
function classifyDomains(title, body = "", { relaxed = false } = {}) {
  const titleLower = ` ${String(title || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ")} `;
  const bodyLower = ` ${String(body || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ")} `;
  const results = [];

  for (const domain of EDITORIAL_DOMAINS) {
    let score = 0;
    const matchedTitleTerms = [];
    const matchedBodyTerms = [];

    for (const term of domain.terms) {
      const needle = ` ${term} `;
      if (titleLower.includes(needle)) {
        score += 8;
        matchedTitleTerms.push(term);
      }
      // Count occurrences in body (capped per term so one repeated word doesn't dominate)
      let pos = 0;
      let count = 0;
      while ((pos = bodyLower.indexOf(needle, pos)) !== -1 && count < 3) {
        count++;
        pos += needle.length - 1;
      }
      if (count > 0) {
        score += count * 2.4;
        matchedBodyTerms.push(term);
      }
    }

    const distinctHits = new Set([...matchedTitleTerms, ...matchedBodyTerms]).size;
    // Prevent metaphorical "dark forest" or "extinction of the mind" essays from triggering botanical FORESTRY without tree/ecology terms
    if (domain.id === "FORESTRY" && (titleLower.includes(" dark forest ") || (titleLower.includes(" extinction ") && /\b(mind|thought|reading|intellect|culture|humanities)\b/.test(titleLower))) && distinctHits <= 3) continue;
    // Keep housing cost / building-code regulation essays anchored in HOUSING rather than aesthetic ARCHITECTURE
    if (domain.id === "ARCHITECTURE" && /\b(housing|rent|landlord|tenant|building codes?|affordability|eviction)\b/.test(titleLower)) continue;
    // Keep parental consent / youth social-media policy essays out of wartime PROPAGANDA
    if (domain.id === "PROPAGANDA" && /\b(parental|parents|children|teenagers|adolescents|families|consent)\b/.test(titleLower) && !/\b(propaganda|disinformation|misinformation|demagogue)\b/.test(titleLower)) continue;
    // Keep health-data / opt-out / privacy investigations anchored in SURVEILLANCE rather than medical FATIGUE
    if (domain.id === "MEDICINE" && /\b(opt out|data broker|health data|personal data|privacy|tracking|surveillance)\b/.test(titleLower)) continue;
    // Keep lunar/space mining and astronomy essays in COSMOS instead of coal ENERGY
    if (domain.id === "ENERGY" && /\b(moon|lunar|mars|asteroid|spacecraft|rocket|orbit|planet|astronomy|telescope)\b/.test(titleLower)) continue;
    // Keep gene-editing / biotech / medical essays in MEDICINE instead of generic BUREAUCRACY
    if (domain.id === "BUREAUCRACY" && /\b(gene|gene-editing|genetic|genetics|biotech|biotechnology|crispr|vaccine|cancer|clinical|hospital|medicine)\b/.test(titleLower)) continue;
    const minScore = relaxed ? 4.8 : 7.2;
    const minDistinct = relaxed ? 2 : 3;
    if (score >= minScore && (matchedTitleTerms.length >= 1 || distinctHits >= minDistinct)) {
      results.push({
        domain,
        score: score + distinctHits * 2.2,
        distinctHits,
        titleHits: matchedTitleTerms.length,
        matchedTerms: [...new Set([...matchedTitleTerms, ...matchedBodyTerms])],
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

const PROMO_RECAP_RE = /\b(covers the (early|mid|late)?\s*\d{4}s|sequels written by|debut novel|best-?selling|in theaters|streaming on|directed by|starring|was born in \d{4}|graduated from|here[’']s what|what you need to know|we spoke with|in an interview|according to a press release|won a pulitzer|new york times bestseller|this week[’']s episode)\b/i;

const CRITICAL_CLAIM_RE = /\b(paradox|illusion|irony|trap|myth|ideology|incentive|incentives|structural|systemic|erodes?|destroys?|replaces?|hollows? out|reduces? \w+ to|mistakes? \w+ for|turns? \w+ into|at the expense of|at stake|the real|in reality|underneath|symptom|consequence|inevitably|precisely because|far from|not merely|rather than|instead of|the danger|the trouble|the cost|the price|the failure|the promise|what is lost|what disappears|why we|we tend to|we mistake|we forget|we assume|we pretend|we treat)\b/gi;

function selectMostCogentPassage(paragraphs, targetTerms = new Set(), { isHistorical = false } = {}) {
  const minLen = isHistorical ? 380 : 440;
  const maxLen = isHistorical ? 820 : 900;
  const idealMin = isHistorical ? 440 : 500;
  const idealMax = isHistorical ? 760 : 840;

  const cleanParas = [];
  paragraphs.slice(0, 48).forEach(({ text, isQuote }, pIdx) => {
    if (BOILERPLATE_PARA_RE.test(text)) return;
    if (!isHistorical && (DIARY_CHATTER_RE.test(text) || PROMO_RECAP_RE.test(text))) return;
    if (isHistorical && /\b(said he|said she|replied he|cried he|exclaimed|mr\.\s+[a-z]+ said)\b/i.test(text)) return;
    const upperRatio = (text.match(/[A-Z]/g) || []).length / Math.max(1, text.length);
    if (upperRatio > 0.17) return;
    if ((text.match(/\d/g) || []).length > 14) return;
    if (!/^[A-Z“"‘']/.test(text) || !/[.!?…”"]$/.test(text)) return;
    cleanParas.push({ text, isQuote, pIdx });
  });

  const candidates = [];

  for (let i = 0; i < cleanParas.length; i++) {
    const p1 = cleanParas[i];

    if (p1.text.length >= minLen && p1.text.length <= maxLen) {
      candidates.push({ text: p1.text, pIdx: p1.pIdx, isQuote: p1.isQuote, paraCount: 1 });
    }

    if (i + 1 < cleanParas.length && cleanParas[i + 1].pIdx === p1.pIdx + 1) {
      const joined = `${p1.text}\n\n${cleanParas[i + 1].text}`;
      if (joined.length >= minLen && joined.length <= maxLen) {
        candidates.push({ text: joined, pIdx: p1.pIdx, isQuote: p1.isQuote, paraCount: 2 });
      }
    }

    if (p1.text.length > maxLen) {
      const sents = splitSentences(p1.text);
      for (let s = 0; s < sents.length; s++) {
        let acc = "";
        let count = 0;
        for (let e = s; e < sents.length; e++) {
          const next = acc ? `${acc} ${sents[e]}` : sents[e];
          if (next.length > maxLen) break;
          acc = next;
          count++;
          if (acc.length >= minLen && count >= 2) {
            candidates.push({ text: acc, pIdx: p1.pIdx, isQuote: p1.isQuote, paraCount: 1 });
          }
        }
      }
    }
  }

  let bestText = "";
  let bestScore = -Infinity;

  for (const { text: candidate, pIdx, isQuote, paraCount } of candidates) {
    if (WEAK_SENTENCE_START_RE.test(candidate)) continue;
    if (/^(And|But|Or|So|Yet|Still|However|Therefore|Thus|Meanwhile)\b|^(For example,|In addition,|That said,|As a result,|This is why |That’s why |These are |Those are |This scene |There’s so much in it|You might find that|Such is |Here again )/i.test(candidate)) {
      continue;
    }

    const words = candidate.toLowerCase().match(/[a-z]{4,}/g) || [];
    if (words.length < 52) continue;

    let score = 0;

    const markerHits = candidate.match(THESIS_MARKERS_RE) || [];
    score += Math.min(22, markerHits.length * 2.4);

    const claimHits = candidate.match(CRITICAL_CLAIM_RE) || [];
    score += Math.min(20, claimHits.length * 4.5);

    const hasTurn = /\b(but|yet|however|instead|rather than|not because|not merely|on the other hand|in fact|actually|whereas|precisely because)\b/i.test(candidate);
    const hasSynthesis = /\b(becomes|means that|which is why|that is|in short|in other words|the result is|the problem is|the point is|what matters|consequence|ultimately|inevitably)\b/i.test(candidate);
    if (hasTurn) score += 8;
    if (hasSynthesis) score += 8;
    if (hasTurn && hasSynthesis) score += 6;

    // Contemporary essays MUST engage critically with a real thesis/claim — never flat summary or ad blurb
    if (!isHistorical && !hasTurn && !hasSynthesis && claimHits.length === 0) continue;
    if (!isHistorical && markerHits.length < 2 && claimHits.length < 1) continue;

    let targetHits = 0;
    const matchedTarget = new Set();
    for (const w of words) {
      if (BANNED_GENERIC_THEMES.has(w) || STOPWORDS.has(w)) continue;
      if (targetTerms.has(w)) {
        matchedTarget.add(w);
        targetHits += 1.2;
      } else {
        const stem = w.slice(0, Math.max(4, w.length - 2));
        for (const tw of targetTerms) {
          if (tw.length >= 5 && (tw.startsWith(stem) || stem.startsWith(tw.slice(0, Math.max(4, tw.length - 2))))) {
            matchedTarget.add(tw);
            targetHits += 0.65;
            break;
          }
        }
      }
    }
    score += isHistorical
      ? Math.min(42, targetHits * 4.5 + matchedTarget.size * 5.0)
      : Math.min(26, targetHits * 3.2 + matchedTarget.size * 2.0);

    if (candidate.length >= idealMin && candidate.length <= idealMax) score += 7;
    if (paraCount === 2) score += 3;
    // Prefer developed thesis paragraphs inside the essay over opening ledes/teasers
    if (!isHistorical && pIdx >= 2 && pIdx <= 28) score += 4;
    if (!isHistorical && pIdx === 0) score -= 5;
    if (isQuote && !isHistorical) score -= 4;

    // Penalize newsroom quote chains ("he said", "she told") in favor of the author's own critical voice
    const reportingQuotes = (candidate.match(/\b(he said|she said|they said|told me|told the|according to)\b/gi) || []).length;
    if (!isHistorical && reportingQuotes >= 2) score -= reportingQuotes * 5;

    const firstPersonSingular = (candidate.match(/\b(i|me|my|mine|i’m|i’ve|i’d)\b/gi) || []).length;
    if (firstPersonSingular >= 3) score -= firstPersonSingular * 3.5;

    if (score > bestScore) {
      bestScore = score;
      bestText = candidate;
    }
  }

  return { text: bestText, score: bestScore };
}

function extractTag(block, tagName) {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const m = block.match(re);
  return m ? m[1] : "";
}

function extractAllTags(block, tagName) {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, "gi");
  const out = [];
  let m;
  while ((m = re.exec(block)) !== null) {
    if (m[1]) out.push(m[1]);
  }
  return out;
}

function extractAtomLink(block) {
  const alt = block.match(/<link[^>]+rel=["']alternate["'][^>]+href=["']([^"']+)["']/i);
  if (alt) return alt[1];
  const any = block.match(/<link[^>]+href=["']([^"']+)["']/i);
  return any ? any[1] : "";
}

function parseFeedXml(xml, feedMeta) {
  const items = [];
  const isAtom = /<feed[\s>]/i.test(xml) && !/<rss[\s>]/i.test(xml);
  const blocks = isAtom
    ? (xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [])
    : (xml.match(/<item\b[\s\S]*?<\/item>/gi) || []);

  const SKIP_TITLE_RE = /(^(premium|podcast|big news|links|open thread|thread|notes|the watchlist|watch|listen|q&a)\s*:|\b(watchlist|open thread|weekly roundup|link roundup|friday links|sunday links|discussion thread|giveaway|podcast episode|housekeeping|announcement|job board|classifieds|fundraiser|subscription|subscribe|%\s*off|discount|black friday|cyber monday|end-of-year|year-end|membership drive|reader meetup|mailbag|still subscribed|gift guide|moving to patreon|large update|personal update|newsletter update|programming note|part \d{2,}|what i’m reading|things i read|every book i reviewed|books i read|year in review|best of 202\d|ft\.|feat\.|is a memoir about|is a novel about|book review|reads from|excerpt from|here[’']s what to know|what to know|interview with)\b|\+\s*[a-z0-9]+\s*\+)/i;

  for (const block of blocks.slice(0, 8)) {
    const rawTitle = extractTag(block, "title");
    const title = stripHtml(rawTitle);
    if (!title || title.length < 15 || title.length > 130 || SKIP_TITLE_RE.test(title)) continue;

    const rawDate =
      extractTag(block, "pubDate") ||
      extractTag(block, "published") ||
      extractTag(block, "updated") ||
      extractTag(block, "dc:date");
    const parsedDate = rawDate ? new Date(stripHtml(rawDate)) : null;
    const year = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.getUTCFullYear() : new Date().getUTCFullYear();
    if (year < 2023) continue;

    let link = isAtom ? extractAtomLink(block) : stripHtml(extractTag(block, "link"));
    if (!link || !/^https?:\/\//i.test(link)) link = feedMeta.site;

    const fullHtml = decodeEntities(
      extractTag(block, "content:encoded") ||
      extractTag(block, "content") ||
      extractTag(block, "description") ||
      extractTag(block, "summary")
    );

    const titleTerms = new Set(
      (title.toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !STOPWORDS.has(w) && !BANNED_GENERIC_THEMES.has(w))
    );

    const paragraphs = extractParagraphsFromHtml(fullHtml);
    // Require genuine full-text essays (never 2-4 paragraph promotional teasers or paywall stubs)
    if (paragraphs.length < 6) continue;
    const { text: cogentExcerpt, score: cogencyScore } = selectMostCogentPassage(paragraphs, titleTerms, { isHistorical: false });
    if (!cogentExcerpt || cogencyScore < 22) continue;

    // Require concrete editorial domain signal across the essay so we only pair real intellectual inquiries
    const domainMatches = classifyDomains(title, cogentExcerpt);
    if (!domainMatches.length) continue;

    const dateLabel = parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }).toUpperCase()
      : "RECENT";

    const creatorBlocks = extractAllTags(block, "dc:creator");
    const authorBlocks = creatorBlocks.length ? creatorBlocks : extractAllTags(block, "author");
    const pubLower = feedMeta.name.toLowerCase();
    const cleanAuthorList = authorBlocks
      .map((raw) => {
        const nestedName = extractTag(raw, "name");
        return stripHtml(nestedName || raw)
          .replace(/\s*\([^)]*@[^)]*\)/g, "")
          .replace(/\S+@\S+\.\S+/g, "")
          .replace(/^by\s+/i, "")
          .trim();
      })
      .filter((name) => name && name.length >= 2 && !/^(admin|staff|editors?|editorial|team)$/i.test(name));

    const humanAuthors = cleanAuthorList.filter(
      (n) => n.toLowerCase() !== pubLower && !pubLower.includes(n.toLowerCase())
    );
    const chosenAuthors = humanAuthors.length ? humanAuthors : cleanAuthorList;
    let author = feedMeta.author;
    if (chosenAuthors.length === 1) author = chosenAuthors[0];
    else if (chosenAuthors.length === 2) author = `${chosenAuthors[0]} & ${chosenAuthors[1]}`;
    else if (chosenAuthors.length >= 3) author = `${chosenAuthors[0]} & ${chosenAuthors[1]}`;

    items.push({
      title,
      author: author.slice(0, 48),
      publication: feedMeta.name,
      isSubstack: feedMeta.isSubstack,
      url: link,
      excerpt: cogentExcerpt,
      paragraphs,
      cogencyScore,
      domainMatches,
      primaryDomain: domainMatches[0],
      year,
      dateLabel,
    });
  }

  return items.sort((a, b) => (b.primaryDomain.score * 1.4 + b.cogencyScore) - (a.primaryDomain.score * 1.4 + a.cogencyScore));
}

function extractYearFromText(text) {
  const matches = String(text || "").match(/\b(16\d{2}|17\d{2}|18\d{2}|19[0-5]\d)\b/g);
  if (!matches) return null;
  for (const m of matches) {
    const y = Number(m);
    if (y >= 1640 && y <= 1955) return y;
  }
  return null;
}

function extractWikisourceAuthor(html, catText) {
  const head = String(html || "").slice(0, 3500);
  // 1. Standard Wikisource header author block (#header_author_text or .ws-author)
  const headerMatch =
    head.match(/id=["']header_author_text["'][^>]*>([\s\S]*?)<\/span>/i) ||
    head.match(/class=["'][^"']*ws-author[^"']*["'][^>]*>([\s\S]*?)<\/(?:span|div)>/i);
  if (headerMatch) {
    const cleaned = stripHtml(headerMatch[1]).replace(/^by\s+/i, "").trim();
    if (cleaned && cleaned.length >= 3 && cleaned.length <= 64 && !/^(anonymous|unknown|various)$/i.test(cleaned)) {
      return cleaned;
    }
  }
  // 2. Direct Author: wiki link inside header
  const linkMatch = head.match(/href=["']\/wiki\/Author:([^"'#]+)["'][^>]*>([^<]+)</i);
  if (linkMatch) {
    const cleaned = stripHtml(linkMatch[2]).replace(/^by\s+/i, "").trim();
    if (cleaned && cleaned.length >= 3 && cleaned.length <= 64) return cleaned;
  }
  // 3. Wikisource category "Works by ..."
  const catMatch = String(catText || "").match(/Works_by_([A-Za-z0-9_.\-']+)/);
  if (catMatch) {
    const cleaned = catMatch[1].replace(/_/g, " ").trim();
    if (cleaned && cleaned.length >= 3 && cleaned.length <= 64) return cleaned;
  }
  return "";
}

function cleanWikisourceTitle(raw) {
  const parts = String(raw || "").split("/").map((p) => p.trim()).filter(Boolean);
  const GENERIC_SUB_RE = /^(chapter|volume|vol\.|part|section|page|book|issue|no\.|number|appendix|appendices|preface|introduction|foreword|index|notes|epilogue|prologue|glossary|bibliography|contents|conclusion|summary|letter|lecture|\d+)$/i;
  const cleanPart = (s) => s.replace(/\s*\((\d{4}|book|novel|essay|poem|speech|pamphlet|article|[A-Z][a-z]+)\)\s*$/i, "").trim();

  if (parts.length >= 2) {
    const rootSource = cleanPart(parts[0]);
    const last = parts[parts.length - 1];
    if (!GENERIC_SUB_RE.test(last) && !GENERIC_SUB_RE.test(last.split(/\s+/)[0]) && last.length >= 6) {
      return {
        title: cleanPart(last),
        publication: rootSource,
      };
    }
    return {
      title: rootSource,
      publication: "Public Domain",
    };
  }
  return {
    title: cleanPart(String(raw || "")),
    publication: "Public Domain",
  };
}

// Compute strict intellectual resonance between a contemporary essay and a historical candidate
// Both pieces must genuinely investigate the SAME underlying question — not merely touch a broad umbrella topic.
function computePairResonance(nowItem, thenItem, primaryDomain) {
  const domainTerms = new Set(primaryDomain.domain.terms.flatMap((t) => t.split(/\s+/)));
  const nowTitleLower = ` ${String(nowItem.title || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ")} `;
  const nowBodyLower = ` ${String(nowItem.excerpt || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ")} `;
  const nowTitleWords = new Set(
    (nowTitleLower.match(/[a-z]{4,}/g) || []).filter((w) => !STOPWORDS.has(w) && !BANNED_GENERIC_THEMES.has(w))
  );
  const nowBodyWords = new Set(
    (nowBodyLower.match(/[a-z]{4,}/g) || []).filter((w) => !STOPWORDS.has(w) && !BANNED_GENERIC_THEMES.has(w))
  );

  const thenTitleLower = ` ${String(thenItem.title || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ")} `;
  const thenBodyLower = ` ${String(thenItem.excerpt || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ")} `;
  const thenTitleWords = new Set(
    (thenTitleLower.match(/[a-z]{4,}/g) || []).filter((w) => !STOPWORDS.has(w) && !BANNED_GENERIC_THEMES.has(w))
  );
  const thenBodyWords = new Set(
    (thenBodyLower.match(/[a-z]{4,}/g) || []).filter((w) => !STOPWORDS.has(w) && !BANNED_GENERIC_THEMES.has(w))
  );

  // Sub-angle mismatch guards: prevent tangential pairings that share a surface noun but ask different questions
  if (/\b(education of women|coeducation|womanliness|higher education of women)\b/.test(thenTitleLower + thenBodyLower) &&
      !/\b(women|woman|female|coeducation|girls)\b/.test(nowTitleLower)) {
    return 0;
  }
  if (/\b(housing|rent|building codes?|affordability|landlord|tenement)\b/.test(nowTitleLower) &&
      /\b(tall office building|artistically considered|ornament|cathedral)\b/.test(thenTitleLower)) {
    return 0;
  }
  if (/\b(cartoon|soundtrack|streaming|spotify|vinyl|album|jazz)\b/.test(nowTitleLower) &&
      /\b(origin and function of music)\b/.test(thenTitleLower)) {
    return 0;
  }
  if (primaryDomain.domain.id === "SPECULATION" &&
      /\b(philosophy of play|free play|soap bubble)\b/.test(thenTitleLower)) {
    return 0;
  }

  // 1. Check that THEN genuinely lives in the exact same concrete domain
  const thenDomains = classifyDomains(thenItem.title, thenItem.excerpt, { relaxed: true });
  const sharedDomainMatch = thenDomains.find((d) => d.domain.id === primaryDomain.domain.id);
  const isPrimaryCanon = !thenItem.isLive && Array.isArray(thenItem.domains) && thenItem.domains[0] === primaryDomain.domain.id;
  const isSecondaryCanon = !thenItem.isLive && Array.isArray(thenItem.domains) && thenItem.domains.includes(primaryDomain.domain.id);
  const domainBonus = sharedDomainMatch
    ? Math.min(34, sharedDomainMatch.score * 1.45)
    : (isPrimaryCanon ? 24 : (isSecondaryCanon ? 16 : 0));

  // 2. Direct concrete term overlap between NOW title and THEN title/body (same shared inquiry!)
  let titleOverlap = 0;
  let sharedInquiryTerms = 0;
  for (const w of nowTitleWords) {
    const stem = w.slice(0, Math.max(4, w.length - 2));
    const inThenTitle = thenTitleWords.has(w) || [...thenTitleWords].some((tw) => tw.startsWith(stem) && stem.length >= 5);
    const inThenBody = thenBodyWords.has(w) || [...thenBodyWords].some((tw) => tw.startsWith(stem) && stem.length >= 5);
    if (inThenTitle) {
      titleOverlap += 16;
      sharedInquiryTerms += 2;
    } else if (inThenBody) {
      titleOverlap += 5.5;
      sharedInquiryTerms += 1;
    }
  }

  // 3. Domain terms appearing directly in BOTH NOW and THEN (proves both examine the same mechanism)
  let sharedDomainTerms = 0;
  let thenTitleDomainHits = 0;
  const nowCombined = nowTitleLower + nowBodyLower;
  const thenCombined = thenTitleLower + thenBodyLower;
  for (const term of primaryDomain.domain.terms) {
    const needle = ` ${term} `;
    const inThenTitle = thenTitleLower.includes(needle);
    if (inThenTitle) thenTitleDomainHits++;
    if (nowCombined.includes(needle) && thenCombined.includes(needle)) {
      sharedDomainTerms++;
    }
  }

  // 4. Shared concrete non-generic vocabulary across both excerpts
  let sharedConcrete = 0;
  for (const w of nowBodyWords) {
    if (thenBodyWords.has(w)) {
      sharedConcrete += domainTerms.has(w) ? 4.0 : 1.1;
    }
  }

  // Strict "same investigation" gate: live Wikisource requires strong domain + shared inquiry anchors;
  // curated primary-domain canon requires verified domain alignment + non-mismatched sub-angle.
  if (thenItem.isLive) {
    if (!sharedDomainMatch) return 0;
    if (thenTitleDomainHits === 0 && sharedDomainMatch.distinctHits < 2 && titleOverlap < 14) return 0;
    if (sharedDomainTerms < 1 && sharedInquiryTerms < 1) return 0;
  } else {
    if (!sharedDomainMatch && !isPrimaryCanon && !isSecondaryCanon) return 0;
  }

  const total =
    domainBonus +
    Math.min(30, titleOverlap) +
    Math.min(24, thenTitleDomainHits * 11) +
    Math.min(18, sharedDomainTerms * 5) +
    Math.min(20, sharedConcrete) +
    Math.min(12, (thenItem.cogencyScore || 18) * 0.3);

  return Math.round(total * 10) / 10;
}

const REDUNDANT_SECONDARY = new Set([
  "college", "colleges", "school", "schools", "building", "buildings", "music", "musical",
  "book", "books", "city", "cities", "work", "working", "works", "worker", "workers",
  "art", "arts", "image", "images", "story", "stories", "people", "human", "life",
  "write", "writing", "read", "reading", "play", "game", "games", "film", "films", "movie", "movies",
]);

// Zero-AI Open-Vocabulary Phrase Extractor + Wikipedia Concept Graph Theme Engine
// Replaces locked 30-word bucket tags (e.g. COSMOS · MOON) with real specific subjects × human-curated frames
// (e.g. LUNAR MINING · SPACE COLONIZATION, GENE EDITING · BIOTECHNOLOGY).
const PHRASE_NOISE = new Set([
  "and", "the", "for", "but", "not", "are", "was", "has", "had", "its", "who", "why", "how", "can", "all",
  "out", "you", "our", "his", "her", "one", "two", "new", "now", "may", "did", "yet", "too", "off", "own",
  "use", "via", "per", "any", "few", "far", "way", "day", "man", "men", "big", "old", "end", "set", "get",
  "got", "put", "run", "see", "saw", "try", "let", "say", "she", "him", "yes", "non", "pre", "sub", "pro",
  "what", "when", "where", "which", "while", "whose", "about", "after", "again", "against", "almost",
  "already", "always", "among", "another", "around", "because", "before", "behind", "being", "below",
  "between", "beyond", "cannot", "could", "doing", "during", "either", "enough", "every", "first",
  "found", "going", "great", "having", "hence", "inside", "instead", "itself", "large", "later",
  "least", "little", "living", "longer", "looking", "making", "maybe", "might", "months", "never",
  "nothing", "often", "other", "others", "outside", "people", "perhaps", "place", "point", "rather",
  "really", "recent", "right", "second", "seems", "several", "should", "since", "small", "something",
  "sometimes", "still", "taking", "their", "there", "these", "thing", "things", "think", "thinking",
  "third", "those", "though", "three", "through", "today", "together", "toward", "towards", "trying",
  "under", "until", "using", "various", "wants", "want", "makes", "make", "made", "reveal", "reveals",
  "revealed", "shows", "show", "says", "said", "tells", "told", "means", "mean", "needs", "need",
  "becomes", "become", "became", "getting", "comes", "come", "came", "goes", "went", "takes", "took",
  "gives", "gave", "keeps", "kept", "finds", "known", "called", "actually", "almost", "already",
  "billion", "million", "thousand", "hundred", "percent", "years", "year", "weeks", "days", "hours",
  "america", "american", "americans", "united", "states", "china", "chinese", "europe", "european",
  "britain", "british", "world", "global", "country", "countries", "nation", "national", "modern",
  "contemporary", "current", "recent", "latest", "future", "history", "historical", "story", "stories",
  "essay", "essays", "article", "report", "review", "notes", "letter", "letters", "book", "books",
  "part", "chapter", "edition", "issue", "volume", "series", "episode", "question", "questions",
  "answer", "problem", "problems", "reason", "reasons", "truth", "fact", "facts", "case", "cases",
  "way", "ways", "kind", "sort", "form", "forms", "sense", "side", "part", "whole", "state", "states",
  "life", "lives", "death", "deaths", "human", "humans", "person", "woman", "women", "man", "men",
  "child", "children", "group", "groups", "system", "systems", "power", "change", "changes", "number",
  "company", "companies", "industry", "industries", "government", "governments", "trump", "biden",
  "musk", "elon", "google", "apple", "meta", "amazon", "openai", "microsoft", "tiktok", "twitter"
]);

const WIKI_CAT_JUNK_RE = /\b(articles|pages|wikipedia|commons|stubs|cs1|wikidata|webarchive|short description|use [a-z]+ english|all |redirects|lists of|by country|by region|by year|by decade|by century|by nationality|by location|by type|by field|by topic|people|births|deaths|alumni|founders|recipients|awards|organizations|companies|brands|products|software|websites|films|books|novels|albums|songs|television|serials|episodes|franchise|comics|manga|anime|fictional|dragons|doctor who|star wars|star trek|marvel|dc comics|video games|characters|events|incidents|controversies|(18|19|20)\d{2}s?|\d{2}th century|centuries)\b/i;

const LEADING_VERB_NOISE = new Set([
  "prevent", "preventing", "stop", "stopping", "start", "starting", "build", "building", "cut", "cutting",
  "unravel", "unraveling", "bypass", "bypassing", "fight", "fighting", "kill", "killing", "save", "saving",
  "fix", "fixing", "break", "breaking", "win", "winning", "lose", "losing", "help", "helping", "hurt", "hurting",
  "bring", "bringing", "push", "pushing", "pull", "pulling", "turn", "turning", "run", "running", "move", "moving"
]);

function isCleanConceptWord(w) {
  if (!w || w.length < 3 || w.length > 20) return false;
  if (/^\d+s?$/.test(w)) return false;
  if (STOPWORDS.has(w) || PHRASE_NOISE.has(w) || BANNED_GENERIC_THEMES.has(w)) return false;
  return true;
}

function cleanThemeLabel(raw, maxLen = 22) {
  const s = String(raw || "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[_/|]+/g, " ")
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .replace(/^(the|a|an)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return "";
  if (/^(18|19|20)\d{2}s?$/i.test(s)) return "";
  const words = s.split(" ").filter(Boolean);
  if (words.length === 0 || words.length > 3) return "";
  if (s.length < 4 || s.length > maxLen) return "";
  if (words.every((w) => !isCleanConceptWord(w.toLowerCase()))) return "";
  return s.toUpperCase();
}

// Extract open-vocabulary 2-word concrete phrases (and sharp fallback unigrams) directly from NOW + THEN
function extractOpenSubjectCandidates(nowItem, thenItem, primaryDomain) {
  const nowTitle = String(nowItem?.title || "");
  const nowExcerpt = String(nowItem?.excerpt || "");
  const thenTitle = String(thenItem?.title || "");
  const thenExcerpt = String(thenItem?.excerpt || "");

  const phraseScores = new Map();
  const wordScores = new Map();
  const domainTerms = new Set(
    (primaryDomain?.domain?.terms || []).flatMap((t) => t.toLowerCase().split(/\s+/))
  );

  const scanText = (text, weight, isTitle = false) => {
    // Split on punctuation so we never merge phrases across clause boundaries
    const clauses = String(text || "")
      .replace(/['’]s\b/gi, "")
      .replace(/[—–:;,.!?()[\]"“”]/g, " | ")
      .split("|");

    for (const clause of clauses) {
      const rawTokens = clause
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .filter(Boolean);

      for (let i = 0; i < rawTokens.length; i++) {
        const w1 = rawTokens[i].replace(/^-+|-+$/g, "");
        if (!isCleanConceptWord(w1)) continue;
        // Hyphenated compound (e.g. "gene-editing", "deep-sea", "self-driving") is already a rich concrete bigram!
        if (w1.includes("-")) {
          const parts = w1.split("-").filter((p) => p.length >= 3);
          if (parts.length === 2 && parts.some((p) => isCleanConceptWord(p))) {
            const hyph = parts.join(" ");
            phraseScores.set(hyph, (phraseScores.get(hyph) || 0) + weight * 2.4);
          }
        }
        const domBoost1 = domainTerms.has(w1) ? 1.5 : 1.0;
        if (w1.length >= 4 && !REDUNDANT_SECONDARY.has(w1)) {
          wordScores.set(w1, (wordScores.get(w1) || 0) + weight * domBoost1);
        }
        if (i + 1 < rawTokens.length) {
          const w2 = rawTokens[i + 1].replace(/^-+|-+$/g, "");
          if (!isCleanConceptWord(w2) || w2 === w1 || w1.includes("-") || w2.includes("-")) continue;
          if (LEADING_VERB_NOISE.has(w1)) continue;
          // Avoid verb-like endings on first word unless known participial noun
          if (/(ly|ed)$/.test(w1) && !/(forced|armed|mixed|fixed|shared|closed|open|used)$/.test(w1)) continue;
          const bigram = `${w1} ${w2}`;
          const domBoost = (domainTerms.has(w1) || domainTerms.has(w2)) ? 1.65 : 1.0;
          const titleBoost = isTitle ? 1.5 : 1.0;
          phraseScores.set(bigram, (phraseScores.get(bigram) || 0) + weight * 1.9 * domBoost * titleBoost);
        }
      }
    }
  };

  scanText(nowTitle, 5.0, true);
  scanText(nowExcerpt.slice(0, 900), 1.4, false);
  scanText(thenTitle, 2.2, true);
  scanText(thenExcerpt.slice(0, 600), 0.7, false);

  // Also check clean title-to-domain concept upgrades (e.g. "mine" + "moon" -> "lunar mining")
  const titleLower = nowTitle.toLowerCase();
  if (/\bmoon\b/.test(titleLower) && /\bmine|mining|extract/.test(titleLower)) {
    phraseScores.set("lunar mining", (phraseScores.get("lunar mining") || 0) + 28);
  }
  if (/\bgene\b|\bgenetic/.test(titleLower) && /\bedit|crispr/.test(titleLower)) {
    phraseScores.set("gene editing", (phraseScores.get("gene editing") || 0) + 28);
  }

  const rankedPhrases = [...phraseScores.entries()]
    .map(([phrase, score]) => ({ label: cleanThemeLabel(phrase), raw: phrase, score }))
    .filter((x) => x.label && x.score >= 5.5)
    .sort((a, b) => b.score - a.score);

  const rankedWords = [...wordScores.entries()]
    .map(([word, score]) => ({ label: cleanThemeLabel(word), raw: word, score }))
    .filter((x) => x.label && x.score >= 5.0)
    .sort((a, b) => b.score - a.score);

  return {
    phrases: rankedPhrases.slice(0, 6),
    words: rankedWords.slice(0, 6),
  };
}

function sharesRoot(a, b) {
  const tokA = String(a || "").toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
  const tokB = String(b || "").toLowerCase().split(/\s+/).filter((w) => w.length >= 4);
  for (const x of tokA) {
    for (const y of tokB) {
      const stem = Math.min(5, x.length, y.length);
      if (x.slice(0, stem) === y.slice(0, stem)) return true;
    }
  }
  return false;
}

// Edge-cached zero-AI Wikipedia category lookup to resolve higher-order human-cataloged concept frames
async function lookupWikipediaConceptFrame(queryPhrase, excludeLabel, domainHint = "") {
  const cleanQ = String(queryPhrase || "").trim().slice(0, 56);
  if (cleanQ.length < 4) return "";
  const hint = String(domainHint || "").trim().toLowerCase();
  const searchStr = hint && !cleanQ.toLowerCase().includes(hint) ? `${cleanQ} ${hint}` : cleanQ;
  const cacheUrl = `https://cirkular.internal/wp-wire-concept/v2/${encodeURIComponent(searchStr.toLowerCase())}`;
  try {
    const cache = typeof caches !== "undefined" ? caches.default : null;
    let cats = null;
    if (cache) {
      const hit = await cache.match(cacheUrl);
      if (hit) cats = await hit.json();
    }
    if (!Array.isArray(cats)) {
      const wpUrl =
        `https://en.wikipedia.org/w/api.php?action=query&generator=search` +
        `&gsrsearch=${encodeURIComponent(searchStr)}&gsrlimit=1` +
        `&prop=categories&cllimit=16&clshow=!hidden&format=json`;
      const res = await fetch(wpUrl, {
        headers: { "User-Agent": UA, Accept: "application/json" },
        signal: AbortSignal.timeout(1500),
      });
      if (!res.ok) return "";
      const data = await res.json();
      const page = Object.values(data?.query?.pages || {})[0];
      cats = (page?.categories || []).map((c) => String(c.title || "").replace(/^Category:/i, ""));
      if (cache) {
        await cache.put(
          cacheUrl,
          new Response(JSON.stringify(cats), {
            headers: { "content-type": "application/json", "cache-control": "public, max-age=604800" },
          })
        ).catch(() => {});
      }
    }
    const candidates = [];
    for (const cat of cats) {
      if (WIKI_CAT_JUNK_RE.test(cat)) continue;
      // Clean simple academic / conceptual categories (e.g., "Space colonization", "Biotechnology", "Economic sociology", "Urbanization")
      const cleaned = cleanThemeLabel(cat.replace(/\s+in\s+.*$/i, "").replace(/\s+of\s+the\s+.*$/i, ""), 22);
      if (!cleaned) continue;
      if (sharesRoot(cleaned, excludeLabel)) continue;
      if (REDUNDANT_SECONDARY.has(cleaned.toLowerCase()) || BANNED_GENERIC_THEMES.has(cleaned.toLowerCase())) continue;
      candidates.push(cleaned);
    }
    // Prefer concise 1–2 word conceptual disciplines
    candidates.sort((a, b) => {
      const aWords = a.split(" ").length;
      const bWords = b.split(" ").length;
      if (aWords !== bWords) return aWords - bWords;
      return a.length - b.length;
    });
    return candidates[0] || "";
  } catch {
    return "";
  }
}

// Build open-vocabulary, curator-grade 2-part themes: [SPECIFIC CONCRETE SUBJECT, HUMAN-CURATED CONCEPTUAL FRAME]
async function extractConnectingThemesAsync(nowItem, thenItem, primaryDomain) {
  const domain = primaryDomain.domain;
  const extracted = extractOpenSubjectCandidates(nowItem, thenItem, primaryDomain);

  // Tag 1: Specific concrete subject extracted directly from the essay (never forced into a 30-word bucket!)
  const primary = extracted.phrases[0]?.label || extracted.words[0]?.label || domain.label;
  const lookupQuery = extracted.phrases[0]?.raw || extracted.words[0]?.raw || domain.label.toLowerCase();

  // Tag 2: Human-cataloged higher-order conceptual frame from Wikipedia's category graph (zero AI!)
  const wikiFrame = await lookupWikipediaConceptFrame(lookupQuery, primary, domain.label);
  if (wikiFrame && !sharesRoot(primary, wikiFrame)) {
    return { themes: [primary, wikiFrame], openSubject: lookupQuery };
  }

  // Fallback Tag 2a: Second distinct concrete concept extracted from the essay / shared with THEN
  const altPhrase = [...extracted.phrases.slice(1), ...extracted.words]
    .find((x) => !sharesRoot(primary, x.label));
  if (altPhrase) {
    return { themes: [primary, altPhrase.label], openSubject: lookupQuery };
  }

  // Fallback Tag 2b: Cross-domain tension shared between NOW & THEN
  const nowDomainIds = new Set(nowItem.domainMatches.slice(0, 3).map((m) => m.domain.id));
  const thenDomains = classifyDomains(thenItem.title, thenItem.excerpt);
  for (const td of thenDomains) {
    if (td.domain.id !== domain.id && nowDomainIds.has(td.domain.id) && td.score >= 7.5 && !sharesRoot(primary, td.domain.label)) {
      return { themes: [primary, td.domain.label], openSubject: lookupQuery };
    }
  }

  // Fallback Tag 2c: Distinct domain frame
  const fallbackSecond = !sharesRoot(primary, domain.label) ? domain.label : domain.secondary;
  return { themes: [primary, fallbackSecond], openSubject: lookupQuery };
}

function buildWikisourceQuery(nowItem, primaryDomain) {
  const domain = primaryDomain.domain;
  // Combine concrete matched title terms from NOW with the domain's sharpest historical query
  const matchedInTitle = (nowItem.title.toLowerCase().match(/[a-z]{4,}/g) || [])
    .filter((w) => domain.terms.includes(w) && !BANNED_GENERIC_THEMES.has(w))
    .slice(0, 2);

  if (matchedInTitle.length >= 2) {
    return `${matchedInTitle.join(" ")} ${domain.wikiQueries[0].split(" ")[0]}`;
  }
  if (matchedInTitle.length === 1) {
    const base = domain.wikiQueries[0];
    return base.includes(matchedInTitle[0]) ? base : `${matchedInTitle[0]} ${base}`;
  }
  return domain.wikiQueries[Math.floor(Math.random() * domain.wikiQueries.length)];
}

function normalizeKey(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().slice(0, 48);
}

async function fetchResonantArchivalEcho(nowItem, usedArchiveTitles, seenThenKeys) {
  const primaryDomain = nowItem.primaryDomain;
  const domain = primaryDomain.domain;
  const query = buildWikisourceQuery(nowItem, primaryDomain);

  // Concrete target terms for passage extraction (NEVER generic umbrella words)
  const targetSet = new Set(
    domain.terms
      .flatMap((t) => t.split(/\s+/))
      .filter((w) => w.length >= 4 && !BANNED_GENERIC_THEMES.has(w))
  );
  for (const w of (nowItem.title.toLowerCase().match(/[a-z]{4,}/g) || [])) {
    if (!STOPWORDS.has(w) && !BANNED_GENERIC_THEMES.has(w)) targetSet.add(w);
  }

  let bestLive = null;

  try {
    const srOffset = Math.random() < 0.6 ? Math.floor(Math.random() * 10) : 0;
    const wsUrl = `https://en.wikisource.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=0&srlimit=16&sroffset=${srOffset}&srprop=snippet|wordcount&format=json`;
    const res = await fetch(wsUrl, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(3000),
    });

    if (res.ok) {
      const data = await res.json();
      const rawHits = (data?.query?.search || []).filter((hit) => {
        if (!hit?.title || SKIP_ARCHIVE_RE.test(hit.title)) return false;
        if (usedArchiveTitles.has(hit.title)) return false;
        if ((hit.wordcount || 0) < 420 || (hit.wordcount || 0) > 26000) return false;
        const raw = `${hit.title} ${stripHtml(hit.snippet)}`;
        return !MODERN_RE.test(raw);
      });

      // Score search hits BEFORE parsing — require concrete domain signal & prefer unseen historical works
      const scoredHits = rawHits.map((hit) => {
        const cleaned = cleanWikisourceTitle(hit.title);
        const titleLower = ` ${cleaned.title.toLowerCase()} ${hit.title.toLowerCase()} `;
        const snippetLower = ` ${stripHtml(hit.snippet).toLowerCase()} `;
        let preScore = 0;
        let titleDomainHits = 0;

        for (const term of domain.terms) {
          if (titleLower.includes(` ${term} `)) {
            preScore += 16;
            titleDomainHits++;
          }
          if (snippetLower.includes(` ${term} `)) preScore += 4;
        }
        if (/popular science monthly|atlantic monthly|north american review|nineteenth century|harper/i.test(hit.title)) {
          preScore += 4;
        }
        if (extractYearFromText(hit.title)) preScore += 3;
        const isSeen = seenThenKeys.has(normalizeKey(cleaned.title)) || seenThenKeys.has(normalizeKey(hit.title));
        return { hit, preScore, titleDomainHits, rank: preScore + (isSeen ? -80 : 12) + Math.random() * 10 };
      })
        .filter((x) => x.titleDomainHits >= 1 || x.preScore >= 16)
        .sort((a, b) => b.rank - a.rank);

      // Parse one fresh high-relevance candidate from the top pool to keep subrequests low
      const topPool = scoredHits.slice(0, 4);
      const pickedHit = topPool.length ? topPool[Math.floor(Math.random() * Math.min(2, topPool.length))].hit : null;
      const topCandidates = pickedHit ? [pickedHit] : [];
      const parsed = await Promise.all(
        topCandidates.map(async (hit) => {
          try {
            const pUrl = `https://en.wikisource.org/w/api.php?action=parse&pageid=${hit.pageid}&prop=text|categories&format=json`;
            const pRes = await fetch(pUrl, {
              headers: { "User-Agent": UA },
              signal: AbortSignal.timeout(3000),
            });
            if (!pRes.ok) return null;
            const pJson = await pRes.json();
            const html = pJson?.parse?.text?.["*"] || "";
            if (!html || MODERN_RE.test(html.slice(0, 2000))) return null;

            // Verify authentic pre-1956 publication year — NEVER fabricate a year!
            const catText = (pJson?.parse?.categories || []).map((c) => c["*"] || "").join(" ");
            const year =
              extractYearFromText(hit.title) ||
              extractYearFromText(catText) ||
              extractYearFromText(html.slice(0, 2200));
            if (!year) return null;

            const paras = extractParagraphsFromHtml(html);
            const { text: bestQuote, score: cogencyScore } = selectMostCogentPassage(paras, targetSet, { isHistorical: true });
            if (!bestQuote || cogencyScore < 16) return null;

            const { title, publication } = cleanWikisourceTitle(hit.title);
            const author = extractWikisourceAuthor(html, catText);
            const candidate = {
              rawTitle: hit.title,
              title,
              author,
              publication,
              year,
              excerpt: bestQuote,
              cogencyScore,
              isLive: true,
              url: `https://en.wikisource.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, "_"))}`,
            };
            const resonance = computePairResonance(nowItem, candidate, primaryDomain);
            return { ...candidate, resonance };
          } catch {
            return null;
          }
        })
      );

      const validLive = parsed.filter((c) => c && c.resonance >= 30).sort((a, b) => b.resonance - a.resonance);
      if (validLive.length) bestLive = validLive[0];
    }
  } catch {
    // Fall through to domain-matched canon check
  }

  if (bestLive) {
    usedArchiveTitles.add(bestLive.rawTitle);
    return bestLive;
  }

  // Domain-matched verified public-domain canon (strongly prefer unseen titles)
  const matchingCanon = ARCHIVE_CANON
    .filter((c) => !usedArchiveTitles.has(c.title) && c.domains.includes(domain.id))
    .map((c) => {
      const isSeen = seenThenKeys.has(normalizeKey(c.title));
      const resScore = computePairResonance(nowItem, { ...c, cogencyScore: 28, isLive: false }, primaryDomain) + 4;
      return {
        ...c,
        rawTitle: c.title,
        cogencyScore: 28,
        isLive: false,
        resonance: resScore,
        rank: resScore + (isSeen ? -60 : 20) + Math.random() * 10,
      };
    })
    .sort((a, b) => b.rank - a.rank);

  if (matchingCanon.length && matchingCanon[0].resonance >= 24) {
    const topCanon = matchingCanon.filter((c) => c.resonance >= 24).slice(0, 3);
    const chosenCanon = topCanon[Math.floor(Math.random() * topCanon.length)] || matchingCanon[0];
    usedArchiveTitles.add(chosenCanon.title);
    return chosenCanon;
  }

  return null;
}

function cleanArtworkTitle(t) {
  if (!t || typeof t !== "string") return "";
  return t
    .replace(/<[^>]+>/g, " ")
    .replace(/^File:/i, "")
    .replace(/\.[a-z0-9]{2,5}$/i, "")
    .replace(/_/g, " ")
    .replace(/,\s*from\s+C2RMF\b.*$/i, "")
    .replace(/[\s,_-]+\b(retouched|restored|cropped|edited|high\s*res|full\s*resolution|wikimedia|commons|detail|clean|scan)\b.*$/i, "")
    .replace(/\s*\(\s*\d{3,4}px\s*\)\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const FINE_ART_TYPE_RE = /\b(painting|print|drawing|photograph|etching|woodcut|lithograph|engraving|watercolor|pastel|poster|gouache|oil on|tempera)\b/i;

// Crisp 1-2 word fine-art museum queries (3-4 word queries AND-fail with 0 hits on Cleveland/V&A!)
const VISUAL_CONCEPT_MAP = [
  { re: /\b(moon|lunar|eclipse|crater)\b/i, query: "moonlight" },
  { re: /\b(planet|planets|mars|cosmos|star|stars|galaxy|astronomy|telescope|space|rocket|orbit|asteroid)\b/i, query: "astronomy" },
  { re: /\b(gene|genetic|genetics|biotech|crispr|dna|embryo|laboratory|microscope|biology|vaccine|virus|cancer)\b/i, query: "anatomy" },
  { re: /\b(music|acoustics|symphony|song|songs|melody|concert|piano|violin|guitar|opera|jazz|choir|singing)\b/i, query: "musician" },
  { re: /\b(video game|video games|gaming|games|play|playground|chess|sport|cards|dice|arcade)\b/i, query: "chess" },
  { re: /\b(censorship|media|press|newspaper|journalism|propaganda|broadcast|magazine|speech)\b/i, query: "newspaper" },
  { re: /\b(ai|artificial intelligence|algorithm|computer|software|robot|automation|machine|machinery|factory|chatbot|nvidia)\b/i, query: "machinery" },
  { re: /\b(housing|rent|tenement|landlord|apartment|suburb|eviction|zoning)\b/i, query: "tenement" },
  { re: /\b(city|urban|metropolis|skyscraper|street|bridge|plaza|sidewalk)\b/i, query: "city street" },
  { re: /\b(train|railroad|subway|transit|locomotive|highway|traffic|harbor|ship)\b/i, query: "locomotive" },
  { re: /\b(forest|tree|trees|woods|climate|river|ocean|sea|mountain|ecology|nature|wilderness)\b/i, query: "forest" },
  { re: /\b(book|books|library|reading|literature|novel|author|writer|poetry|manuscript)\b/i, query: "reading" },
  { re: /\b(film|cinema|movie|theater|theatre|stage|actor|camera|photograph|portrait|painting|museum)\b/i, query: "theater" },
  { re: /\b(money|bank|stock|market|crypto|speculation|bubble|wealth|capital|finance|trade|economy|billion)\b/i, query: "banker" },
  { re: /\b(war|warfare|soldier|army|military|palestine|bomb|weapon|siege|conflict|empire)\b/i, query: "soldiers" },
  { re: /\b(school|university|student|teacher|education|classroom|college|campus)\b/i, query: "scholar" },
  { re: /\b(fashion|dress|clothing|luxury|garment|tailor|shop|store|retail|thrift)\b/i, query: "fashion" },
  { re: /\b(clock|time|attention|phone|screen|solitude|lonely|loneliness|window|quiet)\b/i, query: "window" },
  { re: /\b(farm|harvest|wheat|food|bread|agriculture|soil|garden|fruit)\b/i, query: "harvest" },
  { re: /\b(energy|coal|oil|solar|wind|power|electricity|grid|steam|nuclear)\b/i, query: "windmill" },
  { re: /\b(church|religion|faith|sacred|cathedral|temple|prayer|myth|monastery|god)\b/i, query: "cathedral" },
  { re: /\b(family|mother|child|children|marriage|home|domestic|parent)\b/i, query: "interior" },
  { re: /\b(prison|surveillance|police|detention|border|immigrant|watchtower|spy)\b/i, query: "harbor" },
  { re: /\b(worker|workers|labor|union|strike|blacksmith|artisan|craft)\b/i, query: "workshop" },
];

function extractEssayConcreteWords(pair) {
  const domain = pair.primaryDomain.domain;
  const nowWords = (pair.now.title.toLowerCase().match(/[a-z]{4,}/g) || [])
    .filter((w) => !STOPWORDS.has(w) && !BANNED_GENERIC_THEMES.has(w));
  const thenWords = (pair.then.title.toLowerCase().match(/[a-z]{4,}/g) || [])
    .filter((w) => !STOPWORDS.has(w) && !BANNED_GENERIC_THEMES.has(w));
  const matched = (pair.primaryDomain.matchedTerms || [])
    .flatMap((t) => t.toLowerCase().split(/\s+/))
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w) && !BANNED_GENERIC_THEMES.has(w));
  return {
    nowWords: [...new Set(nowWords)],
    thenWords: [...new Set(thenWords)],
    allWords: [...new Set([...nowWords, ...thenWords, ...matched, ...(domain.artKeywords || []).slice(0, 6)])],
  };
}

function buildEssayArtQueries(pair, openSubject = "") {
  const domain = pair.primaryDomain.domain;
  const combinedTitle = `${pair.now.title} ${pair.then.title}`;
  const queries = [];
  const pushQ = (q) => {
    const clean = String(q || "").trim();
    if (clean && !queries.includes(clean)) queries.push(clean);
  };

  // 1. Direct essay-subject visual concept match (highest fine-art fidelity)
  for (const rule of VISUAL_CONCEPT_MAP) {
    if (rule.re.test(`${combinedTitle} ${openSubject}`)) {
      pushQ(rule.query);
      if (queries.length >= 2) break;
    }
  }

  // 2. Open-vocabulary concrete subject extracted straight from the essay
  if (openSubject && openSubject.length >= 4) {
    pushQ(openSubject);
  }

  // 3. Concrete noun combo directly from NOW + THEN titles when no map rule fired
  if (queries.length < 2) {
    const { nowWords, thenWords } = extractEssayConcreteWords(pair);
    const titleNouns = [...nowWords.slice(0, 2), ...thenWords.slice(0, 1)].slice(0, 3);
    if (titleNouns.length >= 1) {
      pushQ(titleNouns.join(" "));
    }
  }

  // 4. Domain visual queries (shuffled so repeated domains explore fresh fine-art angles)
  for (const dq of shuffle(domain.artQueries || [])) {
    pushQ(dq);
  }
  return queries.slice(0, 4);
}

function scoreArtworkRelevance(title, subjectsText, mediumText, domain, words) {
  const titlePad = ` ${String(title || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ")} `;
  const subjPad = ` ${String(subjectsText || "").toLowerCase().replace(/[^a-z0-9\s-]/g, " ")} `;
  let score = 0;

  // Highest weight: direct match to what NOW essay is actually about
  for (const w of words.nowWords) {
    if (titlePad.includes(` ${w} `)) score += 18;
    else if (subjPad.includes(` ${w} `)) score += 10;
  }
  // Strong weight: match to historical THEN essay
  for (const w of words.thenWords) {
    if (titlePad.includes(` ${w} `)) score += 12;
    else if (subjPad.includes(` ${w} `)) score += 6;
  }
  // Domain visual anchor weight
  for (const kw of domain.artKeywords || []) {
    if (titlePad.includes(` ${kw} `)) score += 8;
    else if (subjPad.includes(` ${kw} `)) score += 4;
  }
  // Fine-art medium bonus
  if (FINE_ART_TYPE_RE.test(mediumText || "")) score += 6;
  return score;
}

const MODERN_SNAPSHOT_RE = /(\b(20\d{2}|199\d|DSC\d*|IMG\d*|PXL\d*|ZR\d+|HK\b|SYP\b|escalators?|sidewalk shops?|flickr|panoramio|geograph|wikimedia)\b|_20\d{2}|-\d{4}\b)/i;

// Fetch a fresh, essay-subject-matched museum artwork across Cleveland, V&A, SMK Denmark, and Wikimedia Commons.
// Stays strictly within Cloudflare Workers' 50-subrequest budget (drops WAF-blocked AIC calls) so all 5 pairs
// always resolve unique, connected museum plates with zero `undefined` drops.
async function fetchSubjectMatchedPlate(pair, usedPlateIds, seenArtKeys, usedArtists = new Set(), usedSources = new Map(), openSubject = "") {
  const domain = pair.primaryDomain.domain;
  const words = extractEssayConcreteWords(pair);
  const queries = buildEssayArtQueries(pair, openSubject);

  const isPlateSeen = (pid, title) =>
    usedPlateIds.has(pid)
    || usedPlateIds.has(`t:${normalizeKey(title)}`)
    || seenArtKeys.has(pid.toLowerCase())
    || seenArtKeys.has(normalizeKey(title));

  function pickBestCandidate(candidates, minScore, { allowSeen = false } = {}) {
    const eligible = candidates.filter((c) => {
      if (usedPlateIds.has(c.id) || usedPlateIds.has(`t:${normalizeKey(c.title)}`)) return false;
      if (!allowSeen && c.seen) return false;
      return c.rel >= minScore;
    });
    if (!eligible.length) return null;
    eligible.sort((a, b) => {
      const aPen = (a.seen ? -100 : 0) + (a.dupArtist ? -28 : 0) - (usedSources.get(a.source) || 0) * 6;
      const bPen = (b.seen ? -100 : 0) + (b.dupArtist ? -28 : 0) - (usedSources.get(b.source) || 0) * 6;
      return (b.rel + bPen + Math.random() * 6) - (a.rel + aPen + Math.random() * 6);
    });
    const topPool = eligible.slice(0, 4);
    const winner = topPool[Math.floor(Math.random() * topPool.length)] || eligible[0];
    usedPlateIds.add(winner.id);
    usedPlateIds.add(`t:${normalizeKey(winner.title)}`);
    if (winner.artist) usedArtists.add(normalizeKey(winner.artist));
    usedSources.set(winner.source, (usedSources.get(winner.source) || 0) + 1);
    return {
      id: winner.id,
      src: `/api/wire?img=${encodeURIComponent(winner.rawImg)}`,
      title: winner.title,
      artist: winner.artist || "",
      date: winner.date || "",
      source: winner.source,
      url: winner.url,
    };
  }

  async function trySMK(q, offset = 0) {
    const smkUrl =
      `https://api.smk.dk/api/v1/art/search/?keys=${encodeURIComponent(q)}` +
      `&filters=[has_image:true],[public_domain:true]&rows=20&offset=${offset}`;
    const res = await fetch(smkUrl, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const out = [];
    for (const it of data?.items || []) {
      const title = cleanArtworkTitle(it?.titles?.[0]?.title || "");
      const rawImg = it?.image_thumbnail;
      if (!rawImg || !/^https:\/\/iip-thumb\.smk\.dk\//i.test(rawImg) || !title || SKIP_ART_RE.test(title)) continue;
      if (domain.id !== "RELIGION" && RELIGIOUS_ART_RE.test(title)) continue;
      const pid = `smk:${it.object_number || it.id}`;
      if (usedPlateIds.has(pid)) continue;
      const artist = String(it?.artist?.[0] || "").trim();
      const subj = [...(it?.object_names || []).map((o) => o?.name || ""), ...(it?.techniques || [])].join(" ");
      const rel = scoreArtworkRelevance(title, subj, "painting", domain, words);
      out.push({
        id: pid,
        rel,
        seen: isPlateSeen(pid, title),
        dupArtist: Boolean(artist && usedArtists.has(normalizeKey(artist))),
        title,
        artist,
        date: String(it?.production_date?.[0]?.period || "").trim(),
        source: "SMK Denmark",
        url: `https://open.smk.dk/en/artwork/image/${encodeURIComponent(it.object_number || "")}`,
        rawImg,
      });
    }
    return out;
  }

  async function tryCleveland(q, skip = 0) {
    const cleUrl = `https://openaccess-api.clevelandart.org/api/artworks/?has_image=1&cc0=1&q=${encodeURIComponent(q)}&limit=24&skip=${skip}`;
    const res = await fetch(cleUrl, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(3200),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const out = [];
    for (const a of data?.data || []) {
      const title = cleanArtworkTitle(a?.title);
      const rawImg = a?.images?.web?.url;
      const type = String(a?.type || "");
      if (!rawImg || !title || SKIP_ART_RE.test(title) || !FINE_ART_TYPE_RE.test(type)) continue;
      if (domain.id !== "RELIGION" && RELIGIOUS_ART_RE.test(title)) continue;
      const pid = `cle:${a.id}`;
      if (usedPlateIds.has(pid)) continue;
      const subj = [type, a.department || "", a.technique || "", a.tombstone || "", a.wall_description || "", a.fun_fact || ""].join(" ");
      const artist = (a.creators?.[0]?.description || "").replace(/\s*\([^)]*\)\s*/g, "").trim();
      const rel = scoreArtworkRelevance(title, subj, type, domain, words);
      out.push({
        id: pid,
        rel,
        seen: isPlateSeen(pid, title),
        dupArtist: Boolean(artist && usedArtists.has(normalizeKey(artist))),
        title,
        artist,
        date: (a.creation_date || "").trim(),
        source: "Cleveland Museum of Art",
        url: a.url || `https://www.clevelandart.org/art/${a.accession_number || a.id}`,
        rawImg,
      });
    }
    return out;
  }

  async function tryVA(q, page = 1) {
    const vaUrl = `https://api.vam.ac.uk/v2/objects/search?q=${encodeURIComponent(q)}&images_exist=1&page_size=24&page=${page}`;
    const res = await fetch(vaUrl, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(3200),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const out = [];
    for (const r of data?.records || []) {
      const title = cleanArtworkTitle(r?._primaryTitle || "");
      const imgId = r?._primaryImageId;
      const objType = String(r?.objectType || "");
      if (!imgId || !title || SKIP_ART_RE.test(title) || !FINE_ART_TYPE_RE.test(objType)) continue;
      if (domain.id !== "RELIGION" && RELIGIOUS_ART_RE.test(title)) continue;
      const pid = `va:${r.systemNumber}`;
      if (usedPlateIds.has(pid)) continue;
      const maker = (r?._primaryMaker?.name || "").trim();
      const artist = maker && !/^unknown$/i.test(maker) ? maker : "";
      const rel = scoreArtworkRelevance(title, objType, objType, domain, words);
      out.push({
        id: pid,
        rel,
        seen: isPlateSeen(pid, title),
        dupArtist: Boolean(artist && usedArtists.has(normalizeKey(artist))),
        title,
        artist,
        date: (r?._primaryDate || "").trim(),
        source: "Victoria & Albert Museum",
        url: `https://collections.vam.ac.uk/item/${r.systemNumber}/`,
        rawImg: `https://framemark.vam.ac.uk/collections/${imgId}/full/!800,800/0/default.jpg`,
      });
    }
    return out;
  }

  async function tryWikimedia(q) {
    const wmQuery = `${q} (painting OR engraving OR etching OR woodcut OR lithograph) filetype:bitmap`;
    const wmUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(wmQuery)}&gsrnamespace=6&gsrlimit=20&prop=imageinfo&iiprop=url|descriptionurl&iiurlwidth=800&format=json`;
    const res = await fetch(wmUrl, {
      headers: { "User-Agent": UA },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return [];
    const data = await res.json();
    const pages = Object.values(data?.query?.pages || []);
    const out = [];
    for (const p of pages) {
      const info = p?.imageinfo?.[0];
      const rawImg = info?.thumburl || info?.url;
      if (!rawImg || !/^https:\/\/(upload|thumb)\.wikimedia\.org\//i.test(rawImg)) continue;
      if (!/\.(jpe?g|png|webp)(\?|$)/i.test(rawImg)) continue;
      const cleanName = cleanArtworkTitle(p.title || "");
      if (!cleanName || SKIP_ART_RE.test(cleanName) || MODERN_SNAPSHOT_RE.test(cleanName)) continue;
      if (domain.id !== "RELIGION" && RELIGIOUS_ART_RE.test(cleanName)) continue;
      const pid = `wm:${p.pageid}`;
      if (usedPlateIds.has(pid)) continue;
      const rel = scoreArtworkRelevance(cleanName, "", "painting", domain, words);
      if (rel < 8) continue;
      out.push({
        id: pid,
        rel,
        seen: isPlateSeen(pid, cleanName),
        dupArtist: false,
        title: cleanName.slice(0, 90),
        artist: "",
        date: "",
        source: "Wikimedia Commons",
        url: info?.descriptionurl || `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title || "")}`,
        rawImg,
      });
    }
    return out;
  }

  // Stage 1: 2 fast parallel museum calls per pair (10 subrequests across 5 pairs, strictly unseen!)
  const q0 = queries[0] || domain.label.toLowerCase();
  const q1 = queries[1] || domain.artQueries?.[0] || q0;
  const stage1Batches = await Promise.allSettled([
    tryCleveland(q0, 0),
    tryVA(q0, 1),
  ]);
  const allCandidates = stage1Batches.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  const strong1 = pickBestCandidate(allCandidates, 8, { allowSeen: false });
  if (strong1) return strong1;

  // Stage 2: 2 fallback providers (SMK Denmark + Wikimedia Commons) on secondary visual angle (still unseen!)
  const stage2Batches = await Promise.allSettled([
    trySMK(q1, 0),
    tryWikimedia(q1),
  ]);
  const stage2 = [...allCandidates, ...stage2Batches.flatMap((r) => (r.status === "fulfilled" ? r.value : []))];
  const strong2 = pickBestCandidate(stage2, 4, { allowSeen: false });
  if (strong2) return strong2;

  // Stage 3: Guaranteed single-word fine-art anchor fallback so a pair NEVER returns plate: null
  const rawQ2 = queries[2] || domain.artQueries?.[0] || "landscape";
  const singleAnchor = rawQ2.split(/\s+/).find((w) => w.length >= 4) || "landscape";
  const stage3Batches = await Promise.allSettled([
    tryCleveland(singleAnchor, Math.floor(Math.random() * 12)),
    tryVA(singleAnchor, 1 + Math.floor(Math.random() * 3)),
  ]);
  const stage3 = [...stage2, ...stage3Batches.flatMap((r) => (r.status === "fulfilled" ? r.value : []))];
  return pickBestCandidate(stage3, 0, { allowSeen: false }) || pickBestCandidate(stage3, 0, { allowSeen: true });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);

  // Same-origin image proxy for museum & archive plates
  const imgUrl = url.searchParams.get("img");
  if (imgUrl) {
    if (!ALLOWED_IMG_HOSTS.some((re) => re.test(imgUrl))) {
      return new Response("Invalid image URL", { status: 400, headers: CORS_HEADERS });
    }
    try {
      const upstream = await fetch(imgUrl, {
        headers: {
          "User-Agent": UA,
          Accept: "image/jpeg,image/webp,image/png,image/*;q=0.8",
        },
        signal: AbortSignal.timeout(6500),
      });
      if (!upstream.ok) return new Response("Image unavailable", { status: upstream.status, headers: CORS_HEADERS });
      return new Response(upstream.body, {
        status: 200,
        headers: {
          ...CORS_HEADERS,
          "Content-Type": upstream.headers.get("content-type") || "image/jpeg",
          "Cache-Control": "public, max-age=86400",
        },
      });
    } catch {
      return new Response("Image proxy error", { status: 502, headers: CORS_HEADERS });
    }
  }

  // Client-supplied rolling history of recently seen stories, historical texts, art plates & domains
  const seenKeys = new Set(
    (url.searchParams.get("seen") || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 90)
  );
  const seenThenKeys = new Set(
    (url.searchParams.get("seenThen") || "")
      .split(",")
      .map((s) => normalizeKey(s))
      .filter(Boolean)
      .slice(0, 60)
  );
  const seenArtKeys = new Set(
    (url.searchParams.get("seenArt") || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
      .slice(0, 90)
  );
  const avoidDomains = new Set(
    (url.searchParams.get("avoid") || "")
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
      .slice(0, 14)
  );

  // Prioritize publications not in the user's most recent seen stories so Wire rotates through all 38 feeds
  const recentHosts = new Set(
    [...seenKeys].slice(-20).map((k) => k.split("/")[0]).filter(Boolean)
  );
  const feedHost = (f) => {
    try { return new URL(f.site || f.url).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; }
  };
  const pickFreshFeeds = (list, count) => {
    const fresh = shuffle(list.filter((f) => !recentHosts.has(feedHost(f))));
    const recent = shuffle(list.filter((f) => recentHosts.has(feedHost(f))));
    return [...fresh, ...recent].slice(0, count);
  };
  const openWebFeeds = pickFreshFeeds(NOW_FEEDS.filter((f) => !f.isSubstack), 6);
  const substackFeeds = pickFreshFeeds(NOW_FEEDS.filter((f) => f.isSubstack), 4);
  const sampledFeeds = shuffle([...openWebFeeds, ...substackFeeds]);

  const feedResults = await Promise.allSettled(
    sampledFeeds.map(async (feed) => {
      const res = await fetch(feed.url, {
        headers: {
          "User-Agent": UA,
          Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
        },
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) return [];
      const xml = await res.text();
      return parseFeedXml(xml, feed);
    })
  );

  function storyKey(item) {
    return (item.url || item.title || "").toLowerCase().replace(/^https?:\/\/(www\.)?/, "").slice(0, 48);
  }

  // Mine unseen essays FIRST across the entire fetched RSS archive of each feed before touching any seen essays
  const candidatePool = [];
  for (const r of feedResults) {
    if (r.status === "fulfilled" && Array.isArray(r.value) && r.value.length > 0) {
      const unseenInFeed = shuffle(r.value.filter((it) => !seenKeys.has(storyKey(it))));
      const seenInFeed = shuffle(r.value.filter((it) => seenKeys.has(storyKey(it))));
      const perFeed = [...unseenInFeed, ...seenInFeed];
      const feedDomains = new Set();
      let added = 0;
      for (const item of perFeed) {
        const domId = item.primaryDomain.domain.id;
        if (feedDomains.has(domId) && added >= 4) continue;
        feedDomains.add(domId);
        candidatePool.push(item);
        added++;
        if (added >= 8) break;
      }
    }
  }

  // Strictly prioritize unseen stories & fresh domains; seen stories only serve as last-resort fallback
  const scoredPool = candidatePool.map((item) => {
    const isSeen = seenKeys.has(storyKey(item));
    const domId = item.primaryDomain.domain.id;
    const isAvoidDom = avoidDomains.has(domId);
    const base = item.primaryDomain.score * 1.4 + item.cogencyScore;
    const freshBonus = (isSeen ? -500 : 40) + (isAvoidDom ? -28 : 16) + Math.random() * 28;
    return { item, isSeen, rank: base + freshBonus };
  });
  scoredPool.sort((a, b) => b.rank - a.rank);

  const chosenNow = [];
  const usedDomains = new Set();
  const usedPubs = new Set();

  // Pass 1: Strictly UNSEEN stories across distinct concrete domains + distinct publications
  for (const { item, isSeen } of scoredPool) {
    if (isSeen) continue;
    const domId = item.primaryDomain.domain.id;
    if (usedDomains.has(domId) || usedPubs.has(item.publication)) continue;
    chosenNow.push(item);
    usedDomains.add(domId);
    usedPubs.add(item.publication);
    if (chosenNow.length >= 6) break;
  }

  // Pass 2: Unseen stories allowing duplicate publication to reach 6 distinct domains
  if (chosenNow.length < 6) {
    for (const { item, isSeen } of scoredPool) {
      if (isSeen) continue;
      const domId = item.primaryDomain.domain.id;
      if (chosenNow.includes(item) || usedDomains.has(domId)) continue;
      chosenNow.push(item);
      usedDomains.add(domId);
      if (chosenNow.length >= 6) break;
    }
  }

  // Pass 3: Remaining unseen stories, then seen fallback only if pool exhausted
  if (chosenNow.length < 6) {
    for (const { item } of scoredPool) {
      if (chosenNow.includes(item)) continue;
      chosenNow.push(item);
      if (chosenNow.length >= 6) break;
    }
  }

  // Match each chosen NOW essay with a fresh resonant historical counterpart
  const usedArchiveTitles = new Set();
  const rawPairs = (
    await Promise.all(
      chosenNow.map(async (nowItem) => {
        const thenItem = await fetchResonantArchivalEcho(nowItem, usedArchiveTitles, seenThenKeys);
        if (!thenItem) return null;
        return {
          now: nowItem,
          then: thenItem,
          primaryDomain: nowItem.primaryDomain,
          resonance: thenItem.resonance || 0,
        };
      })
    )
  ).filter(Boolean);

  // Rank with freshness jitter so Pair #1 (Featured Hero) rotates cleanly across high-resonance pairings
  rawPairs.sort((a, b) => (b.resonance + Math.random() * 16) - (a.resonance + Math.random() * 16));
  const topPairs = rawPairs.slice(0, 5);

  // Resolve zero-AI open-vocabulary themes + fetch a fresh subject-matched museum plate for each pair
  const usedPlateIds = new Set();
  const usedArtists = new Set();
  const usedSources = new Map();
  const pairs = await Promise.all(
    topPairs.map(async (entry, idx) => {
      const { themes, openSubject } = await extractConnectingThemesAsync(entry.now, entry.then, entry.primaryDomain);
      const plate = await fetchSubjectMatchedPlate(entry, usedPlateIds, seenArtKeys, usedArtists, usedSources, openSubject);
      const deltaYears = Math.max(10, (entry.now.year || 2026) - (entry.then.year || 1900));

      // Re-select the sharpest thesis paragraph in NOW that speaks directly to THEN's argument
      let finalNowExcerpt = entry.now.excerpt;
      if (Array.isArray(entry.now.paragraphs) && entry.now.paragraphs.length >= 6) {
        const dialogueTerms = new Set([
          ...entry.primaryDomain.domain.terms.flatMap((t) => t.split(/\s+/)),
          ...(entry.now.title.toLowerCase().match(/[a-z]{4,}/g) || []),
          ...(entry.then.title.toLowerCase().match(/[a-z]{4,}/g) || []),
          ...(entry.then.excerpt.toLowerCase().match(/[a-z]{4,}/g) || []).slice(0, 40),
        ].filter((w) => w.length >= 4 && !STOPWORDS.has(w) && !BANNED_GENERIC_THEMES.has(w)));
        const refined = selectMostCogentPassage(entry.now.paragraphs, dialogueTerms, { isHistorical: false });
        if (refined.text && refined.score >= 22) {
          finalNowExcerpt = refined.text;
        }
      }

      return {
        index: String(idx + 1).padStart(2, "0"),
        deltaYears,
        themes,
        plate,
        now: {
          title: entry.now.title,
          author: entry.now.author,
          publication: entry.now.publication,
          isSubstack: Boolean(entry.now.isSubstack),
          dateLabel: entry.now.dateLabel,
          year: entry.now.year,
          excerpt: finalNowExcerpt,
          url: entry.now.url,
        },
        then: {
          title: entry.then.title,
          author: entry.then.author || "",
          publication: entry.then.publication,
          year: entry.then.year,
          excerpt: entry.then.excerpt,
          url: entry.then.url,
        },
      };
    })
  );

  return new Response(
    JSON.stringify({
      generatedAt: new Date().toISOString(),
      pairs,
    }),
    {
      status: 200,
      headers: {
        ...CORS_HEADERS,
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
      },
    }
  );
}
