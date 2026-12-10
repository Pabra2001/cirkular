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

async function json(path, fetcher) {
  const response = await fetcher(api + path, {
    headers, signal: AbortSignal.timeout(2200), cf: { cacheEverything: true, cacheTtl: 3600 },
  });
  if (!response.ok) throw new Error('Poly Haven unavailable');
  return response.json();
}

function eligible(model, category) {
  return model.type === 2 && (model.categories?.includes(category) || model.tags?.includes(category)) &&
    !model.categories.includes('rigged') && thumbnailHost.test(model.thumbnail_url) && model.name;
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

export async function curatedLibraryModel(excluded, fetcher = fetch, now = Date.now()) {
  try {
    if (!catalog || now >= expires) {
      catalog = await json('/assets?t=models', fetcher);
      expires = now + 3_600_000;
    }
    const day = Math.floor(now / dayMs);
    const priority = disciplines.map((_, i) => disciplines[(day + i) % disciplines.length]);
    const candidates = [];
    for (const [category, discipline] of priority) {
      const bucket = Object.entries(catalog).filter(([id, model]) =>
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
    const ready = await Promise.allSettled(candidates.map(async ([[id, model], discipline]) =>
      manifest(id, model, discipline, await json(`/files/${id}`, fetcher))));
    return ready.find(result => result.status === 'fulfilled' && result.value)?.value || null;
  } catch {
    return null;
  }
}
