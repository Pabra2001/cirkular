import assert from 'node:assert/strict';
import { test } from 'node:test';
import { archiveCatalog, chicagoSnapshot } from '../functions/_shared/archive-catalog.js';
import { selectArchiveWorks, onRequestGet as archive } from '../functions/api/history.js';
import { onRequestGet as tv } from '../functions/api/tv.js';

const rhythmus = 'Rhythmus21';
const meshes = 'Meshes_Of_The_Afternoon_Maya_Deren';

function request(feed, exclude = []) {
  const query = new URLSearchParams({ exclude: exclude.join(',') });
  if (feed === 'tv') query.set('list', '1');
  return { request: new Request('https://cirkular.test/api/' + feed + '?' + query) };
}

test('TV excludes past films, including alternate uploads of the recurring titles', async (t) => {
  const films = [
    { identifier: rhythmus, title: 'Rhythmus 21' },
    { identifier: 'other-rhythmus', title: 'Hans Richter — Rhythmus XXI', subject: 'attention' },
    { identifier: meshes, title: 'Meshes of the Afternoon' },
    { identifier: 'other-meshes', title: 'Meshes of the Afternoon (1943)', subject: 'mourning' },
    { identifier: 'new-film', title: 'Counterlight', creator: 'New Artist', subject: 'listening' },
    { identifier: 'no-video', title: 'Paper Moon', subject: 'memory' },
  ];
  const resolvedIds = new Set();
  t.mock.method(globalThis, 'fetch', async (url) => {
    const { pathname } = new URL(url);
    if (pathname === '/advancedsearch.php') return Response.json({ response: { docs: films } });
    const id = pathname.split('/')[2];
    resolvedIds.add(id);
    return Response.json({ result: id === 'no-video' ? [] : [{ name: 'film.mp4', size: '8000000' }] });
  });
  const { channels } = await (await tv(request('tv', [rhythmus, meshes]))).json();
  assert.deepEqual(channels.map(channel => channel.identifier), ['new-film']);
  assert.deepEqual(resolvedIds, new Set(['new-film', 'no-video']));
  assert.ok(channels[0].src.includes('file=film.mp4'));

  const second = await (await tv(request('tv', [rhythmus, meshes, channels[0].workKey]))).json();
  assert.deepEqual(second.channels, []);
});

test('TV searches additional parts of the catalog after a narrow first result', async (t) => {
  const subjects = [
    'mourning', 'deep listening', 'memory', 'censorship', 'colonialism', 'propaganda',
    'friendship', 'rivalry', 'betrayal', 'silence', 'alienation', 'ecology', 'erosion',
    'surveillance', 'displacement', 'spirituality', 'labor', 'metamorphosis',
  ];
  const fresh = subjects.map((subject, index) => ({
    identifier: `lineup-film-${index}`,
    title: `Screening ${index}`,
    creator: `Director ${index}`,
    subject,
  }));
  let searches = 0;
  t.mock.method(globalThis, 'fetch', async (url) => {
    const { pathname, searchParams } = new URL(url);
    if (pathname === '/advancedsearch.php') {
      searches += 1;
      assert.ok(Number(searchParams.get('rows')) >= 100);
      const docs = searches <= 3 ? fresh.slice(0, 4) : fresh;
      return Response.json({ response: { docs } });
    }
    if (pathname === '/metadata/lineup-film-4/files') return Response.json({ result: [] });
    return Response.json({ result: [{ name: 'film.mp4', size: '8000000' }] });
  });
  const initial = new URL(request('tv', ['lineup-film-0', 'lineup-film-1']).request.url);
  initial.searchParams.set('count', '14');
  const { channels } = await (await tv({ request: new Request(initial) })).json();
  assert.ok(searches > 3);
  assert.equal(channels.length, 14);
  assert.equal(new Set(channels.map(channel => channel.theme)).size, 14);
  assert.deepEqual(channels.slice(-2).map(channel => channel.id), ['13', '14']);
  assert.ok(channels.every(channel => !['lineup-film-0', 'lineup-film-1', 'lineup-film-4'].includes(channel.identifier)));

  const selected = channels.slice(0, 13);
  const continuation = new URL('https://cirkular.test/api/tv');
  continuation.search = new URLSearchParams({
    list: '1',
    count: '1',
    exclude: selected.slice(0, 11).flatMap(channel => [channel.identifier, channel.workKey]).join(','),
    themes: selected.map(channel => channel.theme).join(','),
    creators: selected.map(channel => channel.creatorKey).join(','),
  });
  const more = await (await tv({ request: new Request(continuation) })).json();
  assert.equal(more.channels.length, 1);
  assert.ok(more.channels.every(channel => !selected.some(prior =>
    prior.identifier === channel.identifier || prior.theme === channel.theme || prior.creatorKey === channel.creatorKey)));
});

test('TV source outage yields an empty lineup', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('Upstream unavailable'); });
  const { channels } = await (await tv(request('tv', [rhythmus, meshes]))).json();
  assert.deepEqual(channels, []);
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
    id: 980001, title: 'Figure, an unseen study', artist_title: 'Käthe Kollwitz',
    artwork_type_title: 'Print', image_id: 'e3c70404-f27e-d926-60fb-e73513c7dce1', is_public_domain: true,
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
    if (source.hostname === 'aggregator-data.artic.edu') {
      return Response.json({ data: [
        chicagoItem,
        { ...chicagoItem, id: 980002, is_public_domain: false },
      ] });
    }
    if (source.hostname === 'raw.githubusercontent.com') return Response.json(await chicagoSnapshot(86400000));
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
  assert.deepEqual(selectArchiveWorks([target], new Set([target.workKey])), []);
});
