const WHEEL_GAP = 72;
const FINE_WHEEL_GAP = 110;
const MIN_WHEEL_TRAVEL = .016;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createDesktopArchiveMotion(reducedMotion, paint, select) {
  let position = 0;
  let destination = 0;
  let frame = 0;
  let gesture;
  let wheel;
  let wheelTimer;

  function stopFrame() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function drawNextFrame() {
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      paint();
    });
  }

  function settle(target, speed = 0, instant = false) {
    stopFrame();
    gesture = undefined;
    destination = target;
    select(target);
    const start = position;
    const distance = Math.abs(target - start);
    if (!distance || instant || reducedMotion.matches) {
      position = target;
      paint();
      return;
    }

    const forwardSpeed = Math.max(0, speed * Math.sign(target - start));
    const duration = clamp(distance / (.0029 + forwardSpeed * .85), 115, 330);
    const tangent = clamp(forwardSpeed * duration / distance, .55, 2.7);
    const startTime = performance.now();
    function animate(now) {
      const t = Math.min(1, (now - startTime) / duration);
      const progress = t * (tangent + t * (3 - 2 * tangent + t * (tangent - 2)));
      position = t === 1 ? target : start + (target - start) * progress;
      frame = t === 1 ? 0 : requestAnimationFrame(animate);
      paint();
    }
    frame = requestAnimationFrame(animate);
  }

  function begin() {
    stopFrame();
    gesture = { anchor: destination, origin: position, travel: 0, samples: [[performance.now(), position]] };
  }

  function move(travel) {
    if (!gesture || travel === gesture.travel) return;
    const direction = Math.sign(travel);
    const limit = Math.abs(gesture.anchor + direction - gesture.origin);
    const knee = limit * .82;
    const pastKnee = Math.max(0, Math.abs(travel) - knee);
    const room = limit - knee;
    // Keep the gesture under the pointer, with resistance approaching the adjacent slot.
    const offset = pastKnee && room ? knee + room * pastKnee / (room + pastKnee) : Math.abs(travel);
    position = gesture.origin + direction * offset;
    gesture.travel = travel;
    const now = performance.now();
    gesture.samples.push([now, position]);
    while (gesture.samples.length > 2 && now - gesture.samples[1][0] > 85) gesture.samples.shift();
    drawNextFrame();
  }

  function finish() {
    if (!gesture) return;
    const { anchor, travel, samples } = gesture;
    const [lastTime, lastPosition] = samples.at(-1);
    const [firstTime, firstPosition] = samples[0];
    const speed = performance.now() - lastTime < 85
      ? (lastPosition - firstPosition) / Math.max(12, lastTime - firstTime) : 0;
    settle(anchor + Math.sign(travel), speed);
  }

  function clearWheel() {
    clearTimeout(wheelTimer);
    wheel = undefined;
  }

  function scroll(delta) {
    if (!delta) return;
    const direction = Math.sign(delta);
    const magnitude = Math.abs(delta);
    const reversal = wheel && direction !== wheel.direction && magnitude >= .008;
    const renewed = wheel?.committed && wheel.last < wheel.peak * .35 && magnitude >= Math.max(.045, wheel.peak * .58);
    if (!wheel || reversal || renewed) {
      const active = Boolean(reversal && wheel.active && !wheel.committed);
      if (active) begin();
      wheel = { direction, travel: 0, peak: 0, last: 0, active, committed: false };
    }
    if (direction === wheel.direction) {
      wheel.last = magnitude;
      wheel.peak = Math.max(wheel.peak, magnitude);
      if (!wheel.committed) {
        wheel.travel += delta;
        if (!wheel.active && Math.abs(wheel.travel) >= MIN_WHEEL_TRAVEL) {
          begin();
          wheel.active = true;
        }
        if (wheel.active) move(wheel.travel);
        if (Math.abs(wheel.travel) >= .82) {
          wheel.committed = true;
          finish();
        }
      }
    }
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => {
      if (wheel.active && !wheel.committed) finish();
      clearWheel();
    }, wheel.peak < .05 ? FINE_WHEEL_GAP : WHEEL_GAP);
  }

  return {
    get position() { return position; },
    get destination() { return destination; },
    go(target, instant) {
      clearWheel();
      settle(target, 0, instant);
    },
    beginDrag() {
      clearWheel();
      begin();
    },
    move,
    finish,
    scroll,
  };
}
