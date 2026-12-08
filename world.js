import { installCatalogUpload } from './catalog-upload.js?rev=brand-green';
import { ditherArchiveColor, drawArchiveDetail } from './archive-color-dither.js?rev=2';

const [greenRed, greenGreen, greenBlue] = getComputedStyle(document.documentElement).getPropertyValue('--cirkular-green-rgb').trim().split(/\s+/).map(Number);

const scenes = [...document.querySelectorAll('[data-scene]')];
const video = document.querySelector('.opening video');
if (new URLSearchParams(location.search).has('embed')) document.body.dataset.embed = '';
const entry = document.querySelector('.catalog-entry');
const strip = document.querySelector('#catalog-strip');
const focusVideo = document.createElement('video');
focusVideo.className = 'catalog-focus-video';
focusVideo.defaultMuted = focusVideo.muted = focusVideo.loop = focusVideo.playsInline = true;
focusVideo.hidden = true;
focusVideo.setAttribute('aria-hidden', 'true');
focusVideo.addEventListener('playing', () => { focusVideo.hidden = false; });
const dialog = document.querySelector('.art-dialog');
const artStage = dialog.querySelector('.art-stage') || dialog;
const artwork = dialog.querySelector('img');
const artVideo = dialog.querySelector('video');
const download = dialog.querySelector('[download]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const collections = {
  world: [
    'world-1.mp4', 'world-2.mp4', 'world-3-dance.mp4', 'world-4.mp4', 'world-5.mp4',
  ],
  history: [],
};
let requestedContribution = false;
let collection = 'history';
const localArt = new Set();
const localColor = new Map();
const localRawSrc = new Map();
const localSourceUrl = new Map();
const localMeta = new Map();
const MUSEUM_PREVIEW_MAX_SIDE = 440;
const pendingMuseumDetails = new Map();
const renderedMuseumDetails = new Map();
const detailWorkerJobs = new Map();
let detailWorker;
const museumCardLoads = new WeakMap();
const museumCardUrls = new Set();
let viewerMuseumUrl;

function getDetailWorker() {
  if (detailWorker !== undefined) return detailWorker;
  detailWorker = null;
  if (!window.Worker || !window.OffscreenCanvas || !window.createImageBitmap) return detailWorker;
  try {
    detailWorker = new Worker(new URL('./archive-dither-worker.js?rev=2', import.meta.url), { type: 'module' });
    detailWorker.addEventListener('message', ({ data }) => {
      detailWorkerJobs.get(data.id)?.(data.blob ? data : null);
      detailWorkerJobs.delete(data.id);
    });
    detailWorker.addEventListener('error', () => {
      detailWorker?.terminate();
      detailWorker = null;
      for (const resolve of detailWorkerJobs.values()) resolve(null);
      detailWorkerJobs.clear();
    });
  } catch {}
  return detailWorker;
}

async function renderMuseumDetail(url) {
  const worker = getDetailWorker();
  if (worker) {
    return new Promise(resolve => {
      detailWorkerJobs.set(url, resolve);
      worker.postMessage({ id: url, url });
    });
  }
  const image = await loadImageWithTimeout(url, 10000);
  if (!image) return null;
  const canvas = document.createElement('canvas');
  drawArchiveDetail(canvas, image);
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  return blob ? { blob, width: canvas.width, height: canvas.height } : null;
}

function loadMuseumDetail(url) {
  if (renderedMuseumDetails.has(url)) return Promise.resolve(renderedMuseumDetails.get(url));
  if (pendingMuseumDetails.has(url)) return pendingMuseumDetails.get(url);
  const pending = renderMuseumDetail(url).catch(() => null).then(detail => {
    if (renderedMuseumDetails.size >= 4) renderedMuseumDetails.delete(renderedMuseumDetails.keys().next().value);
    renderedMuseumDetails.set(url, detail);
    return detail;
  }).finally(() => pendingMuseumDetails.delete(url));
  pendingMuseumDetails.set(url, pending);
  return pending;
}

function clearMuseumCardUrls() {
  for (const url of museumCardUrls) URL.revokeObjectURL(url);
  museumCardUrls.clear();
}

function clearViewerMuseumImage() {
  if (viewerMuseumUrl) URL.revokeObjectURL(viewerMuseumUrl);
  viewerMuseumUrl = undefined;
}

function hasMuseumDetail(detail) {
  return detail && Math.max(detail.width, detail.height) > MUSEUM_PREVIEW_MAX_SIDE;
}

function revealMuseumCardColor(card) {
  const image = card?.querySelector('.card-color[data-detail-src]');
  if (!image) return;
  if (museumCardLoads.has(image)) return museumCardLoads.get(image);
  const pending = loadMuseumDetail(image.dataset.detailSrc).then(async detail => {
    if (!image.isConnected) return;
    const preview = image.dataset.previewSrc;
    const detailUrl = hasMuseumDetail(detail) ? URL.createObjectURL(detail.blob) : null;
    if (detailUrl) museumCardUrls.add(detailUrl);
    image.src = detailUrl || preview;
    try {
      await image.decode();
    } catch {
      if (!image.isConnected || !detailUrl) return;
      URL.revokeObjectURL(detailUrl);
      museumCardUrls.delete(detailUrl);
      image.src = preview;
      await image.decode().catch(() => {});
    }
    if (!image.isConnected) return;
    if (strip.style.visibility !== 'hidden' && !reducedMotion.matches) {
      image.animate([{ opacity: 0 }, {}], { duration: 200, easing: 'ease-out' });
    }
    image.style.visibility = '';
  });
  museumCardLoads.set(image, pending);
  return pending;
}

function loadImageWithTimeout(url, timeoutMs = 4500) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => {
      img.onload = img.onerror = null;
      done(null);
    }, timeoutMs);
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = url;
  });
}

async function ditherMuseumPreview(url) {
  const img = await loadImageWithTimeout(url, 6000);
  if (!img) return null;
  try {
    const natW = img.naturalWidth || 300;
    const natH = img.naturalHeight || 300;
    const scale = Math.min(1, MUSEUM_PREVIEW_MAX_SIDE / Math.max(natW, natH));
    const w = Math.max(32, Math.round(natW * scale));
    const h = Math.max(32, Math.round(natH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const srcData = ctx.getImageData(0, 0, w, h);

    // Make the lightweight green and color previews from the same decoded pixels.
    const limeImg = ctx.createImageData(w, h);
    const ld = limeImg.data;
    const luma = new Float32Array(w * h);
    for (let i = 0, p = 0; i < luma.length; i++, p += 4) {
      luma[i] = 0.299 * srcData.data[p] + 0.587 * srcData.data[p + 1] + 0.114 * srcData.data[p + 2];
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        const old = luma[idx];
        const val = old >= 122 ? 255 : 0;
        const err = old - val;
        if (x + 1 < w) luma[idx + 1] += err * 7 / 16;
        if (y + 1 < h) {
          if (x > 0) luma[idx + w - 1] += err * 3 / 16;
          luma[idx + w] += err * 5 / 16;
          if (x + 1 < w) luma[idx + w + 1] += err * 1 / 16;
        }
        const p = idx * 4;
        if (val > 0) {
          ld[p] = greenRed; ld[p + 1] = greenGreen; ld[p + 2] = greenBlue; ld[p + 3] = 255;
        } else {
          ld[p] = 6; ld[p + 1] = 7; ld[p + 2] = 5; ld[p + 3] = 255;
        }
      }
    }
    ctx.putImageData(limeImg, 0, 0);
    const limeUrl = canvas.toDataURL('image/webp', 0.85);
    ditherArchiveColor(srcData);
    ctx.putImageData(srcData, 0, 0);
    const colorUrl = canvas.toDataURL('image/webp', 0.86);
    return { limeUrl, colorUrl };
  } catch {
    return null;
  }
}

const SEEN_STORAGE_KEY = 'ck_archive_seen';
const MAX_SEEN_IDS = 400;

function readSeenIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(SEEN_STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter((id) => typeof id === 'string' && id) : [];
  } catch {
    return [];
  }
}

