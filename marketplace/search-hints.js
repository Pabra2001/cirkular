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
    const placeholder = getComputedStyle(input, '::placeholder');
    const availableWidth = input.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd);
    Object.assign(hint.style, {
      paddingInlineStart: style.paddingInlineStart,
      paddingInlineEnd: style.paddingInlineEnd,
      font: `${placeholder.fontStyle} ${placeholder.fontWeight} ${placeholder.fontSize}/${placeholder.lineHeight} ${placeholder.fontFamily}`,
      letterSpacing: placeholder.letterSpacing,
      justifyContent: style.textAlign === 'center' ? 'center' : 'flex-start',
    });
    const fits = text => {
      hintText.textContent = text;
      return parseFloat(getComputedStyle(hintText).width) <= availableWidth - 4;
    };
    examples = suggestions.map(variants => variants.find(fits)).filter(Boolean);
    example = 0;
    length = examples[0]?.length ?? 0;
    deleting = true;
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
