const api = 'https://api.polyhaven.com';
const headers = { 'User-Agent': 'Cirkular-Archive/1.0 (https://cirkular.pages.dev)' };
const downloadHost = /^https:\/\/dl\.polyhaven\.org\/file\/ph-assets\/Models\//;
const thumbnailHost = /^https:\/\/cdn\.polyhaven\.com\/asset_img\//;
const maxBytes = 3_500_000;
const disciplines = [
  ['electronics', 'Technology'],
  ['furniture', 'Product design'],
  ['instrument', 'Instruments'],
  ['sports', 'Sport'],
  ['toy', 'Play and games'],
];
const dayMs = 86_400_000;
let catalog;
let expires = 0;
let refresh;
const contemporary = ['bronze_ray_statue', 'bronze_whale_statue', 'bronze_shark_statue'];

async function json(path, fetcher) {
  const response = await fetcher(api + path, {
    headers, signal: AbortSignal.timeout(2200), cf: { cacheEverything: true, cacheTtl: 3600 },
  });
  if (!response.ok) throw new Error('Poly Haven unavailable');
  return response.json();
}

function eligible(model, category) {
  return model.type === 2 && (model.categories?.includes(category) || model.tags?.includes(category)) &&
    !model.categories?.includes('rigged') && thumbnailHost.test(model.thumbnail_url) && model.name;
}

function manifest(id, model, discipline, files) {
  const payload = files.gltf?.['1k']?.gltf;
  if (!payload || !downloadHost.test(payload.url)) return null;
  const resources = Object.entries(payload.include || {});
  const safe = path => /^(textures\/)?[\w.-]+\.(jpg|png|webp|bin)$/i.test(path);
  if (!resources.length || resources.some(([name, file]) =>
    !safe(name) || !downloadHost.test(file.url) || !Number.isFinite(file.size)
  )) return null;
  const size = (payload.size || 0) + resources.reduce((sum, [, file]) => sum + file.size, 0);
  if (size > maxBytes) return null;
  return {
    id: `polyhaven:${id}`,
    title: model.name,
    artist: ['Poly Haven', ...Object.keys(model.authors || {})].join(' · '),
    source: 'Poly Haven',
    url: `https://polyhaven.com/a/${id}`,
    discipline,
    license: 'CC0-1.0',
    poster: model.thumbnail_url,
    gltf: payload.url,
    resources: Object.fromEntries(resources.map(([name, file]) => [name, file.url])),
    download: `https://polyhaven.com/a/${id}`,
    yaw: .15,
  };
}

async function getCatalog(fetcher, now) {
  if (catalog && now < expires) return catalog;
  refresh ??= json('/assets?t=models', fetcher).then(data => {
    catalog = data;
    expires = now + 3_600_000;
    return catalog;
  }).finally(() => { refresh = undefined; });
  return refresh;
}

async function firstAvailable(candidates, fetcher) {
  const ready = await Promise.allSettled(candidates.map(async ([[id, model], discipline]) =>
    manifest(id, model, discipline, await json(`/files/${id}`, fetcher))));
  return ready.find(result => result.status === 'fulfilled' && result.value)?.value || null;
}

export async function curatedLibraryArt(excluded, fetcher = fetch, now = Date.now()) {
  try {
    const models = await getCatalog(fetcher, now);
    const available = contemporary.filter(id => models[id] && !excluded.has('polyhaven:' + id));
    const rotation = available.length ? available : contemporary.filter(id => models[id]);
    const work = await firstAvailable(rotation.slice(0, 2).map(id => [[id, models[id]], 'Contemporary sculpture']), fetcher);
    return work && { ...work, metalnessCap: .42, surfaceGamma: .72 };
  } catch {
    return null;
  }
}

export async function curatedLibraryModel(excluded, fetcher = fetch, now = Date.now()) {
  try {
    const models = await getCatalog(fetcher, now);
    const day = Math.floor(now / dayMs);
    const priority = disciplines.map((_, i) => disciplines[(day + i) % disciplines.length]);
    const candidates = [];
    for (const [category, discipline] of priority) {
      const bucket = Object.entries(models).filter(([id, model]) =>
        /^[a-z0-9_]+$/.test(id) && !excluded.has('polyhaven:' + id) && eligible(model, category));
      bucket.sort((a, b) => (b[1].download_count || 0) - (a[1].download_count || 0));
      if (bucket.length) {
        const start = day % Math.min(12, bucket.length);
        for (let n = 0; n < Math.min(2, bucket.length); n++) {
          candidates.push([bucket[(start + n) % bucket.length], discipline]);
        }
      }
      if (candidates.length >= 4) break;
    }
    return await firstAvailable(candidates, fetcher);
  } catch {
    return null;
  }
}
