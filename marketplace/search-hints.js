const suggestions = [
  ['Levi’s straight-leg jeans', 'Levi’s straight jeans', 'Levi’s jeans', 'Blue jeans'],
  ['Brown leather jacket', 'Leather jacket', 'Waxed coat'],
  ['Black boots under $80', 'Black boots', 'Tall boots'],
  ['Vintage silver ring', 'Silver ring', 'Onyx ring'],
];

const mobile = matchMedia('(max-width: 680px)');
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
    if (mobile.matches) {
      example = (example + 1) % examples.length;
      input.placeholder = examples[example];
      timer = setTimeout(tick, 2200);
      return;
    }
    const text = examples[example];
    length += deleting ? -1 : 1;
    input.placeholder = text.slice(0, length).trimEnd() || '\u00a0';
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
    if (input.value) return;
    const style = getComputedStyle(input);
    const hint = getComputedStyle(input, '::placeholder');
    const spacing = parseFloat(hint.letterSpacing) || 0;
    const availableWidth = input.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 4;
    measure.font = `${hint.fontStyle} ${hint.fontWeight} ${hint.fontSize} ${hint.fontFamily}`;
    const fits = text => measure.measureText(text).width + spacing * text.length <= availableWidth;
    examples = suggestions.map(variants => variants.find(fits)).filter(Boolean);
    example = 0;
    length = examples[0]?.length ?? 0;
    deleting = true;
    input.placeholder = examples[0] || '\u00a0';
    if (examples.length && !reducedMotion.matches) timer = setTimeout(tick, 2200);
  }

  input.addEventListener('input', reset);
  mobile.addEventListener('change', reset);
  reducedMotion.addEventListener('change', reset);
  new ResizeObserver(reset).observe(input);
  document.fonts.ready.then(reset);
  reset();
}
