// These GLBs were matched against The Met's public collection records and
// VNTANA's public attachment endpoint. Only verified CC0 records belong here.
const host = 'https://api.vntana.com/assets/products';

function scan({ objectId, title, artist, discipline, image, product, blob, yaw = .15, pitch, roll, metalnessCap, surfaceGamma }) {
  const url = `https://www.metmuseum.org/art/collection/search/${objectId}`;
  return {
    id: `met3d:${objectId}`,
    title,
    artist: `${artist} · The Met`,
    source: 'The Metropolitan Museum of Art',
    url,
    discipline,
    license: 'CC0-1.0',
    poster: `https://images.metmuseum.org/CRDImages/${image}`,
    gltf: `${host}/${product}/organizations/The-Metropolitan-Museum-of-Art/clients/masters/${blob}.glb?download=true`,
    resources: {},
    download: url,
    draco: true,
    yaw, pitch, roll, metalnessCap, surfaceGamma,
  };
}

const scans = [
  scan({
    objectId: 485529,
    title: 'Development of a Bottle in Space',
    artist: 'Umberto Boccioni',
    discipline: 'Modern sculpture',
    image: 'ma/web-large/DT6410.jpg',
    product: 'dd117fba-ff0f-4a9e-811a-ffc835991af7',
    blob: '78399e06-df0e-4663-b9d0-f2e4b97ff9fd',
    metalnessCap: .42,
    surfaceGamma: .78,
  }),
  scan({
    objectId: 503523,
    title: 'Guqin',
    artist: 'Prince Lu',
    discipline: 'Instrument design',
    image: 'mi/web-large/DP302703.jpg',
    product: '02deff60-7573-4196-a18b-310da88138f0',
    blob: '0cc51274-02ce-4717-ab1e-443fcf1b0544',
    pitch: .75,
    roll: -.27,
    surfaceGamma: .73,
  }),
];

export function selectMetModel(excluded, now = Date.now()) {
  return scans.find(scan => !excluded.has(scan.id)) ||
    scans[Math.floor(now / 86_400_000) % scans.length];
}
