import assert from 'node:assert/strict';
import { test } from 'node:test';
import { archiveCatalog } from '../functions/_shared/archive-catalog.js';
import { selectArchiveWorks, onRequestGet as archive } from '../functions/api/history.js';
import tvSeed from '../functions/_shared/tv-seed.js';
import { REVIEWED_FILMS } from "../functions/_shared/tv-sources.js";
import { collectTvCatalog, onRequestGet as tv } from '../functions/api/tv.js';

const rhythmus = 'Rhythmus21';
const meshes = 'Meshes_Of_The_Afternoon_Maya_Deren';

function request(feed, exclude = []) {
  const query = new URLSearchParams({ exclude: exclude.join(',') });
  if (feed === 'tv') query.set('list', '1');
  return { request: new Request('https://cirkular.test/api/' + feed + '?' + query) };
}

const publicDomain = 'https://creativecommons.org/licenses/publicdomain/';
function licensed(doc, collection = 'prelinger') {
  return { collection, licenseurl: publicDomain, description: "A documentary", ...doc };
}

function mockFilms(t, lookup, badVideo = new Set()) {
  return t.mock.method(globalThis, 'fetch', async (url, opts) => {
    const { pathname, searchParams, hostname } = new URL(url);
    if (hostname === 'raw.githubusercontent.com') return Response.json(await collectTvCatalog());
    if (pathname === '/advancedsearch.php') {
      return Response.json({ response: { docs: lookup(searchParams.get('q')) } });
    }
    if (hostname === 'upload.wikimedia.org') return new Response(null, { status: 503 });
    const id = pathname.split('/')[2];
    if (pathname.startsWith('/metadata/')) {
      return Response.json({ result: id.startsWith('fixture-')
        ? [{ name: 'trailer.mp4', size: '8000000', length: '110' }, { name: 'film.mp4', size: '10000000', length: '450' }]
        : [] });
    }
    if (opts?.headers?.Range && !badVideo.has(id)) {
      assert.equal(opts.cache, 'no-store');
      return new Response(new Uint8Array(1024), { status: 206, headers: {
        'content-type': 'video/mp4', 'content-range': 'bytes 0-1023/10000000',
      } });
    }
    return new Response(null, { status: 503 });
  });
}

test('TV gates discovery by collection, rights, history, and actual playback', async (t) => {
  const titles = [
    licensed({ identifier: 'fixture-rhythmus2', title: 'Hans Richter — Rhythmus XXI', subject: 'attention' }),
    licensed({ identifier: 'fixture-meshes2', title: 'Meshes of the Afternoon (1943)', subject: 'mourning' }),
    licensed({ identifier: 'fixture-missing-rights', title: 'Lost Glass', subject: 'memory', licenseurl: undefined }),
    licensed({ identifier: 'fixture-duplicate', title: 'Counterlight Blender Open Movie 804p', subject: 'listening' }),
    licensed({ identifier: 'fixture-poster', title: 'Wrong Collection', subject: 'dissent' }, 'opensource_movies'),
    licensed({ identifier: 'fixture-seder', title: 'Seder Masochism', subject: 'identity', licenseurl: 'https://creativecommons.org/publicdomain/zero/1.0/' }, 'open-film-trust'),
    licensed({ identifier: 'fixture-noncommercial', title: 'Conditional Film', subject: 'identity', licenseurl: 'https://creativecommons.org/licenses/by-nc/4.0/' }, 'open-film-trust'),
    licensed({ identifier: 'fixture-broken', title: 'Unplayable Work', subject: 'displacement' }),
    licensed({ identifier: 'fixture-new', title: 'Counterlight', creator: 'New Artist', subject: 'listening' }),
    licensed({ identifier: 'fixture-trust', title: 'A Different Coast', creator: 'Another Director', subject: 'ecology',
      licenseurl: 'https://creativecommons.org/licenses/by-sa/4.0/' }, 'open-film-trust'),
  ];
  const fetch = mockFilms(t, () => titles, new Set(['fixture-broken']));
  const { channels } = await (await tv(request('tv', [rhythmus, meshes]))).json();
  assert.equal(channels.length, 2);
  assert.ok(channels.some(channel => channel.identifier === 'fixture-trust'));
  assert.equal(channels.filter(channel => ['fixture-duplicate', 'fixture-new'].includes(channel.identifier)).length, 1);
  assert.ok(channels.every(channel => channel.src.includes('file=film.mp4') && channel.licenseUrl && channel.sourceUrl));
  assert.ok(fetch.mock.calls.some(call => String(call.arguments[0]).includes('collection%3Aprelinger')));
  assert.ok(fetch.mock.calls.some(call => String(call.arguments[0]).includes('collection%3Aopen-film-trust')));

  const second = await (await tv(request('tv', [rhythmus, meshes, ...channels.map(channel => channel.workKey)]))).json();
  assert.deepEqual(second.channels, []);
});

