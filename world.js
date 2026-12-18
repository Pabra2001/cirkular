import { installCatalogUpload } from './catalog-upload.js?rev=brand-green';
import { prepareArchiveDither, drawArchiveGreen, drawArchiveColor } from './archive-color-dither.js?rev=stable-color';

import { ARCHIVE_MODEL_LIMIT, archiveModels } from './archive-model-catalog.js?rev=met-3d';
import { createDesktopArchiveMotion } from './archive-desktop-motion.js?rev=continuous';

const green = getComputedStyle(document.documentElement).getPropertyValue('--cirkular-green-rgb').trim().split(/\s+/).map(Number);

const scenes = [...document.querySelectorAll('[data-scene]')];
const video = document.querySelector('.opening video');
if (new URLSearchParams(location.search).has('embed')) document.body.dataset.embed = '';
const entry = document.querySelector('.catalog-entry');
const strip = document.querySelector('#catalog-strip');
const archiveFeedState = document.querySelector('#archive-feed-state');
const catalogStage = strip.closest('.catalog-stage');
const desktopCanvas = catalogStage.querySelector('.desktop-reel-canvas');
const desktopCredit = catalogStage.querySelector('.desktop-reel-credit');
const desktopModelSlot = catalogStage.querySelector('.archive-desktop-model');
const mobileStage = catalogStage.querySelector('.archive-mobile-floating');
const mobilePointer = matchMedia('(hover: none) and (pointer: coarse)');
const desktopPointer = matchMedia('(hover: hover) and (pointer: fine)');
const compactArchive = document.documentElement.classList.contains('app-embedded');
const isOverviewArchive = new URLSearchParams(location.search).get('embed') === 'overview';
const spatialArchive = !isOverviewArchive && !document.documentElement.classList.contains('portfolio-embedded');
let desktopReel;
let mobileFloating;
let archivePaneVisible = true;
const archiveIsActive = () => archivePaneVisible && !document.hidden;

function usesMobileFloating() {
  return spatialArchive && (compactArchive || mobilePointer.matches) && collection === 'history' && Boolean(mobileFloating);
}

function usesDesktopReel() {
  return spatialArchive && !compactArchive && desktopPointer.matches && collection === 'history' && Boolean(desktopReel);
}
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
const modelViewerSlot = dialog.querySelector('.archive-model-inspect');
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
const museumWorkerJobs = new Map();
const localModels = new Map();
let modelView, modelViewPromise, modelRequest;
let museumWorker;

function getMuseumWorker() {
  if (museumWorker !== undefined) return museumWorker;
  museumWorker = null;
  if (!window.Worker || !window.OffscreenCanvas || !window.createImageBitmap) return museumWorker;
  try {
    museumWorker = new Worker(new URL('./archive-dither-worker.js?rev=stable-color', import.meta.url), { type: 'module' });
    museumWorker.addEventListener('message', ({ data }) => {
      museumWorkerJobs.get(data.url)?.(data);
      museumWorkerJobs.delete(data.url);
    });
    museumWorker.addEventListener('error', () => {
      museumWorker.terminate();
      museumWorker = null;
      for (const resolve of museumWorkerJobs.values()) resolve();
      museumWorkerJobs.clear();
    });
  } catch {}
  return museumWorker;
}

function readDitherBlob(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(reader.result));
    reader.addEventListener('error', () => reject(reader.error));
    reader.readAsDataURL(blob);
  });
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

async function ditherMuseumArtwork(url) {
  try {
    const worker = getMuseumWorker();
    let rendered;
    if (worker) {
      rendered = await new Promise(resolve => {
        museumWorkerJobs.set(url, resolve);
        worker.postMessage({ url, green });
      });
      if (rendered?.unavailable) return null;
    }

    let limeUrl, colorUrl;
    if (rendered?.color) {
      [limeUrl, colorUrl] = await Promise.all([readDitherBlob(rendered.lime), readDitherBlob(rendered.color)]);
    } else {
      const image = await loadImageWithTimeout(url, 6000);
      if (!image) return null;
      const canvas = document.createElement('canvas');
      const pixels = prepareArchiveDither(canvas, image);
      drawArchiveGreen(canvas, pixels, green);
      limeUrl = canvas.toDataURL('image/webp', 0.85);
      drawArchiveColor(canvas, pixels);
      colorUrl = canvas.toDataURL('image/png');
    }
    return { limeUrl, colorUrl };
  } catch {
    return null;
  }
}

const SEEN_STORAGE_KEY = 'ck_archive_seen';
const MAX_SEEN_IDS = 650;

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

