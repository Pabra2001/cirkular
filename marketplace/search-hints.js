const suggestions = [
  ['Kapital Century Denim jacket', 'Kapital Century Denim', 'Kapital denim'],
  ['Jean Paul Gaultier mesh top', 'Gaultier mesh top', 'Gaultier mesh'],
  ['Vintage Helmut Lang denim', 'Helmut Lang denim', 'Helmut Lang'],
  ['Issey Miyake Pleats Please top', 'Pleats Please top', 'Pleats Please'],
  ['Evisu painted denim jeans', 'Evisu painted denim', 'Evisu denim'],
  ['Vivienne Westwood orb ring', 'Westwood orb ring', 'Westwood ring'],
  ['Maison Margiela Tabi boots', 'Margiela Tabi boots', 'Margiela Tabi'],
  ['Prada Sport nylon jacket', 'Prada Sport jacket', 'Prada Sport'],
  ['Hysteric Glamour graphic tee', 'Hysteric Glamour tee', 'Hysteric Glamour'],
  ['Junya Watanabe patchwork denim', 'Junya patchwork denim', 'Junya denim'],
];

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const measureCanvas = document.createElement('canvas');
const measureCtx = measureCanvas.getContext('2d');
let shellVisible = true;
const visibilityListeners = new Set();

window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.data?.type !== 'ck-shell-state') return;
  const next = Boolean(event.data.visible);
  if (next === shellVisible) return;
  shellVisible = next;
  visibilityListeners.forEach((fn) => fn());
});

document.addEventListener('visibilitychange', () => {
  visibilityListeners.forEach((fn) => fn());
});

for (const field of document.querySelectorAll('.market-search .search-field')) {
  const input = field.querySelector('input');
  const clear = field.querySelector('.search-clear');
  const hint = field.querySelector('.search-hint');
  const hintText = hint?.querySelector('.search-hint-text');
  if (!hintText) continue;
  let examples = [];
  let example = 0;
  let length = 0;
  let deleting = true;
  let timer;
  let lastWidth = -1;

  function canTick() {
    return !input.value && !reducedMotion.matches && !document.hidden && shellVisible && document.activeElement !== input && examples.length > 0;
  }

  function setHint(value) {
    const text = value.trimEnd();
    input.placeholder = text || '\u00a0';
    hintText.textContent = text;
  }

  clear.addEventListener('click', () => {
    input.value = '';
    input.focus();
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  function schedule(delay) {
    clearTimeout(timer);
    if (canTick()) timer = setTimeout(tick, delay);
  }

  function tick() {
    if (!canTick()) return;
    const text = examples[example];
    length += deleting ? -1 : 1;
    setHint(text.slice(0, length));
    if (length <= 0) {
      length = 0;
      deleting = false;
      example = (example + 1) % examples.length;
      schedule(260);
    } else if (length >= text.length) {
      length = text.length;
      deleting = true;
      schedule(2200);
    } else {
      schedule(deleting ? 42 : 72);
    }
  }

  function reset(force = false) {
    clearTimeout(timer);
    if (input.value) {
      field.removeAttribute('data-hint-caret');
      return;
    }
    const width = input.clientWidth;
    if (!force && width === lastWidth && examples.length) {
      schedule(1200);
      return;
    }
    lastWidth = width;
    if (width <= 0) return;

    const style = getComputedStyle(input);
    const placeholder = getComputedStyle(input, '::placeholder');
    const availableWidth = width - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd);
    const fontString = `${placeholder.fontStyle} ${placeholder.fontWeight} ${placeholder.fontSize} ${placeholder.fontFamily}`;
    Object.assign(hint.style, {
      paddingInlineStart: style.paddingInlineStart,
      paddingInlineEnd: style.paddingInlineEnd,
      font: `${placeholder.fontStyle} ${placeholder.fontWeight} ${placeholder.fontSize}/${placeholder.lineHeight} ${placeholder.fontFamily}`,
      letterSpacing: placeholder.letterSpacing,
      justifyContent: style.textAlign === 'center' ? 'center' : 'flex-start',
    });

    const letterSpacing = parseFloat(placeholder.letterSpacing) || 0;
    let fits;
    if (measureCtx) {
      measureCtx.font = fontString;
      fits = (text) => (measureCtx.measureText(text).width + Math.max(0, text.length - 1) * letterSpacing) <= availableWidth - 6;
    } else {
      fits = (text) => {
        hintText.textContent = text;
        return parseFloat(getComputedStyle(hintText).width) <= availableWidth - 4;
      };
    }

    examples = suggestions.map(variants => variants.find(fits)).filter(Boolean);
    example = 0;
    length = examples[0]?.length ?? 0;
    deleting = true;
    field.toggleAttribute('data-hint-caret', examples.length > 0);
    setHint(examples[0] || '');
    schedule(2200);
  }

  const syncPlayState = () => {
    if (canTick()) schedule(1200);
    else clearTimeout(timer);
  };

  input.addEventListener('input', () => reset(true));
  input.addEventListener('focus', () => clearTimeout(timer));
  input.addEventListener('blur', syncPlayState);
  reducedMotion.addEventListener('change', () => reset(true));
  visibilityListeners.add(syncPlayState);
  new ResizeObserver(() => reset(false)).observe(input);
  document.fonts.ready.then(() => reset(true));
  reset(true);
}