function recordSeenIds(newIds) {
  try {
    const prev = readSeenIds();
    const merged = [...prev, ...newIds.filter(Boolean)];
    const unique = [];
    const seen = new Set();
    for (let i = merged.length - 1; i >= 0; i--) {
      const id = merged[i];
      if (seen.has(id)) continue;
      seen.add(id);
      unique.push(id);
      if (unique.length >= MAX_SEEN_IDS) break;
    }
    localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(unique.reverse()));
  } catch {}
}

let archiveLoadGen = 0;
let archiveLoading = false;
const isOverviewArchive = new URLSearchParams(location.search).get('embed') === 'overview';

function markArchiveReady() {
  window.__ckArchiveReady = true;
  window.dispatchEvent(new CustomEvent('ck-archive-ready'));
}

async function loadFreshMuseumHistory({ isRefresh = false } = {}) {
  // Don't abort an active initial fetch on quick re-entry
  if (archiveLoading && isRefresh) return;
  const gen = ++archiveLoadGen;
  archiveLoading = true;
  const hasExisting = collections.history.length > 0;
  if (isRefresh) {
    if (dialog.open) dialog.close();
    if (!hasExisting) {
      window.__ckArchiveReady = false;
      window.cirkularShowArchiveLoader?.();
    }
  }
  try {
    const seenIds = readSeenIds();
    const excludeParam = seenIds.slice(-240).join(',');
    const query = excludeParam
      ? `/api/history?exclude=${encodeURIComponent(excludeParam)}&t=${Date.now()}`
      : `/api/history?t=${Date.now()}`;

    let data = null;
    const reqTimeout = isOverviewArchive ? 12000 : 9000;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (gen !== archiveLoadGen) return;
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), reqTimeout);
      try {
        const res = await fetch(query, { cache: 'no-store', signal: ctrl.signal });
        clearTimeout(t);
        if (res.ok) {
          data = await res.json();
          if (Array.isArray(data?.items) && data.items.length) break;
        }
      } catch {
        clearTimeout(t);
      }
    }
    if (gen !== archiveLoadGen) return;

    const rawItems = Array.isArray(data?.items) ? data.items : [];
    // Strictly deduplicate incoming artworks by id, image src, and normalized title
    const items = [];
    const batchSeenIds = new Set();
    const batchSeenSrcs = new Set();
    const batchSeenTitles = new Set();
    for (const item of rawItems) {
      if (!item?.src) continue;
      const idKey = item.id ? String(item.id) : '';
      const srcKey = String(item.src);
      const titleKey = (item.title || '').trim().toLowerCase().slice(0, 42);
      if ((idKey && batchSeenIds.has(idKey)) || batchSeenSrcs.has(srcKey) || (titleKey && batchSeenTitles.has(titleKey))) {
        continue;
      }
      if (idKey) batchSeenIds.add(idKey);
      batchSeenSrcs.add(srcKey);
      if (titleKey) batchSeenTitles.add(titleKey);
      items.push(item);
      if (items.length >= 24) break;
    }

    if (!items.length) {
      if (!collections.history.length && document.body.dataset.scene === 'catalog' && collection === 'history') {
        // Fallback so Archive is never a dead pitch-black screen if the live museum API is unreachable
        selectCollection('world', 2);
      }
      markArchiveReady();
      return;
    }

    const loadedIds = [];
    const registerItem = (item, { limeUrl, colorUrl }) => {
      if (item.id) loadedIds.push(String(item.id));
      localArt.add(limeUrl);
      localColor.set(limeUrl, colorUrl);
      if (item.src) localRawSrc.set(limeUrl, item.src);
      if (item.url) localSourceUrl.set(limeUrl, item.url);
      localMeta.set(limeUrl, {
        title: (item.title || '').trim(),
        artist: (item.artist || '').trim(),
        date: (item.date || '').trim(),
        medium: (item.medium || '').trim(),
        source: (item.source || '').trim(),
        detailSrc: item.detailSrc || item.src,
        url: item.url || '',
      });
    };

    // Load and dither the full gallery in a single parallel batch so every card arrives at once
    // with zero partial 3-card flashes, zero late pop-ins, and zero repeated artworks.
    const TARGET_CARDS = 20;
    const CONCURRENCY = 10;
    const results = new Array(items.length).fill(null);
    let nextIdx = 0;
    let readyCount = 0;
    const firstTarget = Math.min(2, items.length - 1);

    async function worker() {
      while (nextIdx < items.length) {
        if (gen !== archiveLoadGen || readyCount >= TARGET_CARDS) return;
        const i = nextIdx++;
        const item = items[i];
        const preview = await ditherMuseumPreview(item.src);
        if (gen !== archiveLoadGen) return;
        if (preview) {
          results[i] = { item, preview };
          readyCount += 1;
          if (i === firstTarget && !isOverviewArchive && document.body.dataset.scene === 'catalog' && collection === 'history') {
            loadMuseumDetail(item.detailSrc || item.src);
          }
        }
      }
    }

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, worker));
    if (gen !== archiveLoadGen) return;

    const fullBatch = [];
    const seenLime = new Set();
    for (const entry of results) {
      if (!entry) continue;
      if (seenLime.has(entry.preview.limeUrl)) continue;
      seenLime.add(entry.preview.limeUrl);
      registerItem(entry.item, entry.preview);
      fullBatch.push(entry.preview.limeUrl);
      if (fullBatch.length >= TARGET_CARDS) break;
    }

    if (loadedIds.length) recordSeenIds(loadedIds);

    if (fullBatch.length) {
      collections.history = fullBatch;
      if (document.body.dataset.scene === 'catalog' && collection === 'history') {
        renderCollection();
        const index = Math.min(2, fullBatch.length - 1);
        const firstCard = catalogCards()[index];
        const firstReveal = !hasExisting && firstCard?.querySelector('.card-color[data-detail-src]');
        if (firstReveal) strip.style.visibility = 'hidden';
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (gen !== archiveLoadGen) return;
        if (firstCard?.isConnected) {
          centerSlide(index, 'instant');
          if (firstReveal) await revealMuseumCardColor(firstCard);
        }
        if (gen !== archiveLoadGen) return;
        if (firstCard?.isConnected) {
          strip.style.visibility = '';
          if (!reducedMotion.matches && !hasExisting) {
            strip.animate(
              [
                { opacity: 0, filter: 'blur(8px)' },
                { opacity: 1, filter: 'blur(0px)' }
              ],
              { duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' }
            );
          }
        }
        markArchiveReady();
      } else {
        markArchiveReady();
      }
    } else {
      if (!collections.history.length && document.body.dataset.scene === 'catalog' && collection === 'history') {
        selectCollection('world', 2);
      }
      markArchiveReady();
    }
  } catch {
    if (gen === archiveLoadGen) markArchiveReady();
  } finally {
    if (gen === archiveLoadGen) archiveLoading = false;
  }
}

window.cirkularRefreshArchive = () => loadFreshMuseumHistory({ isRefresh: true });
loadFreshMuseumHistory();
const backLink = document.querySelector('.cirkular-back');
const referrer = document.referrer ? new URL(document.referrer) : null;
const portfolioCatalogReturn = referrer?.origin === 'https://prnce.pages.dev' &&
  (referrer.pathname === '/' || /^\/cirkular-case-study\/?$/.test(referrer.pathname)) &&
  ['#catalog-intro', '#history'].includes(location.hash);
const caseStudyUrl = 'https://prnce.pages.dev/cirkular-case-study/#compost';
const catalogArrivalHistoryLength = history.length;
let uploadReturn = '#world';
let uploadReturnIndex = 2;



let navigating = false;

