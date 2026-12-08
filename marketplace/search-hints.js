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
const measure = document.createElement('canvas').getContext('2d');

for (const field of document.querySelectorAll('.market-search .search-field')) {
  const input = field.querySelector('input');
  const clear = field.querySelector('.search-clear');
  let examples = [];
  let example = 0;
  let length = 0;
  let deleting = true;
  let timer;
  let textWidth;
  let caretStart;
  let availableWidth;
  let centered;

  function setHint(value) {
    const text = value.trimEnd();
    input.placeholder = text || '\u00a0';
    const width = textWidth(text);
    const centerOffset = centered ? (availableWidth - width) / 2 : 0;
    field.style.setProperty('--hint-caret-left', `${caretStart + centerOffset + width + 2}px`);
  }

  clear.addEventListener('click', () => {
    input.value = '';
    input.focus();
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  function tick() {
    if (input.value || reducedMotion.matches) return;
    if (document.hidden) {
      timer = setTimeout(tick, 1000);
      return;
    }
    const text = examples[example];
    length += deleting ? -1 : 1;
    setHint(text.slice(0, length));
    if (length === 0) {
      deleting = false;
      example = (example + 1) % examples.length;
      timer = setTimeout(tick, 260);
    } else if (length === text.length) {
      deleting = true;
      timer = setTimeout(tick, 2200);
    } else {
      timer = setTimeout(tick, deleting ? 42 : 72);
    }
  }

  function reset() {
    clearTimeout(timer);
    if (input.value) {
      field.removeAttribute('data-hint-caret');
      return;
    }
    const style = getComputedStyle(input);
    const hint = getComputedStyle(input, '::placeholder');
    const spacing = parseFloat(hint.letterSpacing) || 0;
    caretStart = parseFloat(style.paddingInlineStart);
    centered = style.textAlign === 'center';
    availableWidth = input.clientWidth - caretStart - parseFloat(style.paddingInlineEnd);
    const font = `${hint.fontStyle} ${hint.fontWeight} ${hint.fontSize} ${hint.fontFamily}`;
    textWidth = text => {
      measure.font = font;
      return measure.measureText(text).width + spacing * text.length;
    };
    const fits = text => textWidth(text) <= availableWidth - 4;
    examples = suggestions.map(variants => variants.find(fits)).filter(Boolean);
    example = 0;
    length = examples[0]?.length ?? 0;
    deleting = true;
    field.style.setProperty('--hint-caret-height', `${parseFloat(hint.fontSize) * .85}px`);
    field.toggleAttribute('data-hint-caret', examples.length > 0);
    setHint(examples[0] || '');
    if (examples.length && !reducedMotion.matches) timer = setTimeout(tick, 2200);
  }

  input.addEventListener('input', reset);
  reducedMotion.addEventListener('change', reset);
  new ResizeObserver(reset).observe(input);
  document.fonts.ready.then(reset);
  reset();
}