function markArchiveReady() {
  window.__ckArchiveReady = true;
  window.dispatchEvent(new CustomEvent('ck-archive-ready'));
  if (document.documentElement.classList.contains('portfolio-embedded')) {
    requestAnimationFrame(() => window.parent.postMessage({ type: 'cirkular-portfolio-ready', surface: 'archive' }, '*'));
  }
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
    const reqTimeout = isOverviewArchive ? 12000 : 9000;
    const items = [];
    let fetchedModels = [];
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const seen = new Set(readSeenIds());
      const encoded = [...seen].reverse().map(encodeURIComponent).join('%2C');
      const exclude = encoded.length > 12000 ? encoded.slice(0, encoded.lastIndexOf('%2C', 12000)) : encoded;
      const modelFlag = '';
      const query = `/api/history?exclude=${exclude}&t=${Date.now()}${modelFlag}`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), reqTimeout);
      try {
        const res = await fetch(query, { cache: 'no-store', signal: ctrl.signal });
        if (!res.ok) continue;
        const data = await res.json();
        if (gen !== archiveLoadGen) return;
        if (!Array.isArray(data?.items)) continue;
        fetchedModels = [];
        const batchSrcs = new Set();
        const batchTitles = new Set();
        const latestSeen = new Set(readSeenIds());
        for (const item of data.items) {
          if (item?.medium === '3d' || item?.medium === 'sculpture') continue;
          const title = item?.title?.trim().toLowerCase();
          if (!item?.src || !item.id || !title || latestSeen.has(item.id) || latestSeen.has(item.workKey)
            || batchSrcs.has(item.src) || batchTitles.has(title)) continue;
          latestSeen.add(item.id);
          if (item.workKey) latestSeen.add(item.workKey);
          batchSrcs.add(item.src);
          batchTitles.add(title);
          items.push(item);
          if (items.length === 24) break;
        }
        if (items.length) break;
      } catch {}
      finally {
        clearTimeout(timer);
      }
    }
    if (gen !== archiveLoadGen) return;

    const firstModel = fetchedModels[0];
    if (firstModel && usesDesktopReel() && document.body.dataset.scene === 'catalog') {
      getModelView().then(view => view?.preview(firstModel)).catch(() => {});
    }

    const loadedIds = [];
    const registerItem = (item, { limeUrl, colorUrl }) => {
      loadedIds.push(item.id);
      if (item.workKey) loadedIds.push(item.workKey);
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
        url: item.url || '',
      });
    };

    // Load and dither the full gallery in a single parallel batch so every card arrives at once
    // with zero partial 3-card flashes, zero late pop-ins, and zero repeated artworks.
    const TARGET_CARDS = 20 - fetchedModels.length;
    const CONCURRENCY = 10;
    const results = new Array(items.length).fill(null);
    let nextIdx = 0;
    let readyCount = 0;

    async function worker() {
      while (nextIdx < items.length) {
        if (gen !== archiveLoadGen || readyCount >= TARGET_CARDS) return;
        const i = nextIdx++;
        const item = items[i];
        const preview = await ditherMuseumArtwork(item.src);
        if (gen !== archiveLoadGen) return;
        if (preview) {
          results[i] = { item, preview };
          readyCount += 1;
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

    const modelPosters = await Promise.all(fetchedModels.map(item =>
      item.gltf ? ditherMuseumArtwork(`/api/history?img=${encodeURIComponent(item.poster)}`) : null
    ));
    if (gen !== archiveLoadGen) return;
    for (const [index, item] of fetchedModels.entries()) {
      const preview = modelPosters[index];
      const src = item.greenPoster || preview?.limeUrl || item.poster;
      if (!src || seenLime.has(src)) continue;
      seenLime.add(src);
      localModels.set(src, item);
      localArt.add(src);
      localColor.set(src, preview?.colorUrl || item.poster);
      if (item.gltf) loadedIds.push(item.id);
      localRawSrc.set(src, item.poster);
      localMeta.set(src, item);
      fullBatch.splice(Math.min(2 + 4 * index, fullBatch.length), 0, src);
    }

    if (fullBatch.length) {
      const cards = buildCollectionCards('history', fullBatch);
      // Decode both layers before replacing the current strip, including on refresh.
      const images = cards.flatMap(card => [...card.querySelectorAll('img')]);
      await Promise.all(images.map(image => image.decode().catch(() => {})));
      if (gen !== archiveLoadGen) return;

      for (const src of collections.history) {
        if (!localMeta.has(src) || seenLime.has(src)) continue;
        localArt.delete(src);
        localColor.delete(src);
        localRawSrc.delete(src);
        localSourceUrl.delete(src);
        localMeta.delete(src);
        localModels.delete(src);
      }
      collections.history = fullBatch;
      recordSeenIds(loadedIds);
      archiveFeedState.dataset.empty = 'false';
      archiveFeedState.hidden = true;
      if (document.body.dataset.scene === 'catalog' && collection === 'history') {
        renderCollection(cards);
        const firstModel = fullBatch.findIndex(src => localModels.has(src));
        centerSlide(firstModel < 0 ? Math.min(2, fullBatch.length - 1) : firstModel, 'instant');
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
    } else {
      archiveFeedState.dataset.empty = 'true';
      archiveFeedState.hidden = collection !== 'history';
    }
  } catch {
    if (gen === archiveLoadGen) {
      archiveFeedState.dataset.empty = 'true';
      archiveFeedState.hidden = collection !== 'history';
    }
  } finally {
    if (gen === archiveLoadGen) {
      archiveLoading = false;
      markArchiveReady();
    }
  }
}

archiveFeedState.querySelector('button').addEventListener('click', () => loadFreshMuseumHistory({ isRefresh: true }));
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
  if (activeRoute !== 'catalog' || entering) {
    focusVideo.pause();
    showGalleryModel(null);
  }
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

function buildCollectionCards(name, items) {
  // Only add wrap-around edge clones when the gallery has >= 5 unique items so small sets never repeat visible artworks
  const buffer = items.length < 5 ? 0
    : name === 'history' && spatialArchive && !compactArchive && desktopPointer.matches ? 3 : 2;
  const positions = Array.from({ length: items.length + buffer * 2 }, (_, index) => index - buffer);
  return positions.map(position => {
    const itemIndex = (position + items.length) % items.length;
    const isEdge = position < 0 || position >= items.length;
    const src = localArt.has(items[itemIndex]) ? items[itemIndex] : `https://prnce.pages.dev/cirkular-world/media/${items[itemIndex]}`;
    const moving = !localModels.has(src) && ((localArt.has(src) && !src.startsWith('data:image/')) || src.endsWith('.mp4'));
    const button = document.createElement('button');
    button.type = 'button';
    button.tabIndex = -1;
    if (!isEdge) button.dataset.catalogItem = '';
    const model = localModels.get(src);
    if (model) button.dataset.modelId = model.id;
    button.setAttribute('aria-label', `Inspect ${name} artwork ${itemIndex + 1}`);
    if (name === 'world' && !localArt.has(src) && !isEdge) button.dataset.focusSrc = src.replace('.mp4', '-full.mp4');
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
      const colorSrc = localColor.get(src) || (!localRawSrc.has(src) && name === 'history' ? src.replace(/(?:-lime)?\.webp$/, '-color.webp') : '');
      if (colorSrc) {
        const colorImg = new Image();
        colorImg.alt = '';
        colorImg.className = 'card-color';
        colorImg.src = colorSrc;
        colorImg.setAttribute('aria-hidden', 'true');
        button.append(colorImg);
      }
    }
    button.addEventListener('click', () => {
      if (stripDragSuppressClick) return;
      if (usesDesktopReel()) {
        if (!isEdge && itemIndex === selectedIndex && desktopReel.pose(itemIndex)) inspect(itemIndex);
        return;
      }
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
  });
}

function renderCollection(cards = buildCollectionCards(collection, collections[collection])) {
  strip.dataset.collection = collection;
  strip.replaceChildren(...cards);
  syncMobileFloating();
  const count = collections[collection].length;
  if (!count) {
    catalogStage.removeAttribute('data-desktop-reel');
    desktopCanvas.hidden = desktopCredit.hidden = true;
    return;
  }
  mainDotPill?.setCount(count);
  if (usesMobileFloating()) mainDotPill?.sync(selectedIndex);
  fsDotPill?.setCount(count);
}

let viewerReturnIndex;
let artworkArrival;
let artworkUnfold;

function setColorArtwork() {
  const url = artwork.dataset.source;
  if (!url) return;
  artwork.src = url;
  download.href = url;
  if (url.startsWith('data:image/png')) download.download = 'cirkular-archive-color.png';
  else if (url.startsWith('data:')) download.download = 'cirkular-archive-color.webp';
  else download.download = new URL(url, location.href).pathname.split('/').pop();
}
function inspect(itemIndex, direction = 0, openFromFloating) {
  const changed = viewerReturnIndex !== itemIndex;
  viewerReturnIndex = itemIndex;
  const items = collections[collection];
  const file = collection === 'world'
    ? items[itemIndex].replace('.mp4', '-full.mp4')
    : items[itemIndex];
  const src = localArt.has(file) ? file : `https://prnce.pages.dev/cirkular-world/media/${file}`;
  const model = localModels.get(src);
  const modelPose = model && modelView?.capture(model);
  modelView?.close();
  const moving = !model && ((localArt.has(src) && !src.startsWith('data:image/')) || src.endsWith('.mp4'));
  const wasOpen = dialog.open;
  artworkUnfold?.cancel();
  artworkUnfold = undefined;
  const pose = !wasOpen && !moving && !model && usesDesktopReel() && !reducedMotion.matches
    ? desktopReel.pose(itemIndex) : null;
  const keepInvert = wasOpen
    ? dialog.querySelector('button[data-art="invert"]')?.getAttribute('aria-pressed') === 'true'
    : true;
  const colorSrc = localColor.get(src) || (!localRawSrc.has(src) && collection === 'history' ? src.replace(/(?:-lime)?\.webp$/, '-color.webp') : '');
  artVideo.pause();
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
  download.textContent = 'download';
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
        setColorArtwork();
      } else if (moving && artVideo.dataset.color) {
        artVideo.src = artVideo.dataset.color;
        artVideo.play().catch(() => {});
      }
      continue;
    }
    control.setAttribute('aria-pressed', 'false');
    dialog.dataset[control.dataset.art] = 'false';
  }
  const paneShift = setFullView(true);
  if (paneShift && !wasOpen) {
    if (pose) pose.columns = pose.columns.map((value, i) => value + (i % 3 === 0 ? paneShift.x : paneShift.y));
    if (modelPose) {
      const {left, top, width, height} = modelPose.bounds;
      modelPose.bounds = {left: left + paneShift.x, top: top + paneShift.y, width, height};
    }
  }
  artworkArrival?.cancel();
  if (pose) dialog.dataset.archiveUnfold = '';
  if (!dialog.open) dialog.showModal();
  if (model) {
    download.href = model.download;
    if (model.gltf) {
      download.removeAttribute('download');
      download.textContent = 'source';
    }
    else download.download = `${model.id.replace('model:', '')}.glb`;
    if (modelView) modelView.open(model, modelPose);
    else getModelView().then(view => {
      if (dialog.open && viewerReturnIndex === itemIndex && collections[collection][itemIndex] === src) view?.open(model, modelPose);
    });
  }
  if (pose) artworkUnfold = desktopReel.unfold(dialog, artwork, pose);
  if (!model && !wasOpen && !moving && !reducedMotion.matches && openFromFloating) {
    artworkUnfold = openFromFloating(dialog, artwork);
  }
  if (!model && !artworkUnfold && (!wasOpen || changed) && !reducedMotion.matches && !miniArt) {
    artworkArrival = artStage.animate([
      { opacity: .65, transform: direction ? `translateX(${direction * 16}px)` : 'translateY(12px)' },
      { opacity: 1, transform: 'none' },
    ], { duration: 280, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  }
  if (miniArt) reportMiniArchiveArt(true);
}
function selectCollection(next, startIndex = 2) {
  collection = next;
  archiveFeedState.hidden = next !== 'history' || archiveFeedState.dataset.empty !== 'true';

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
function createAppleDotPill(container, onSelect, onStep, visibleLimit = () => 7) {
  if (!container) return null;
  container.classList.add('cirkular-pagination');
  container.replaceChildren();

  const viewport = document.createElement('div');
  viewport.className = 'ck-dot-viewport';
  const track = document.createElement('div');
  track.className = 'ck-dot-track';
  viewport.appendChild(track);
  container.appendChild(viewport);

  const DOT_STEP = 14;
  const ACTIVE_W = 26;
  let count = 0;
  let activeIndex = 0;
  let hasInitialized = false;
  let cursor = 0;
  let vis = 0;
  let dots = [];
  let conveyorAnim = null;

  function fireHaptic() {
    try { window.webkit?.messageHandlers?.haptic?.postMessage(null); } catch {}
  }

  function setCount(n) {
    const next = Math.max(0, n | 0);
    const nextVis = next ? Math.min(next, Math.max(3, visibleLimit())) : 0;
    if (next === count && nextVis === vis && dots.length) return;
    count = next;
    vis = nextVis;
    hasInitialized = false;
    cursor = 0;
    track.replaceChildren();
    dots = [];
    if (!vis) {
      viewport.style.width = '0px';
      return;
    }
    const infinite = count > vis;
    viewport.style.width = (vis - 1) * DOT_STEP + ACTIVE_W + 'px';
    track.style.marginInlineStart = infinite ? `${-DOT_STEP}px` : '0px';
    container.removeAttribute('data-centered-pagination');

    // Render `vis` visible slots plus 1 off-edge staging dot on each side when infinite
    const startSlot = infinite ? -1 : 0;
    const endSlot = infinite ? vis : vis - 1;
    for (let slot = startSlot; slot <= endSlot; slot++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ck-dot';
      btn.dataset.slot = String(slot);
      if (slot < 0 || slot >= vis) {
        btn.setAttribute('aria-hidden', 'true');
        btn.tabIndex = -1;
      }
      btn.addEventListener('click', (e) => {
        if (didScrub) return;
        e.stopPropagation();
        const clickedSlot = Number(btn.dataset.slot);
        if (clickedSlot < 0 || clickedSlot >= vis) return;
        const offset = clickedSlot - cursor;
        const target = Number(btn.dataset.index);
        if (offset === 0) {
          const rect = container.getBoundingClientRect();
          onStep(e.clientX < rect.left + rect.width / 2 ? -1 : 1);
        } else {
          onSelect(target, offset, activeIndex);
        }
        fireHaptic();
      });
      track.appendChild(btn);
      dots.push(btn);
    }
    sync(activeIndex);
  }

  function shortestDelta(from, to, total) {
    let d = ((to - from) % total + total) % total;
    if (d > total / 2) d -= total;
    return d;
  }

  function sync(index) {
    if (!count) return;
    const nextIndex = ((index % count) + count) % count;
    const wantedVis = Math.min(count, Math.max(3, visibleLimit()));
    if (wantedVis !== vis) {
      activeIndex = nextIndex;
      setCount(count);
      return;
    }

    const infinite = count > vis;
    let shiftDir = 0;

    if (!hasInitialized) {
      hasInitialized = true;
      cursor = Math.min(nextIndex, Math.max(0, vis - 2));
    } else if (nextIndex !== activeIndex) {
      const delta = shortestDelta(activeIndex, nextIndex, count);
      if (!infinite) {
        cursor = nextIndex;
      } else {
        const leftEdge = 1;
        const rightEdge = vis - 2;
        const proposed = cursor + delta;
        if (delta > 0) {
          if (proposed <= rightEdge) {
            cursor = proposed;
          } else {
            cursor = rightEdge;
            shiftDir = 1;
          }
        } else if (delta < 0) {
          if (proposed >= leftEdge) {
            cursor = proposed;
          } else {
            cursor = leftEdge;
            shiftDir = -1;
          }
        }
      }
    }
    activeIndex = nextIndex;

    for (const btn of dots) {
      const slot = Number(btn.dataset.slot);
      const offset = slot - cursor;
      const target = ((activeIndex + offset) % count + count) % count;
      const isCurrent = slot === cursor;
      btn.dataset.index = String(target);
      if (slot >= 0 && slot < vis) {
        btn.setAttribute('aria-label', 'Go to artwork ' + (target + 1) + ' of ' + count);
        btn.setAttribute('aria-current', String(isCurrent));
      } else {
        btn.setAttribute('aria-current', 'false');
      }

      let scale = 1;
      if (slot < 0 || slot >= vis) {
        scale = 0.42;
      } else if (!isCurrent && infinite) {
        if (slot === 0 && cursor > 0) scale = 0.62;
        else if (slot === vis - 1 && cursor < vis - 1) scale = 0.62;
        else scale = 0.9;
      }
      btn.style.setProperty('--dot-scale', String(scale));
    }

    // Continuous conveyor slide when continuing past either edge (never resets or stalls!)
    if (shiftDir !== 0 && !reducedMotion.matches) {
      conveyorAnim?.cancel();
      conveyorAnim = track.animate([
        { transform: `translateX(${shiftDir * DOT_STEP}px)` },
        { transform: 'translateX(0px)' },
      ], { duration: 240, easing: 'cubic-bezier(.22, 1, .36, 1)' });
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

const mainPagination = document.querySelector('.catalog-pagination');
const mainDotPill = createAppleDotPill(
  mainPagination,
  (idx, offset, active) => {
    if (offset !== undefined) {
      if (usesMobileFloating()) {
        mobileFloating.step(offset);
        return;
      }
      if (moveDesktopNeighbor(active, offset)) return;
    }
    centerSlide(idx, reducedMotion.matches ? 'instant' : 'smooth');
  },
  (dir) => stepArtwork(dir),
  () => usesDesktopReel() ? 7 : usesMobileFloating() ? 5 : 7
);

function curveDesktopDots() {
  if (!usesDesktopReel()) return;
  const dots = mainPagination.querySelector('.ck-dot-viewport');
  if (!dots) return;
  const box = dots.getBoundingClientRect();
  const center = box.left + box.width / 2;
  dots.querySelectorAll('.ck-dot').forEach(button => {
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2 - center;
    button.style.setProperty('--desktop-dot-offset', (-.0016 * x * x) + 'px');
  });
}
mainPagination.addEventListener('transitionend', curveDesktopDots);

new ResizeObserver(() => {
  if (usesDesktopReel()) {
    syncSpatialCenterColor();
    return;
  }
  if (!usesMobileFloating() && strip.clientWidth && strip.querySelector('[data-centered]')) {
    centerSlide(selectedIndex, 'instant');
  }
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
const desktopMotion = createDesktopArchiveMotion(reducedMotion, syncSpatialCenterColor, position => {
  const cards = catalogCards();
  if (!cards.length) return;
  selectedIndex = ((position % cards.length) + cards.length) % cards.length;
  updateGalleryFocus(cards[selectedIndex], false);
});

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


function showGalleryModel(entry, slot) {
  modelRequest = entry && slot ? { entry, slot } : null;
  if (modelView) {
    modelView.present(entry, slot);
  } else if (modelRequest) {
    getModelView().then(view => {
      if (view && modelRequest) view.present(modelRequest.entry, modelRequest.slot);
    });
  }
}

function getModelView() {
  modelViewPromise ??= import('./archive-model-view.js?rev=unified-archive').then(({createArchiveModelView}) => {
    modelView = createArchiveModelView(dialog, modelViewerSlot, reducedMotion);
    modelView.setActive(archiveIsActive());
    return modelView;
  }).catch(() => null);
  return modelViewPromise;
}

function showMobileModel(index, lane) {
  const entry = localModels.get(collections.history[index]);
  if (!entry || !lane) {
    showGalleryModel(null);
    return;
  }
  let slot = lane.querySelector('.archive-mobile-model');
  if (!slot) {
    slot = document.createElement('div');
    slot.className = 'archive-mobile-model';
    lane.append(slot);
  }
  showGalleryModel(entry, slot);
}

function showDesktopModel(index) {
  const entry = localModels.get(collections.history[index]);
  const centered = entry && desktopReel.pose(index);
  if (!centered || dialog.open && document.body.dataset.scene !== 'catalog') {
    showGalleryModel(null);
    return;
  }
  const {columns} = centered;
  const stageBounds = catalogStage.getBoundingClientRect();
  const top = Math.min(...columns.filter((_, i) => i % 3 === 1));
  const bottom = Math.max(...columns.filter((_, i) => i % 3 === 2));
  Object.assign(desktopModelSlot.style, {
    left: `${columns[0] - stageBounds.left}px`,
    top: `${top - stageBounds.top}px`,
    width: `${columns.at(-3) - columns[0]}px`,
    height: `${bottom - top}px`,
  });
  showGalleryModel(entry, desktopModelSlot);
}

function selectFloatingArtwork(index) {
  selectedIndex = index;
  mainDotPill?.sync(index);
  const src = collections.history[index];
  const meta = localMeta.get(src);
  const link = desktopCredit.querySelector('a');
  const hadCredit = Boolean(link.firstElementChild.textContent);
  link.firstElementChild.textContent = meta?.title || `Archive · Plate ${index + 1}`;
  link.querySelector('.desktop-reel-artist').textContent = meta?.artist || '';
  link.title = [link.firstElementChild.textContent, meta?.artist].filter(Boolean).join(' — ');
  const url = meta?.url || localSourceUrl.get(src);
  if (url) link.href = url;
  else link.removeAttribute('href');
  if (hadCredit && !reducedMotion.matches) {
    link.getAnimations().forEach(animation => animation.cancel());
    link.animate([{ opacity: .45 }, { opacity: 1 }], { duration: 180 });
  }
}

function syncMobileFloating() {
  if (!mobileFloating) return;
  syncSpatialCenterColor();
  mobileFloating.setCards(usesMobileFloating() ? catalogCards() : [], selectedIndex);
  if (!usesMobileFloating() && !usesDesktopReel()) showGalleryModel(null);
}

function syncSpatialCenterColor() {
  const children = strip.children;
  const n = children.length;
  const desktop = usesDesktopReel() && n > 0;
  const mobile = usesMobileFloating() && n > 0;
  catalogStage.toggleAttribute('data-desktop-reel', desktop);
  catalogStage.toggleAttribute('data-mobile-floating', mobile);
  desktopCanvas.hidden = !desktop;
  desktopCredit.hidden = !desktop && !mobile;
  if (mobileStage) mobileStage.hidden = !mobile;
  strip.inert = mobile;
  if (mobile || !n || !strip.clientWidth) return;
  if (desktop) {
    const cards = catalogCards();
    const position = desktopMotion.position;
    const nearest = Math.round(position);
    desktopReel.draw(cards, position, index => {
      const src = collections.history[index];
      const meta = localMeta.get(src);
      return { title: meta?.title, artist: meta?.artist, url: meta?.url || localSourceUrl.get(src) };
    }, desktopModelSlot.dataset.modelPresent);
    showDesktopModel(((nearest % cards.length) + cards.length) % cards.length);
    return;
  }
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

if (spatialArchive) {
  function enableDesktopReel() {
    if (!desktopPointer.matches) {
      kickSpatialScroll();
      return;
    }
    if (!desktopReel) {
      import('./archive-desktop-reel.js?rev=continuous').then(({ createDesktopArchiveReel }) => {
        desktopReel ??= createDesktopArchiveReel(catalogStage, desktopCanvas, desktopCredit, index => {
          mainDotPill?.sync(index);
          requestAnimationFrame(curveDesktopDots);
        }, async index => {
          const entry = localModels.get(collections.history[index]);
          const preview = entry && await (await getModelView())?.preview(entry);
          if (preview) kickSpatialScroll();
          return preview;
        });
        if (catalogCards().length) centerSlide(selectedIndex, 'instant');
      }).catch(() => {});
    } else {
      kickSpatialScroll();
    }
  }
  new MutationObserver(syncSpatialCenterColor).observe(desktopModelSlot, {
    attributes: true, attributeFilter: ['data-model-present'],
  });
  if (!compactArchive) {
    desktopPointer.addEventListener('change', enableDesktopReel);
    if (desktopPointer.matches) enableDesktopReel();
  }

  async function enableMobileFloating() {
    if ((compactArchive || mobilePointer.matches) && !mobileFloating) {
      try {
        const { createMobileArchiveFloating } = await import('./archive-mobile-floating.js?rev=polish-2');
        mobileFloating ??= createMobileArchiveFloating(mobileStage, reducedMotion, selectFloatingArtwork, (index, openFromFloating) => {
          if (catalogReady()) inspect(index, 0, openFromFloating);
        }, () => {});
        mobileFloating.setActive(archiveIsActive());
      } catch {
        return;
      }
    }
    const index = selectedIndex;
    if (usesMobileFloating()) {
      pendingWrap = undefined;
      touchStart = null;
    }
    syncMobileFloating();
    if (catalogCards().length) centerSlide(index, 'instant');
  }

  if (mobileStage) {
    if (!compactArchive) mobilePointer.addEventListener('change', enableMobileFloating);
    if (compactArchive || mobilePointer.matches) enableMobileFloating();
  }
}

strip.addEventListener('click', event => {
  if (!event.detail || !usesDesktopReel()) return;
  event.stopImmediatePropagation();
  if (stripDragSuppressClick) return;
  const index = desktopReel.hitCenter(event.clientX, event.clientY);
  if (index !== null) inspect(index);
}, { capture: true });

strip.addEventListener('pointermove', event => {
  const overCenter = usesDesktopReel() && desktopReel.hitCenter(event.clientX, event.clientY) !== null;
  strip.toggleAttribute('data-center-hover', overCenter);
});
strip.addEventListener('pointerleave', () => strip.removeAttribute('data-center-hover'));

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
function syncArchiveActivity() {
  const active = archiveIsActive();
  modelView?.setActive(active);
  mobileFloating?.setActive(active);
  if (active) kickSpatialScroll();
  else if (usesDesktopReel()) desktopMotion.go(desktopMotion.destination, true);
}
document.addEventListener('visibilitychange', syncArchiveActivity);
window.addEventListener('message', event => {
  if (event.origin !== location.origin || event.source !== window.parent) return;
  if (event.data?.type === 'ck-shell-state') {
    archivePaneVisible = event.data.visible === true;
    syncArchiveActivity();
  } else if (event.data?.type === 'ck-pane-enter' && !reducedMotion.matches) {
    const target = usesMobileFloating() ? mobileStage : strip;
    target?.animate?.([
      { opacity: 0.72, transform: 'translate3d(0, 10px, 0) scale(0.975)' },
      { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
    ], { duration: 340, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  }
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

function desktopPitch() {
  const cards = catalogCards();
  return cards.length > 1 ? Math.max(1, cards[1].offsetLeft - cards[0].offsetLeft) : strip.clientWidth;
}

function desktopCopy(index, count) {
  return index + Math.round((desktopMotion.position - index) / count) * count;
}

function centerSlide(index, behavior) {
  pendingWrap = undefined;
  const cards = catalogCards();
  if (!cards.length) return;
  const norm = ((index % cards.length) + cards.length) % cards.length;
  if (usesMobileFloating()) {
    mobileFloating.goTo(norm, behavior === 'instant');
    return;
  }
  if (!strip.clientWidth) return;
  const card = cards[norm];
  if (!card) return;
  const motion = reducedMotion.matches ? 'instant' : behavior;
  if (usesDesktopReel()) {
    desktopMotion.go(desktopCopy(norm, cards.length), motion === 'instant');
    return;
  }
  selectedIndex = norm;
  strip.scrollTo({ left: catalogScrollTarget(card), behavior: motion });
  updateGalleryFocus(card);
  if (motion === 'instant') syncSpatialCenterColor();
  kickSpatialScroll();
}

function updateGalleryFocus(active, syncDots = true) {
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
  if (idx >= 0 && syncDots) mainDotPill?.sync(idx);
}

function moveDesktopNeighbor(active, offset) {
  if (!usesDesktopReel()) return false;
  const count = catalogCards().length;
  if (count > 1) desktopMotion.go(desktopCopy(active, count) + offset);
  return true;
}

function stepArtwork(direction) {
  const count = collections[collection].length;
  if (!count) return;
  const dir = direction >= 0 ? 1 : -1;
  if (usesMobileFloating()) {
    mobileFloating.step(dir);
    return;
  }
  const next = (selectedIndex + dir + count) % count;
  const wrapped = (dir > 0 && next === 0) || (dir < 0 && next === count - 1);
  if (usesDesktopReel()) {
    if (count > 1) desktopMotion.go(desktopMotion.destination + dir);
    return;
  }
  if (!usesDesktopReel() && wrapped && count >= 5 && !reducedMotion.matches) {
    // Seamless infinite wrap via the adjacent edge clone card, then snap silently to real index
    const allBtns = [...strip.children];
    const cloneBtn = dir > 0 ? allBtns[allBtns.length - 2] : allBtns[1];
    if (cloneBtn) {
      const left = catalogScrollTarget(cloneBtn);
      pendingWrap = { index: next, left };
      strip.scrollTo({ left, behavior: 'smooth' });
      kickSpatialScroll();
      selectedIndex = next;
      mainDotPill?.sync(next);
      return;
    }
  }
  centerSlide(next, reducedMotion.matches ? 'instant' : 'smooth');
}

// Track the desktop reel directly. Other collections retain their native scroll strip.
(() => {
  let dragging = false;
  let pointer;
  let reelPitch = 0;
  let startX = 0;
  let startScroll = 0;
  let moved = false;

  strip.addEventListener('pointerdown', (e) => {
    pendingWrap = undefined;
    if (!e.isPrimary || e.button !== 0 || (e.pointerType === 'touch' && !usesDesktopReel())) return;
    dragging = true;
    pointer = e.pointerId;
    moved = false;
    startX = e.clientX;
    startScroll = strip.scrollLeft;
    reelPitch = usesDesktopReel() && catalogCards().length > 1 ? desktopPitch() : 0;
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging || pointer !== e.pointerId) return;
    const dx = e.clientX - startX;
    if (!moved && Math.abs(dx) > 7) {
      moved = true;
      strip.classList.add('is-dragging');
      if (reelPitch) {
        strip.setPointerCapture(e.pointerId);
        desktopMotion.beginDrag();
      }
    }
    if (moved) {
      if (reelPitch) desktopMotion.move(-dx / reelPitch);
      else {
        strip.scrollLeft = startScroll - dx;
        syncSpatialCenterColor();
      }
    }
  });

  function release(e) {
    if (!dragging || pointer !== e.pointerId) return;
    dragging = false;
    strip.classList.remove('is-dragging');
    const dx = e.clientX - startX;
    if (moved) {
      stripDragSuppressClick = true;
      setTimeout(() => { stripDragSuppressClick = false; }, 60);
      if (reelPitch) {
        desktopMotion.finish();
        return;
      }
      const nearest = nearestCatalogIndex();
      if (nearest !== selectedIndex) {
        centerSlide(nearest, 'smooth');
      } else if (Math.abs(dx) >= 28) {
        stepArtwork(dx < 0 ? 1 : -1);
      } else {
        centerSlide(selectedIndex, 'smooth');
      }
    }
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  strip.addEventListener('lostpointercapture', release);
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
    },
    () => usesMobileFloating() ? 5 : 7
  );
  const style = document.createElement('style');
  style.textContent = [
    '.fs-dots{height:24px!important;margin:0!important;flex-shrink:0;pointer-events:auto;}',
    '.art-dialog .art-caption{display:flex;flex-direction:column;align-items:center;gap:12px;padding:12px 20px max(16px, calc(12px + max(env(safe-area-inset-bottom,0px), var(--app-safe-bottom,0px))))!important;text-align:center;max-width:92vw;margin-inline:auto;z-index:5;}',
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
  if (dialog.hasAttribute('data-artwork-closing')) {
    event.preventDefault();
    return;
  }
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
  if (inCatalog && usesDesktopReel() && catalogCards().length > 1) {
    if (!axis) return;
    if (event.deltaMode) stepArtwork(Math.sign(axis));
    else desktopMotion.scroll(axis / desktopPitch());
    return;
  }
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
  if (dialog.hasAttribute('data-artwork-closing')) return;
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
  () => dialog.hasAttribute('data-archive-model') ? null : (!artVideo.hidden ? artVideo : artwork),
  { minScale: 1, maxScale: 5, doubleTapScale: 2.6, pixelated: true }
) || null;

// Swipe left/right inside fullscreen dialog to cycle artworks without scrolling or rubber-banding the page
let fsTouchX = null;
let fsTouchY = null;
let fsSwiping = false;
dialog.addEventListener('touchstart', (e) => {
  if (dialog.hasAttribute('data-archive-model') || magActive || artTouchZoom?.isZoomed()) {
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
    const dir = dx < 0 ? 1 : -1;
    inspect((viewerReturnIndex + dir + len) % len, dir);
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
  if (localModels.has(collections[collection][viewerReturnIndex])) return;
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
        return window.parent.__ckSetArchiveFullscreen(fullViewActive);
      }
      window.parent.postMessage({ ckArchiveFullscreen: fullViewActive }, location.origin);
    } catch {}
  }
}

function requestArtworkClose() {
  if (!dialog.open || dialog.hasAttribute('data-artwork-closing')) return;
  if (reducedMotion.matches || !usesDesktopReel() && !usesMobileFloating()) {
    dialog.close();
    return;
  }
  dialog.dataset.artworkClosing = '';
  const done = () => {
    dialog.close();
    modelView?.close();
  };
  if (artworkUnfold?.reverse?.(done)) return;

  function fold() {
    if (!dialog.open || !dialog.hasAttribute('data-artwork-closing')) return;
    artworkUnfold?.cancel();
    centerSlide(viewerReturnIndex, 'instant');
    if (modelView?.fold(done)) return;
    if (!artwork.hidden && !dialog.hasAttribute('data-archive-model')) {
      const pose = usesDesktopReel() && desktopReel.pose(viewerReturnIndex);
      artworkUnfold = pose ? desktopReel.unfold(dialog, artwork, pose, done)
        : usesMobileFloating() && mobileFloating.fold(dialog, artwork, done);
      if (artworkUnfold) return;
    }
    done();
  }

  if (magActive) {
    resetMagnify(true);
    const zoom = artwork.getAnimations().find(animation => animation.transitionProperty === 'transform');
    if (zoom) {
      zoom.finished.then(fold, fold);
      return;
    }
  }
  fold();
}

dialog.addEventListener('cancel', event => {
  event.preventDefault();
  requestArtworkClose();
});

window.addEventListener('message', (e) => {
  if (e.origin !== location.origin) return;
  if (e.data?.ckExitArchiveFullscreen && dialog.open) {
    requestArtworkClose();
  }
});

dialog.querySelectorAll('button[data-art]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.art === 'close') {
    requestArtworkClose();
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
  if (button.dataset.art === 'invert' && dialog.hasAttribute('data-archive-model')) {
    modelView?.setGreen(enabled);
    return;
  }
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
      artwork.src = treated;
      download.href = treated;
      download.download = treated.startsWith('data:') ? 'cirkular-archive.webp' : new URL(treated).pathname.split('/').pop();
      return;
    }
    if (artwork.dataset.source) {
      setColorArtwork();
      return;
    }
  }
  dialog.dataset[button.dataset.art] = String(enabled);
}));
dialog.addEventListener('close', () => {
  delete dialog.dataset.artworkClosing;
  modelView?.close();
  artworkArrival?.cancel();
  artworkUnfold?.cancel();
  artworkUnfold = undefined;
  artTouchZoom?.reset(false);
  const wasMiniArt = dialog.dataset.miniArt === 'true';
  dialog.dataset.miniArt = 'false';
  if (wasMiniArt) reportMiniArchiveArt(false);
  if (fullViewActive) setFullView(false);
  artVideo.pause();
  if (document.body.dataset.scene !== 'catalog' || strip.closest('.catalog').hidden) return;
  const index = viewerReturnIndex;
  centerSlide(index, 'instant');
  const returnFocus = usesMobileFloating() ? mobileStage : catalogCards()[index];
  returnFocus?.focus({ preventScroll: true });
});
let touchStart;
window.addEventListener('touchstart', event => {
  if (
    document.body.dataset.scene === 'catalog' &&
    !strip.closest('.catalog').hidden &&
    !dialog.open &&
    event.touches.length === 1 &&
    !usesDesktopReel() &&
    !usesMobileFloating() &&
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