async function blurThen(control, action) {
  if (navigating) return;
  navigating = true;
  let animation;
  try {
    if (!reducedMotion.matches) {
      animation = control.animate([{filter: getComputedStyle(control).filter}, {filter: 'blur(7px)'}],
        {duration: 180, easing: 'ease-in', fill: 'forwards'});
      await Promise.race([animation.finished.catch(() => {}), new Promise(r => setTimeout(r, 220))]);
    }
    action();
  } finally {
    navigating = false;
    animation?.cancel();
  }
}

document.addEventListener('click', event => {
  const link = event.target.closest('.opening-nav a, .cirkular-back');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (link.matches('.opening-nav a[href="#manifesto"], .opening-nav a[href*="cirkular-product"], .opening-nav a[href*="cirkular-plugin"]')) {
    if (link.target === '_top') window.top.location.href = link.href;
    else location.href = link.href;
    return;
  }
  blurThen(link, () => {
    if (portfolioCatalogReturn && link.href === caseStudyUrl && history.length === catalogArrivalHistoryLength && history.length > 1) {
      history.back();
      return;
    }
    if (link.target === '_top') window.top.location.href = link.href;
    else location.href = link.href;
  });
});

function showRoute() {
  const requested = location.hash.slice(1);
  if (requested === 'marketplace') {
    location.replace('./marketplace/');
    return;
  }
  const route = scenes.some(scene => scene.dataset.scene === requested) ? requested : 'home';
  const entering = requested === 'catalog-intro' && !('embed' in document.body.dataset);
  const explicitCollection = Object.hasOwn(collections, requested);
  const activeRoute = explicitCollection || entering ? 'catalog' : route;
  if (activeRoute === 'home') {
    location.replace('./');
    return;
  }
  scenes.forEach(scene => { scene.hidden = scene.dataset.scene !== activeRoute || entering; });
  entry.hidden = !entering;
  if (activeRoute === 'catalog' && !entering) {
    const returningFromUpload = document.body.dataset.scene === 'upload' && location.hash === uploadReturn;
    selectCollection(explicitCollection ? requested : 'world', returningFromUpload ? uploadReturnIndex : 2);
  }
  document.body.dataset.scene = activeRoute;
  const backToCaseStudy = activeRoute === 'catalog' && portfolioCatalogReturn;
  backLink.href = activeRoute === 'upload' ? uploadReturn : backToCaseStudy ? caseStudyUrl : './';
  backLink.target = '_self';
  backLink.setAttribute('aria-label', activeRoute === 'upload' ? 'Back to Archive' : backToCaseStudy ? 'Back to the Cirkular case study' : 'Back to Cirkular');
  if (dialog.open) dialog.close();
  if (activeRoute !== 'catalog' || entering) focusVideo.pause();
  for (const clip of strip.querySelectorAll('video')) {
    const card = clip.closest('[data-catalog-item]');
    const isCenter = card && card.getAttribute('aria-current') === 'true';
    if (activeRoute === 'catalog' && !entering && isCenter) clip.play().catch(() => {});
    else clip.pause();
  }
  if (activeRoute === 'home') video.play().catch(() => {});
  else video.pause();
  window.scrollTo(0, 0);
}

function renderCollection() {
  const items = collections[collection];
  strip.dataset.collection = collection;
  clearMuseumCardUrls();
  strip.style.visibility = '';
  if (!items || !items.length) {
    strip.replaceChildren();
    return;
  }
  // Only add wrap-around edge clones when the gallery has >= 5 unique items so small sets never repeat visible artworks
  const positions = items.length >= 5
    ? [-2, -1, ...items.keys(), items.length, items.length + 1]
    : [...items.keys()];
  strip.replaceChildren(...positions.map(position => {
    const itemIndex = (position + items.length) % items.length;
    const isEdge = position < 0 || position >= items.length;
    const src = localArt.has(items[itemIndex]) ? items[itemIndex] : `https://prnce.pages.dev/cirkular-world/media/${items[itemIndex]}`;
    const moving = (localArt.has(src) && !src.startsWith('data:image/')) || src.endsWith('.mp4');
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1;
    if (!isEdge) button.dataset.catalogItem = '';
    button.setAttribute('aria-label', `Inspect ${collection} artwork ${itemIndex + 1}`);
    if (collection === 'world' && !localArt.has(src) && !isEdge) button.dataset.focusSrc = src.replace('.mp4', '-full.mp4');
    const media = moving ? document.createElement('video') : new Image();
    media.src = src;
    if (moving) {
      media.defaultMuted = media.muted = media.loop = media.playsInline = true;
      media.autoplay = document.body.dataset.scene === 'catalog';
      media.preload = 'metadata';
      button.append(media);
    } else {
      media.alt = '';
      media.className = 'card-green';
      button.append(media);
      const colorSrc = localColor.get(src) || (!localRawSrc.has(src) && collection === 'history' ? src.replace(/(?:-lime)?\.webp$/, '-color.webp') : '');
      if (colorSrc) {
        const colorImg = new Image();
        colorImg.alt = '';
        colorImg.className = 'card-color';
        const detail = localMeta.get(src)?.detailSrc;
        if (detail && !isOverviewArchive) {
          colorImg.dataset.previewSrc = colorSrc;
          colorImg.dataset.detailSrc = detail;
          colorImg.style.visibility = 'hidden';
        } else {
          colorImg.src = colorSrc;
        }
        colorImg.setAttribute('aria-hidden', 'true');
        button.append(colorImg);
      }
    }
    button.addEventListener('click', () => {
      if (stripDragSuppressClick) return;
      if (isEdge) {
        stepArtwork(position < 0 ? -1 : 1);
        return;
      }
      if (itemIndex !== selectedIndex) {
        centerSlide(itemIndex, reducedMotion.matches ? 'instant' : 'smooth');
        return;
      }
      if (isCompactMacWidget() || document.documentElement.classList.contains('app-embedded')) {
        selectedIndex = itemIndex;
        inspect(itemIndex);
        return;
      }
      blurThen(button, () => inspect(itemIndex));
    });
    return button;
  }));
  mainDotPill?.setCount(items.length);
  fsDotPill?.setCount(items.length);
}

let viewerReturnIndex;
let colorRequest = 0;
let artworkArrival;

