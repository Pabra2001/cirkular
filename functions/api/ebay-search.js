import {ebayDeliveryContext, ebayMarketplaceListings, getEbayToken} from './source.js';

const responseHeaders = {'Cache-Control':'no-store'};
const reply = (data, status = 200) => Response.json(data, {status, headers:responseHeaders});
const maximumBytes = 420000;

export async function onRequestPost({request, env}) {
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return reply({error:'Expected JSON'}, 415);
  if (!request.body || Number(request.headers.get('Content-Length')) > maximumBytes) return reply({error:'Invalid request size'}, 413);
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let text = '', bytes = 0, input;
  try {
    for (;;) {
      const {value, done} = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maximumBytes) {
        await reader.cancel();
        return reply({error:'Image is too large'}, 413);
      }
      text += decoder.decode(value, {stream:true});
    }
    input = JSON.parse(text + decoder.decode());
  } catch { return reply({error:'Invalid search'}, 400); }
  if (!input || typeof input !== 'object') return reply({error:'Invalid search'}, 400);
  const {image, query, retailPrice, attempt = 0, format} = input;
  if (image !== undefined) {
    if (typeof image !== 'string' || !image.startsWith('/9j/') || !/^[A-Za-z0-9+/]+={0,2}$/.test(image) || query !== undefined) {
      return reply({error:'Expected one JPEG photo'}, 400);
    }
  } else if (typeof query !== 'string' || !query.trim() || query.length > 300) {
    return reply({error:'Expected a product name'}, 400);
  }
  if (!Number.isInteger(attempt) || attempt < 0 || attempt > 416 ||
      (retailPrice != null && (!Number.isFinite(retailPrice) || retailPrice < 0))) return reply({error:'Invalid filters'}, 400);
  const url = new URL('https://api.ebay.com/buy/browse/v1/item_summary/' + (image ? 'search_by_image' : 'search'));
  const price = retailPrice > 1 ? ',price:[1..' + (Math.floor(retailPrice * 100 + 1e-6) / 100).toFixed(2) + '],priceCurrency:USD' : '';
  const delivery = ebayDeliveryContext(request);
  const region = format === 'marketplace' ? `${image ? '' : ',itemLocationRegion:WORLDWIDE'},${delivery.filter}` : '';
  url.search = new URLSearchParams({filter:'conditions:{USED}' + price + region, limit:'24'});
  if (!image) {
    url.searchParams.set('q', query.trim());
    if (attempt) url.searchParams.set('offset', String(attempt * 24));
  }
  try {
    const token = await getEbayToken(env);
    const result = await fetch(url, {
      method:image ? 'POST' : 'GET',
      headers:{Authorization:'Bearer ' + token, 'Content-Type':'application/json',
        ...(format === 'marketplace' ? delivery.headers : {'X-EBAY-C-MARKETPLACE-ID':'EBAY_US'})},
      body:image ? JSON.stringify({image}) : undefined, signal:AbortSignal.timeout(6500)
    });
    if (!result.ok) return reply({error:'eBay search unavailable'}, 502);
    const {itemSummaries = []} = await result.json();
    if (format === 'marketplace') {
      const retrievedAt = new Date().toISOString();
      return reply({listings:ebayMarketplaceListings(itemSummaries, retrievedAt, delivery.country)});
    }
    return reply({itemSummaries:itemSummaries.map(({itemId,title,price,condition,itemWebUrl,image,thumbnailImages,additionalImages,localizedAspects,shippingOptions}) =>
      ({itemId,title,price,condition,itemWebUrl,image,thumbnailImages,additionalImages,localizedAspects,shippingOptions}))});
  } catch { return reply({error:'eBay search unavailable'}, 502); }
}
