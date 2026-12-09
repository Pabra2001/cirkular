import assert from 'node:assert/strict';
import { test } from 'node:test';
import { onRequestGet as archive } from '../functions/api/history.js';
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

test('Archive preserves legacy ID exclusions and matches the same artwork across editions', async (t) => {
  const artworks = [
    {
      id: 12, title: 'Old harbor',
      creators: [{ description: 'Agnès Martin' }],
      images: { web: { url: 'https://openaccess-cdn.clevelandart.org/harbor.jpg' } },
    },
    {
      id: 13, title: 'Le ciel',
      creators: [{ description: 'Camille Pissarro' }],
      images: { web: { url: 'https://openaccess-cdn.clevelandart.org/sky.jpg' } },
    },
  ];
  t.mock.method(globalThis, 'fetch', async (url) => new URL(url).hostname === 'openaccess-api.clevelandart.org'
    ? Response.json({ data: artworks }) : Response.json({}));
  const { items } = await (await archive(request('history', ['cle:12']))).json();
  assert.deepEqual(items.map(item => item.id), ['cle:13']);
  artworks[1] = { ...artworks[1], id: 14, title: 'Le-ciel' };
  const second = await (await archive(request('history', ['cle:12', items[0].workKey]))).json();
  assert.deepEqual(second.items, []);
});