function setColorArtwork(src) {
  const request = ++colorRequest;
  clearViewerMuseumImage();
  const preview = artwork.dataset.source;
  if (!preview) return;
  const detail = localMeta.get(src)?.detailSrc;
  const setImage = (url) => {
    artwork.src = url;
    artwork.style.visibility = '';
    download.href = url;
    if (url.startsWith('blob:')) download.download = 'cirkular-archive-color.png';
    else if (url.startsWith('data:')) download.download = 'cirkular-archive-color.webp';
    else download.download = new URL(url, location.href).pathname.split('/').pop();
  };
  if (!detail) {
    setImage(preview);
    return;
  }
  artwork.style.visibility = 'hidden';
  artwork.removeAttribute('src');
  download.removeAttribute('href');
  loadMuseumDetail(detail).then(next => {
    if (request !== colorRequest || !dialog.open || artwork.dataset.treated !== src
        || dialog.querySelector('[data-art="invert"]').getAttribute('aria-pressed') !== 'true') return;
    if (hasMuseumDetail(next)) viewerMuseumUrl = URL.createObjectURL(next.blob);
    setImage(viewerMuseumUrl || preview);
  });
}
function inspect(itemIndex, direction = 0) {
  const changed = viewerReturnIndex !== itemIndex;
  viewerReturnIndex = itemIndex;
  ++colorRequest;
  clearViewerMuseumImage();
  const items = collections[collection];
  const file = collection === 'world'
    ? items[itemIndex].replace('.mp4', '-full.mp4')
    : items[itemIndex];
  const src = localArt.has(file) ? file : `https://prnce.pages.dev/cirkular-world/media/${file}`;
  const moving = (localArt.has(src) && !src.startsWith('data:image/')) || src.endsWith('.mp4');
  const wasOpen = dialog.open;
  const keepInvert = wasOpen
    ? dialog.querySelector('button[data-art="invert"]')?.getAttribute('aria-pressed') === 'true'
    : true;
  const colorSrc = localColor.get(src) || (!localRawSrc.has(src) && collection === 'history' ? src.replace(/(?:-lime)?\.webp$/, '-color.webp') : '');
  artVideo.pause();
  artwork.style.visibility = '';
  artwork.hidden = moving;
  artVideo.hidden = !moving;
  if (moving) {
    artVideo.dataset.treated = src;
    artVideo.dataset.color = localArt.has(src) ? localColor.get(src) || '' : src.replace('-full.mp4', '-color.mp4');
    artVideo.src = (keepInvert && artVideo.dataset.color) ? artVideo.dataset.color : src;
    artVideo.play().catch(() => {});
  } else if (!keepInvert || !colorSrc) {
    artwork.src = src;
  }
  artwork.dataset.treated = src;
  artwork.dataset.source = colorSrc;
  artwork.alt = `${collection} artwork ${itemIndex + 1}`;
  download.href = src;
  download.download = localArt.has(src) ? 'cirkular-compost.' + (src.endsWith('#mp4') ? 'mp4' : 'webm') : file;

  // Wire clickable artwork title / artist name -> direct source URL (replaces binary number)
  const meta = localMeta.get(src);
  const cleanArtist = meta?.artist && !/^archive$/i.test(meta.artist)
    ? meta.artist.replace(/\s*\([^)]*\)\s*/g, '').trim()
    : '';
  const cleanTitle = meta?.title || '';
  let captionLabel = '';
  if (cleanTitle && cleanArtist) {
    captionLabel = `${cleanTitle} — ${cleanArtist}`;
  } else if (cleanTitle) {
    captionLabel = cleanTitle;
  } else if (cleanArtist) {
    captionLabel = cleanArtist;
  } else if (localArt.has(src)) {
    captionLabel = 'Your Archive Upload';
  } else {
    captionLabel = `Archive · Plate ${itemIndex + 1}`;
  }
  if (captionLabel.length > 68) {
    captionLabel = captionLabel.slice(0, 65).trimEnd() + '…';
  }
  artwork.alt = captionLabel;

  const captionSpan = dialog.querySelector('.art-caption span');
  if (captionSpan) {
    const sourceUrl = meta?.url || localSourceUrl.get(src);
    captionSpan.replaceChildren(document.createTextNode(captionLabel));
    if (sourceUrl) {
      const svgNS = 'http://www.w3.org/2000/svg';
      const arrow = document.createElementNS(svgNS, 'svg');
      arrow.setAttribute('class', 'art-caption-arrow');
      arrow.setAttribute('viewBox', '0 0 12 12');
      arrow.setAttribute('fill', 'none');
      arrow.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('d', 'M3 9L9 3M4.25 3H9v4.75');
      path.setAttribute('stroke', 'currentColor');
      path.setAttribute('stroke-width', '1.55');
      path.setAttribute('stroke-linecap', 'square');
      path.setAttribute('stroke-linejoin', 'miter');
      arrow.append(path);
      captionSpan.append(arrow);
    }
    captionSpan.dataset.clickable = sourceUrl ? 'true' : 'false';
    captionSpan.style.cursor = sourceUrl ? 'pointer' : '';
    captionSpan.title = sourceUrl ? `View "${cleanTitle || 'artwork'}" source` : '';
    captionSpan.setAttribute('role', sourceUrl ? 'link' : 'text');
    captionSpan.tabIndex = sourceUrl ? 0 : -1;
    captionSpan.onclick = sourceUrl ? () => window.open(sourceUrl, '_blank', 'noopener,noreferrer') : null;
    captionSpan.onkeydown = sourceUrl ? (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        window.open(sourceUrl, '_blank', 'noopener,noreferrer');
      }
    } : null;
  }
  fsDotPill?.setCount(items.length);
  fsDotPill?.sync(itemIndex);
  const miniArt = wasOpen ? (dialog.dataset.miniArt === 'true') : isCompactMacWidget();
  dialog.dataset.miniArt = String(miniArt);

  const muteBtn = dialog.querySelector('button[data-art="mute"]');
  if (muteBtn) {
    muteBtn.textContent = collection === 'history' ? 'magnify' : 'unmute';
    muteBtn.setAttribute('aria-pressed', 'false');
  }
  artTouchZoom?.reset(false);
  resetMagnify();

  for (const control of dialog.querySelectorAll('[aria-pressed]')) {
    if (control.dataset.art === 'invert' && keepInvert) {
      control.setAttribute('aria-pressed', 'true');
      dialog.dataset.invert = 'false';
      if (!moving) {
        setColorArtwork(src);
      } else if (moving && artVideo.dataset.color) {
        artVideo.src = artVideo.dataset.color;
        artVideo.play().catch(() => {});
      }
      continue;
    }
    control.setAttribute('aria-pressed', 'false');
    dialog.dataset[control.dataset.art] = 'false';
  }
  setFullView(true);
  if (!dialog.open) dialog.showModal();
  artworkArrival?.cancel();
  if ((!wasOpen || changed) && !reducedMotion.matches && !miniArt) {
    artworkArrival = artStage.animate([
      { opacity: .65, transform: direction ? `translateX(${direction * 16}px)` : 'translateY(12px)' },
      { opacity: 1, transform: 'none' },
    ], { duration: 280, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  }
  if (miniArt) reportMiniArchiveArt(true);
}
function selectCollection(next, startIndex = 2) {
  collection = next;

  document.querySelectorAll('button[data-collection]').forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.collection === next)));
  renderCollection();
  const start = next === 'world' && requestedContribution ? collections.world.length - 1 : startIndex;
  requestAnimationFrame(() => centerSlide(start, 'instant'));
  requestedContribution = false;
}