test('TV fills fourteen distinct channels and carries exclusions into a continuation', async (t) => {
  const subjects = [
    'mourning', 'deep listening', 'memory', 'censorship', 'colonialism', 'propaganda',
    'friendship', 'rivalry', 'betrayal', 'silence', 'alienation', 'ecology', 'erosion',
    'surveillance', 'displacement', 'spirituality', 'labor', 'metamorphosis',
  ];
  const films = subjects.map((subject, index) => licensed({
    identifier: `fixture-lineup-${index}`, title: `Screening ${index}`, creator: `Director ${index}`, subject,
  }));
  mockFilms(t, () => films);
  const reviewedIds = REVIEWED_FILMS.map(film => film.id);
  const initial = new URL(request('tv', [films[0].identifier, films[1].identifier, ...reviewedIds]).request.url);
  initial.searchParams.set('count', '14');
  const { channels } = await (await tv({ request: new Request(initial) })).json();
  assert.equal(channels.length, 14);
  assert.equal(new Set(channels.map(channel => channel.theme)).size, 14);
  assert.deepEqual(channels.slice(-2).map(channel => channel.id), ['13', '14']);
  assert.ok(channels.every(channel => ![films[0].identifier, films[1].identifier].includes(channel.identifier)));

  const selected = channels.slice(0, 13);
  const continuation = new URL('https://cirkular.test/api/tv');
  continuation.search = new URLSearchParams({
    list: '1', count: '1',
    exclude: [...selected.slice(0, 11).flatMap(channel => [channel.identifier, channel.workKey]), ...reviewedIds].join(','),
    themes: selected.map(channel => channel.theme).join(','),
    creators: selected.map(channel => channel.creatorKey).join(','),
  });
  const more = await (await tv({ request: new Request(continuation) })).json();
  assert.equal(more.channels.length, 1);
  assert.ok(more.channels.every(channel => !selected.some(prior =>
    prior.identifier === channel.identifier || prior.theme === channel.theme || prior.creatorKey === channel.creatorKey)));
});

test('TV keeps a verified catalog during an outage and honors exhausted viewing history', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('Upstream unavailable'); });
  const { channels } = await (await tv(request('tv', [rhythmus, meshes]))).json();
  assert.equal(channels.length, 12);
  assert.ok(channels.every(channel => tvSeed.some(item => item.id === channel.identifier)));
  const exhausted = await (await tv(request('tv', tvSeed.map(item => item.workKey)))).json();
  assert.deepEqual(exhausted.channels, []);
});

test('TV outside-collection streams use fixed reviewed sources and honor byte ranges', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.ok(url.startsWith('https://upload.wikimedia.org/wikipedia/commons/'));
    assert.equal(opts.headers.get('range'), 'bytes=0-1023');
    return new Response(new Uint8Array(1024), { status: 206, headers: {
      'content-type': 'video/webm', 'content-range': 'bytes 0-1023/10000000',
    } });
  });
  const external = open => tv({request: new Request('https://cirkular.test/api/tv?' + new URLSearchParams({ open, mobile: '1' }),
    { headers: { Range: 'bytes=0-1023' } })});
  const blocked = await external('https://example.test/video');
  assert.equal(blocked.status, 404);
  assert.equal(fetch.mock.calls.length, 0);
  const valid = await external('open-cosmos-laundromat');
  assert.equal(valid.status, 206);
  assert.equal(valid.headers.get('content-type'), 'video/webm');
  await valid.body.cancel();
});

