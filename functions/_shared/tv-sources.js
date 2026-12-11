const publicDomain = "https://creativecommons.org/licenses/publicdomain/";
const cc0 = "https://creativecommons.org/publicdomain/zero/1.0/";
const commons = "https://commons.wikimedia.org/wiki/File:";
const commonsMedia = "https://upload.wikimedia.org/wikipedia/commons/";

export const SOURCE_NAMES = {
  prelinger: "Prelinger Archives",
  "open-film-trust": "Open Film Trust",
  commons: "Wikimedia Commons",
  eye: "Eye Filmmuseum",
  "media-art-institute": "Netherlands Media Art Institute",
  "sound-and-vision": "Netherlands Institute for Sound and Vision",
  "celluloid-remix": "Celluloid Remix",
  blender: "Blender Studio",
  "internet-archive": "Internet Archive",
};

const OPEN_IMAGES_SOURCES = new Set(["eye", "media-art-institute", "sound-and-vision", "celluloid-remix"]);
const MARK = "https://creativecommons.org/publicdomain/mark/1.0/";

export function collectionVideo(film) {
  if (!film?.media || !film.sourceUrl || !/^[a-z][a-z0-9-]{2,100}$/.test(film.id)) return null;
  let media, source;
  try {
    media = new URL(film.media);
    source = new URL(film.sourceUrl);
  } catch {
    return null;
  }
  if ([media, source].some(url => url.protocol !== "https:" || url.username || url.password || url.port || url.search || url.hash)) return null;
  if (OPEN_IMAGES_SOURCES.has(film.sourceKind)) {
    const license = film.license === MARK && ["eye", "sound-and-vision"].includes(film.sourceKind) ? MARK : openLicense(film.license, film.sourceKind);
    if (!license || !film.id.startsWith("oi-") || source.hostname !== "www.openbeelden.nl" || source.pathname !== "/media/" + film.id.slice(3)) return null;
    if (media.hostname !== source.hostname || !/^\/files\/(?:[A-Za-z0-9%._-]+\/)*[A-Za-z0-9%._-]+\.mp4$/i.test(media.pathname)) return null;
    return { ...film, license };
  }
  if (film.sourceKind === "blender") {
    const license = openLicense(film.license, film.sourceKind);
    if (!license || !/^wm-\d+$/.test(film.id) || source.hostname !== "commons.wikimedia.org" || !source.pathname.startsWith("/wiki/File:")) return null;
    if (media.hostname !== "upload.wikimedia.org" || !/^\/wikipedia\/commons\/(?:transcoded\/)?[a-f0-9]\/[a-f0-9]{2}\/(?:[^/]+\.webm\/)?[^/]+\.webm$/i.test(media.pathname)) return null;
    return { ...film, license };
  }
  return null;
}

export const PRELINGER_PROGRAMS = [
  ["DESIGN", 'subject:(design OR architecture OR "city planning" OR "industrial design")'],
  ["ANIMATION", 'subject:(animation OR cartoons)'],
  ["CONSUMPTION", 'subject:(advertising OR consumerism OR "Consumer culture" OR "world\'s fairs")'],
  ["PROPAGANDA", 'subject:(propaganda OR "Cold War" OR "Atomic-nuclear" OR "civil defense")'],
  ["LABOR", 'subject:(labor OR unions OR workers OR "Labor relations" OR automation)'],
  ["IDENTITY", 'subject:(women OR "gender roles" OR "race relations" OR "civil rights" OR immigration)'],
  ["PERFORMANCE", 'subject:(dance OR choreography OR jazz OR performance OR fashion)'],
  ["BELONGING", 'subject:("urban planning" OR housing OR neighborhood OR community)'],
  ["ECOLOGY", 'subject:(conservation OR pollution OR environment OR ecology OR "natural resources")'],
  ["FUTURISM", 'subject:(futurism OR "space exploration" OR electronics OR computers OR television)'],
  ["TRANSIT", 'subject:(railroads OR aviation OR highways OR subways OR "public transit")'],
  ["EXPERIMENTAL", 'subject:("avant-garde" OR experimental OR documentary OR "short films")'],
];