document.querySelectorAll('[data-enter-collection]').forEach(button => button.addEventListener('click', () => {
  blurThen(button, () => { location.hash = button.dataset.enterCollection; });
}));
document.querySelectorAll('[data-collection]').forEach(button => button.addEventListener('click', () => {
  blurThen(button, () => {
    if ('embed' in document.body.dataset) selectCollection(button.dataset.collection);
    else location.hash = button.dataset.collection;
  });
}));
// =========================================================================
// Apple-Style Interactive Sliding-Window Dot-Pill Controller (Click + Scrub)
// =========================================================================
function createAppleDotPill(container, onSelect, onStep) {
  if (!container) return null;
  container.classList.add('cirkular-pagination');
  container.replaceChildren();

  const viewport = document.createElement('div');
  viewport.className = 'ck-dot-viewport';
  const track = document.createElement('div');
  track.className = 'ck-dot-track';
  viewport.appendChild(track);
  container.appendChild(viewport);

  const MAX_VISIBLE = 7;
  const DOT_STEP = 14;
  const ACTIVE_W = 26;
  let count = 0;
  let activeIndex = 0;
  let dots = [];

  function fireHaptic() {
    try { window.webkit?.messageHandlers?.haptic?.postMessage(null); } catch {}
  }

  function setCount(n) {
    const next = Math.max(0, n | 0);
    if (next === count && dots.length === next) return;
    count = next;
    track.replaceChildren();
    dots = [];
    const vis = Math.max(1, Math.min(count, MAX_VISIBLE));
    viewport.style.width = `${(vis - 1) * DOT_STEP + ACTIVE_W}px`;

    for (let i = 0; i < count; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ck-dot';
      btn.dataset.index = String(i);
      btn.setAttribute('aria-label', `Go to artwork ${i + 1} of ${count}`);
      btn.addEventListener('click', (e) => {
        if (didScrub) return;
        e.stopPropagation();
        if (i === activeIndex) {
          // Clicking the active pill's left/right edge gently advances in that direction
          const rect = container.getBoundingClientRect();
          const relX = e.clientX - (rect.left + rect.width * 0.5);
          onStep(relX < 0 ? -1 : 1);
          fireHaptic();
          return;
        }
        onSelect(i);
        fireHaptic();
      });
      track.appendChild(btn);
      dots.push(btn);
    }
    sync(Math.min(activeIndex, Math.max(0, count - 1)));
  }

  function sync(index) {
    if (!count) return;
    activeIndex = ((index % count) + count) % count;

    // Sliding window keeping active dot centered when count > MAX_VISIBLE
    const vis = Math.min(count, MAX_VISIBLE);
    const half = Math.floor(vis / 2);
    const maxStart = Math.max(0, count - vis);
    const winStart = Math.max(0, Math.min(maxStart, activeIndex - half));
    const winEnd = winStart + vis - 1;

    track.style.transform = `translateX(${-winStart * DOT_STEP}px)`;

    for (let i = 0; i < count; i++) {
      const btn = dots[i];
      const isCurrent = i === activeIndex;
      btn.setAttribute('aria-current', String(isCurrent));

      // Apple progressive edge scaling: outer dots shrink smoothly when more slides exist beyond
      let scale = 1;
      if (!isCurrent) {
        if (i === winStart && winStart > 0) scale = 0.54;
        else if (i === winStart + 1 && winStart > 0) scale = 0.78;
        else if (i === winEnd && winEnd < count - 1) scale = 0.54;
        else if (i === winEnd - 1 && winEnd < count - 1) scale = 0.78;
        else if (i < winStart || i > winEnd) scale = 0.45;
      }
      btn.style.setProperty('--dot-scale', String(scale));
    }
  }

  // Interactive Press-and-Scrub across the dots (fluid in BOTH directions, never stuck!)
  // Only capture pointer once movement exceeds 6px so clean clicks always hit individual dots!
  let scrubbing = false;
  let didScrub = false;
  let activePointerId = null;
  let scrubOriginX = 0;
  let scrubLastStepX = 0;
  const SCRUB_PX_PER_SLIDE = 16;

  container.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    scrubbing = true;
    didScrub = false;
    activePointerId = e.pointerId;
    scrubOriginX = e.clientX;
    scrubLastStepX = e.clientX;
  });

  window.addEventListener('pointermove', (e) => {
    if (!scrubbing || count <= 1) return;
    const totalDx = e.clientX - scrubOriginX;
    if (!didScrub && Math.abs(totalDx) >= 6) {
      didScrub = true;
      container.classList.add('is-scrubbing');
      if (activePointerId !== null) {
        try { container.setPointerCapture?.(activePointerId); } catch {}
      }
    }
    if (!didScrub) return;
    const delta = e.clientX - scrubLastStepX;
    if (Math.abs(delta) >= SCRUB_PX_PER_SLIDE) {
      const steps = Math.trunc(delta / SCRUB_PX_PER_SLIDE);
      scrubLastStepX += steps * SCRUB_PX_PER_SLIDE;
      onStep(steps > 0 ? 1 : -1);
      fireHaptic();
    }
  });

  const endScrub = (e) => {
    if (!scrubbing) return;
    scrubbing = false;
    activePointerId = null;
    container.classList.remove('is-scrubbing');
    if (didScrub) {
      e?.preventDefault?.();
      setTimeout(() => { didScrub = false; }, 40);
    }
  };
  window.addEventListener('pointerup', endScrub);
  window.addEventListener('pointercancel', endScrub);

  return { setCount, sync };
}

const mainDotPill = createAppleDotPill(
  document.querySelector('.catalog-pagination'),
  (idx) => centerSlide(idx, reducedMotion.matches ? 'instant' : 'smooth'),
  (dir) => stepArtwork(dir)
);

new ResizeObserver(() => {
  if (strip.clientWidth && strip.querySelector('[data-centered]')) centerSlide(selectedIndex, 'instant');
}).observe(strip);

let selectedIndex = 2;
let stripDragSuppressClick = false;
const catalogCards = () => [...strip.querySelectorAll('[data-catalog-item]')];

// Continuous position-driven Color Dither & brightness:
// physical proximity to the center slot IS what gives a card its color (1:1 during every drag, glide, and settle).
let spatialRaf = 0;
let spatialLastScroll = -1;
let spatialIdleFrames = 0;
let pendingWrap;

function positionArchiveCard(card, distance, width, pitch) {
  const offset = distance / pitch;
  const depth = Math.abs(offset);
  const side = Math.sign(offset);
  if (depth >= 1.62) {
    card.style.visibility = 'hidden';
    return;
  }
  card.style.visibility = '';

  // Give the turning edges room to pass when the incoming card takes the front.
  const near = Math.min(depth, 1);
  const outward = 1 - (1 - near) ** 3;
  const clearance = Math.sin(Math.PI * near) ** 2;
  const x = side * width * (.424 * outward + .034 * clearance + .53 * Math.max(0, depth - 1));
  const easing = near * near * (3 - 2 * near);

  card.style.setProperty('--arc-x', `${x - distance}px`);
  card.style.setProperty('--arc-y', `${width * .047 * near}px`);
  card.style.setProperty('--arc-turn', `${-side * outward * 36}deg`);
  card.style.setProperty('--arc-scale', String(1 - .26 * easing));
  card.style.setProperty('--arc-opacity', String(1 - Math.max(0, depth - 1.08) / .54));
  card.style.zIndex = String(1000 - Math.round(depth * 100));
}

function syncSpatialCenterColor() {
  const children = strip.children;
  const n = children.length;
  if (!n || !strip.clientWidth) return;
  const viewCenter = strip.scrollLeft + strip.clientWidth * 0.5;
  const firstLeft = children[0].offsetLeft;
  const width = children[0].offsetWidth;
  const pitch = Math.max(1, n > 1 ? children[1].offsetLeft - firstLeft : width);
  const falloff = pitch * 0.92;
  const distances = Array.from(children, card => card.offsetLeft + card.offsetWidth * 0.5 - viewCenter);

  for (let i = 0; i < n; i++) {
    const card = children[i];
    const distance = distances[i];
    positionArchiveCard(card, distance, width, pitch);
    const dist = Math.abs(distance);
    const raw = dist >= falloff ? 0 : (1 - dist / falloff);
    const mix = raw * raw * (3 - 2 * raw);
    const rounded = mix < 0.002 ? 0 : (mix > 0.998 ? 1 : Number(mix.toFixed(4)));
    if (card._ckCenterMix !== rounded) {
      card._ckCenterMix = rounded;
      card.style.setProperty('--center-mix', String(rounded));
    }
  }
}

function trackSpatialScroll() {
  syncSpatialCenterColor();
  if (Math.abs(strip.scrollLeft - spatialLastScroll) > 0.25) {
    spatialLastScroll = strip.scrollLeft;
    spatialIdleFrames = 0;
  } else {
    spatialIdleFrames += 1;
  }
  if (spatialIdleFrames < 6) {
    spatialRaf = requestAnimationFrame(trackSpatialScroll);
  } else {
    spatialRaf = 0;
    if (pendingWrap && Math.abs(strip.scrollLeft - pendingWrap.left) < 2) {
      centerSlide(pendingWrap.index, 'instant');
    } else {
      const centered = strip.querySelector('[data-centered]');
      if (centered?._ckCenterMix >= 0.98) revealMuseumCardColor(centered);
    }
  }
}

function kickSpatialScroll() {
  spatialIdleFrames = 0;
  if (!spatialRaf) {
    spatialLastScroll = strip.scrollLeft;
    spatialRaf = requestAnimationFrame(trackSpatialScroll);
  }
}

strip.addEventListener('scroll', kickSpatialScroll, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) kickSpatialScroll();
});

