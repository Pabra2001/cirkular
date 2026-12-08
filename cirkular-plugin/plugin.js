import {loopRecommendations} from './demo-loop.js?rev=sub-images-1';
import {demoListings} from './listings.js?rev=sub-images-1';

const downloadDialog = document.querySelector('dialog.install-dialog');

const preview = document.querySelector('.plugin-preview');
const root = preview.attachShadow({mode: 'open'});
root.append(preview.querySelector('template').content.cloneNode(true));

const lightbox = root.querySelector('#ck-lightbox');
let syncDemo = () => {};

function initPluginVisualizer(shadowRoot, {listings}) {
  const rail = shadowRoot.querySelector('.arrangement');
  const mark = shadowRoot.querySelector('.mark');
  const recommendations = shadowRoot.querySelector('#recommendations');
  const detail = shadowRoot.querySelector('#detail');
  const photoTiles = shadowRoot.querySelector('#photo-tiles');
  const lb = shadowRoot.querySelector('#ck-lightbox');
  const lbTitle = shadowRoot.querySelector('#lb-title');
  const lbPrice = shadowRoot.querySelector('#lb-price');
  const lbCount = shadowRoot.querySelector('#lb-count');
  const lbImg = shadowRoot.querySelector('#lb-img');
  const lbStrip = shadowRoot.querySelector('#lb-strip');
  const lbRecs = shadowRoot.querySelector('#lb-recs');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  let selected = -1;
  let activePhotoIdx = 0;
  let ringMotion = null;
  let tuckTimer = 0;
  let photoArrival;
  let detailArrival;

  function getPhotos(product) {
    if (!product) return [];
    if (Array.isArray(product.photos) && product.photos.length) return product.photos;
    return product.image ? [product.image] : [];
  }

  function clearTuckTimers() {
    clearTimeout(tuckTimer);
    photoTiles.classList.remove('is-stacking', 'is-tucking');
  }

  function renderPhotoTiles(product) {
    clearTuckTimers();
    if (detail.hidden || !product) {
      photoTiles.hidden = true;
      photoTiles.innerHTML = '';
      return;
    }
    const photos = getPhotos(product);
    if (photos.length < 2) {
      photoTiles.hidden = true;
      photoTiles.innerHTML = '';
      return;
    }
    photoTiles.hidden = false;
    photoTiles.innerHTML = '';
    photos.slice(0, 5).forEach((src, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'photo-tile';
      btn.setAttribute('aria-label', `${product.name} photo ${idx + 1} of ${photos.length}`);
      btn.style.setProperty('--tile-delay', `${idx * 45}ms`);
      btn.style.setProperty('--tile-idx', String(idx));
      btn.innerHTML = `<span class="photo-tile-visual"><img src="${src}" alt=""></span>`;
      btn.addEventListener('click', () => {
        btn.blur();
        activePhotoIdx = idx;
        openLightbox();
      });
      photoTiles.append(btn);
    });
  }

  function renderLightbox(direction = 0) {
    const product = listings[selected];
    if (!product) return;
    const photos = getPhotos(product);
    if (activePhotoIdx >= photos.length) activePhotoIdx = 0;
    lbTitle.textContent = product.name;
    lbPrice.textContent = product.price;
    lbCount.textContent = `${activePhotoIdx + 1} / ${photos.length}`;
    const src = photos[activePhotoIdx] || product.image;
    if (lbImg.getAttribute('src') !== src) {
      photoArrival?.cancel();
      lbImg.src = src;
      if (!reduce.matches && direction) {
        lbImg.decode().then(() => {
          if (!lb.open || lbImg.getAttribute('src') !== src) return;
          photoArrival = lb.querySelector('.lb-main').animate([
            { opacity: .65, transform: `translateX(${direction * 16}px)` },
            { opacity: 1, transform: 'none' },
          ], { duration: 280, easing: 'cubic-bezier(.22, 1, .36, 1)' });
        }, () => {});
      }
    }
    lbImg.alt = `${product.name} photo ${activePhotoIdx + 1}`;

    lbStrip.innerHTML = '';
    photos.slice(0, 8).forEach((src, idx) => {
      const t = document.createElement('button');
      t.type = 'button';
      t.className = 'lb-tile' + (idx === activePhotoIdx ? ' is-active' : '');
      t.setAttribute('aria-label', `Photo ${idx + 1}`);
      t.innerHTML = `<img src="${src}" alt="">`;
      t.addEventListener('click', () => {
        const direction = Math.sign(idx - activePhotoIdx);
        activePhotoIdx = idx;
        lbTouchZoom?.reset(false);
        renderLightbox(direction);
      });
      lbStrip.append(t);
    });

    lbRecs.innerHTML = '';
    listings.forEach((it, idx) => {
      const r = document.createElement('button');
      r.type = 'button';
      r.className = 'lb-rec' + (idx === selected ? ' is-active' : '');
      r.title = it.name;
      r.setAttribute('aria-label', `Switch to ${it.name}`);
      r.innerHTML = `<img src="${it.image}" alt="">`;
      r.addEventListener('click', () => {
        select(idx, false, false);
        activePhotoIdx = 0;
        lbTouchZoom?.reset(false);
        renderLightbox();
      });
      lbRecs.append(r);
    });
  }

  const lbTouchZoom = window.CirkularTouchZoom?.attach(
    lb,
    () => lbImg,
    { minScale: 1, maxScale: 4.5, doubleTapScale: 2.5 }
  ) || null;

  function openLightbox() {
    lbTouchZoom?.reset(false);
    if (!lb.open) lb.showModal();
    renderLightbox();
    syncDemo();
    requestAnimationFrame(() => lb.classList.add('is-open'));
  }

  function closeLightbox() {
    lbTouchZoom?.reset(false);
    photoArrival?.cancel();
    lb.classList.remove('is-open');
    setTimeout(() => {
      if (lb.open) lb.close();
      syncDemo();
    }, 220);
  }

  lb.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeLightbox();
  });
  shadowRoot.querySelector('#lb-close').addEventListener('click', closeLightbox);
  function stepPhoto(direction) {
    const len = getPhotos(listings[selected]).length;
    if (len < 2) return;
    lbTouchZoom?.reset(false);
    activePhotoIdx = (activePhotoIdx + direction + len) % len;
    renderLightbox(direction);
  }

  shadowRoot.querySelector('#lb-prev').addEventListener('click', () => stepPhoto(-1));
  shadowRoot.querySelector('#lb-next').addEventListener('click', () => stepPhoto(1));
  lb.addEventListener('click', (e) => {
    if (lbTouchZoom?.isZoomed() || lbTouchZoom?.recentlyInteracted()) return;
    if (
      e.target === lb ||
      e.target.classList.contains('lb-main') ||
      e.target.classList.contains('lb-bottom') ||
      e.target.classList.contains('lb-top')
    ) {
      closeLightbox();
    }
  });
  lb.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (getPhotos(listings[selected]).length < 2) return;
    e.preventDefault();
    stepPhoto(e.key === 'ArrowLeft' ? -1 : 1);
  });

  const buttons = listings.map((product, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'thumb';
    button.setAttribute('aria-controls', detail.id);
    const img = new Image();
    img.src = product.image;
    img.alt = '';
    button.append(img);
    button.addEventListener('click', () => select(selected === index ? -1 : index));
    recommendations.append(button);
    return button;
  });
  updateCue();

  mark.addEventListener('click', () => setOpen(recommendations.hidden));
  shadowRoot.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || lb.open || recommendations.hidden) return;
    if (selected >= 0) select(-1, true);
    else {
      setOpen(false);
      mark.focus();
    }
  });
  window.addEventListener('resize', stopMotion);
  reduce.addEventListener('change', stopMotion);

  return (featured) => {
    setOpen(true);
    if (featured !== undefined) select(featured, false, false);
  };

  function updateCue() {
    buttons.forEach((button, index) => {
      const suggested = selected < 0 && index === 0;
      const product = listings[index];
      button.toggleAttribute('data-suggested', suggested);
      button.toggleAttribute('data-picked', index === selected);
      button.setAttribute('aria-expanded', String(index === selected));
      button.setAttribute('aria-label', product.name + ', ' + product.price + (suggested ? ', suggested pick' : ''));
    });
  }

  function hideDetailWithTiles(restoreFocus, prevIdx) {
    if (!photoTiles.hidden && !reduce.matches) {
      photoTiles.classList.add('is-stacking');
      tuckTimer = setTimeout(() => {
        photoTiles.classList.add('is-tucking');
        tuckTimer = setTimeout(() => {
          photoTiles.hidden = true;
          photoTiles.innerHTML = '';
          photoTiles.classList.remove('is-stacking', 'is-tucking');
          detail.hidden = true;
          if (restoreFocus && prevIdx >= 0) buttons[prevIdx]?.focus({preventScroll: true});
        }, 170);
      }, 160);
    } else {
      photoTiles.hidden = true;
      photoTiles.innerHTML = '';
      detail.hidden = true;
      if (restoreFocus && prevIdx >= 0) buttons[prevIdx]?.focus({preventScroll: true});
    }
  }

  function select(index, restoreFocus = false, focusDetail = true) {
    const previous = selected;
    selected = index;
    activePhotoIdx = 0;
    ringMotion?.classList.remove('ring-travel');
    updateCue();

    const source = previous >= 0 ? previous : 0;
    if (index >= 0 && index !== source && !reduce.matches) {
      const target = buttons[index];
      const distance = buttons[source].offsetTop - target.offsetTop;
      target.style.setProperty('--ring-offset', `${distance}px`);
      target.classList.add('ring-travel');
      ringMotion = target;
    }

    if (selected < 0) {
      hideDetailWithTiles(restoreFocus, previous);
      return;
    }

    clearTuckTimers();
    detail.hidden = false;

    const product = listings[selected];
    const labels = product.labels ?? ['Listed size', 'Condition', 'Wash', 'Cut'];
    detail.innerHTML = `
      <div class="detail-top">
        <span class="card-source"><span class="card-brand" role="img" aria-label="Cirkular"></span><span class="meta">· Poshmark</span></span>
        <button class="close" type="button" aria-label="Close details">×</button>
      </div>
      <div class="product">
        <img src="${product.image}" alt="" title="Open photo gallery">
        <div>
          <span class="meta">Secondhand<span class="listing-label-suffix"> listing</span></span>
          <h2>${product.name}</h2>
          <strong>${product.price}</strong>
        </div>
      </div>
      <p class="why">${product.why}</p>
      <dl class="metrics">
        ${labels.map((label, i) => `<div><dt>${label}</dt><dd>${product.facts[i]}</dd></div>`).join('')}
      </dl>
      <p class="listing-note">Shipping and tax extra.</p>
      <a class="buy" href="${product.url}" target="_blank" rel="noopener">
        <span>View listing</span>
        <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 12 12 4M5 4h7v7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </a>`;

    const close = detail.querySelector('.close');
    close.addEventListener('click', () => select(-1, true));
    detail.querySelector('.product img')?.addEventListener('click', () => {
      activePhotoIdx = 0;
      openLightbox();
    });

    renderPhotoTiles(product);
    detailArrival?.cancel();
    if (focusDetail && index !== previous && !reduce.matches) {
      detailArrival = detail.animate([
        { opacity: .62, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'none' },
      ], { duration: 280, easing: 'cubic-bezier(.22, 1, .36, 1)' });
    }
    if (focusDetail) close.focus({preventScroll: true});
  }

  function setOpen(open) {
    mark.setAttribute('aria-expanded', String(open));
    rail.toggleAttribute('data-open', open);
    recommendations.hidden = !open;
    if (open) rail.classList.toggle('rail-reveal', !reduce.matches);
    else {
      clearTuckTimers();
      photoTiles.hidden = true;
      photoTiles.innerHTML = '';
      selected = -1;
      detail.hidden = true;
      updateCue();
      stopMotion();
    }
  }

  function stopMotion() {
    rail.classList.remove('rail-reveal');
  }
}

const openRecommendations = initPluginVisualizer(root, {listings: demoListings});

// Start interactive preview loop cleanly after the 2D canvas glide settles
(window.__ckCanvasReady || Promise.resolve()).then(() => {
  syncDemo = loopRecommendations(preview, root, openRecommendations, {
    blocked: () => downloadDialog.open || lightbox.open,
    showReducedPreview: true,
  });
});

downloadDialog.addEventListener('close', () => syncDemo());

document.querySelector('.download').addEventListener('click', () => {
  const a = document.createElement('a');
  a.href = '../cirkular-extension.zip';
  a.download = 'cirkular-extension.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();

  downloadDialog.showModal();
  syncDemo();
});
