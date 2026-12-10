const orbitDuration = 7600;
const orbitFrames = Array.from({ length: 33 }, (_, index) => {
  const phase = index * Math.PI / 16;
  const x = Math.cos(phase);
  const y = Math.sin(phase);
  return {
    transform: `translate3d(${24 * x}px, ${16 * y}px, ${35 * y + 12 * x}px)
      rotateY(${-30 * x + 5 * y}deg) rotateX(${9 * y}deg) rotateZ(${-4 * x}deg)`,
  };
});

export function createMobileArchiveFloating(stage, reducedMotion, onSelection, onOpen) {
  const lanes = new Map();
  let cards = [];
  let position = 0;
  let orbitStart;
  let activeCard;
  let frame = 0;
  let gesture;

  const wrap = index => ((index % cards.length) + cards.length) % cards.length;
  const pitch = () => stage.clientWidth * .92;

  function animateOrbit(image) {
    image.getAnimations().forEach(animation => animation.cancel());
    if (reducedMotion.matches) return;
    const orbit = image.animate(orbitFrames, { duration: orbitDuration, iterations: Infinity });
    orbitStart ??= document.timeline.currentTime;
    if (orbitStart != null) orbit.startTime = orbitStart;
  }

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
    animateOrbit(image);
    lanes.set(index, lane);
    return lane;
  }

  function draw() {
    if (!cards.length || !stage.clientWidth) return;
    const near = Math.round(position);
    const phase = position - Math.floor(position);
    const spacing = pitch() * (1 - .17 * Math.sin(Math.PI * phase) ** 2);
    const buffer = cards.length > 1 ? 1 : 0;
    for (const [index, lane] of lanes) {
      if (Math.abs(index - near) <= buffer) continue;
      lane.remove();
      lanes.delete(index);
    }
    for (let index = near - buffer; index <= near + buffer; index++) {
      laneFor(index).style.transform = `translate3d(${(index - position) * spacing}px, 0, 0)`;
    }
    const index = wrap(near);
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
    if (!travel || instant || reducedMotion.matches) {
      position = target;
      draw();
      return;
    }
    const start = performance.now();
    const duration = Math.max(150, Math.min(420, 130 + Math.abs(travel) * 190));
    const pace = Math.max(0, Math.min(2, velocity * duration / travel));
    function tick(now) {
      frame = 0;
      const fraction = Math.max(0, Math.min(1, (now - start) / duration));
      const eased = fraction ** 2 * (3 - 2 * fraction) + pace * fraction * (1 - fraction) ** 2;
      position = fraction === 1 ? target : from + travel * eased;
      draw();
      if (fraction < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
  }

  function setCards(next, index) {
    if (cards.length === next.length && cards.every((card, i) => card === next[i])) return;
    cancelAnimationFrame(frame);
    frame = 0;
    gesture = undefined;
    lanes.clear();
    stage.replaceChildren();
    cards = next;
    activeCard = undefined;
    position = cards.length ? wrap(index) : 0;
    draw();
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
    draw();
  }

  function openArtwork() {
    if (cards.length && Number.isInteger(position)) onOpen(wrap(position));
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
    const rect = lanes.get(origin)?.firstElementChild.getBoundingClientRect();
    const moved = gesture.dragged;
    gesture = undefined;
    if (event.type === 'pointerup' && !moved && rect &&
        event.clientX >= rect.left && event.clientX <= rect.right &&
        event.clientY >= rect.top && event.clientY <= rect.bottom) openArtwork();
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
  reducedMotion.addEventListener('change', () => {
    for (const lane of lanes.values()) animateOrbit(lane.firstElementChild);
  });
  new ResizeObserver(draw).observe(stage);

  return { setCards, goTo, step };
}
