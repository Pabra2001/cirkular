const STOP_WORDS = new Set([
  'find', 'me', 'a', 'an', 'the', 'looking', 'for', 'search', 'want', 'need',
  'show', 'under', 'below', 'less', 'than', 'max', 'budget', 'delivered',
  'shipped', 'to', 'in', 'with', 'or', 'and', 'size', 'sz', 'of', 'from', 'by',
  'no', 'match', 'matches', 'matching', 'item', 'items', 'listing', 'listings'
]);

const COLOR_FAMILIES = {
  black:['black','charcoal','noir'], white:['white','cream','ivory','ecru','off-white','blanc'],
  blue:['blue','indigo','navy','bleu'], brown:['brown','brun'], tan:['tan','beige','camel'],
  green:['green','olive','sage','vert'], gray:['gray','grey','gris'], red:['red','burgundy','rouge'],
  pink:['pink'], yellow:['yellow'], orange:['orange'], purple:['purple','lilac','lavender'],
  silver:['silver'], gold:['gold']
};
const colorAliases = new Map(Object.entries(COLOR_FAMILIES).flatMap(([family, names]) => names.map(name => [name, family])));
const colorPattern = new RegExp('\\b(?:' + [...colorAliases.keys()].sort((a,b) => b.length - a.length).join('|') + ')\\b', 'gi');
const MATERIALS = ['leather', 'suede', 'linen', 'cotton', 'denim', 'wool', 'merino', 'cashmere', 'silk', 'canvas', 'fleece', 'gore-tex', 'vibram', 'down', 'hemp', 'selvedge', 'latex', 'rubber', 'neoprene', 'polyester', 'nylon', 'spandex', 'viscose', 'acrylic'];
const BAG_WORDS = /\b(?:bags?|handbags?|purses?|totes?|hobos?|satchels?|crossbod(?:y|ies)|backpacks?|clutch(?:es)?)\b/i;
const FAUX_LEATHER = /\b(?:(?:fau[xs]|vegan|synthetic|imitation|pu)[ -]leather|pleather)\b/i;
const INCIDENTAL_COLOR = /\b(?:black|white|blue|brown|red|silver|gold|grey|gray)\s+(?:(?:toned?|chain|metal|kiss)[ -]+)*(?:hardware|trim|lining|stitching|zippers?|buckles?|buttons?|handles?|straps?|chains?|frames?|clasps?|locks?)\b/gi;

/**
 * Parse any natural-language shopping brief into structured constraints.
 */