function nearestCatalogIndex() {
  const cards = catalogCards();
  if (!cards.length || !strip.clientWidth) return selectedIndex;
  const viewCenter = strip.scrollLeft + strip.clientWidth * 0.5;
  let bestIdx = selectedIndex;
  let bestDist = Infinity;
  for (let i = 0; i < cards.length; i++) {
    const c = cards[i];
    const d = Math.abs((c.offsetLeft + c.offsetWidth * 0.5) - viewCenter);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function catalogScrollTarget(card) {
  return card.offsetLeft + (card.offsetWidth - strip.clientWidth) / 2;
}

function centerSlide(index, behavior) {
  pendingWrap = undefined;
  const cards = catalogCards();
  if (!cards.length || !strip.clientWidth) return;
  const norm = ((index % cards.length) + cards.length) % cards.length;
  const card = cards[norm];
  if (!card) return;
  const motion = reducedMotion.matches ? 'instant' : behavior;
  selectedIndex = norm;
  strip.scrollTo({ left: catalogScrollTarget(card), behavior: motion });
  updateGalleryFocus(card);
  if (motion === 'instant') syncSpatialCenterColor();
  revealMuseumCardColor(card);
  kickSpatialScroll();
}

function updateGalleryFocus(active) {
  const cards = catalogCards();
  const idx = cards.indexOf(active);
  cards.forEach(card => {
    card.toggleAttribute('data-centered', card === active);
    card.tabIndex = card === active ? 0 : -1;
  });
  if (!active.dataset.focusSrc) {
    focusVideo.pause();
    focusVideo.remove();
  } else if (focusVideo.parentElement !== active) {
    focusVideo.hidden = true;
    focusVideo.src = active.dataset.focusSrc;
    active.append(focusVideo);
    focusVideo.play().catch(() => {});
  } else if (focusVideo.paused) {
    focusVideo.play().catch(() => {});
  }
  if (idx >= 0) mainDotPill?.sync(idx);
}

function stepArtwork(direction) {
  const count = collections[collection].length;
  if (!count) return;
  const dir = direction >= 0 ? 1 : -1;
  const next = (selectedIndex + dir + count) % count;
  const wrapped = (dir > 0 && next === 0) || (dir < 0 && next === count - 1);
  if (wrapped && count >= 5 && !reducedMotion.matches) {
    // Seamless infinite wrap via the adjacent edge clone card, then snap silently to real index
    const allBtns = [...strip.children];
    const cloneBtn = dir > 0 ? allBtns[allBtns.length - 2] : allBtns[1];
    if (cloneBtn) {
      const left = catalogScrollTarget(cloneBtn);
      pendingWrap = { index: next, left };
      revealMuseumCardColor(cloneBtn);
      revealMuseumCardColor(catalogCards()[next]);
      strip.scrollTo({ left, behavior: 'smooth' });
      kickSpatialScroll();
      selectedIndex = next;
      mainDotPill?.sync(next);
      return;
    }
  }
  centerSlide(next, reducedMotion.matches ? 'instant' : 'smooth');
}

// Smooth mouse drag-to-browse on the artwork strip itself (desktop + trackpad friendly)
(() => {
  let dragging = false;
  let startX = 0;
  let startScroll = 0;
  let moved = false;

  strip.addEventListener('pointerdown', (e) => {
    pendingWrap = undefined;
    if (e.pointerType === 'touch' || (e.button && e.button !== 0)) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startScroll = strip.scrollLeft;
    strip.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 8) moved = true;
    if (moved) {
      strip.scrollLeft = startScroll - dx;
      syncSpatialCenterColor();
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    strip.classList.remove('is-dragging');
    const dx = e.clientX - startX;
    if (moved) {
      stripDragSuppressClick = true;
      setTimeout(() => { stripDragSuppressClick = false; }, 60);
      const nearest = nearestCatalogIndex();
      if (nearest !== selectedIndex) {
        centerSlide(nearest, 'smooth');
      } else if (Math.abs(dx) >= 28) {
        stepArtwork(dx < 0 ? 1 : -1);
      } else {
        centerSlide(selectedIndex, 'smooth');
      }
    }
  });
})();

// Inject Apple-style interactive dot-pill directly above the clickable artwork title in fullscreen dialog
let fsDotPill = null;
(() => {
  const cap = dialog.querySelector('.art-caption');
  if (!cap || dialog.querySelector('.fs-dots')) return;
  const dots = document.createElement('nav');
  dots.className = 'fs-dots cirkular-pagination';
  dots.setAttribute('aria-label', 'Fullscreen archive navigation');
  fsDotPill = createAppleDotPill(
    dots,
    (idx) => inspect(idx),
    (dir) => {
      const len = collections[collection].length;
      if (len) inspect((viewerReturnIndex + dir + len) % len, dir);
    }
  );
  const style = document.createElement('style');
  style.textContent = [
    '.fs-dots{height:20px!important;margin:0!important;pointer-events:auto;}',
    '.art-dialog .art-caption{display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 20px max(14px, calc(12px + max(env(safe-area-inset-bottom,0px), var(--app-safe-bottom,0px))))!important;text-align:center;max-width:92vw;margin-inline:auto;z-index:5;}',
    '.art-caption span[data-clickable="true"]{display:inline-block;max-width:100%;padding:2px 4px!important;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:500 12px/1.2 "Cirkular Inter",Inter,Arial,sans-serif;letter-spacing:.01em;text-decoration:none!important;opacity:.94;transition:opacity .15s ease;}',
    '.art-caption span[data-clickable="true"]:hover,.art-caption span[data-clickable="true"]:focus-visible,.art-caption span[data-clickable="true"]:active{opacity:1;text-decoration:underline!important;text-underline-offset:4px!important;text-decoration-thickness:1px!important;}',
    '.art-dialog .art-controls button,.art-dialog .art-controls a,.art-dialog .art-caption span{border:0!important;min-height:0!important;height:auto!important;line-height:1.15!important;border-radius:0!important;}',
    '.art-dialog .art-controls button,.art-dialog .art-controls a{font:500 11px/1.15 ui-monospace,SFMono-Regular,Menlo,monospace!important;letter-spacing:.13em!important;text-transform:uppercase!important;text-decoration:none!important;opacity:.88;transition:opacity .15s ease;}',
    '.art-dialog .art-controls button:focus,.art-dialog .art-controls a:focus{outline:none!important;}',
    '.art-dialog .art-controls button:hover,.art-dialog .art-controls a:hover,.art-dialog .art-controls button:focus-visible,.art-dialog .art-controls a:focus-visible,.art-dialog .art-controls button:active,.art-dialog .art-controls a:active,.art-dialog .art-controls button[aria-pressed="true"]{opacity:1;text-decoration:underline!important;text-underline-offset:4px!important;text-decoration-thickness:1px!important;}',
    '.art-dialog .art-close{border:0!important;border-radius:0!important;box-shadow:none!important;min-height:0!important;line-height:1!important;font-size:22px!important;opacity:.9;transition:opacity .15s ease;}',
    '.art-dialog .art-close:hover{opacity:1;text-decoration:none!important;}'
  ].join('');
  dialog.appendChild(style);
  cap.prepend(dots);
})();

let lastWheelTurn = -Infinity;
let lastTouchSwipe = -Infinity;
const catalogReady = () => document.body.dataset.scene === 'catalog' && !strip.closest('.catalog').hidden && !dialog.open;

window.addEventListener('wheel', event => {
  const inCatalog = catalogReady();
  const inDialog = dialog.open;
  if (!inCatalog && !inDialog) return;
  if (inDialog) {
    // Trackpad pinch-to-zoom (ctrlKey) on the opened artwork
    if (event.ctrlKey && !artwork.hidden) {
      event.preventDefault();
      const factor = Math.exp(-event.deltaY * 0.012);
      setArtworkZoom(zoomScale * factor, event.clientX, event.clientY, false);
      return;
    }
    // When zoomed in, two-finger scroll pans the artwork smoothly within the container
    if (magActive && !artwork.hidden) {
      event.preventDefault();
      const clamped = clampPan(zoomScale, panX - event.deltaX, panY - event.deltaY);
      panX = clamped.x;
      panY = clamped.y;
      applyMagnify(false);
      return;
    }
  }
  if (event.ctrlKey) return;
  event.preventDefault();
  const axis = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (Math.abs(axis) < 12) return;
  if (event.timeStamp - lastWheelTurn < 260 || event.timeStamp - lastTouchSwipe < 320) return;
  lastWheelTurn = event.timeStamp;
  const dir = Math.sign(axis);
  if (inDialog) {
    const len = collections[collection].length;
    inspect((viewerReturnIndex + dir + len) % len, dir);
  } else {
    stepArtwork(dir);
  }
}, {passive:false});

window.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (dialog.open && !artwork.hidden) {
    if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      setArtworkZoom(zoomScale * 1.35, null, null, true);
      return;
    }
    if (event.key === '-') {
      event.preventDefault();
      setArtworkZoom(zoomScale / 1.35, null, null, true);
      return;
    }
    if (event.key === '0') {
      event.preventDefault();
      resetMagnify(true);
      return;
    }
  }
  if (event.shiftKey) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  const dir = event.key === 'ArrowLeft' ? -1 : 1;
  if (dialog.open) {
    event.preventDefault();
    const len = collections[collection].length;
    inspect((viewerReturnIndex + dir + len) % len, dir);
    return;
  }
  if (!catalogReady()) return;
  event.preventDefault();
  stepArtwork(dir);
});

