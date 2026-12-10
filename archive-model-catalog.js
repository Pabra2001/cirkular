export const ARCHIVE_MODEL_LIMIT = 5;

const root = '/assets/archive-models';

function model({ id, title, artist, discipline, source, url, yaw, textured }) {
  const base = `${root}/${id}`;
  return {
    id: `model:${id}`, title, artist, discipline, source, url,
    license: 'CC0-1.0',
    poster: `${base}/preview.webp`,
    greenPoster: `${base}/preview-green.webp`,
    mesh: `${base}/mesh.bin.gz`,
    download: `${base}/source.glb`,
    textures: textured ? [`${base}/texture-0.jpg`, `${base}/texture-1.jpg`] : [],
    yaw,
  };
}

export const archiveModels = [
  model({
    id: 'cosmic-buddha',
    title: 'Cosmic Buddha',
    artist: 'Smithsonian National Museum of Asian Art',
    source: 'Smithsonian 3D',
    discipline: 'Sculpture',
    url: 'https://sketchfab.com/3d-models/cosmic-buddha-996c807752934d2f8bca67be04f1e9c9',
    yaw: Math.PI + .14,
    textured: true,
  }),
  model({
    id: 'wiz-platform-boot',
    title: 'Platform boot from The Wiz',
    artist: 'Geoffrey Holder',
    source: 'Smithsonian National Museum of African American History and Culture',
    discipline: 'Costume design',
    url: 'https://sketchfab.com/3d-models/costume-boots-for-the-wizard-in-the-wiz-de9c0bfff6aa40ab9a7b7af588852ec0',
    yaw: -.55,
    textured: true,
  }),
  model({
    id: 'radio',
    title: 'Radio',
    artist: 'Quaternius',
    source: 'Poly Pizza',
    discipline: 'Digital design',
    url: 'https://poly.pizza/m/TPqvwkyWdV',
    yaw: .38,
    textured: false,
  }),
];