test('TV balances a large Prelinger pool with playable outside collections', async (t) => {
  const cc = 'https://creativecommons.org/licenses/by-sa/3.0/nl/';
  const eyeUrl = 'https://www.openbeelden.nl/files/01/eye.mp4';
  const mockCatalog = [
    ...Array.from({ length: 30 }, (_, index) => ({
      id: 'pre-' + index, title: 'Prelinger ' + index, workKey: 'p' + index,
      file: 'film.mp4', sourceKind: 'prelinger', license: publicDomain, theme: 'Design',
    })),
    ...['eye', 'sound-and-vision', 'media-art-institute', 'celluloid-remix'].flatMap((sourceKind, source) =>
      Array.from({ length: 6 }, (_, index) => {
        const id = source * 10 + index + 10;
        return {
          id: 'oi-' + id, title: 'Edition ' + id, workKey: 'e' + id, theme: sourceKind,
          media: eyeUrl, sourceUrl: 'https://www.openbeelden.nl/media/' + id, license: cc, sourceKind,
        };
      })),
    { id: 'oi-99', media: 'https://www.openbeelden.nl.evil.test/files/01/film.mp4',
      sourceUrl: 'https://www.openbeelden.nl/media/99', sourceKind: 'eye', license: cc },
  ];
  const fetch = t.mock.method(globalThis, 'fetch', async (url, opts) => {
    if (new URL(url).hostname === 'raw.githubusercontent.com') return Response.json(mockCatalog);
    assert.equal(url, eyeUrl);
    assert.equal(opts.redirect, 'manual');
    assert.equal(opts.headers.get('range'), 'bytes=0-1023');
    return new Response(new Uint8Array(1024), { status: 206, headers: { 'content-type': 'video/mp4' } });
  });
  const url = 'https://cirkular.test/api/tv?list=1&count=14&webm=0';
  const { channels } = await (await tv({ request: new Request(url) })).json();
  assert.equal(channels.length, 14);
  assert.equal(new Set(channels.map(channel => channel.source)).size, 5);
  assert.ok(channels.filter(channel => channel.source === 'Prelinger Archives').length <= 4);
  const external = channels.find(channel => channel.source === 'Eye Filmmuseum');
  const playable = await tv({
    request: new Request(new URL(external.src, url), { headers: { Range: 'bytes=0-1023' } }),
  });
  assert.equal(playable.status, 206);
  assert.equal(playable.headers.get('content-type'), 'video/mp4');
  await playable.body.cancel();
  const invalid = await tv({ request: new Request('https://cirkular.test/api/tv?open=oi-99') });
  assert.equal(invalid.status, 404);
  assert.equal(fetch.mock.calls.filter(call => call.arguments[0] === eyeUrl).length, 1);
});

test('Archive returns diverse fresh works from its reviewed catalog when upstreams fail', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('Upstream unavailable'); });
  const excluded = ['aic:66489'];
  const seen = new Set(excluded);
  for (let visit = 0; visit < 6; visit++) {
    const { items } = await (await archive(request('history', [...seen]))).json();
    assert.equal(items.length, 24);
    if (visit < 3) {
      assert.ok(new Set(items.map(item => item.source)).size >= 2);
      assert.ok(new Set(items.map(item => item.medium)).size >= 3);
    }
    for (const item of items) {
      assert.ok(!seen.has(item.id) && !seen.has(item.workKey));
      assert.ok(item.src.startsWith('/assets/archive-catalog/'));
      seen.add(item.id);
      seen.add(item.workKey);
    }
  }
});

test('Archive expands Chicago and Smithsonian pools, rejects closed media, and excludes by work key', async (t) => {
  const chicagoItem = {
    id: 'aic:980001', title: 'Figure, an unseen study', artist: 'Käthe Kollwitz', medium: 'visual',
    source: 'Art Institute of Chicago',
    src: 'https://www.artic.edu/iiif/2/e3c70404-f27e-d926-60fb-e73513c7dce1/full/650,/0/default.jpg',
  };
  function record(id, type, rights) {
    return JSON.stringify({
      unitCode: 'NMAAHC', content: {
        indexedStructured: { object_type: [type] },
        descriptiveNonRepeating: {
          record_ID: id, title: { content: id }, record_link: 'https://nmaahc.si.edu/object/' + id,
          online_media: { media: [{ type: 'Images', idsId: id, usage: { access: rights } }] },
        },
      },
    });
  }
  t.mock.method(globalThis, 'fetch', async (url) => {
    const source = new URL(url);
    if (source.hostname === 'raw.githubusercontent.com') return Response.json([
      chicagoItem, { ...chicagoItem, id: 'aic:980002', src: 'https://example.test/no.jpg' },
    ]);
    if (source.pathname === '/public/collection/v1.1/search') {
      return Response.json({ objectIDs: [980003] });
    }
    if (source.pathname === '/public/collection/v1/objects/980003') {
      return Response.json({
        objectID: 980003, title: 'Nude Portrait', artistDisplayName: 'Egon Schiele',
        isPublicDomain: true, primaryImageSmall: 'https://images.metmuseum.org/CRDImages/dp/web-large/study.jpg',
      });
    }
    if (source.hostname === 'smithsonian-open-access.s3-us-west-2.amazonaws.com') {
      return new Response([
        record('portrait-cc0', 'Photographs', 'CC0'),
        record('portrait-closed', 'Photographs', 'Not determined'),
        record('receipt', 'Documents', 'CC0'),
      ].join('\n'));
    }
    return Response.json({});
  });
  const period = 1;
  const catalog = await archiveCatalog(period * 86400000);
  assert.ok(catalog.some(work => work.id === 'aic:980001'));
  assert.ok(catalog.some(work => work.id === 'si:portrait-cc0'));
  assert.ok(catalog.some(work => work.id === 'met:980003'));
  assert.ok(!catalog.some(work => ['aic:980002', 'si:portrait-closed', 'si:receipt'].includes(work.id)));
  const target = catalog.find(work => work.id === 'aic:980001');
  assert.match(target.src, /full\/600,/);
  assert.deepEqual(selectArchiveWorks([target], new Set([target.workKey])), []);
});
