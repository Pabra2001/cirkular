function expandFloatingArtwork(source, dialog, artwork, onFold) {
  if (!source || !source.naturalWidth) return null;
  const sourceRect = source.getBoundingClientRect();
  const target = artwork.getBoundingClientRect();
  if (!sourceRect.width || !sourceRect.height || !target.width || !target.height) return null;

  const targetScale = Math.min(target.width / source.naturalWidth, target.height / source.naturalHeight);
  const renderedTargetW = source.naturalWidth * targetScale;
  const renderedTargetH = source.naturalHeight * targetScale;
  const dx = (sourceRect.left + sourceRect.width / 2) - (target.left + target.width / 2);
  const dy = (sourceRect.top + sourceRect.height / 2) - (target.top + target.height / 2);
  const sx = sourceRect.width / renderedTargetW;
  const sy = sourceRect.height / renderedTargetH;

  const duration = onFold ? 300 : 360;
  const easing = 'cubic-bezier(.22, 1, .36, 1)';
  const restTransform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
  const fullTransform = 'translate3d(0px, 0px, 0) scale(1, 1)';

  dialog.style.setProperty('--mobile-opening-duration', `${duration}ms`);
  dialog.dataset.mobileOpening = onFold ? 'closing' : 'active';
  const visibility = source.style.visibility;
  source.style.visibility = 'hidden';

  let animation = artwork.animate(
    onFold
      ? [{ transform: fullTransform }, { transform: restTransform }]
      : [{ transform: restTransform }, { transform: fullTransform }],
    { duration, easing, fill: 'both' },
  );
  let cancelled = false;

  function cancel() {
    if (cancelled) return;
    cancelled = true;
    animation.cancel();
    source.style.visibility = visibility;
    delete dialog.dataset.mobileOpening;
    dialog.style.removeProperty('--mobile-opening-duration');
  }

  function complete() {
    if (cancelled) return;
    cancel();
    onFold?.();
  }

  function reverse(done) {
    if (cancelled) return false;
    const elapsed = Math.max(120, Math.min(duration, Number(animation.currentTime) || duration));
    const from = getComputedStyle(artwork).transform;
    animation.cancel();
    onFold = done;
    dialog.dataset.mobileOpening = 'closing';
    dialog.style.setProperty('--mobile-opening-duration', `${elapsed}ms`);
    animation = artwork.animate([{ transform: from }, { transform: restTransform }], {
      duration: elapsed,
      easing,
      fill: 'both',
    });
    animation.finished.then(complete, () => {});
    return true;
  }

  animation.finished.then(complete, () => {});
  return { cancel, reverse };
}