// Universal touch pinch-to-zoom, pan & double-tap inside Archive artwork dialog
const artTouchZoom = window.CirkularTouchZoom?.attach(
  dialog,
  () => (!artVideo.hidden ? artVideo : artwork),
  { minScale: 1, maxScale: 5, doubleTapScale: 2.6, pixelated: true }
) || null;

// Swipe left/right inside fullscreen dialog to cycle artworks without scrolling or rubber-banding the page
let fsTouchX = null;
let fsTouchY = null;
let fsSwiping = false;
dialog.addEventListener('touchstart', (e) => {
  if (magActive || artTouchZoom?.isZoomed()) {
    fsTouchX = null;
    fsTouchY = null;
    return;
  }
  if (e.touches.length === 1) {
    fsTouchX = e.touches[0].clientX;
    fsTouchY = e.touches[0].clientY;
    fsSwiping = false;
  } else {
    fsTouchX = null;
    fsTouchY = null;
  }
}, {passive: true});
dialog.addEventListener('touchmove', (e) => {
  if (fsTouchX === null || e.touches.length !== 1 || magActive || artTouchZoom?.isZoomed()) return;
  const dx = e.touches[0].clientX - fsTouchX;
  const dy = e.touches[0].clientY - fsTouchY;
  if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
    fsSwiping = true;
    e.preventDefault();
  }
}, {passive: false});
dialog.addEventListener('touchend', (e) => {
  if (fsTouchX === null || !e.changedTouches.length) return;
  const dx = e.changedTouches[0].clientX - fsTouchX;
  const dy = e.changedTouches[0].clientY - fsTouchY;
  fsTouchX = null;
  fsTouchY = null;
  if (magActive || artTouchZoom?.isZoomed() || artTouchZoom?.recentlyInteracted()) return;
  if (Math.abs(dx) >= 42 && Math.abs(dx) > Math.abs(dy) * 1.1) {
    lastTouchSwipe = performance.now();
    const len = collections[collection].length;
    inspect((viewerReturnIndex + (dx < 0 ? 1 : -1) + len) % len);
  }
  void fsSwiping;
}, {passive: true});
// Smooth zoom & drag-to-pan within the viewer container (click to zoom, pinch to zoom, drag to move)
let zoomScale = 1;
let magActive = false;
let panX = 0, panY = 0;
let dragStart = null;
let didPanDrag = false;
const MIN_ZOOM = 1;
const MAX_ZOOM = 5;
const CLICK_ZOOM = 2.4;

function clampPan(scale, x, y) {
  if (scale <= 1.01) return { x: 0, y: 0 };
  const stageW = artStage.clientWidth || window.innerWidth;
  const stageH = artStage.clientHeight || window.innerHeight;
  const baseW = artwork.offsetWidth || stageW;
  const baseH = artwork.offsetHeight || stageH;
  // Keep scaled image cleanly bounded inside the container on both axes
  const maxX = Math.abs(baseW * scale - stageW) * 0.5;
  const maxY = Math.abs(baseH * scale - stageH) * 0.5;
  return {
    x: Math.max(-maxX, Math.min(maxX, x)),
    y: Math.max(-maxY, Math.min(maxY, y)),
  };
}

function applyMagnify(animate = false) {
  magActive = zoomScale > 1.01;
  dialog.dataset.magnified = String(magActive);
  const muteBtn = dialog.querySelector('button[data-art="mute"]');
  if (muteBtn && collection === 'history') {
    muteBtn.setAttribute('aria-pressed', String(magActive));
    muteBtn.textContent = magActive ? 'unmagnify' : 'magnify';
  }
  artwork.style.transition = animate && !reducedMotion.matches
    ? 'transform 200ms cubic-bezier(.22, 1, .36, 1)'
    : 'none';
  if (!magActive) {
    artwork.style.transform = '';
    artwork.style.cursor = 'zoom-in';
    artwork.style.imageRendering = '';
    return;
  }
  artwork.style.imageRendering = 'pixelated';
  artwork.style.cursor = dragStart ? 'grabbing' : 'grab';
  artwork.style.transform = `translate(${panX}px, ${panY}px) scale(${zoomScale})`;
}

function setArtworkZoom(nextScale, clientX = null, clientY = null, animate = false) {
  const clampedScale = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextScale));
  if (clampedScale <= 1.01) {
    zoomScale = 1;
    panX = 0;
    panY = 0;
    applyMagnify(animate);
    return;
  }
  let targetX = panX;
  let targetY = panY;
  if (clientX !== null && clientY !== null) {
    const rect = artStage.getBoundingClientRect();
    const cx = clientX - (rect.left + rect.width * 0.5);
    const cy = clientY - (rect.top + rect.height * 0.5);
    const ratio = clampedScale / zoomScale;
    targetX = cx - (cx - panX) * ratio;
    targetY = cy - (cy - panY) * ratio;
  }
  zoomScale = clampedScale;
  const bounded = clampPan(zoomScale, targetX, targetY);
  panX = bounded.x;
  panY = bounded.y;
  applyMagnify(animate);
}

function resetMagnify(animate = false) {
  zoomScale = 1;
  magActive = false;
  panX = 0;
  panY = 0;
  dragStart = null;
  didPanDrag = false;
  applyMagnify(animate);
}

artwork.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch' || (e.button && e.button !== 0) || artwork.hidden) return;
  e.preventDefault();
  artwork.setPointerCapture?.(e.pointerId);
  didPanDrag = false;
  dragStart = {
    startClientX: e.clientX,
    startClientY: e.clientY,
    originX: panX,
    originY: panY,
  };
  if (magActive) applyMagnify(false);
});
artwork.addEventListener('pointermove', (e) => {
  if (!dragStart || e.pointerType === 'touch') return;
  const dx = e.clientX - dragStart.startClientX;
  const dy = e.clientY - dragStart.startClientY;
  if (!didPanDrag && Math.hypot(dx, dy) > 4) didPanDrag = true;
  if (!magActive) return;
  const bounded = clampPan(zoomScale, dragStart.originX + dx, dragStart.originY + dy);
  panX = bounded.x;
  panY = bounded.y;
  applyMagnify(false);
});
const endDrag = (e) => {
  if (!dragStart) return;
  const wasDrag = didPanDrag;
  const clientX = e?.clientX ?? null;
  const clientY = e?.clientY ?? null;
  dragStart = null;
  didPanDrag = false;
  if (!wasDrag && e?.type === 'pointerup') {
    if (magActive) {
      resetMagnify(true);
    } else {
      setArtworkZoom(CLICK_ZOOM, clientX, clientY, true);
    }
    return;
  }
  applyMagnify(false);
};
artwork.addEventListener('pointerup', endDrag);
artwork.addEventListener('pointercancel', endDrag);
window.addEventListener('resize', () => {
  if (dialog.open && magActive) {
    const bounded = clampPan(zoomScale, panX, panY);
    panX = bounded.x;
    panY = bounded.y;
    applyMagnify(false);
  }
});

