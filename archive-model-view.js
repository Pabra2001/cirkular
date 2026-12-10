import { createArchiveModelRenderer, modelOrbit } from './archive-model-renderer.js?rev=edge-clearance';

const OPEN_MS = 400;
const ORBIT_MS = 7600;

export function createArchiveModelView(dialog, slot, reducedMotion) {
  const renderer = createArchiveModelRenderer();
  const {canvas} = renderer;
  const assets = new Map();
  let gallery, viewer, displayed, frame, sampleTime, pose, drag;
  let active = true;

  function orbit(entry, now) {
    const t = reducedMotion.matches ? 0 : now / ORBIT_MS * Math.PI * 2;
    return {
      x: reducedMotion.matches ? 0 : modelOrbit.x * Math.cos(t), y: modelOrbit.y * Math.sin(t),
      yaw: entry.yaw - .48 * Math.cos(t) + .065 * Math.sin(t),
      pitch: (entry.pitch ?? .10) + .18 * Math.sin(t), roll: (entry.roll ?? 0) + .045 * Math.cos(t),
      scale: 1 + modelOrbit.scale * Math.sin(t),
    };
  }

  function frameAt(now) {
    frame = 0;
    if (!displayed?.slot.isConnected || !canvas.clientWidth) return;
    if (viewer?.zoom) {
      const duration = viewer.fold?.duration ?? OPEN_MS;
      const elapsed = Math.min(duration, Math.max(0, viewer.zoom.currentTime ?? 0));
      const t = elapsed / duration;
      const settle = 1 - t * t * (3 - 2 * t);
      if (viewer.fold) {
        const { from, done } = viewer.fold;
        const rest = orbit(viewer.entry, now);
        const turn = Math.atan2(Math.sin(from.yaw - rest.yaw), Math.cos(from.yaw - rest.yaw));
        pose = {
          yaw: rest.yaw + turn * settle,
          x: rest.x + (from.x - rest.x) * settle,
          y: rest.y + (from.y - rest.y) * settle,
          pitch: rest.pitch + (from.pitch - rest.pitch) * settle,
          roll: rest.roll + (from.roll - rest.roll) * settle,
          scale: rest.scale + (from.scale - rest.scale) * settle,
        };
        renderer.draw(pose);
        if (t < 1) schedule();
        else done();
        return;
      }
      const next = orbit(viewer.entry, viewer.source.time + elapsed);
      pose = {...next, x: next.x * settle, y: next.y * settle,
        roll: (viewer.entry.roll ?? 0) + (next.roll - (viewer.entry.roll ?? 0)) * settle, scale: 1 + (next.scale - 1) * settle};
      renderer.draw(pose);
      if (t < 1) schedule();
      else cancelOpening();
      return;
    }
    if (!viewer) {
      sampleTime = now;
      pose = orbit(displayed.entry, now);
      renderer.draw(pose);
      if (!reducedMotion.matches) schedule();
    }
  }

  function schedule() {
    if (active && !frame) frame = requestAnimationFrame(frameAt);
  }

  function getAsset(entry) {
    if (!assets.has(entry.id)) {
      const asset = { mesh: null };
      assets.set(entry.id, asset);
      asset.ready = renderer.load(entry).then(mesh => {
        asset.mesh = mesh;
        sync();
        return mesh;
      }).catch(() => null);
    }
    return assets.get(entry.id);
  }

  function preview(entry) {
    const asset = getAsset(entry);
    asset.preview ??= asset.ready.then(mesh => mesh && renderer.preview(mesh, {
      x: 0, y: 0, yaw: entry.yaw, pitch: entry.pitch ?? .10, roll: entry.roll ?? 0, scale: 1,
    }, displayed && pose));
    return asset.preview;
  }

  function unmount() {
    displayed?.slot.removeAttribute('data-model-present');
    displayed = null;
    canvas.remove();
  }

  function sync() {
    const target = viewer || gallery;
    if (!target) {
      unmount();
      return;
    }
    if (target.entry === displayed?.entry && target.slot === displayed.slot) {
      schedule();
      return;
    }
    const { mesh } = getAsset(target.entry);
    if (!mesh) {
      unmount();
      return;
    }
    // Keep the gallery preview hidden while its canvas travels into the dialog.
    if (displayed?.slot !== viewer?.source?.slot) displayed?.slot.removeAttribute('data-model-present');
    displayed = target;
    renderer.use(mesh);
    renderer.setGreen(false);
    if (viewer) {
      dialog.dataset.archiveModel = '';
      slot.hidden = false;
    }
    target.slot.append(canvas);
    target.slot.dataset.modelPresent = target.entry.id;
    sampleTime = performance.now();
    pose = viewer?.source?.pose ?? orbit(target.entry, sampleTime);
    if (viewer && !viewer.source) pose = {...pose, x: 0, y: 0, roll: viewer.entry.roll ?? 0, scale: 1};
    renderer.draw(pose);
    if (viewer?.source && !reducedMotion.matches) {
      const from = viewer.source.bounds;
      const to = canvas.getBoundingClientRect();
      if (from.width && to.width && to.height) {
        dialog.style.setProperty('--model-opening-duration', `${OPEN_MS}ms`);
        dialog.dataset.modelOpening = '';
        viewer.zoom = canvas.animate([
          {transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`},
          {transform: 'none'},
        ], {duration: OPEN_MS, easing: 'cubic-bezier(.28,.12,.29,1)', fill: 'both'});
      }
    }
    schedule();
  }

  function present(entry, host) {
    gallery = entry && host ? {entry, slot:host} : null;
    if (!viewer) sync();
  }

  function capture(entry) {
    if (viewer || entry !== displayed?.entry || !canvas.isConnected || !pose) return null;
    const bounds = canvas.getBoundingClientRect();
    return bounds.width ? {bounds, pose, time: sampleTime, slot: displayed.slot} : null;
  }

  function open(entry, source) {
    viewer = {entry, source, slot};
    sync();
  }

  function fold(done) {
    if (!viewer || gallery?.entry !== viewer.entry || displayed !== viewer || !pose) return false;
    const home = gallery.slot;
    const from = canvas.getBoundingClientRect();
    home.dataset.modelPresent = viewer.entry.id;
    const to = home.getBoundingClientRect();
    if (!from.width || !to.width) {
      if (viewer.source?.slot !== home) home.removeAttribute('data-model-present');
      return false;
    }
    const duration = viewer.zoom ? Math.max(90, Math.min(OPEN_MS, viewer.zoom.currentTime ?? 0)) : OPEN_MS;
    cancelOpening();
    const bounds = canvas.getBoundingClientRect();
    const transform = rect => `translate(${rect.left - bounds.left}px, ${rect.top - bounds.top}px) scale(${rect.width / bounds.width}, ${rect.height / bounds.height})`;
    dialog.style.setProperty('--model-opening-duration', `${duration}ms`);
    dialog.dataset.modelOpening = 'closing';
    viewer.fold = { from: pose, done, home, duration };
    viewer.zoom = canvas.animate([{transform: transform(from)}, {transform: transform(to)}],
      {duration, easing: 'cubic-bezier(.71,0,.72,.88)', fill: 'both'});
    schedule();
    return true;
  }

  function cancelOpening() {
    viewer?.zoom?.cancel();
    if (viewer) viewer.zoom = undefined;
    delete dialog.dataset.modelOpening;
    dialog.style.removeProperty('--model-opening-duration');
  }

  function close() {
    if (!viewer) return;
    cancelOpening();
    viewer.source?.slot.removeAttribute('data-model-present');
    viewer.fold?.home.removeAttribute('data-model-present');
    viewer = null;
    drag = null;
    slot.hidden = true;
    delete dialog.dataset.archiveModel;
    sync();
  }

  function turn(dx, dy) {
    if (!viewer || viewer.zoom || displayed !== viewer) return;
    pose = {...pose, yaw: pose.yaw + dx * .0095, pitch: Math.max(-1.34, Math.min(1.34, pose.pitch + dy * .0095))};
    renderer.draw(pose);
  }

  slot.addEventListener('pointerdown', event => {
    if (!viewer || viewer.zoom || !event.isPrimary || event.button !== 0) return;
    slot.setPointerCapture(event.pointerId);
    drag = {id: event.pointerId, x: event.clientX, y: event.clientY};
  });
  slot.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return;
    turn(event.clientX - drag.x, event.clientY - drag.y);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  slot.addEventListener('lostpointercapture', () => { drag = null; });
  slot.addEventListener('keydown', event => {
    const move = {ArrowLeft: [-20,0], ArrowRight: [20,0], ArrowUp: [0,-20], ArrowDown: [0,20]}[event.key];
    if (!move) return;
    event.preventDefault();
    event.stopPropagation();
    turn(...move);
  });
  reducedMotion.addEventListener('change', () => {
    if (viewer?.zoom && reducedMotion.matches) cancelOpening();
    schedule();
  });
  new ResizeObserver(() => {
    if (viewer && pose && displayed === viewer) renderer.draw(pose);
  }).observe(slot);

  return {
    present, preview, capture, open, close, fold,
    setActive(value) {
      active = value;
      if (active) schedule();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    },
    setGreen(value) {
      if (viewer && displayed === viewer && pose) {
        renderer.setGreen(value);
        renderer.draw(pose);
      }
    },
  };
}