export function createMobileArchiveFloating(stage, reducedMotion, onSelection, onOpen, onModelFocus) {
  const lanes = new Map();
  let cards = [];
  let position = 0;
  let activeCard;
  let frame = 0;
  let gesture;
  let smoothedTilt = 0;

  const wrap = index => ((index % cards.length) + cards.length) % cards.length;
  const pitch = () => stage.clientWidth * 0.90;

  function laneFor(index) {
    if (lanes.has(index)) return lanes.get(index);
    const card = cards[wrap(index)];
    const color = card.querySelector('.card-color');
    const green = card.querySelector('.card-green');
    const image = new Image();
    image.alt = '';
    if (color && (!color.complete || color.naturalWidth)) {
      image.addEventListener('error', () => { image.src = green.src; }, { once: true });
      image.src = color.src;
    } else {
      image.src = green.src;
    }
    const lane = document.createElement('div');
    lane.className = 'archive-mobile-floating-lane';
    lane.dataset.slot = String(index);
    lane.setAttribute('aria-hidden', 'true');
    lane.append(image);
    stage.append(lane);
    lanes.set(index, lane);
    return lane;
  }

  function draw(tiltDeg = 0) {
    if (!cards.length || !stage.clientWidth) return;
    const near = Math.round(position);
    const spacing = pitch();
    const buffer = cards.length > 1 ? 1 : 0;
    const effectiveTilt = reducedMotion.matches ? 0 : tiltDeg;

    for (const [index, lane] of lanes) {
      if (Math.abs(index - near) <= buffer) continue;
      lane.remove();
      lanes.delete(index);
    }

    for (let index = near - buffer; index <= near + buffer; index++) {
      const lane = laneFor(index);
      const offset = index - position;
      const dist = Math.min(1, Math.abs(offset));
      const tx = offset * spacing;
      const scale = 1 - 0.08 * dist;
      const opacity = 1 - 0.72 * dist;

      lane.style.transform = `translate3d(${tx.toFixed(2)}px, 0, 0) scale(${scale.toFixed(4)})`;
      lane.style.opacity = opacity.toFixed(3);
      lane.style.zIndex = index === near ? '2' : '1';

      const img = lane.firstElementChild;
      if (img) {
        if (Math.abs(effectiveTilt) > 0.04) {
          img.style.transform = `perspective(1100px) rotateY(${effectiveTilt.toFixed(2)}deg)`;
        } else if (img.style.transform) {
          img.style.removeProperty('transform');
        }
      }
    }

    const index = wrap(near);
    onModelFocus?.(index, lanes.get(near));
    if (cards[index] === activeCard) return;
    activeCard = cards[index];
    stage.dataset.active = String(index);
    onSelection(index);
  }

  function settle(target, velocity = 0, instant = false) {
    cancelAnimationFrame(frame);
    frame = 0;
    const from = position;
    const travel = target - from;
    const startTilt = smoothedTilt;
    if ((!travel && Math.abs(startTilt) < 0.05) || instant || reducedMotion.matches) {
      position = target;
      smoothedTilt = 0;
      draw(0);
      return;
    }
    const start = performance.now();
    const duration = Math.max(220, Math.min(400, 220 + Math.abs(travel) * 140));
    const clampedVel = Math.max(-0.004, Math.min(0.004, velocity));

    function tick(now) {
      frame = 0;
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      // Critically-damped ease-out with smooth momentum carry from drag release
      const easeOut = 1 - Math.pow(1 - t, 3);
      const momentum = travel ? Math.max(-0.35, Math.min(0.85, (clampedVel * duration) / travel)) : 0;
      const blended = easeOut + momentum * t * Math.pow(1 - t, 2);
      position = t === 1 ? target : from + travel * Math.min(1.015, blended);
      // Smoothly return any velocity-coupled tilt dead-flat to 0deg as the plate lands
      smoothedTilt = t === 1 ? 0 : startTilt * Math.pow(1 - t, 2.4);
      draw(smoothedTilt);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  function setCards(next, index) {
    if (cards.length === next.length && cards.every((card, i) => card === next[i])) return;
    cancelAnimationFrame(frame);
    frame = 0;
    gesture = undefined;
    smoothedTilt = 0;
    lanes.clear();
    stage.replaceChildren();
    cards = next;
    activeCard = undefined;
    position = cards.length ? wrap(index) : 0;
    draw(0);
  }

  function goTo(index, instant) {
    if (!cards.length) return;
    const near = Math.round(position);
    const distance = wrap(index - near);
    settle(near + (distance > cards.length / 2 ? distance - cards.length : distance), 0, instant);
  }

  function step(offset) {
    if (cards.length > 1) settle(Math.round(position) + offset);
  }

  function trackDrag(now) {
    frame = 0;
    if (!gesture) return;
    const elapsed = Math.max(1, Math.min(32, now - gesture.renderedAt));
    gesture.velocity = (gesture.target - position) / elapsed;
    position = gesture.target;
    gesture.renderedAt = now;
    // Subtle velocity-coupled lean (max ±4deg) only while actively dragging
    const targetTilt = Math.max(-4, Math.min(4, -gesture.velocity * 1500));
    smoothedTilt = smoothedTilt * 0.65 + targetTilt * 0.35;
    draw(smoothedTilt);
  }

  function openArtwork() {
    if (!cards.length || !Number.isInteger(position)) return;
    const source = lanes.get(position)?.firstElementChild;
    onOpen(wrap(position), (dialog, artwork) => expandFloatingArtwork(source, dialog, artwork));
  }

  stage.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || !cards.length) return;
    cancelAnimationFrame(frame);
    frame = 0;
    stage.setPointerCapture(event.pointerId);
    gesture = {
      x: event.clientX, y: event.clientY, from: position, target: position,
      pointer: event.pointerId, renderedAt: performance.now(), velocity: 0,
    };
  });

  stage.addEventListener('pointermove', event => {
    if (gesture?.pointer !== event.pointerId || cards.length < 2) return;
    const dx = gesture.x - event.clientX;
    const dy = gesture.y - event.clientY;
    gesture.dragged ||= Math.abs(dx) > 7 && Math.abs(dx) > Math.abs(dy);
    if (!gesture.dragged) return;
    gesture.target = gesture.from + dx / pitch();
    if (!frame) frame = requestAnimationFrame(trackDrag);
  });

  function release(event) {
    if (gesture?.pointer !== event.pointerId) return;
    const dx = gesture.x - event.clientX;
    const origin = Math.round(gesture.from);
    const nearest = Math.round(gesture.target);
    const velocity = performance.now() - gesture.renderedAt < 70 ? gesture.velocity : 0;
    const lane = lanes.get(origin);
    const hit = lane?.firstElementChild;
    const rect = hit?.getBoundingClientRect();
    const moved = gesture.dragged;
    gesture = undefined;
    if (event.type === 'pointerup' && !moved && rect &&
        event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom) {
      openArtwork();
      return;
    }
    const flick = event.type === 'pointerup' && moved && Math.abs(dx) > 35 && nearest === origin;
    settle(flick ? origin + Math.sign(dx) : nearest, velocity);
  }

  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('lostpointercapture', release);
  stage.addEventListener('keydown', event => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    openArtwork();
  });
  reducedMotion.addEventListener('change', () => draw(0));
  new ResizeObserver(() => draw(0)).observe(stage);

  return {
    setCards, goTo, step,
    setActive(active) {
      if (!active && (frame || Math.abs(smoothedTilt) > 0.01)) {
        settle(Math.round(position), 0, true);
      }
    },
    fold(dialog, artwork, done) {
      return expandFloatingArtwork(lanes.get(position)?.firstElementChild, dialog, artwork, done);
    },
  };
}