export const PRELINGER_RIGHTS_QUERY = '(licenseurl:"http://creativecommons.org/licenses/publicdomain/" OR licenseurl:"https://creativecommons.org/licenses/publicdomain/" OR licenseurl:"https://creativecommons.org/publicdomain/zero/1.0/" OR licenseurl:"http://creativecommons.org/publicdomain/zero/1.0/")';

export function openLicense(value, collection) {
  for (const label of Array.isArray(value) ? value : [value]) {
    if (typeof label !== "string") continue;
    const match = /^https?:\/\/(?:www\.)?creativecommons\.org(\/(?:licenses\/publicdomain|publicdomain\/zero\/1\.0|licenses\/(?:by|by-sa)\/(?:1\.0|2\.0|2\.5|3\.0|4\.0)))\/?$/i.exec(label.trim());
    const ported = OPEN_IMAGES_SOURCES.has(collection) && /^https:\/\/creativecommons\.org(\/licenses\/(?:by|by-sa)\/3\.0\/nl)\/?$/i.exec(label.trim());
    if (ported) return "https://creativecommons.org" + ported[1].toLowerCase() + "/";
    if (!match) continue;
    const license = "https://creativecommons.org" + match[1].toLowerCase() + "/";
    if (collection !== "prelinger" || license === publicDomain || license === cc0) return license;
  }
  return "";
}

export const REVIEWED_FILMS = [
  { id: "Designfo1956", title: "Design for Dreaming", creator: "Victor D. Solow", theme: "CONSUMPTION", sourceKind: "prelinger", license: publicDomain, file: "Designfo1956.mp4" },
  { id: "isforAto1953", title: "A Is for Atom", creator: "John Sutherland Productions", theme: "PROPAGANDA", sourceKind: "prelinger", license: publicDomain, file: "isforAto1953.mp4" },
  { id: "Sita_Sings_the_Blues", title: "Sita Sings the Blues", creator: "Nina Paley", theme: "RITUAL", sourceKind: "open-film-trust", license: cc0, file: "Sita_Sings_the_Blues_small.mp4" },
  { id: "Tears-of-Steel", title: "Tears of Steel", creator: "Ian Hubert", theme: "RECONCILIATION", sourceKind: "open-film-trust", license: "https://creativecommons.org/licenses/by/3.0/" },
  { id: "Sintel", title: "Sintel", creator: "Colin Levy", theme: "GRIEF", sourceKind: "open-film-trust", license: "https://creativecommons.org/licenses/by/3.0/" },
  {
    id: "open-cosmos-laundromat", title: "Cosmos Laundromat: First Cycle", creator: "Mathieu Auvray / Blender Foundation", theme: "METAMORPHOSIS",
    sourceKind: "commons", sourceUrl: commons + "Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm",
    license: "https://creativecommons.org/licenses/by-sa/3.0/",
    media: commonsMedia + "3/36/Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm",
  },
  {
    id: "open-sprite-fright", title: "Sprite Fright", creator: "Matthew Luhn and Hjalti Hjalmarsson / Blender Foundation", theme: "SURVIVAL",
    sourceKind: "commons", sourceUrl: commons + "Sprite_Fright_-_Blender_Open_Movie-full_movie.webm",
    license: "https://creativecommons.org/licenses/by/4.0/",
    media: commonsMedia + "7/76/Sprite_Fright_-_Blender_Open_Movie-full_movie.webm",
  },
  {
    id: "open-the-march-1964", title: "The March", creator: "James Blue / U.S. National Archives", theme: "SOLIDARITY",
    sourceKind: "commons", sourceUrl: commons + "The_March_(1964_film).webm",
    license: "https://creativecommons.org/publicdomain/mark/1.0/",
    media: commonsMedia + "f/f6/The_March_%281964_film%29.webm",
  },
];