// Full view toggle for embedded desktop web app & Mac widget
const isMacWidget = document.documentElement.classList.contains('mac-widget');
const isCompactMacWidget = () => isMacWidget && (window.innerWidth <= 280 || window.innerHeight <= 360);
let fullViewActive = false;

function reportMiniArchiveArt(open) {
  if (!isMacWidget || !window.webkit?.messageHandlers?.widgetArchiveArt) return;
  if (!open) {
    try { window.webkit.messageHandlers.widgetArchiveArt.postMessage({ open: false }); } catch {}
    return;
  }
  const isVideo = !artVideo.hidden;
  const w = isVideo ? artVideo.videoWidth : artwork.naturalWidth;
  const h = isVideo ? artVideo.videoHeight : artwork.naturalHeight;
  try {
    window.webkit.messageHandlers.widgetArchiveArt.postMessage({
      open: true,
      width: w || 0,
      height: h || 0,
    });
  } catch {}
}

artwork.addEventListener('load', () => {
  if (dialog.open && dialog.dataset.miniArt === 'true' && !artwork.hidden) {
    reportMiniArchiveArt(true);
  }
});
artVideo.addEventListener('loadedmetadata', () => {
  if (dialog.open && dialog.dataset.miniArt === 'true' && !artVideo.hidden) {
    reportMiniArchiveArt(true);
  }
});

function setFullView(on, notifyParent = true) {
  fullViewActive = Boolean(on);
  dialog.dataset.fullview = String(fullViewActive);
  if (notifyParent && window.self !== window.top) {
    try {
      if (typeof window.parent.__ckSetArchiveFullscreen === 'function') {
        window.parent.__ckSetArchiveFullscreen(fullViewActive);
        return;
      }
      window.parent.postMessage({ ckArchiveFullscreen: fullViewActive }, location.origin);
    } catch {}
  }
}

window.addEventListener('message', (e) => {
  if (e.origin !== location.origin) return;
  if (e.data?.ckExitArchiveFullscreen && dialog.open) {
    dialog.close();
  }
});

dialog.querySelectorAll('button[data-art]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.art === 'close') {
    if (fullViewActive) setFullView(false);
    dialog.close();
    return;
  }
  if (button.dataset.art === 'mute' && collection === 'history') {
    if (magActive) resetMagnify(true);
    else setArtworkZoom(CLICK_ZOOM, null, null, true);
    return;
  }
  if (button.dataset.art === 'upload') {
    uploadReturn = `#${collection}`;
    uploadReturnIndex = viewerReturnIndex;
    dialog.close();
    location.hash = 'upload';
    return;
  }
  const enabled = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', String(enabled));
  if (button.dataset.art === 'invert' && !artVideo.hidden && artVideo.dataset.color) {
    const position = artVideo.currentTime;
    const src = enabled ? artVideo.dataset.color : artVideo.dataset.treated;
    artVideo.src = src;
    artVideo.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(artVideo.duration) && artVideo.duration > 0) artVideo.currentTime = position % artVideo.duration;
    }, {once:true});
    artVideo.play().catch(() => {});
    download.href = src;
    const filename = src.startsWith('blob:') ? `cirkular-compost${enabled ? '-color' : ''}.${src.endsWith('#mp4') ? 'mp4' : 'webm'}` : src.split('/').pop();
    download.download = filename;
    return;
  }
  if (button.dataset.art === 'invert' && !artwork.hidden) {
    const treated = artwork.dataset.treated;
    if (!enabled) {
      ++colorRequest;
      clearViewerMuseumImage();
      artwork.src = treated;
      artwork.style.visibility = '';
      download.href = treated;
      download.download = treated.startsWith('data:') ? 'cirkular-archive.webp' : new URL(treated).pathname.split('/').pop();
      return;
    }
    if (artwork.dataset.source) {
      setColorArtwork(treated);
      return;
    }
  }
  dialog.dataset[button.dataset.art] = String(enabled);
}));
dialog.addEventListener('close', () => {
  ++colorRequest;
  clearViewerMuseumImage();
  artworkArrival?.cancel();
  artTouchZoom?.reset(false);
  const wasMiniArt = dialog.dataset.miniArt === 'true';
  dialog.dataset.miniArt = 'false';
  if (wasMiniArt) reportMiniArchiveArt(false);
  if (fullViewActive) setFullView(false);
  artVideo.pause();
  if (document.body.dataset.scene !== 'catalog' || strip.closest('.catalog').hidden) return;
  const index = viewerReturnIndex;
  centerSlide(index, 'instant');
  catalogCards()[index]?.focus({preventScroll: true});
});
let touchStart;
window.addEventListener('touchstart', event => {
  if (
    document.body.dataset.scene === 'catalog' &&
    !strip.closest('.catalog').hidden &&
    !dialog.open &&
    event.touches.length === 1 &&
    !event.target.closest('.catalog-pagination, .cirkular-back, nav')
  ) {
    touchStart = {
      x: event.touches[0].clientX,
      y: event.touches[0].clientY,
      scrollLeft: strip.scrollLeft,
      dragging: false,
      axis: null,
      time: event.timeStamp
    };
  } else {
    touchStart = null;
  }
}, { passive: true });
window.addEventListener('touchmove', event => {
  if (!touchStart || event.touches.length !== 1) {
    touchStart = null;
    return;
  }
  const dx = event.touches[0].clientX - touchStart.x;
  const dy = event.touches[0].clientY - touchStart.y;
  if (!touchStart.axis && Math.max(Math.abs(dx), Math.abs(dy)) >= 7) {
    touchStart.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
  }
  if (touchStart.axis === 'x') {
    touchStart.dragging = true;
    strip.scrollLeft = touchStart.scrollLeft - dx;
    syncSpatialCenterColor();
    if (event.cancelable) event.preventDefault();
  }
}, { passive: false });
window.addEventListener('touchend', event => {
  if (!touchStart || !event.changedTouches.length) return;
  const touch = event.changedTouches[0];
  const vertical = touchStart.y - touch.clientY;
  const horizontal = touchStart.x - touch.clientX;
  const wasDragging = touchStart.dragging;
  touchStart = null;

  if (wasDragging) {
    stripDragSuppressClick = true;
    setTimeout(() => { stripDragSuppressClick = false; }, 60);
    lastTouchSwipe = event.timeStamp;
    const nearest = nearestCatalogIndex();
    if (nearest !== selectedIndex) {
      centerSlide(nearest, 'smooth');
    } else if (Math.abs(horizontal) >= 32) {
      stepArtwork(Math.sign(horizontal));
    } else {
      centerSlide(selectedIndex, 'smooth');
    }
    return;
  }

  const delta = Math.abs(horizontal) > Math.abs(vertical) ? horizontal : vertical;
  if (Math.abs(delta) < 36) return;
  lastTouchSwipe = event.timeStamp;
  stepArtwork(Math.sign(delta));
}, { passive: true });
window.addEventListener('touchcancel', () => {
  if (touchStart?.dragging) centerSlide(nearestCatalogIndex(), 'smooth');
  touchStart = null;
}, { passive: true });
addEventListener('hashchange', showRoute);
renderCollection();
showRoute();
installCatalogUpload((src, color) => {
  localArt.add(src);
  if (color) localColor.set(src, color);
  collections.world.push(src);
  if (document.body.dataset.scene === 'upload') requestedContribution = true;
  if (document.body.dataset.scene === 'catalog' && collection === 'world') {
    const current = catalogCards().findIndex(card => card.hasAttribute('data-centered'));
    renderCollection();
    centerSlide(Math.max(0, current), 'instant');
  }
});
