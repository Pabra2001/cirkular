const commons = name => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(name.replaceAll(" ", "_"))}`;
const loc = id => `https://www.loc.gov/item/${id}/`;
const archive = id => `https://archive.org/details/${id}`;

const by4 = ["CC BY 4.0", "https://creativecommons.org/licenses/by/4.0/"];
const by3 = ["CC BY 3.0", "https://creativecommons.org/licenses/by/3.0/"];
const sa3 = ["CC BY-SA 3.0", "https://creativecommons.org/licenses/by-sa/3.0/"];
const cc0 = ["CC0 1.0", "https://creativecommons.org/publicdomain/zero/1.0/"];
const publicDomain = ["Public domain in the US", "https://creativecommons.org/publicdomain/mark/1.0/"];
const libraryCredit = "Library of Congress, Motion Picture, Broadcasting, and Recorded Sound Division";

const collections = {
  "Blender Studio": [
    ["spring", "Spring", "Andy Goralczyk · © Blender Foundation", commons("Spring - Blender Open Movie.webm"), by4],
    ["coffee-run", "Coffee Run", "© Blender Foundation", commons("Coffee Run - Blender Open Movie-full movie.webm"), by4],
    ["glass-half", "Glass Half", "Beorn Leonard · © Blender Foundation", commons("Glass Half - Blender Open Movie-full movie.webm"), by4],
    ["charge", "Charge", "© Blender Foundation", commons("Charge - Blender Open Movie-full movie.webm"), by4],
  ],
  "Wikimedia Commons": [
    ["mannequin", "Mannequin Doll Quake", "Pittigrilli", commons('Experimental short movie "Mannequin Doll Quake" (also "Mannequin Doll Horror").webm'), cc0],
    ["mycelium", "Mycelium Development", "Hadas Bachar (הדס בכר)", commons("התפתחותפטיר - הדס בכר - MYCELIUM DEVELOPMENT - Hadas Bachar.webm"), by3],
    ["unified-field", "Unified Field", "Peter Bogers · Netherlands Media Art Institute", commons("Peter Bogers Unified Field.ogv"), sa3],
    ["opus-iii", "Lichtspiel Opus III", "Walter Ruttmann", commons("Lichtspiel opus III (1924).webm"), publicDomain, true],
    ["opus-iv", "Lichtspiel Opus IV", "Walter Ruttmann", commons("Lichsspiel opus IV (1925).webm"), publicDomain, true],
    ["fox-tale", "Fox Tale", "Doosun Shin", commons("Fox Tale - Official (2015).webm"), by3],
  ],
  "Library of Congress": [
    ["crissie", "Crissie Sheridan", `William Heise · ${libraryCredit}`, loc("96514903"), publicDomain, true],
    ["funny-faces", "Humorous Phases of Funny Faces", `J. Stuart Blackton · ${libraryCredit}`, loc("00694006"), publicDomain, true],
    ["carmencita", "Carmencita", `William K. L. Dickson and William Heise · ${libraryCredit}`, loc("00694116"), publicDomain, true],
    ["enchanted", "The Enchanted Drawing", `J. Stuart Blackton and Albert E. Smith · ${libraryCredit}`, loc("2024600560"), publicDomain, true],
  ],
  "Internet Archive": [
    ["wunder", "Das Wunder", "Walter Ruttmann", archive("1922DASWUNDERWALTHERRUTTMANN_201806"), publicDomain, true],
    ["rarebit", "Dream of a Rarebit Fiend", "Edwin S. Porter and Wallace McCutcheon", archive("DreamOfARarebitFiend1906"), publicDomain, true],
    ["gertie", "Gertie the Dinosaur", "Winsor McCay", archive("DinozaurGertie1914Rez.WinsorMcCay"), publicDomain, true],
    ["cameraman", "The Cameraman’s Revenge", "Władysław Starewicz", archive("TheCameramansRevenge"), publicDomain, true],
  ],
};

export const filmCatalog = Object.entries(collections).flatMap(([collection, films]) =>
  films.map(([identifier, title, credit, sourceUrl, [license, licenseUrl], silent = false]) => ({
    identifier,
    title,
    credit,
    collection,
    sourceUrl,
    license,
    licenseUrl,
    silent,
    src: `/tv/films/${identifier}.mp4`,
    captioned: false,
    creditsUrl: `/tv/credits.html#${identifier}`,
  }))
);

export function programLineup(catalog, recentlyPlayed = []) {
  const recency = new Map(recentlyPlayed.map((identifier, index) => [identifier, recentlyPlayed.length - index]));
  const titleKey = film => film.title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\p{L}]/gu, "");
  const ranked = catalog.map(film => ({
    film,
    rank: (recency.get(film.identifier) || 0) + (film.reserve ? 0.5 : 0) + Math.random() / 2,
  })).sort((a, b) => a.rank - b.rank);
  const lineup = [];
  const ids = new Set();
  const titles = new Set();
  function add(film) {
    const title = titleKey(film);
    if (lineup.length >= 12 || ids.has(film.identifier) || titles.has(title)) return;
    ids.add(film.identifier);
    titles.add(title);
    lineup.push(film);
  }
  const liveGroups = new Map();
  for (const {film, rank} of ranked) {
    if (film.reserve || rank >= 1) continue;
    if (!liveGroups.has(film.collection)) liveGroups.set(film.collection, []);
    liveGroups.get(film.collection).push(film);
  }
  for (let index = 0; index < 4; index++) {
    for (const group of liveGroups.values()) if (group[index]) add(group[index]);
  }
  for (const {film} of ranked) add(film);
  return lineup.map((film, index) => {
    const id = String(index + 1).padStart(2, "0");
    return {...film, id, label: `CH.${id} / ${film.title}`};
  });
}
