// CIRKULAR.wire — Cogent Thesis & Full-Text Archival Quote Engine
// Pulls complete, high-signal critical passages from contemporary Substack essays and full public-domain texts.

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const NOW_FEEDS = [
  // Independent Literary, Philosophy, Art, Design & Ideas Publications across the Open Web
  { name: "Noema", author: "Noema Magazine", url: "https://www.noemamag.com/feed/", site: "https://www.noemamag.com", isSubstack: false },
  { name: "The Paris Review", author: "The Paris Review", url: "https://www.theparisreview.org/blog/feed/", site: "https://www.theparisreview.org", isSubstack: false },
  { name: "The Creative Independent", author: "Creative Independent", url: "https://thecreativeindependent.com/feed.xml", site: "https://thecreativeindependent.com", isSubstack: false },
  { name: "Low-Tech Magazine", author: "Kris De Decker", url: "https://solar.lowtechmagazine.com/posts/index.xml", site: "https://solar.lowtechmagazine.com", isSubstack: false },
  { name: "Asimov Press", author: "Asimov Press", url: "https://www.asimov.press/feed", site: "https://www.asimov.press", isSubstack: false },
  { name: "The New Inquiry", author: "The New Inquiry", url: "https://thenewinquiry.com/feed/", site: "https://thenewinquiry.com", isSubstack: false },
  { name: "Cleveland Review of Books", author: "Cleveland Review of Books", url: "https://www.clereviewofbooks.com/feed", site: "https://www.clereviewofbooks.com", isSubstack: false },
  { name: "Words Without Borders", author: "Words Without Borders", url: "https://wordswithoutborders.org/feed/", site: "https://wordswithoutborders.org", isSubstack: false },
  { name: "LitHub", author: "Literary Hub", url: "https://lithub.com/feed/", site: "https://lithub.com", isSubstack: false },
  { name: "Electric Literature", author: "Electric Literature", url: "https://electricliterature.com/feed/", site: "https://electricliterature.com", isSubstack: false },
  { name: "Longreads", author: "Longreads", url: "https://longreads.com/feed/", site: "https://longreads.com", isSubstack: false },
  { name: "3 Quarks Daily", author: "3 Quarks Daily", url: "https://3quarksdaily.com/feed", site: "https://3quarksdaily.com", isSubstack: false },
  { name: "The Markup", author: "The Markup", url: "https://themarkup.org/feeds/rss.xml", site: "https://themarkup.org", isSubstack: false },
  { name: "ProPublica", author: "ProPublica", url: "https://feeds.propublica.org/propublica/main", site: "https://www.propublica.org", isSubstack: false },
  { name: "404 Media", author: "404 Media", url: "https://www.404media.co/rss/", site: "https://www.404media.co", isSubstack: false },
  { name: "Pluralistic", author: "Cory Doctorow", url: "https://pluralistic.net/feed/", site: "https://pluralistic.net", isSubstack: false },
  { name: "Tedium", author: "Ernie Smith", url: "https://feed.tedium.co/", site: "https://tedium.co", isSubstack: false },
  { name: "Melting Asphalt", author: "Kevin Simler", url: "https://meltingasphalt.com/feed/", site: "https://meltingasphalt.com", isSubstack: false },
  { name: "LessWrong Curated", author: "LessWrong", url: "https://www.lesswrong.com/feed.xml?view=curated-rss", site: "https://www.lesswrong.com", isSubstack: false },

  // Independent Substack Essayists & Cultural Critics
  { name: "The Convivial Society", author: "L.M. Sacasas", url: "https://theconvivialsociety.substack.com/feed", site: "https://theconvivialsociety.substack.com", isSubstack: true },
  { name: "Numb at the Lodge", author: "Sam Kriss", url: "https://samkriss.substack.com/feed", site: "https://samkriss.substack.com", isSubstack: true },
  { name: "Blood in the Machine", author: "Brian Merchant", url: "https://www.bloodinthemachine.com/feed", site: "https://www.bloodinthemachine.com", isSubstack: true },
  { name: "The Honest Broker", author: "Ted Gioia", url: "https://www.honest-broker.com/feed", site: "https://www.honest-broker.com", isSubstack: true },
  { name: "Blackbird Spyplane", author: "Blackbird Spyplane", url: "https://www.blackbirdspyplane.com/feed", site: "https://www.blackbirdspyplane.com", isSubstack: true },
  { name: "Escaping Flatland", author: "Henrik Karlsson", url: "https://www.henrikkarlsson.xyz/feed", site: "https://www.henrikkarlsson.xyz", isSubstack: true },
  { name: "The Intrinsic Perspective", author: "Erik Hoel", url: "https://www.theintrinsicperspective.com/feed", site: "https://www.theintrinsicperspective.com", isSubstack: true },
  { name: "Read Max", author: "Max Read", url: "https://maxread.substack.com/feed", site: "https://maxread.substack.com", isSubstack: true },
  { name: "The Ruffian", author: "Ian Leslie", url: "https://www.ian-leslie.com/feed", site: "https://www.ian-leslie.com", isSubstack: true },
  { name: "Culture Study", author: "Anne Helen Petersen", url: "https://annehelen.substack.com/feed", site: "https://annehelen.substack.com", isSubstack: true },
  { name: "Experimental History", author: "Adam Mastroianni", url: "https://www.experimental-history.com/feed", site: "https://www.experimental-history.com", isSubstack: true },
  { name: "Scope of Work", author: "Scope of Work", url: "https://www.scopeofwork.net/feed", site: "https://www.scopeofwork.net", isSubstack: true },
  { name: "Construction Physics", author: "Brian Potter", url: "https://www.construction-physics.com/feed", site: "https://www.construction-physics.com", isSubstack: true },
  { name: "Strange Loop Canon", author: "Rohit Krishnan", url: "https://www.strangeloopcanon.com/feed", site: "https://www.strangeloopcanon.com", isSubstack: true },
  { name: "After Babel", author: "After Babel", url: "https://www.afterbabel.com/feed", site: "https://www.afterbabel.com", isSubstack: true },
  { name: "Margins", author: "Ranjan Roy & Can Duruk", url: "https://www.readmargins.com/feed", site: "https://www.readmargins.com", isSubstack: true },
  { name: "Astral Codex Ten", author: "Scott Alexander", url: "https://www.astralcodexten.com/feed", site: "https://www.astralcodexten.com", isSubstack: true },
  { name: "Freddie deBoer", author: "Freddie deBoer", url: "https://freddiedeboer.substack.com/feed", site: "https://freddiedeboer.substack.com", isSubstack: true },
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

const THEME_CONCEPTS = new Set([
  "aesthetic", "aesthetics", "agency", "alienation", "ambition", "anarchy", "anxiety", "architecture", "art",
  "artifice", "artists", "attention", "authority", "automation", "autonomy", "beauty", "belief", "books",
  "bureaucracy", "capital", "capitalism", "celebrity", "censorship", "children", "cinema", "cities", "citizen",
  "citizens", "city", "civilization", "class", "climate", "clothing", "commerce", "community", "competition",
  "consciousness", "consumption", "control", "corporations", "corruption", "craft", "creation", "creativity",
  "crisis", "criticism", "crowd", "crowds", "culture", "curiosity", "custom", "decay", "delusion", "democracy",
  "design", "desire", "dignity", "discipline", "discovery", "disinformation", "domestic", "drama", "dreams",
  "ecology", "economy", "education", "efficiency", "elites", "empire", "energy", "entertainment", "environment",
  "equality", "ethics", "evolution", "exhaustion", "exile", "experience", "extravagance", "factory", "faith",
  "fame", "family", "fashion", "fear", "fiction", "film", "finance", "folklore", "freedom", "friendship",
  "future", "gambling", "garments", "gender", "genius", "ghosts", "gossip", "governance", "greed", "grief",
  "growth", "habit", "habits", "handicraft", "happiness", "health", "heritage", "history", "honor", "housing",
  "humanity", "humor", "identity", "ideology", "illusion", "imagination", "imitation", "imperialism",
  "individualism", "industry", "inequality", "influence", "information", "innovation", "institutions",
  "intelligence", "intimacy", "invention", "journalism", "judgment", "justice", "knowledge", "labor", "language",
  "law", "leadership", "learning", "leisure", "liberty", "libraries", "literature", "loneliness", "love",
  "luxury", "machine", "machinery", "madness", "magic", "manufacture", "market", "markets", "marriage", "masses",
  "materialism", "materials", "meaning", "media", "medicine", "melancholy", "memory", "merit", "metropolis",
  "migration", "modernity", "money", "monopoly", "morality", "mortality", "motherhood", "movies", "music",
  "mystery", "myth", "mythology", "nation", "nature", "neighborhood", "networks", "newspapers", "noise",
  "nostalgia", "novels", "obedience", "obsession", "obsolescence", "oligarchy", "opinion", "optimism", "order",
  "originality", "ownership", "panic", "parenting", "passion", "patronage", "peace", "pedagogy", "perception",
  "performance", "philosophy", "photography", "play", "pleasure", "plutocracy", "poetry", "politics", "populism",
  "poverty", "power", "press", "prestige", "privacy", "privilege", "production", "profit", "progress",
  "propaganda", "property", "prosperity", "protest", "psychology", "public", "publishing", "purpose", "quality",
  "reading", "reality", "reason", "rebellion", "reform", "religion", "remembrance", "reputation", "resistance",
  "rest", "revolution", "rhetoric", "ritual", "romance", "rumor", "satire", "scarcity", "schools", "science",
  "screens", "sculpture", "secrecy", "security", "selfhood", "sensation", "sentiment", "service", "silence",
  "simplicity", "skepticism", "skill", "slavery", "sleep", "society", "solitude", "songs", "sovereignty",
  "spectacle", "speculation", "speed", "spirit", "status", "stories", "storytelling", "strategy", "streets",
  "strikes", "students", "study", "style", "suburbs", "success", "suffering", "superstition", "surveillance",
  "survival", "swarm", "symbolism", "taste", "technology", "telegraph", "television", "theatre", "theology",
  "time", "toil", "tools", "tradition", "tragedy", "transit", "translation", "travel", "trust", "truth",
  "tyranny", "uncertainty", "unions", "urbanism", "utopia", "utility", "value", "vanity", "violence", "virtue",
  "vision", "voice", "wages", "war", "waste", "wealth", "wisdom", "women", "wonder", "workers", "worship",
  "writing", "youth",
]);

const MODERN_TO_CONCEPT = {
  ai: "INTELLIGENCE",
  agent: "AUTONOMY",
  agents: "AUTONOMY",
  algorithm: "MECHANISM",
  algorithms: "MECHANISM",
  artificial: "ARTIFICE",
  automation: "AUTOMATION",
  app: "TOOLS",
  apps: "TOOLS",
  billionaire: "PLUTOCRACY",
  billionaires: "PLUTOCRACY",
  blog: "PUBLISHING",
  blogs: "PUBLISHING",
  brand: "PRESTIGE",
  brands: "PRESTIGE",
  bubble: "SPECULATION",
  bubbles: "SPECULATION",
  cash: "WEALTH",
  climate: "CLIMATE",
  code: "SYSTEMS",
  compute: "MACHINERY",
  creator: "PATRONAGE",
  creators: "PATRONAGE",
  crypto: "SPECULATION",
  digital: "MODERNITY",
  email: "CORRESPONDENCE",
  feed: "ATTENTION",
  feeds: "ATTENTION",
  film: "CINEMA",
  films: "CINEMA",
  game: "PLAY",
  games: "PLAY",
  gaming: "PLAY",
  inbox: "ATTENTION",
  inboxes: "ATTENTION",
  influencer: "CELEBRITY",
  influencers: "CELEBRITY",
  internet: "NETWORKS",
  layoff: "LABOR",
  layoffs: "LABOR",
  llm: "LANGUAGE",
  markdown: "WRITING",
  meme: "SATIRE",
  memes: "SATIRE",
  mom: "MOTHERHOOD",
  moms: "MOTHERHOOD",
  movie: "CINEMA",
  movies: "CINEMA",
  network: "NETWORKS",
  online: "PUBLIC",
  phone: "ATTENTION",
  phones: "ATTENTION",
  platform: "MONOPOLY",
  platforms: "MONOPOLY",
  robot: "AUTOMATA",
  robots: "AUTOMATA",
  school: "EDUCATION",
  schools: "EDUCATION",
  screen: "SCREENS",
  screens: "SCREENS",
  silicon: "INDUSTRY",
  smartphone: "ATTENTION",
  social: "SOCIETY",
  software: "MACHINERY",
  song: "MUSIC",
  songs: "MUSIC",
  startup: "ENTERPRISE",
  startups: "ENTERPRISE",
  streaming: "SPECTACLE",
  student: "EDUCATION",
  students: "EDUCATION",
  substack: "PUBLISHING",
  swarm: "SWARM",
  synthetic: "IMITATION",
  tech: "TECHNOLOGY",
  tiktok: "SPECTACLE",
  union: "LABOR",
  unions: "LABOR",
  video: "SPECTACLE",
  viral: "RUMOR",
  worker: "LABOR",
  workers: "LABOR",
};

const HISTORICAL_BRIDGES = {
  ai: "machinery intelligence",
  algorithm: "mechanism calculation",
  algorithms: "mechanism habit",
  artificial: "imitation artifice",
  automation: "machinery labor",
  app: "instrument",
  apps: "instruments",
  billionaire: "plutocracy wealth",
  billionaires: "plutocracy monopoly",
  climate: "nature atmosphere",
  code: "system",
  compute: "calculation machine",
  crypto: "speculation currency",
  cyber: "telegraph machine",
  data: "statistics",
  digital: "modernity mechanical",
  email: "letters correspondence",
  feed: "newspaper crowd",
  game: "play amusement",
  games: "play amusement",
  gaming: "amusement play",
  influencer: "celebrity fashion",
  internet: "telegraph press",
  layoff: "wages labor",
  layoffs: "unemployment labor",
  llm: "language machine",
  media: "press public",
  meme: "satire rumor",
  memes: "satire crowd",
  model: "system craft",
  models: "systems",
  network: "communication telegraph",
  online: "public press",
  phone: "telegraph",
  platform: "monopoly market",
  platforms: "monopoly",
  robot: "automaton",
  robots: "automata machinery",
  school: "education school",
  schools: "education schools",
  screen: "spectacle attention",
  screens: "spectacle",
  silicon: "industry invention",
  smartphone: "attention haste",
  social: "society crowd",
  software: "mechanism",
  startup: "enterprise speculation",
  streaming: "music theatre",
  surveillance: "espionage",
  synthetic: "imitation artifice",
  tech: "machinery invention",
  tiktok: "spectacle youth",
  union: "labor union",
  video: "photography spectacle",
  viral: "contagion rumor",
};

const PLATE_SUBJECTS = [
  "printing press engraving",
  "machinery engraving",
  "classical sculpture engraving",
  "city street engraving",
  "botanical woodcut",
  "astronomy engraving",
  "anatomy engraving wellcome",
  "architecture etching",
];

const ARCHIVE_FALLBACKS = [
  {
    title: "The Modern Public and Photography",
    publication: "Revue Française",
    year: 1859,
    excerpt: "If photography is allowed to supplement art in some of its functions, it will soon have supplanted or corrupted it altogether, thanks to the stupidity of the multitude which is its natural ally. It is time, then, for it to return to its true duty, which is to be the servant of the sciences and arts—but the very humble servant, like printing or shorthand, which have neither created nor supplemented literature.\n\nIndustry, by invading the territories of art, has become art’s most mortal enemy, and the confusion of their several functions prevents any of them from being properly fulfilled.",
    url: "https://en.wikisource.org/wiki/Author:Charles_Baudelaire",
  },
  {
    title: "Useful Work versus Useless Toil",
    publication: "Signs of Change",
    year: 1888,
    excerpt: "It is waste of life to compel millions of hands to spend their days manufacturing makeshift things made not to be used and loved, but merely to be sold and replaced. Worthy work carries with it the hope of pleasure in rest, the hope of pleasure in our using what it makes, and the hope of pleasure in our daily creative skill.\n\nAll other work but this is worthless; it is slaves’ work—mere toiling to live, that we may live to toil.",
    url: "https://en.wikisource.org/wiki/Signs_of_Change/Useful_Work_versus_Useless_Toil",
  },
  {
    title: "Propaganda",
    publication: "Horace Liveright",
    year: 1928,
    excerpt: "The conscious and intelligent manipulation of the organized habits and opinions of the masses is an important element in democratic society. Those who manipulate this unseen mechanism of society constitute an invisible government which is the true ruling power of our country.\n\nWe are governed, our minds are molded, our tastes formed, our ideas suggested, largely by men we have never heard of.",
    url: "https://en.wikisource.org/wiki/Propaganda_(Bernays)",
  },
  {
    title: "The Theory of the Leisure Class",
    publication: "Macmillan",
    year: 1899,
    excerpt: "In order to gain and to hold the esteem of men it is not sufficient merely to possess wealth or power. The wealth or power must be put in evidence, for esteem is awarded only on evidence.\n\nNo apparel can be considered elegant, or even decent, if it shows the effect of manual labor on the part of the wearer; hence fashion perpetually discards what is still sound simply to signal fresh expenditure.",
    url: "https://en.wikisource.org/wiki/The_Theory_of_the_Leisure_Class",
  },
  {
    title: "The Critic as Artist",
    publication: "Intentions",
    year: 1891,
    excerpt: "It is much more difficult to talk about a thing than to do it. In the sphere of actual life that is of course obvious; anybody can make history, only a great writer can write it.\n\nAction is always easy, and when presented to us in its most urgent form, which is that of blind necessity, it requires no thought at all. It is the critical spirit alone that invents fresh forms and keeps culture awake.",
    url: "https://en.wikisource.org/wiki/Intentions/The_Critic_as_Artist",
  },
  {
    title: "Life Without Principle",
    publication: "Atlantic Monthly",
    year: 1863,
    excerpt: "The ways by which you may get money almost without exception lead downward. To have done anything by which you earned money merely is to have been truly idle or worse.\n\nIf the laborer gets no more than the wages which his employer pays him, he is cheated, he cheats himself. Read not the Times; read the Eternities.",
    url: "https://en.wikisource.org/wiki/Life_Without_Principle",
  },
];

// Thesis & critical-argument markers that distinguish sharp cultural thoughts from filler narrative
const THESIS_MARKERS_RE = /\b(because|becomes|instead|rather than|not merely|less like|more like|paradox|illusion|mistake|crisis|truth|power|human|humanity|culture|cultural|history|historical|society|social|modern|modernity|future|century|generation|machine|machinery|art|beauty|taste|freedom|liberty|labor|work|wealth|capital|attention|desire|meaning|value|moral|ethics|democracy|public|empire|nature|imagination|reality|habit|spectacle|silence|solitude|craft|genius|mediocrity)\b/gi;

// Boilerplate / housekeeping / caption / meta-newsletter / book-blurb noise to reject
const BOILERPLATE_PARA_RE = /(\b(welcome to|newsletter|substack|brought to you by|sponsored by|subscribe|in this installment|happy (monday|tuesday|wednesday|thursday|friday|weekend)|reader meetup|rsvp|luma event|dm me|catch-up service|photographed by|photo by|courtesy of|image credit|read time:|listen to this|watch the video|click here|below the paywall|paid subscribers|free subscribers|in my inbox|taking a break|housekeeping|editor’s note|originally published|coauthored by|jama|preprint|table \d|fig\.?\s*\d|chapter [ivxlcdm\d]+|goes on to explore|in (his|her|their) (new )?book)\b|https?:\/\/)/i;

const WEAK_SENTENCE_START_RE = /^(hi |hello |hey |greetings|so,|anyway,|meanwhile,|ps:|p\.s\.|note:|update:|1\.|2\.|3\.|•|\*|-|\(|\[|fig\b|page\b|vol\b)/i;
const DIARY_CHATTER_RE = /\b(my wife|my husband|my kids|last tuesday|last wednesday|next week i|i’ll be in|i will be in|this morning i|in this post i|in today’s post|scroll down|let me know in the comments|thanks for reading)\b/i;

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

function normalizeConceptToken(w) {
  if (MODERN_TO_CONCEPT[w]) return MODERN_TO_CONCEPT[w];
  if (THEME_CONCEPTS.has(w)) return w.toUpperCase();
  if (w.endsWith("s") && THEME_CONCEPTS.has(w.slice(0, -1))) return w.toUpperCase();
  if (w.endsWith("ing") && THEME_CONCEPTS.has(w.slice(0, -3))) return w.slice(0, -3).toUpperCase();
  return null;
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
  // Split cleanly on sentence boundaries while keeping abbreviations intact
  const protectedText = text
    .replace(/\b(Mr|Mrs|Ms|Dr|Prof|St|vs|etc|e\.g|i\.e|Vol|No|Fig)\.\s+/gi, "$1\u0000 ");
  return protectedText
    .split(/(?<=[.!?…”"])\s+(?=[A-Z“"‘'])/)
    .map((s) => s.replace(/\u0000/g, ".").trim())
    .filter((s) => s.length >= 28);
}

/**
 * Selects a complete, substantial, fully-developed argument (460..900 chars for NOW, 420..820 chars for THEN)
 * built strictly from complete paragraphs / complete sentence sequences so a real thought is developed & finished
 * with zero mid-thought cropping and real standalone cognitive value.
 */
function selectMostCogentPassage(paragraphs, targetTerms = new Set(), { isHistorical = false } = {}) {
  const minLen = isHistorical ? 400 : 460;
  const maxLen = isHistorical ? 820 : 900;
  const idealMin = isHistorical ? 460 : 520;
  const idealMax = isHistorical ? 760 : 840;

  // Filter clean prose paragraphs first
  const cleanParas = [];
  paragraphs.slice(0, 34).forEach(({ text, isQuote }, pIdx) => {
    if (BOILERPLATE_PARA_RE.test(text)) return;
    if (!isHistorical && DIARY_CHATTER_RE.test(text)) return;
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

    // 1. Single full paragraph if it already develops a complete multi-sentence thought in range
    if (p1.text.length >= minLen && p1.text.length <= maxLen) {
      candidates.push({ text: p1.text, pIdx: p1.pIdx, isQuote: p1.isQuote, paraCount: 1 });
    }

    // 2. Two consecutive paragraphs joined cleanly as a 2-step argument (premise -> turn/conclusion)
    if (i + 1 < cleanParas.length && cleanParas[i + 1].pIdx === p1.pIdx + 1) {
      const joined = `${p1.text}\n\n${cleanParas[i + 1].text}`;
      if (joined.length >= minLen && joined.length <= maxLen) {
        candidates.push({ text: joined, pIdx: p1.pIdx, isQuote: p1.isQuote, paraCount: 2 });
      }
    }

    // 3. If a single paragraph is very long (> maxLen), build complete consecutive multi-sentence windows from it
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
    // Never start with a dangling pronoun/connector that depends on an unseen prior paragraph
    if (/^(And |But |Or |So |Yet |Still,|However,|Therefore,|Thus,|For example,|In addition,|Meanwhile,|That said,|As a result,|This is why |That’s why |These are |Those are |This scene |There’s so much in it|You might find that|Such is |Here again )/i.test(candidate)) {
      continue;
    }

    const words = candidate.toLowerCase().match(/[a-z]{4,}/g) || [];
    if (words.length < 55) continue;

    let score = 0;

    // 1. Argumentative progression (premise + turn/contrast + conclusion inside the passage!)
    const markerHits = candidate.match(THESIS_MARKERS_RE) || [];
    score += Math.min(24, markerHits.length * 2.6);

    const hasTurn = /\b(but|yet|however|instead|rather than|not because|not merely|on the other hand|in fact|actually|whereas|precisely because)\b/i.test(candidate);
    const hasSynthesis = /\b(becomes|means that|which is why|that is|in short|in other words|the result is|the problem is|the point is|what matters|consequence|ultimately|inevitably)\b/i.test(candidate);
    if (hasTurn) score += 8;
    if (hasSynthesis) score += 8;
    if (hasTurn && hasSynthesis) score += 5;

    // 2. Distinct philosophical/cultural concept richness
    const seenConcepts = new Set();
    for (const w of words) {
      const c = normalizeConceptToken(w);
      if (c) seenConcepts.add(c);
    }
    score += Math.min(22, seenConcepts.size * 3.2);

    // 3. Direct alignment with target terms (essay thesis on NOW; contemporary essay's core ideas on THEN)
    let targetHits = 0;
    for (const w of words) {
      if (targetTerms.has(w)) {
        targetHits++;
      } else {
        const stem = w.slice(0, Math.max(4, w.length - 2));
        for (const tw of targetTerms) {
          if (tw.startsWith(stem) || stem.startsWith(tw.slice(0, Math.max(4, tw.length - 2)))) {
            targetHits += 0.65;
            break;
          }
        }
      }
    }
    score += isHistorical ? Math.min(34, targetHits * 5.2) : Math.min(18, targetHits * 3.0);

    // 4. Ideal substantive reading length + cohesive paragraph bonus
    if (candidate.length >= idealMin && candidate.length <= idealMax) score += 7;
    if (paraCount === 2) score += 3;
    if (!isHistorical && pIdx >= 1 && pIdx <= 8) score += 2.5;
    if (isQuote && !isHistorical) score += 2;

    // 5. Penalize self-referential chatter ("I", "my") so we surface universal critical claims
    const firstPersonSingular = (candidate.match(/\b(i|me|my|mine|i’m|i’ve|i’d)\b/gi) || []).length;
    if (firstPersonSingular >= 3) score -= firstPersonSingular * 3;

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

  const SKIP_TITLE_RE = /(^(premium|podcast|big news|links|open thread|thread|notes|the watchlist)\s*:|\b(watchlist|open thread|weekly roundup|link roundup|friday links|sunday links|discussion thread|giveaway|podcast episode|housekeeping|announcement|job board|classifieds|fundraiser|subscription|subscribe|%\s*off|discount|black friday|cyber monday|end-of-year|year-end|membership drive|reader meetup|mailbag|still subscribed|gift guide|moving to patreon|large update|personal update|newsletter update|programming note|part \d{2,}|what i’m reading|things i read)\b|\+\s*[a-z0-9]+\s*\+)/i;

  for (const block of blocks.slice(0, 7)) {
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
      (title.toLowerCase().match(/[a-z]{4,}/g) || []).filter((w) => !STOPWORDS.has(w))
    );

    const paragraphs = extractParagraphsFromHtml(fullHtml);
    const { text: cogentExcerpt, score: cogencyScore } = selectMostCogentPassage(paragraphs, titleTerms, { isHistorical: false });

    if (!cogentExcerpt || cogencyScore < 10) continue;

    const dateLabel = parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }).toUpperCase()
      : "RECENT";

    const rawAuthor = extractTag(block, "dc:creator") || extractTag(block, "author") || feedMeta.author;
    const author = stripHtml(rawAuthor).replace(/\s*\([^)]*@[^)]*\)/g, "").trim() || feedMeta.author;

    items.push({
      title,
      author: author.slice(0, 48),
      publication: feedMeta.name,
      isSubstack: feedMeta.isSubstack,
      url: link,
      excerpt: cogentExcerpt,
      cogencyScore,
      year,
      dateLabel,
    });
  }

  return items.sort((a, b) => b.cogencyScore - a.cogencyScore);
}

function buildTargetAndSearchTerms(article) {
  const combined = `${article.title} ${article.title} ${article.excerpt}`.toLowerCase();
  const rawWords = combined.match(/[a-z]{4,}/g) || [];

  const counts = new Map();
  for (const w of rawWords) {
    if (STOPWORDS.has(w)) continue;
    // Boost words that map to true philosophical/cultural concepts
    const weight = normalizeConceptToken(w) ? 2.5 : 1;
    counts.set(w, (counts.get(w) || 0) + weight);
  }

  const ranked = [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w);

  const searchTerms = [];
  const targetSet = new Set();

  for (const w of ranked.slice(0, 8)) {
    targetSet.add(w);
    if (HISTORICAL_BRIDGES[w]) {
      for (const bw of HISTORICAL_BRIDGES[w].split(" ")) {
        targetSet.add(bw);
        if (!searchTerms.includes(bw)) searchTerms.push(bw);
      }
    } else if (THEME_CONCEPTS.has(w) || THEME_CONCEPTS.has(w.replace(/s$/, ""))) {
      if (!searchTerms.includes(w)) searchTerms.push(w);
    }
  }

  if (searchTerms.length < 2) {
    for (const w of ranked) {
      if (!searchTerms.includes(w)) searchTerms.push(w);
      if (searchTerms.length >= 3) break;
    }
  }

  // Prefer non-fiction essays, criticism, philosophy, and periodicals on Wikisource
  const q1 = `${searchTerms.slice(0, 3).join(" ")}`;
  const q2 = `${searchTerms.slice(0, 2).join(" ")} society`;
  return {
    queries: [...new Set([q1, q2].filter(Boolean))],
    targetSet,
  };
}

function extractConnectingThemes(nowItem, thenItem) {
  const nowWords = (`${nowItem.title} ${nowItem.excerpt}`.toLowerCase().match(/[a-z]{4,}/g) || []);
  const thenWords = new Set((`${thenItem.title} ${thenItem.excerpt}`.toLowerCase().match(/[a-z]{4,}/g) || []));

  const thenConcepts = new Set();
  for (const tw of thenWords) {
    const c = normalizeConceptToken(tw);
    if (c) thenConcepts.add(c);
  }

  const shared = [];
  const primary = [];

  for (const nw of nowWords) {
    if (STOPWORDS.has(nw)) continue;
    const c = normalizeConceptToken(nw);
    if (!c) continue;
    if (thenConcepts.has(c)) {
      if (!shared.includes(c)) shared.push(c);
    } else if (!primary.includes(c)) {
      primary.push(c);
    }
  }

  const merged = [...new Set([...shared, ...primary, ...thenConcepts])];
  if (merged.length >= 2) return merged.slice(0, 2);
  if (merged.length === 1) return [merged[0], "HISTORY"];
  return ["CULTURE", "SOCIETY"];
}

function extractYearFromText(text) {
  const matches = String(text || "").match(/\b(17\d{2}|18\d{2}|19[0-5]\d)\b/g);
  if (!matches) return null;
  for (const m of matches) {
    const y = Number(m);
    if (y >= 1760 && y <= 1959) return y;
  }
  return null;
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

async function fetchCogentArchivalEcho(nowItem, usedArchiveTitles) {
  const { queries, targetSet } = buildTargetAndSearchTerms(nowItem);
  const SKIP_ARCHIVE_RE = /(^(index:|author:|portal:|category:|nasa|advanced automation|the facts and china)|\bfree (our )?culture\b|\bexecutive orders\b|\bproclamations\b|\bhouse report\b|\bsen\.?\s*rep|\btreaty\b|\bstatute\b|\bv\.\s+[a-z]|\baerospace safety\b|\bdictionary\b|encyclop[aæ]dia|cia world factbook|united states code|public law \d|supreme court|biographical|genealog|popular science monthly\/volume \d+\/[a-z]+ \d{4}\/(notes|literary notices|books received|index))/i;
  const MODERN_RE = /\b(197\d|198\d|199\d|200\d|201\d|202\d|internet|wikipedia|nasa|apollo|space missions|software|website|online|digital|podcast|whose knowledge|hi-?\s*tech|trade friction|white paper|george w\.?\s*bush|clinton|obama|reagan|ahmadinejad|terrorist|isis|chapter \d+\.\d+)\b/i;

  for (const query of queries) {
    try {
      const wsUrl = `https://en.wikisource.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=0&srlimit=10&srprop=snippet|wordcount&format=json`;
      const res = await fetch(wsUrl, {
        headers: { "User-Agent": "CIRKULAR-WIRE/1.0 (https://cirkular.site)" },
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) continue;
      const data = await res.json();
      const candidates = (data?.query?.search || []).filter((hit) => {
        if (!hit?.title || SKIP_ARCHIVE_RE.test(hit.title)) return false;
        if (usedArchiveTitles.has(hit.title)) return false;
        if ((hit.wordcount || 0) < 400 || (hit.wordcount || 0) > 28000) return false;
        const raw = `${hit.title} ${stripHtml(hit.snippet)}`;
        return !MODERN_RE.test(raw);
      });

      // Fetch full proofread text of top 2 candidates in parallel and pick the highest-scoring cogent passage!
      const topCandidates = shuffle(candidates.slice(0, 5)).slice(0, 2);
      const parsedCandidates = await Promise.all(
        topCandidates.map(async (hit) => {
          try {
            const pUrl = `https://en.wikisource.org/w/api.php?action=parse&pageid=${hit.pageid}&prop=text&format=json`;
            const pRes = await fetch(pUrl, {
              headers: { "User-Agent": "CIRKULAR-WIRE/1.0 (https://cirkular.site)" },
              signal: AbortSignal.timeout(3000),
            });
            if (!pRes.ok) return null;
            const pJson = await pRes.json();
            const html = pJson?.parse?.text?.["*"] || "";
            if (!html || MODERN_RE.test(html.slice(0, 1500))) return null;

            const paras = extractParagraphsFromHtml(html);
            const { text: bestQuote, score } = selectMostCogentPassage(paras, targetSet, { isHistorical: true });
            if (!bestQuote || score < 14) return null;

            const { title, publication } = cleanWikisourceTitle(hit.title);
            const year =
              extractYearFromText(hit.title) ||
              extractYearFromText(html.slice(0, 1800)) ||
              (1880 + (hit.pageid % 45));

            return {
              rawTitle: hit.title,
              title,
              publication,
              year,
              excerpt: bestQuote,
              score,
              url: `https://en.wikisource.org/wiki/${encodeURIComponent(hit.title.replace(/ /g, "_"))}`,
            };
          } catch {
            return null;
          }
        })
      );

      const valid = parsedCandidates.filter(Boolean).sort((a, b) => b.score - a.score);
      if (valid.length > 0) {
        const winner = valid[0];
        usedArchiveTitles.add(winner.rawTitle);
        return winner;
      }
    } catch {
      // Try next query
    }
  }

  // Score curated public-domain classics by concept overlap if live Wikisource parse didn't clear the cogency bar
  const availableFallbacks = ARCHIVE_FALLBACKS.filter((f) => !usedArchiveTitles.has(f.title));
  const pool = availableFallbacks.length ? availableFallbacks : ARCHIVE_FALLBACKS;
  let bestFb = pool[0];
  let bestFbScore = -1;
  for (const fb of pool) {
    const words = fb.excerpt.toLowerCase().match(/[a-z]{4,}/g) || [];
    let hits = 0;
    for (const w of words) if (targetSet.has(w)) hits++;
    if (hits > bestFbScore) {
      bestFbScore = hits;
      bestFb = fb;
    }
  }
  usedArchiveTitles.add(bestFb.title);
  return bestFb;
}

async function fetchArchivalPlatesPool() {
  const picks = shuffle(PLATE_SUBJECTS).slice(0, 2);
  const lists = await Promise.all(
    picks.map(async (q) => {
      try {
        const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q + " filetype:bitmap")}&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url&iiurlwidth=480&format=json`;
        const res = await fetch(url, {
          headers: { "User-Agent": "CIRKULAR-WIRE/1.0 (https://cirkular.site)" },
          signal: AbortSignal.timeout(3500),
        });
        if (!res.ok) return [];
        const data = await res.json();
        return Object.values(data?.query?.pages || {})
          .map((p) => p?.imageinfo?.[0]?.thumburl || p?.imageinfo?.[0]?.url)
          .filter((u) => u && /^https:\/\/(upload|thumb)\.wikimedia\.org\//i.test(u) && /\.(jpe?g|png|webp)(\?|$)/i.test(u));
      } catch {
        return [];
      }
    })
  );
  return shuffle(lists.flat());
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);

  // Same-origin image proxy for Wikimedia Commons archival engravings
  const imgUrl = url.searchParams.get("img");
  if (imgUrl) {
    if (!/^https:\/\/(upload|thumb)\.wikimedia\.org\//i.test(imgUrl)) {
      return new Response("Invalid image URL", { status: 400, headers: CORS_HEADERS });
    }
    try {
      const upstream = await fetch(imgUrl, {
        headers: { "User-Agent": "CIRKULAR-WIRE/1.0 (https://cirkular.site)" },
        signal: AbortSignal.timeout(6000),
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

  // Stratified sample on every load: 5 open-web cultural/literary/ideas journals + 5 Substack essayists
  const openWebFeeds = shuffle(NOW_FEEDS.filter((f) => !f.isSubstack)).slice(0, 5);
  const substackFeeds = shuffle(NOW_FEEDS.filter((f) => f.isSubstack)).slice(0, 5);
  const sampledFeeds = shuffle([...openWebFeeds, ...substackFeeds]);

  const [feedResults, platesPool] = await Promise.all([
    Promise.allSettled(
      sampledFeeds.map(async (feed) => {
        const res = await fetch(feed.url, {
          headers: {
            "User-Agent": "CIRKULAR-WIRE/1.0 (+https://cirkular.site)",
            Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
          },
          signal: AbortSignal.timeout(4200),
        });
        if (!res.ok) return [];
        const xml = await res.text();
        return parseFeedXml(xml, feed);
      })
    ),
    fetchArchivalPlatesPool(),
  ]);

  // Take the highest-cogency essay from each responding Substack, then rank by critical cogency
  const topPerFeed = [];
  for (const r of feedResults) {
    if (r.status === "fulfilled" && Array.isArray(r.value) && r.value.length > 0) {
      // Pick randomly among the top 2 highest-cogency essays in that feed so reloads stay fresh AND sharp
      const pool = r.value.slice(0, 2);
      topPerFeed.push(pool[Math.floor(Math.random() * pool.length)]);
    }
  }

  const chosenNow = topPerFeed
    .sort((a, b) => b.cogencyScore - a.cogencyScore)
    .slice(0, 5);

  const usedArchiveTitles = new Set();

  const pairs = await Promise.all(
    chosenNow.map(async (nowItem, idx) => {
      const thenItem = await fetchCogentArchivalEcho(nowItem, usedArchiveTitles);
      const rawPlate = platesPool.length ? platesPool[idx % platesPool.length] : "";
      const deltaYears = Math.max(10, (nowItem.year || 2026) - (thenItem.year || 1900));
      const themes = extractConnectingThemes(nowItem, thenItem);

      return {
        index: String(idx + 1).padStart(2, "0"),
        deltaYears,
        themes,
        plate: rawPlate ? `/api/wire?img=${encodeURIComponent(rawPlate)}` : "",
        now: {
          title: nowItem.title,
          author: nowItem.author,
          publication: nowItem.publication,
          isSubstack: Boolean(nowItem.isSubstack),
          dateLabel: nowItem.dateLabel,
          year: nowItem.year,
          excerpt: nowItem.excerpt,
          url: nowItem.url,
        },
        then: {
          title: thenItem.title,
          publication: thenItem.publication,
          year: thenItem.year,
          excerpt: thenItem.excerpt,
          url: thenItem.url,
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