export function parseShoppingBrief(rawText) {
  const text = (rawText || '').trim();
  const lower = text.toLowerCase().replace(/[’‘]/g, "'");

  let maxBudget = 250;
  let hasExplicitBudget = false;
  const budgetMatch =
    lower.match(/(?:under|below|less\s+than|max|up\s+to|<=?)\s*\$?\s*(\d+(?:\.\d+)?)/i) ||
    lower.match(/\$\s*(\d+(?:\.\d+)?)\s*(?:max|or\s+less|limit|cap)/i) ||
    lower.match(/\$\s*(\d+(?:\.\d+)?)/);
  if (budgetMatch) {
    maxBudget = Math.max(5, Math.round(parseFloat(budgetMatch[1])));
    hasExplicitBudget = true;
  }

  let gender = null;
  if (/\b(?:men'?s|mens|man|male)\b/i.test(lower)) gender = 'Men';
  else if (/\b(?:women'?s|womens|woman|female|ladies)\b/i.test(lower)) gender = 'Women';

  let size = null;
  const waistMatch = lower.match(/\b(?:waist|w)\s*(\d{2})\b/i) || lower.match(/\b(\d{2})\s*(?:\"|in|inch)\s*waist\b/i);
  const shoeMatch = lower.match(/\b(?:size|sz|us)\s*(\d{1,2}(?:\.5)?)\b/i);
  const dimMatch = lower.match(/\b(\d{2}x\d{2})\b/i);
  const letterSize = '(x-small|extra\\s+small|xxs|xs|small|medium|x-large|extra\\s+large|large|xl|xxl|2xl)';
  const letterMatch = lower.match(new RegExp(`\\b(?:size|sz)\\s+${letterSize}\\b`, 'i')) ||
    (!BAG_WORDS.test(lower) && lower.match(new RegExp(`\\b${letterSize}\\b`, 'i')));
  const shortLetterMatch = lower.match(/\b(?:men'?s|women'?s|size|sz)\s+(s|m|l)\b/i);

  if (waistMatch) size = waistMatch[1];
  else if (dimMatch) size = dimMatch[1].toUpperCase();
  else if (shoeMatch) size = shoeMatch[1];
  else if (letterMatch) {
    const map = { 'x-small': 'XS', 'extra small': 'XS', xs: 'XS', small: 'S', medium: 'M', large: 'L', 'x-large': 'XL', 'extra large': 'XL', xl: 'XL', xxl: 'XXL', '2xl': '2XL' };
    size = map[letterMatch[1].toLowerCase()] || letterMatch[1].toUpperCase();
  } else if (shortLetterMatch) {
    size = shortLetterMatch[1].toUpperCase();
  }

  const colorBrief = lower.replace(INCIDENTAL_COLOR, ' ');
  const colors = [...new Set(colorBrief.match(colorPattern) || [])];
  const materials = MATERIALS.filter((m) => new RegExp(`\\b${m}\\b`, 'i').test(lower));

  const cleaned = lower
    .replace(/(?:under|below|less\s+than|max|up\s+to)\s*\$?\s*\d+(?:\.\d+)?/g, ' ')
    .replace(/\$\s*\d+(?:\.\d+)?/g, ' ')
    .replace(/[’']/g, '')
    .replace(/[^\w\s-]/g, ' ');

  const keywords = cleaned
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

  return {
    raw: text,
    maxBudget,
    hasExplicitBudget,
    gender,
    size,
    colors,
    materials,
    keywords,
  };
}

function checkSizeMatch(listing, targetSize) {
  if (!targetSize) return { matches: true, exact: true, note: `Size ${listing.size}` };
  const ls = (listing.size || '').toUpperCase().trim();
  const t = targetSize.toUpperCase();

  const aliases = {
    XS: ['XS', 'EXTRA SMALL', 'X-SMALL'],
    S: ['S', 'SMALL', 'SM'],
    M: ['M', 'MEDIUM', 'MED'],
    L: ['L', 'LARGE', 'LG'],
    XL: ['XL', 'X-LARGE', 'EXTRA LARGE'],
    '2XL': ['XXL', '2XL'],
  };

  const allowed = aliases[t] || [t];
  const sizeField = ls.replace(/^SIZE\s*:?\s*/, '');
  const exactInSizeField = sizeField.split(/\s*[/()]\s*/).some(token => allowed.includes(token.trim()));
  const sizeUnstated = !ls || ls === 'SEE TITLE/DESC' || ls === 'UNSTATED';
  const sizeEvidence = `${listing.title} ${listing.description || ''}`;
  const inTitle = allowed.some(a => {
    const escaped = a.replace('.', '\\.');
    return new RegExp(`\\b(?:size|sz|waist)\\.?\\s*[:#-]?\\s*${escaped}(?=$|[\\s,;)])`, 'i').test(sizeEvidence);
  });

  if (exactInSizeField) return { matches: true, exact: true, note: `Size ${listing.size}` };
  if (sizeUnstated && inTitle) {
    return { matches: true, exact: false, note: `Size ${t} in listing` };
  }
  return { matches: false, exact: false, note: `Listed as ${listing.size}` };
}

export function evaluateListingWithKore(listing) {
  const fullText = `${listing.title} ${listing.description} ${listing.brand}`.toLowerCase();
  const nat = listing.materials?.natural || [];
  const syn = listing.materials?.synthetic || [];
  const meas = listing.measurements || [];

  let qStatus = 'Unverified';
  let qText = 'Exact fiber composition not specified in seller summary.';
  if (nat.length > 0 && syn.length === 0) {
    qStatus = 'Verified';
    qText = `Disclosed durable material (${nat.slice(0, 3).join(', ')}); no synthetic filler listed.`;
  } else if (nat.length > 0 && syn.length > 0) {
    qStatus = 'Blended';
    qText = `Mixed composition (${nat.slice(0, 2).join(', ')} with ${syn.slice(0, 2).join(', ')}).`;
  } else if (syn.length > 0) {
    qStatus = 'Synthetic';
    qText = `Contains synthetic fiber (${syn.join(', ')}).`;
  }

  let pStatus = 'Unknown';
  let pText = 'Secondhand listing omits original factory records—kept Unknown rather than penalized.';
  if (/\b(?:fair\s*trade|organic|gots|b\s*corp|patagonia|eileen\s*fisher|reformation|madewell)\b/i.test(fullText)) {
    pStatus = 'Brand-level';
    pText = `${listing.brand} maintains documented sustainability standards; individual lot remains Unknown.`;
  }

  let dStatus = 'Standard';
  let dText = 'Pre-owned piece in active circulation.';
  if (FAUX_LEATHER.test(fullText) || syn.includes('polyurethane') || syn.includes('pleather')) {
    dStatus = 'Low';
    dText = 'Coated synthetic material can peel over time.';
  } else if (/\b(?:leather|vibram|denim|canvas|wool|merino|gore-tex|carhartt|filson|dr\.?\s*martens|levi|pendleton|merrell)\b/i.test(fullText)) {
    dStatus = 'High';
    dText = 'Multi-owner construction built for repeated wear and repair.';
  }

  let tStatus = meas.length > 0 ? 'Disclosed' : 'Partial';
  let tText = meas.length > 0
    ? `Flat measurements disclosed (${meas.join(', ')}) alongside seller photos.`
    : [listing.image && 'Seller photo available.', listing.brand && 'The seller lists ' + listing.brand + ' as the brand.', listing.size && listing.size !== 'Unstated' && 'The listed size is ' + listing.size + '.', 'Flat measurements unverified.'].filter(Boolean).join(' ');

  const uncertainties = [];
  if (meas.length === 0) {
    uncertainties.push('Seller did not include flat tape measurements in inches.');
  }
  uncertainties.push('Original mill and factory batch origin are undocumented in secondhand resale.');
  if (listing.isAuction) {
    uncertainties.push(`Active auction listing (${listing.availability})—final price may change before close.`);
  }

  return {
    quality: { status: qStatus, text: qText },
    production: { status: pStatus, text: pText },
    durability: { status: dStatus, text: dText },
    transparency: { status: tStatus, text: tText },
    uncertainties,
  };
}

const listingWords = value => new Set(String(value || '').toLowerCase()
  .replace(/[’']/g, '')
  .replace(/\bt[\s-]?shirts?\b/g, 't-shirt')
  .replace(/\b(shirts|jackets|coats|sweaters|skirts|hoodies)\b/g, word => word.endsWith('ies') ? word.slice(0, -3) + 'ie' : word.slice(0, -1))
  .replace(/\bdresses\b/g, 'dress')
  .replace(new RegExp(BAG_WORDS.source, 'gi'), 'bag')
  .match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || []);


const FEATHER_DETAIL = /\bfeather(?:s|ed)?\b/i;
function matchesFeatherBag(title) {
  const item = String(title || '').split(/\b(?:styled with|pair with|shown with)\b/i)[0];
  if (/\b(?:handbags?|bags?|purses?)\s+(?:charms?|mirrors?|organizers?|inserts?)\b/i.test(item.split(/\bwith\b/i)[0])) return false;
  return FEATHER_DETAIL.test(item.replace(/\bfeather(?:s|ed)?[- ]+(?:print(?:ed)?|pattern|motif|charm)\b/gi, ' '));
}

function listingMatchesColor(item, requestedColors) {
  if (!requestedColors.length) return true;
  const requested = new Set(requestedColors.map(color => colorAliases.get(color) || color));
  const statedColors = (item.colors || []).join(' ') || item.title;
  const colorWords = String(statedColors || '').replace(INCIDENTAL_COLOR, ' ').toLowerCase()
    .match(colorPattern) || [];
  return colorWords.length > 0 && colorWords.every(color => requested.has(colorAliases.get(color)));
}

function listingHasLatex(item) {
  const title = String(item.title || '');
  const description = String(item.description || '');
  const materialClaim = /\b(?:made (?:from|of|with)|crafted (?:from|with)|material[: ]+|fabric[: ]+|100%)\s*(?:natural\s+)?latex\b/i;
  if (/\blatex[- ]free\b|\b(?:no|without)\s+latex\b/i.test(title + ' ' + description)) return false;
  if (materialClaim.test(description)) return true;
  const titleClaimsLatex = /\blatex\b/i.test(title);
  const namesOrGraphics = /\b(?:graphic|print(?:ed)?|logo|mask|hood|mascara|pup)\b|latex\s*&/i;
  const incidentalLatex = /\blatex\s+(?:paint|patch|goods|logo|print)\b/i;
  const incompatibleMaterial = /\b(?:100%\s+cotton|made (?:from|of) (?:cotton|polyester)|cotton[- ]blend)\b/i;
  return titleClaimsLatex && !namesOrGraphics.test(title) && !incidentalLatex.test(description) &&
    !incompatibleMaterial.test(description);
}

function listingFitSummary(item) {
  const details = [item.size && item.size !== 'Unstated' ? 'Size ' + item.size : 'Size unstated',
    item.measurements?.[0] || item.materials?.natural?.[0]];
  return details.filter(Boolean).join(' · ');
}

export function matchAndRankProducts(listings, brief) {
  const matched = [];
  const coreTerms = [...listingWords(brief.keywords.join(' '))].filter(
    (w) => !['men', 'mens', 'women', 'womens', 'small', 'medium', 'large', 'vintage'].includes(w)
  );
  const categories = coreTerms.filter(term => ['t-shirt', 'shirt', 'jacket', 'coat', 'sweater', 'jeans', 'pants', 'dress', 'skirt', 'boots', 'shoes', 'sneakers', 'hoodie', 'bag'].includes(term));
  const longSleeve = /\blong[- ]sleeves?\b/i.test(brief.raw);
  const featherBag = categories.includes('bag') && FEATHER_DETAIL.test(brief.raw);
  const shoulderBag = /\bshoulder bags?\b/i.test(brief.raw);
  const largeBag = categories.includes('bag') && /\b(?:large|oversized|maxi)\b/i.test(brief.raw);

  for (const item of listings) {
    if (/sold|reserved|unavailable|ended/i.test(item.availability || '')) continue;
    const hay = `${item.title} ${item.description || ''} ${item.brand || ''}`.toLowerCase();
    const words = listingWords(hay);
    const primaryTitle = String(item.title || '').split(/\b(?:pair(?:s)? with|styled with|shown with|wear with)\b/i)[0];
    const titleWords = listingWords(primaryTitle);
    if (categories.includes('jeans') && !categories.some(term => ['shirt', 't-shirt', 'jacket', 'coat', 'sweater', 'hoodie'].includes(term)) &&
      /\b(?:shirts?|tees?|polos?|sweaters?|hoodies?|jackets?|short sleeves?)\b/i.test(item.title)) continue;
    if (categories.includes('t-shirt') && /\b(?:t[ -]?shirt\s+(?:bra|bralette|dress)|tank top|sleeveless)\b/i.test(item.title)) continue;
    if (categories.length && !categories.some(term => titleWords.has(term) || (term === 'shirt' && titleWords.has('t-shirt')))) continue;
    if (featherBag && !matchesFeatherBag(primaryTitle)) continue;
    if (coreTerms.includes('henley') && !titleWords.has('henley')) continue;
    if (longSleeve && /\b(?:short[- ]sleeves?|sleeveless)\b/i.test(primaryTitle)) continue;
    if (shoulderBag && /\b(?:backpack|clutch|wallet)\b/i.test(primaryTitle) && !/\bshoulder bag\b/i.test(primaryTitle)) continue;
    if (largeBag && /\b(?:mini|micro|small)\b/i.test(primaryTitle)) continue;

    let matchedTerms = 0;
    for (const term of coreTerms) {
      if (words.has(term)) matchedTerms++;
    }
    const relevanceRatio = coreTerms.length > 0 ? matchedTerms / coreTerms.length : 1;
    if (coreTerms.length > 0 && matchedTerms === 0) continue;
    const identityWords = listingWords(`${item.title} ${item.brand || ''}`);
    if (coreTerms.length && !coreTerms.some(term => identityWords.has(term))) continue;

    // Respect explicit budget ceiling
    if (brief.hasExplicitBudget && listingCost(item) > brief.maxBudget) continue;

    // Respect explicit size & department
    const sizeCheck = checkSizeMatch(item, brief.size);
    if (brief.size && !sizeCheck.matches) continue;

    if (brief.gender) {
      const dept = (item.department || '').toLowerCase();
      if (brief.gender === 'Men' && (dept === 'women' || /\b(?:women['’]?s|ladies)\b/i.test(primaryTitle))) continue;
      if (brief.gender === 'Women' && (dept === 'men' || /\bmen['’]?s\b/i.test(primaryTitle))) continue;
      if (/\b(?:kids|boys|girls|youth|toddler)\b/i.test(`${dept} ${primaryTitle}`)) continue;
    }

    if (brief.materials.includes('latex') && !listingHasLatex(item)) continue;
    if (brief.materials.includes('leather') && FAUX_LEATHER.test(hay) !== FAUX_LEATHER.test(brief.raw)) continue;
    const matMatched = brief.materials.length === 0 || brief.materials.every((m) => words.has(m));
    if (brief.materials.length > 0 && !matMatched) continue;

    if (relevanceRatio < 0.45) continue;

    if (!listingMatchesColor(item, brief.colors)) continue;
    const kore = evaluateListingWithKore(item);

    let score = relevanceRatio * 55;
    if (sizeCheck.exact) score += 18;
    score += 10;
    if (matMatched) score += 12;
    if (!item.isAuction) score += 8;
    if ((item.measurements || []).length > 0) score += 8;
    if (kore.quality.status === 'Verified') score += 10;

    matched.push({
      ...item,
      kore,
      fitSummary: listingFitSummary(item),
      relevanceRatio,
      score: Math.round(score),
    });
  }

  matched.sort((a, b) => b.score - a.score || listingCost(a) - listingCost(b));
  return matched;
}

function listingCost(item) {
  return item.price + (Number.isFinite(item.shippingEst) ? item.shippingEst : 0);
}

function shipsInternationally(item) {
  return item.shipsFrom && item.shipsTo && item.shipsFrom !== item.shipsTo;
}

/* ==========================================================================
   SHOPPING INTERFACE CONTROLLER
   ========================================================================== */

const form = document.querySelector('#sourcing-form');
const LISTING_LIMIT = 5;
const input = document.querySelector('#sourcing-input');
const photoInput = document.querySelector('#sourcing-photo');
const photoButton = form.querySelector('.photo-search');
const results = document.querySelector('#marketplace-results');
const marketplace = results.closest('main');
const marketHeader = marketplace.querySelector('.market-header');
const back = document.querySelector('.back-arrow');
const status = document.querySelector('#market-status');
let pressedControl;
let releasePress;
marketHeader.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'touch') return;
  const control = event.target.closest('.search-submit, .photo-search, .back-arrow');
  if (!control) return;
  clearTimeout(releasePress);
  pressedControl?.removeAttribute('data-touch-pressed');
  pressedControl = control;
  control.setAttribute('data-touch-pressed', '');
});
function clearTouchPress() {
  pressedControl?.removeAttribute('data-touch-pressed');
  pressedControl = undefined;
}
window.addEventListener('pointerup', event => {
  if (event.pointerType === 'touch' && pressedControl) releasePress = setTimeout(clearTouchPress, 140);
});
window.addEventListener('pointercancel', clearTouchPress);

if (new URLSearchParams(location.search).get('from') === 'world') {
  back.href = '../cirkular-world/#home';
  back.setAttribute('aria-label', 'Return to Cirkular World');
}
if (new URLSearchParams(location.search).get('typing') === 'center') form.dataset.typing = 'center';

const returnHref = back.getAttribute('href');
const returnLabel = back.getAttribute('aria-label');
let products = [];
let loadedQuery;
let searchSequence = 0;

function escapeText(value) {
  return String(value ?? '').replace(/[&<>"']/g, character =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function safeUrl(value) {
  if (!value) return '';
  try {
    const url = new URL(value, location.href);
    return ['http:', 'https:'].includes(url.protocol) ? escapeText(url.href) : '';
  } catch {
    return '';
  }
}

function searchUrl(query, item, byPhoto = false) {
  const url = new URL(location.href);
  url.searchParams.delete('photo');
  if (byPhoto) {
    url.searchParams.delete('q');
    url.searchParams.set('photo', '1');
  } else {
    url.searchParams.set('q', query);
  }
  url.searchParams.delete('item');
  if (item) url.searchParams.set('item', item.id);
  return url.href;
}

function formatPrice(price) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price);
}

const countryNames = new Intl.DisplayNames('en', { type: 'region', fallback: 'none' });

function listingSeller(item) {
  const country = /^[A-Z]{2}$/.test(item.shipsFrom ?? '') ? countryNames.of(item.shipsFrom) : '';
  return country ? `${item.marketplace} · ${country}` : item.marketplace;
}

function listingPrice(item) {
  const price = formatPrice(item.price);
  if (item.marketplace !== 'eBay' || !Number.isFinite(item.shippingEst)) return price;
  const shipping = item.shippingEst === 0 ? 'Free shipping' : `+ ${formatPrice(item.shippingEst)} shipping`;
  return `${price} <small class="listing-shipping">${shipping}</small>`;
}

function analysisRows(item) {
  const materials = [...(item.materials?.natural ?? []), ...(item.materials?.synthetic ?? [])];
  const composition = materials.some(material => /^100% cotton$/i.test(material))
    ? '100% cotton' : [...new Set(materials)].join(', ');
  const durability = {
    High: ['High potential', 'Inferred from fabric. Actual wear and repair history are unknown.'],
    Low: ['Low potential', 'The listed coating may be prone to peeling. Condition is unverified.']
  };
  return [
    ['Quality', ...(composition
      ? ['Material disclosed', `Seller lists ${composition}. Construction quality is unverified.`]
      : ['Unassessed', 'The seller does not disclose the fiber composition.'])],
    ['Production', 'Unknown', 'Original factory and sourcing records are unavailable.'],
    ['Durability', ...(durability[item.kore.durability.status]
      ?? ['Unassessed', 'No wear or repair history is available.'])],
    ['Transparency', ...(item.measurements?.length
      ? ['Partial disclosure', 'Seller includes fit measurements. Factory and sourcing remain undisclosed.']
      : ['Limited disclosure', 'The seller omits measurements and sourcing details.'])]
  ].map(([label, assessment, explanation]) => `<div><dt>${label}<span>${assessment}</span></dt><dd>${escapeText(explanation)}</dd></div>`).join('');
}

const listingDisplayNames = new Map([
  ['pm-6b02f4ad4941b5c914c5ed60', 'Hollister floral wide-leg'],
  ['pm-6b03814cab650b1053c8445b', 'Denim Forum Farrah jeans'],
  ['pm-6afa73f141ae6667bc4a9873', 'AG Kora wide-leg']
]);

function listingName(item) {
  const curated = listingDisplayNames.get(item.id);
  if (curated) return curated;

  const title = item.title
    .replace(/\b(?:size|waist|inseam|measurements?)\s*[:.-]?\s*(?:\d+(?:[.,]\d+)?(?:\s*[x×/]\s*\d+)?|XXS|XS|S|M|L|XL|XXL)\b/gi, '')
    .replace(/\b[WL]\d{2,3}\b|\b\d{2,3}[WL]\b|\b\d{2,3}\s*[x×]\s*\d{2,3}\b/gi, '')
    .replace(/\b\d+(?:[.,]\d+)?\s*(?:"|″|inches\b)/gi, '')
    .replace(/(?:^|\s)[|–—](?=\s|$)/g, ' ')
    .trim();
  return (title || item.title).split(/\s+/).slice(0, 7).join(' ').replace(/[\s(\[,:;–—-]+$/, '');
}

function listingPhotoForDisplay(src, size) {
  const ebaySize = /^(https:\/\/i\.ebayimg\.com\/images\/g\/[^/?#]+\/)s-l\d+(\.(?:jpe?g|png|webp)(?:[?#].*)?)$/i;
  const poshmarkSize = /^(https:\/\/di2ponv0v5otw\.cloudfront\.net\/posts\/\d{4}\/\d{2}\/\d{2}\/[a-f0-9]{24}\/)[sm]_/i;
  return src?.replace(ebaySize, (_url, folder, suffix) => `${folder}s-l${size}${suffix}`)
    .replace(poshmarkSize, '$1l_');
}

function listingPhotoAttributes(src) {
  const display = listingPhotoForDisplay(src, 960);
  const fallback = display !== src ? ` data-photo-fallback="${safeUrl(src)}"` : '';
  return `src="${safeUrl(display)}"${fallback}`;
}

function useListingPhotoFallback(image) {
  const fallback = image.dataset.photoFallback;
  if (!fallback || image.src === fallback) return false;
  delete image.dataset.photoFallback;
  image.src = fallback;
  return true;
}

function showListingPhoto(image, src, size = 960) {
  const display = listingPhotoForDisplay(src, size);
  if (!display || image.src === display) return;
  const alreadyVisible = image.naturalWidth > 0;
  if (display !== src) image.dataset.photoFallback = src;
  else delete image.dataset.photoFallback;
  image.src = display;
  if (!alreadyVisible || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  image.decode().then(() => {
    if (image.src !== display || !image.isConnected || document.hidden) return;
    image.getAnimations().find(animation => animation.id === 'listing-photo')?.cancel();
    const arrival = image.animate([{ opacity: .62 }, { opacity: 1 }], {
      duration: 280, easing: 'cubic-bezier(.22, 1, .36, 1)',
    });
    arrival.id = 'listing-photo';
  }, () => {});
}

const arrowSample = Object.assign(document.createElement('canvas'), { width: 16, height: 16 });
const arrowSampleContext = arrowSample.getContext('2d', { alpha: false, willReadFrequently: true });
let photoContrastObserver;

function listingPhotoInk(source, photo, button) {
  const image = photo.getBoundingClientRect();
  if (!image.width || !image.height || !arrowSampleContext) return;
  const mark = button.firstElementChild.getBoundingClientRect();
  if (!mark.width || !mark.height) return;
  const scale = Math.max(image.width / source.naturalWidth, image.height / source.naturalHeight);
  const left = (mark.left - image.left + (source.naturalWidth * scale - image.width) / 2) / scale;
  const top = (mark.top - image.top + (source.naturalHeight * scale - image.height) / 2) / scale;
  const { width, height } = arrowSample;
  arrowSampleContext.fillStyle = '#141710';
  arrowSampleContext.fillRect(0, 0, width, height);
  arrowSampleContext.drawImage(source, left, top, mark.width / scale, mark.height / scale, 0, 0, width, height);
  let pixels;
  try {
    pixels = arrowSampleContext.getImageData(0, 0, width, height).data;
  } catch {
    // A same-origin image URL can redirect to a source that does not allow pixel access.
    arrowSample.width = width;
    return;
  }
  const linear = value => {
    const srgb = value / 255;
    return srgb <= .04045 ? srgb / 12.92 : ((srgb + .055) / 1.055) ** 2.4;
  };
  let luminance = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    luminance += .2126 * linear(pixels[i]) + .7152 * linear(pixels[i + 1]) + .0722 * linear(pixels[i + 2]);
  }
  // At this luminance, solid black and solid white have the same contrast ratio.
  return luminance / (width * height) >= .179 ? 'black' : 'white';
}

const photoExpandButton = `<button type="button" class="photo-expand photo-open" aria-label="Expand listing photo">
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 4l6 6m4 4 6 6M20 4l-6 6m-4 4-6 6M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5" stroke="currentColor" stroke-width="2"/>
      </svg>
    </button>`;
const photoThumbnails = `<div class="result-thumbs" role="group" aria-label="Listing photos" hidden></div>`;
const photoDialog = `<dialog class="photo-dialog" aria-label="Full listing photo">
      <img alt="" tabindex="-1">
      <button type="button" class="photo-expand" aria-label="Close full photo">×</button>
      ${photoThumbnails}
    </dialog>`;

function installPhotoViewer() {
  const dialog = results.querySelector('.photo-dialog');
  const fullPhoto = dialog.querySelector(':scope > img');
  const closeButton = dialog.querySelector('.photo-expand');
  const filmstrip = dialog.querySelector('.result-thumbs');
  let sourcePhoto;
  let sourceStrip;
  let fullscreenPhotoId;
  fullPhoto.addEventListener('error', () => useListingPhotoFallback(fullPhoto));

  function loadFilmstrip() {
    if (!dialog.open) return;
    const buttons = [...sourceStrip.children];
    const selected = buttons.find(button => button.dataset.photoId === fullscreenPhotoId);
    const active = selected || buttons.find(button => button.getAttribute('aria-pressed') === 'true');
    syncPhotoStrip(filmstrip, buttons.map(button => [button.dataset.photoId, button.firstElementChild.src]),
      buttons.indexOf(active));
    filmstrip.hidden = sourceStrip.hidden || buttons.length === 0;
    showListingPhoto(fullPhoto, selected?.firstElementChild.src || sourcePhoto.dataset.photoFallback || sourcePhoto.src, 1600);
    fullPhoto.alt = sourcePhoto.alt;
  }

  function notifyPhotoFullscreen(open) {
    if (window.parent === window || !matchMedia('(pointer: coarse)').matches) return;
    try {
      // Resize the app pane before the dialog paints, including its backdrop.
      if (window.parent.__ckSetShopPhotoFullscreen) {
        window.parent.__ckSetShopPhotoFullscreen(open);
        return;
      }
    } catch { /* The Marketplace can also be embedded on another origin. */ }
    window.parent.postMessage({ type: 'ck-marketplace-photo', open }, location.origin);
  }

  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => notifyPhotoFullscreen(false));
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('listingphotosready', event => {
    if (event.detail === sourceStrip) loadFilmstrip();
  });
  filmstrip.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    fullscreenPhotoId = button.dataset.photoId;
    filmstrip.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    showListingPhoto(fullPhoto, button.firstElementChild.src, 1600);
  });
  const updateContrast = new Map();
  photoContrastObserver = new ResizeObserver(entries => {
    for (const { target } of entries) updateContrast.get(target)();
  });
  for (const button of results.querySelectorAll('.photo-open')) {
    const media = button.parentElement;
    const photo = media.querySelector('img');
    let sample;
    const applyInk = () => {
      if (!sample) return;
      const ink = listingPhotoInk(sample, photo, button);
      if (ink) button.dataset.photoInk = ink;
    };
    const loadInk = async () => {
      sample = undefined;
      delete button.dataset.photoInk;
      if (!photo.naturalWidth) return;
      const src = photo.currentSrc;
      let source = photo;
      if (!src.startsWith('data:') && new URL(src).origin !== location.origin) {
        // Keep the visible photo independent of whether its seller allows pixel access.
        source = new Image();
        source.crossOrigin = 'anonymous';
        source.src = src;
        try { await source.decode(); } catch { return; }
      }
      if (src !== photo.currentSrc || !button.isConnected) return;
      sample = source;
      applyInk();
    };
    updateContrast.set(photo, applyInk);
    photoContrastObserver.observe(photo);
    photo.addEventListener('load', loadInk);
    photo.addEventListener('error', () => {
      sample = undefined;
      delete button.dataset.photoInk;
      useListingPhotoFallback(photo);
    });
    if (photo.complete && !photo.naturalWidth) useListingPhotoFallback(photo);
    if (photo.complete) loadInk();
    const openPhoto = event => {
      if (dialog.open) return;
      sourcePhoto = photo;
      const card = button.closest('.result-card, .product-detail');
      sourceStrip = card.querySelector('.result-thumbs');
      fullscreenPhotoId = undefined;
      card.dispatchEvent(new Event('retrylistingphotos'));
      if (event.currentTarget === photo) button.focus({ preventScroll: true });
      notifyPhotoFullscreen(true);
      dialog.showModal();
      loadFilmstrip();
      (event.detail ? fullPhoto : closeButton).focus({ preventScroll: true });
    };
    button.addEventListener('click', openPhoto);
    photo.addEventListener('click', openPhoto);
  }
  return dialog;
}

const listingConditions = new Map([
  ['nwt', 'New with tags'],
  ['nwot', 'New without tags'],
  ['uln', 'Like new'],
  ['ug', 'Good used condition'],
  ['new', 'New'],
  ['new with tags', 'New with tags'],
  ['new without tags', 'New without tags'],
  ['like new', 'Like new'],
  ['used', 'Pre-owned'],
  ['pre-owned', 'Pre-owned'],
  ['pre-owned - good', 'Good used condition'],
  ['pre-owned - excellent', 'Excellent used condition'],
  ['pre-owned - fair', 'Fair used condition'],
  ['pre-owned donated recovery', 'Pre-owned'],
]);

function renderListing(item) {
  const materials = [...new Set([...(item.materials?.natural ?? []), ...(item.materials?.synthetic ?? [])])];
  return `<article class="product-detail">
    <figure class="product-photo"><img ${listingPhotoAttributes(item.image)} alt="${escapeText(item.title)}">${photoExpandButton}</figure>
    <div class="product-copy">
      <p class="product-brand">${escapeText(item.brand)}</p>
      <div class="product-heading">
        <h1>${escapeText(listingName(item))}</h1>
        <p class="product-price">${listingPrice(item)}</p>
        ${photoThumbnails}
      </div>
      <dl class="product-facts"><div><dt>Fit from the listing</dt><dd>${escapeText(item.fitSummary)}</dd></div>
        <div><dt>${item.shipsFrom ? 'Marketplace & origin' : 'Seller marketplace'}</dt><dd>${escapeText(listingSeller(item))}</dd></div>
        <div><dt>Condition</dt><dd>${escapeText(listingConditions.get(String(item.conditionTag ?? '').trim().toLowerCase()) || item.conditionTag || 'Not stated by seller')}</dd></div>
        <div><dt>Listed materials</dt><dd>${escapeText(materials.join(', ') || 'Not stated by seller')}</dd></div></dl>
      <details class="product-analysis"${matchMedia('(min-width: 681px)').matches ? ' open' : ''}>
        <summary>KORE · Sustainability analysis</summary>
        <dl class="analysis-grid">${analysisRows(item)}</dl>
      </details>
      <a class="buy action" href="${safeUrl(item.url)}" target="_blank" rel="noopener">Buy now</a>
    </div>
  </article>${photoDialog}`;
}

function renderEmpty(query) {
  const index = window.CIRKULAR_LIVE_INDEX?.listings ?? [];
  const categories = [
    ['Wide-leg jeans', 'wide-leg jeans', /wide.leg.*jeans/i],
    ['Leather jackets', 'leather jacket', /leather jacket/i],
    ['Linen shirts', 'linen button-down', /linen.*(shirt|button)/i]
  ];
  return `${query ? `<h1 class="empty-query">${escapeText(query)}</h1>` : ''}
    <div class="empty-panel"><div class="empty-copy"><h2>${query ? 'Nothing turned up.' : 'Find it secondhand.'}</h2>
    <p>${query ? 'Try searching without the material, or browse another category.' : 'Search for a piece or start with a category.'}</p></div>
    <div class="browse-photos">${categories.map(([label, term, pattern]) => {
      const image = index.find(item => item.image && pattern.test(item.title))?.image;
      return `<a href="${escapeText(searchUrl(term))}" aria-label="${label}">${image ? `<img src="${safeUrl(image)}" alt="">` : label}</a>`;
    }).join('')}</div></div>`;
}

let lastViewedListing;

const listingPhotos = new Map();
let listingGestures;

async function loadPhotos(card, item) {
  if (card.dataset.photosLoaded) return;
  card.dataset.photosLoaded = 'true';
  if (!card.dataset.galleryBound) {
    card.addEventListener('retrylistingphotos', () => loadPhotos(card, item));
    card.dataset.galleryBound = 'true';
  }
  showListingPhotos(card, item, []);
  if (!listingPhotos.has(item.id)) {
    const params = new URLSearchParams({photos: item.id, product: new URL(item.url, location.href).pathname.split('/').pop()});
    const pending = fetch(`/api/source?${params}`, {signal: AbortSignal.timeout(14500)})
      .then(async response => {
        if (!response.ok) return [];
        const data = await response.json();
        return Array.isArray(data.images) ? data.images : [];
      }).catch(() => []);
    listingPhotos.set(item.id, pending);
  }
  const pending = listingPhotos.get(item.id);
  const images = await pending;
  if (!images.length && listingPhotos.get(item.id) === pending) listingPhotos.delete(item.id);
  if (!card.isConnected) return;
  if (!images.length) delete card.dataset.photosLoaded;
  showListingPhotos(card, item, images);
}

function listingPhotoId(url) {
  const key = new URL(url, location.href);
  const shopifyFile = key.hostname === 'cdn.shopify.com' || key.pathname.startsWith('/cdn/shop/files/');
  const poshmarkPhoto = key.hostname === 'di2ponv0v5otw.cloudfront.net' &&
    key.pathname.match(/\/([a-f0-9]{24})\/[lsm]_(?:wp_)?([a-f0-9]{24})\./);
  const ebayPhoto = key.hostname.endsWith('.ebayimg.com') && key.pathname.match(/\/images\/g\/([^/]+)\//);
  return ebayPhoto ? 'ebay:' + ebayPhoto[1] : poshmarkPhoto ? poshmarkPhoto.slice(1).join('/') :
    shopifyFile ? key.pathname.split('/').pop() : key.href;
}

function syncPhotoStrip(strip, photos, active) {
  const existing = new Map(Array.from(strip.children, node => [node.dataset.photoId, node]));
  const wanted = new Set(photos.map(([id]) => id));
  for (const [id, node] of existing) if (!wanted.has(id)) node.remove();
  photos.forEach(([id, url], index) => {
    let button = existing.get(id);
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.dataset.photoId = id;
      const image = new Image();
      image.loading = 'lazy';
      image.alt = '';
      image.src = url;
      button.append(image);
    }
    const image = button.firstElementChild;
    if (image.complete && !image.naturalWidth && image.getAttribute('src') !== url) image.src = url;
    const ref = strip.children[index] || null;
    if (button !== ref) {
      if (button.parentNode === strip && strip.moveBefore) strip.moveBefore(button, ref);
      else strip.insertBefore(button, ref);
    }
    button.setAttribute('aria-label', 'Photo ' + (index + 1));
    button.setAttribute('aria-pressed', String(index === active));
  });
}

function showListingPhotos(card, item, images) {
  const photo = card.querySelector('.result-photo, .product-photo img');
  const urls = [item.image, ...images, ...(item.images || [])];
  const unique = new Map();
  for (const url of urls) {
    if (typeof url !== 'string' || !safeUrl(url)) continue;
    const identity = listingPhotoId(url);
    if (!unique.has(identity)) unique.set(identity, url);
  }
  if (unique.size > 1 && photo.complete && !photo.naturalWidth && !useListingPhotoFallback(photo)) {
    unique.delete(listingPhotoId(photo.src));
    photo.src = unique.values().next().value;
  }
  if (unique.size < 2) return;
  const strip = card.querySelector('.result-thumbs');
  const active = Math.max(0, [...unique.keys()].indexOf(listingPhotoId(photo.src)));
  syncPhotoStrip(strip, [...unique], active);
  strip.hidden = false;
  strip.onclick = event => {
    const button = event.target.closest('button');
    if (!button) return;
    strip.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-pressed', 'true');
    const src = unique.get(button.dataset.photoId);
    showListingPhoto(photo, src);
  };
  results.querySelector('.photo-dialog').dispatchEvent(new CustomEvent('listingphotosready', {detail: strip}));
}


function installListingGestures(track, dialog, step) {
  listingGestures = new AbortController();
  const {signal} = listingGestures;
  const scrollingThumbnails = event => {
    const strip = event.target.closest('.result-thumbs');
    return strip && strip.scrollWidth > strip.clientWidth + 1;
  };
  const canSwipe = event => !dialog.open && !scrollingThumbnails(event) &&
    !event.target.closest('input, textarea, [contenteditable]');
  let lastWheel = -Infinity;
  let wheelDirection = 0;
  let wheelTravel = 0;
  let wheelConsumed = false;
  let previousMagnitude = 0;
  let lastStep = -Infinity;
  let reverseTravel = 0;
  let touchStart;

  window.addEventListener('wheel', event => {
    if (event.ctrlKey || scrollingThumbnails(event)) return;
    const horizontal = event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX;
    if (!horizontal || (!event.shiftKey && Math.abs(horizontal) <= Math.abs(event.deltaY))) return;
    event.preventDefault();
    if (!canSwipe(event)) return;
    const direction = Math.sign(horizontal);
    const magnitude = Math.abs(horizontal) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1);
    if (event.deltaMode) {
      step(direction);
      return;
    }
    const pause = event.timeStamp - lastWheel;
    reverseTravel = direction === wheelDirection ? 0 : reverseTravel + magnitude;
    // Trackpad momentum decays in the original direction. A renewed pulse
    // or deliberate reversal can start another step before the tail ends.
    const renewedPulse = magnitude >= 12 &&
      event.timeStamp - lastStep >= 65 && magnitude > previousMagnitude * 1.5;
    if (pause > 120 || reverseTravel >= 12 || (wheelConsumed && renewedPulse)) {
      wheelTravel = direction === wheelDirection ? 0 : reverseTravel - magnitude;
      wheelConsumed = false;
      wheelDirection = direction;
      reverseTravel = 0;
    }
    lastWheel = event.timeStamp;
    previousMagnitude = magnitude;
    if (wheelConsumed || direction !== wheelDirection) return;
    wheelTravel += magnitude;
    if (wheelTravel < 12) return;
    wheelConsumed = true;
    lastStep = event.timeStamp;
    step(direction);
  }, {passive: false, signal});

  window.addEventListener('touchstart', event => {
    touchStart = canSwipe(event) && event.touches.length === 1 ? event.touches[0] : null;
  }, {passive: true, signal});
  window.addEventListener('touchcancel', () => { touchStart = null; }, {passive: true, signal});
  window.addEventListener('touchend', event => {
    if (!touchStart) return;
    const start = touchStart;
    touchStart = null;
    const end = [...event.changedTouches].find(touch => touch.identifier === start.identifier);
    if (!end) return;
    const x = start.clientX - end.clientX;
    const y = start.clientY - end.clientY;
    if (Math.abs(x) >= 24 && Math.abs(x) > Math.abs(y)) step(Math.sign(x));
  }, {passive: true, signal});
}

function renderResults(query, byPhoto) {
  const dotsMarkup = products.length > 1 ? `<div class="listing-dots cirkular-pagination" role="group" aria-label="Browse listings">
    ${products.map((item, index) => `<button type="button" aria-label="Listing ${index + 1}: ${escapeText(listingName(item))}"></button>`).join('')}
  </div>` : '';
  results.innerHTML = `<section class="listing-carousel" aria-labelledby="listing-heading">
    <h1 id="listing-heading" class="screen-reader">Cirkular search results</h1>
    <div class="result-track" aria-label="Matching listings">${products.map(item =>
      `<article class="result-card">
        <div class="result-media">
          <img class="result-photo" ${listingPhotoAttributes(item.image)} alt="${escapeText(listingName(item))}">
          ${photoExpandButton}
        </div>
        <div class="result-copy">
          <p class="result-seller">${escapeText(listingSeller(item))}</p>
          <h2>${escapeText(listingName(item))}</h2>
          <strong>${listingPrice(item)}</strong>
          ${photoThumbnails}
          <a class="action result-open" href="${escapeText(searchUrl(query, item, byPhoto))}">View listing <span aria-hidden="true">→</span></a>
        </div>
      </article>`
    ).join('')}</div>
    ${photoDialog}
  </section>
    ${dotsMarkup}`;
  status.textContent = `${products.length} secondhand listings`;
  const track = results.querySelector('.result-track');
  const dots = [...results.querySelectorAll('.listing-dots button')];
  const cards = [...track.children];
  const dialog = installPhotoViewer();
  const start = Math.max(0, products.findIndex(item => item.id === lastViewedListing));
  let active = -1;

  const position = index => index * track.getBoundingClientRect().width;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function goTo(index, animate = true) {
    if (index === active) return;
    active = index;
    dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === index)));
    track.scrollTo({ left: position(index), behavior: animate && !reducedMotion.matches ? 'smooth' : 'instant' });
    loadPhotos(cards[index], products[index]);
  }

  dots.forEach((dot, index) => dot.addEventListener('click', () => goTo(index)));
  track.addEventListener('focusin', event => {
    const index = cards.indexOf(event.target.closest('.result-card'));
    if (index >= 0) goTo(index, false);
  });
  if (cards.length > 1) {
    installListingGestures(track, dialog, direction => goTo(Math.max(0, Math.min(cards.length - 1, active + direction))));
    const observer = new ResizeObserver(() => {
      track.scrollTo({ left: position(active), behavior: 'instant' });
    });
    observer.observe(track);
    listingGestures.signal.addEventListener('abort', () => {
      observer.disconnect();
    }, {once: true});
  }
  goTo(start, false);
}

function distinctListingPhotos(listings) {
  const seenPhotos = new Set();
  return listings.filter(item => {
    const photo = listingPhotoId(item.image);
    if (seenPhotos.has(photo)) return false;
    seenPhotos.add(photo);
    return true;
  });
}

function jeansVariety(listings) {
  const candidates = listings.slice();
  const features = item => {
    const title = item.title.toLowerCase();
    return [
      title.match(/\b(?:black|white|gray|grey|light wash|dark wash|medium wash|indigo|blue|pink|brown|cream)\b/)?.[0],
      title.match(/\b(?:wide[ -]leg|flare|bootcut|straight|skinny|baggy|relaxed|loose|slim|tapered|boyfriend)\b/)?.[0].replace('-', ' '),
      item.brand?.toLowerCase(), item.marketplace, listingCost(item),
    ];
  };
  const chosen = [];
  const used = Array.from({length: 5}, () => new Set());
  const weights = [5, 5, 2, 2, 25];
  while (chosen.length < LISTING_LIMIT && candidates.length) {
    let best = 0;
    let bestScore = -Infinity;
    candidates.forEach((item, index) => {
      const score = features(item).reduce((sum, value, i) =>
        sum + (value && !used[i].has(value) ? weights[i] : 0), 0) - index / 20;
      if (score > bestScore) {
        best = index;
        bestScore = score;
      }
    });
    const [item] = candidates.splice(best, 1);
    chosen.push(item);
    features(item).forEach((value, i) => used[i].add(value));
  }
  return chosen;
}

const reduceNavigationMotion = matchMedia('(prefers-reduced-motion: reduce)');
const desktopListingHover = matchMedia('(min-width: 681px) and (hover: hover) and (pointer: fine)');
let panelTransition;
let listingEntryPointer;

function clearListingEntry() {
  listingEntryPointer = undefined;
  delete marketplace.dataset.listingEntry;
}

marketplace.addEventListener('pointermove', event => {
  if (!listingEntryPointer || (event.clientX === listingEntryPointer.x && event.clientY === listingEntryPointer.y)) return;
  if (!results.querySelector('.product-detail') || panelTransition ||
      results.getAnimations().some(animation => animation.playState === 'running')) return;
  clearListingEntry();
});

function changeResults(update, direction) {
  panelTransition?.skipTransition();
  for (const animation of results.getAnimations()) {
    if (!(animation instanceof CSSAnimation)) animation.cancel();
  }
  if (direction === 'arrival') {
    const start = marketHeader.getBoundingClientRect().top;
    delete marketplace.dataset.searchStart;
    update();
    if (!reduceNavigationMotion.matches) {
      const options = {duration: 420, easing: 'cubic-bezier(.22, 1, .36, 1)'};
      marketHeader.animate([
        {transform: `translateY(${start - marketHeader.getBoundingClientRect().top}px)`},
        {transform: 'translateY(0)'},
      ], options);
      results.animate([
        {transform: `translateY(${Math.max(80, innerHeight - results.getBoundingClientRect().top)}px)`},
        {transform: 'translateY(0)'},
      ], options);
    }
    return;
  }
  if (!direction || !results.childElementCount || reduceNavigationMotion.matches) {
    update();
    return;
  }
  const backwards = direction === 'back';
  if (document.startViewTransition) {
    document.documentElement.dataset.mpVt = direction;
    results.dataset.panelDirection = direction;
    const transition = document.startViewTransition(update);
    panelTransition = transition;
    const clear = () => {
      if (panelTransition !== transition) return;
      panelTransition = undefined;
      delete results.dataset.panelDirection;
      delete document.documentElement.dataset.mpVt;
    };
    transition.finished.then(clear, clear);
  } else {
    update();
    results.animate([
      { opacity: 0, transform: `translate3d(${backwards ? '-20px' : '20px'}, 0, 0)` },
      { opacity: 1, transform: 'translate3d(0, 0, 0)' },
    ], { duration: 280, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  }
}

function animateEmbeddedLanding({ hold = false } = {}) {
  const root = document.documentElement;
  if (!root.classList.contains('mp-embedded') || !root.hasAttribute('data-market-landing')) {
    root.classList.remove('mp-landing-armed', 'mp-landing-entering');
    return;
  }
  if (reduceNavigationMotion.matches) {
    root.classList.remove('mp-landing-armed', 'mp-landing-entering');
    return;
  }
  if (hold) {
    root.classList.remove('mp-landing-entering');
    root.classList.add('mp-landing-armed');
    return;
  }
  root.classList.remove('mp-landing-entering');
  root.classList.add('mp-landing-armed');
  void form.offsetWidth;
  root.classList.remove('mp-landing-armed');
  root.classList.add('mp-landing-entering');
  const clearEnter = () => root.classList.remove('mp-landing-entering');
  form.addEventListener('animationend', clearEnter, { once: true });
  setTimeout(clearEnter, 620);
}

function animateMarketplaceHeader({ hold = false } = {}) {
  if (document.documentElement.hasAttribute('data-listing-view')) return;
  if (reduceNavigationMotion.matches || !matchMedia('(width > 680px)').matches) return;
  const header = back.closest('header');
  header.classList.remove('market-header-entering');
  document.documentElement.classList.toggle('ck-market-hold', hold);
  void header.offsetWidth;
  const travel = form.getBoundingClientRect().left - back.getBoundingClientRect().left + 12;
  header.style.setProperty('--market-back-travel', travel + 'px');
  header.classList.add('market-header-entering');
  if (!hold) {
    back.addEventListener('animationend', () => {
      if (!document.documentElement.classList.contains('ck-market-hold')) {
        header.classList.remove('market-header-entering');
      }
    }, { once: true });
  }
}

async function fetchRankedListings(query, sequence) {
  const brief = parseShoppingBrief(query);
  const candidates = new Map();
  const rank = () => matchAndRankProducts([...candidates.values()], brief)
    .filter(item => item.image && item.url && safeUrl(item.image) && safeUrl(item.url));
  async function fetchBatch(timeout, attempt = 0) {
    const params = new URLSearchParams({ q: query });
    if (attempt) params.set('attempt', String(attempt));
    const response = await fetch(`/api/source?${params}`, {
      cache: 'no-store', signal: AbortSignal.timeout(timeout)
    });
    if (!response.ok) throw new Error('Live sourcing unavailable');
    const data = await response.json();
    if (!Array.isArray(data.listings)) throw new Error('Invalid sourcing response');
    for (const listing of data.listings) candidates.set(listing.id, listing);
  }
  await fetchBatch(16000);
  if (sequence === searchSequence && rank().length < 2) {
    // A partial provider response can leave a usable result. Keep it if the retry fails.
    await fetchBatch(7500, 1).catch(() => {});
  }
  return rank();
}

async function encodeSearchPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = url;
    await photo.decode();
    const scale = Math.min(1, 512 / Math.max(photo.naturalWidth, photo.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(photo.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(photo.naturalHeight * scale));
    const context = canvas.getContext('2d', { alpha: false });
    context.fillStyle = '#fff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(photo, 0, 0, canvas.width, canvas.height);
    const jpeg = canvas.toDataURL('image/jpeg', .84);
    if (jpeg.startsWith('data:image/jpeg;base64,')) return jpeg.split(',')[1];
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function fetchPhotoListings(file, sequence) {
  const image = await encodeSearchPhoto(file).catch(() => '');
  if (sequence !== searchSequence) return [];
  if (!image) throw new Error('Choose a photo your browser can open, such as a JPEG or PNG.');
  try {
    const response = await fetch('/api/ebay-search', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image, format: 'marketplace' }), signal: AbortSignal.timeout(12000)
    });
    if (!response.ok) throw new Error(`Photo search ${response.status}`);
    const { listings } = await response.json();
    const eligible = listings.filter(item => item?.id && item.title && Number.isFinite(item.price) && safeUrl(item.image) && safeUrl(item.url));
    return distinctListingPhotos(eligible)
      .slice(0, LISTING_LIMIT)
      .map(item => ({ ...item, kore: evaluateListingWithKore(item), fitSummary: listingFitSummary(item) }));
  } catch {
    throw new Error('eBay photo search is temporarily unavailable. Try again in a moment.');
  }
}

function setListingHeader(itemId, query, byPhoto) {
  document.documentElement.toggleAttribute('data-listing-view', Boolean(itemId));
  if (itemId) marketHeader.classList.remove('market-header-entering');
  back.href = itemId ? searchUrl(query, null, byPhoto) : returnHref;
  back.setAttribute('aria-label', itemId ? 'Back to results' : returnLabel);
}

async function renderLocation({ focus = false, refresh = false, motion = false, photoFile } = {}) {
  results.querySelector('.photo-dialog[open]')?.close();
  panelTransition?.skipTransition();
  listingGestures?.abort();
  photoContrastObserver?.disconnect();
  const params = new URLSearchParams(location.search);
  const query = (params.get('q') ?? '').trim().slice(0, input.maxLength);
  if (input.value !== query) {
    input.value = query;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }
  const sequence = ++searchSequence;
  const itemId = params.get('item');
  const byPhoto = params.has('photo');
  if (!results.childElementCount) setListingHeader(itemId, query, byPhoto);
  let photoSearch = history.state?.photoSearch;
  const directEbay = /^ebay-v1\|\d{9,15}\|\d{1,15}$/.test(itemId || '');
  const fetchText = !byPhoto && !directEbay && (refresh || query !== loadedQuery);
  form.toggleAttribute('data-searching', fetchText && Boolean(query));
  if (byPhoto) {
    loadedQuery = undefined;
    if (photoFile) {
      listingPhotos.clear();
      results.setAttribute('aria-busy', 'true');
      status.textContent = 'Searching eBay by photo…';
      changeResults(() => {
        results.innerHTML = '<div class="empty-panel"><div class="empty-copy"><h2>Searching eBay by photo…</h2></div></div>';
      }, marketplace.hasAttribute('data-search-start') ? 'arrival' : null);
      try {
        photoSearch = { listings: await fetchPhotoListings(photoFile, sequence) };
      } catch (error) {
        photoSearch = { error: error.message };
      }
      if (sequence !== searchSequence) return;
      history.replaceState({ photoSearch }, '');
    }
    products = photoSearch?.listings ?? [];
  } else if (fetchText) {
    listingPhotos.clear();
    results.setAttribute('aria-busy', 'true');
    status.textContent = 'Finding secondhand listings…';
    let ranked;
    try {
      ranked = query ? await fetchRankedListings(query, sequence) : [];
    } catch {
      if (sequence !== searchSequence) return;
      products = [];
      loadedQuery = undefined;
      changeResults(() => {
        if (sequence !== searchSequence) return;
        clearListingEntry();
        setListingHeader(itemId, query, byPhoto);
        form.removeAttribute('data-searching');
        results.innerHTML = '<div class="empty-panel"><div class="empty-copy"><h2>Live search is temporarily unavailable.</h2><p>Try your search again in a moment.</p></div></div>';
        status.textContent = 'Live search is temporarily unavailable.';
        results.setAttribute('aria-busy', 'false');
        results.scrollTop = 0;
      }, marketplace.hasAttribute('data-search-start') ? 'arrival' : null);
      return;
    }
    if (sequence !== searchSequence) return;
    const distinct = distinctListingPhotos(ranked);
    products = /^(?:denim\s+)?jeans$/i.test(query) ? jeansVariety(distinct) : distinct.slice(0, LISTING_LIMIT);
    if (products.length === LISTING_LIMIT && !products.some(shipsInternationally)) {
      const last = products.at(-1);
      const international = distinct.find(item => shipsInternationally(item) && Number.isFinite(item.shippingEst)
        && item.relevanceRatio >= last.relevanceRatio && listingCost(item) <= listingCost(last));
      if (international) products[LISTING_LIMIT - 1] = international;
    }
    const bestEbayMatch = ranked.find(item => item.marketplace === 'eBay');
    if (bestEbayMatch && !products.some(item => item.marketplace === 'eBay')) {
      const ebayPhoto = listingPhotoId(bestEbayMatch.image);
      const samePhoto = products.findIndex(item => listingPhotoId(item.image) === ebayPhoto);
      products.splice(samePhoto < 0 ? LISTING_LIMIT - 1 : samePhoto, 1, bestEbayMatch);
    }
    loadedQuery = query;
  }

  let selected = products.find(item => item.id === itemId);
  if (!selected && itemId?.startsWith('ebay-')) {
    try {
      const response = await fetch('/api/source?' + new URLSearchParams({listing:itemId}), {
        cache:'no-store', signal:AbortSignal.timeout(12000)
      });
      if (response.ok) {
        const {listing} = await response.json();
        if (listing?.id === itemId && safeUrl(listing.url) && safeUrl(listing.image)) {
          selected = {...listing, kore:evaluateListingWithKore(listing), fitSummary:listingFitSummary(listing)};
        }
      }
    } catch { /* The unavailable state below keeps a stale link from opening a different item. */ }
    if (sequence !== searchSequence) return;
  }
  const inDetail = Boolean(selected);
  const direction = inDetail ? 'forward' : results.querySelector('.product-detail') ? 'back' : 'forward';
  changeResults(() => {
    if (sequence !== searchSequence) return;
    form.removeAttribute('data-searching');
    setListingHeader(itemId, query, byPhoto);
    if (!inDetail) clearListingEntry();
    if (inDetail) {
      lastViewedListing = selected.id;
      results.innerHTML = renderListing(selected);
      installPhotoViewer();
      loadPhotos(results.querySelector('.product-detail'), selected);
      const koreDetails = results.querySelector('.product-analysis');
      if (koreDetails) {
        koreDetails.addEventListener('toggle', () => {
          if (koreDetails.open && document.documentElement.classList.contains('mp-embedded')) {
            requestAnimationFrame(() => {
              const buyBtn = results.querySelector('.product-copy .buy');
              if (buyBtn) buyBtn.scrollIntoView({ behavior: reduceNavigationMotion.matches ? 'instant' : 'smooth', block: 'nearest' });
            });
          }
        });
      }
      status.textContent = selected.title;
    } else if (itemId) {
      results.innerHTML = '<div class="empty-panel"><div class="empty-copy"><h2>This listing is unavailable.</h2><a class="market-results-back" href="' + escapeText(searchUrl(query, null, byPhoto)) + '">Back to results</a></div></div>';
      status.textContent = 'Listing unavailable';
    } else if (products.length) {
      renderResults(query, byPhoto);
    } else if (byPhoto) {
      const message = photoSearch?.error || (photoSearch?.listings ? 'No matching eBay listings. Try another photo.' : 'Choose a photo to search eBay.');
      results.innerHTML = `<div class="empty-panel"><div class="empty-copy"><h2>${escapeText(message)}</h2></div></div>`;
      status.textContent = message;
    } else {
      results.innerHTML = renderEmpty(query);
      status.textContent = query ? 'No matching listings' : '';
    }
    results.setAttribute('aria-busy', 'false');
    results.scrollTop = 0;
    if (focus && !matchMedia('(pointer: coarse)').matches) {
      const heading = results.querySelector('h1, h2');
      if (heading) {
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
      window.scrollTo(0, 0);
    }
  }, query && marketplace.hasAttribute('data-search-start') ? 'arrival' : motion ? direction : null);
}

function navigate(url, options = {}, state = null) {
  history.pushState(state, '', url);
  renderLocation({ focus: true, motion: true, ...options });
}

photoButton?.addEventListener('click', () => photoInput?.click());
photoInput?.addEventListener('change', () => {
  const [photoFile] = photoInput.files;
  photoInput.value = '';
  if (!photoFile) return;
  lastViewedListing = undefined;
  navigate(searchUrl('', null, true), { photoFile });
});

form.addEventListener('submit', event => {
  event.preventDefault();
  if (input.value.trim()) {
    lastViewedListing = undefined;
    navigate(searchUrl(input.value.trim()), { refresh: true });
  }
});

document.addEventListener('click', event => {
  const link = event.target.closest('.result-open, .browse-photos a, .market-results-back, .back-arrow[aria-label="Back to results"]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const state = new URL(link.href).searchParams.has('photo') ? { photoSearch: history.state?.photoSearch } : {};
  if (link.matches('.market-results-back, .back-arrow')) {
    if (history.state?.returnToResults === link.href) {
      history.back();
    } else {
      history.replaceState(state, '', link.href);
      renderLocation({ focus: true, motion: true });
    }
    return;
  }
  if (link.matches('.result-open')) {
    const resultsUrl = new URL(link.href);
    resultsUrl.searchParams.delete('item');
    state.returnToResults = resultsUrl.href;
    if (desktopListingHover.matches && !document.documentElement.classList.contains('mp-embedded')) {
      // The layout changes under the pointer. Wait for movement before treating it as hover.
      listingEntryPointer = { x: event.clientX, y: event.clientY };
      marketplace.dataset.listingEntry = '';
    }
  }
  navigate(link.href, {}, state);
});

window.addEventListener('popstate', () => renderLocation({focus: true, motion: true}));
const arrivalParams = new URLSearchParams(location.search);
const inPersistentShell = arrivalParams.get('shell') === '1' && window.self !== window.top;
const inEmbeddedApp = document.documentElement.classList.contains('mp-embedded');
if (arrivalParams.get('from') === 'world' && !arrivalParams.get('q')) {
  marketplace.classList.add('marketplace-from-world');
} else if (inEmbeddedApp) {
  let embeddedAnimPlayed = false;
  if (!arrivalParams.get('q') && !arrivalParams.get('item') && !arrivalParams.has('photo')) {
    animateEmbeddedLanding({ hold: true });
  }
  const playEmbeddedEntry = () => {
    const p = new URLSearchParams(location.search);
    const onLanding = !p.get('q')?.trim() && !p.get('item') && !p.has('photo');
    if (onLanding && !embeddedAnimPlayed) {
      embeddedAnimPlayed = true;
      requestAnimationFrame(() => animateEmbeddedLanding({ hold: false }));
    } else if (!onLanding) {
      document.documentElement.classList.remove('mp-landing-armed', 'mp-landing-entering');
    }
  };
  // Safety fallback so opening Marketplace directly in /app/ always stretches cleanly after pane settles
  const embeddedSafetyTimer = setTimeout(playEmbeddedEntry, 560);
  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin) return;
    if (event.data?.type === 'ck-pane-enter' && event.data.mode === 'shop') {
      clearTimeout(embeddedSafetyTimer);
      embeddedAnimPlayed = false;
      playEmbeddedEntry();
      return;
    }
    if (event.data?.type === 'ck-shell-state') {
      const p = new URLSearchParams(location.search);
      const onLanding = !p.get('q')?.trim() && !p.get('item') && !p.has('photo');
      if (!event.data.visible && onLanding) {
        clearTimeout(embeddedSafetyTimer);
        embeddedAnimPlayed = false;
        animateEmbeddedLanding({ hold: true });
      }
    }
  });
} else if (inPersistentShell) {
  // Hold the collapsed black pill poised until the 540ms shell glide lands so the user watches it stretch in
  if (!arrivalParams.get('q')) {
    animateMarketplaceHeader({ hold: true });
  }
  let shellAnimPlayed = false;
  const playShellEntry = () => {
    const hasQuery = Boolean(new URLSearchParams(location.search).get('q')?.trim());
    if (!hasQuery && !shellAnimPlayed) {
      shellAnimPlayed = true;
      requestAnimationFrame(() => animateMarketplaceHeader({ hold: false }));
    } else {
      document.documentElement.classList.remove('ck-market-hold');
    }
  };
  const holdSafetyTimer = setTimeout(playShellEntry, 900);
  window.addEventListener('message', (event) => {
    if (event.origin !== location.origin || event.data?.type !== 'ck-shell-state') return;
    clearTimeout(holdSafetyTimer);
    const hasQuery = Boolean(new URLSearchParams(location.search).get('q')?.trim());
    if (event.data.visible) {
      if (!hasQuery && (!shellAnimPlayed || event.data.reenter)) {
        shellAnimPlayed = true;
        requestAnimationFrame(() => animateMarketplaceHeader({ hold: false }));
      } else {
        document.documentElement.classList.remove('ck-market-hold');
      }
    } else if (!hasQuery) {
      // Re-arm collapsed state while off-screen so re-entering Marketplace replays the stretch smoothly
      shellAnimPlayed = false;
      animateMarketplaceHeader({ hold: true });
    }
  });
} else {
  (window.__ckCanvasReady || Promise.resolve()).then(() => {
    requestAnimationFrame(() => animateMarketplaceHeader({ hold: false }));
  });
}
renderLocation();
