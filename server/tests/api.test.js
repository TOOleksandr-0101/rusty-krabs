import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import app from '../src/app.js';
import { array } from '../src/models/burgerModel.js';

const initial = structuredClone(array);
const menu = '/api/burgers';
const burger = {
  name: 'Harbor Burger',
  description: 'Beef and cheddar',
  price: 2590,
  category: 'Beef',
  available: true,
  image: 'assets/classic.webp',
};

let server;
let origin;

before(async () => {
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  const closed = once(server, 'close');
  server.close();
  server.closeIdleConnections?.();
  await closed;
});

// Only teardown touches the model. All requests and assertions use real HTTP.
afterEach(() => {
  array.splice(0, array.length, ...structuredClone(initial));
});

async function request(method, path, status, body) {
  const response = await fetch(origin + path, {
    method,
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(5000),
  });
  const text = await response.text();
  assert.equal(response.status, status, method + ' ' + path + ' returned ' + response.status);
  if (status === 204) {
    assert.equal(text, '');
    assert.equal(response.headers.get('content-type'), null);
    return;
  }
  assert.match(response.headers.get('content-type'), /^application\/json\b/i);
  const data = JSON.parse(text);
  if (status >= 400) {
    assert.deepEqual(Object.keys(data), ['message']);
    assert.ok(typeof data.message === 'string' && data.message.trim().length > 0);
  }
  return data;
}

test('GET returns a menu of complete burger objects', async () => {
  const items = await request('GET', menu, 200);
  assert.equal(items.length, 6);
  for (const item of items) {
    assert.deepEqual(Object.keys(item).sort(), [...Object.keys(burger), 'id'].sort());
    assert.ok(Number.isSafeInteger(item.id) && item.id > 0);
    assert.ok(Number.isFinite(item.price) && item.price >= 0);
    assert.equal(typeof item.available, 'boolean');
    for (const key of ['name', 'category', 'description', 'image']) {
      assert.ok(typeof item[key] === 'string' && item[key].trim().length > 0);
    }
  }
});

test('GET by ID returns exactly the burger listed in the menu', async () => {
  const items = await request('GET', menu, 200);
  const item = await request('GET', menu + '/2', 200);
  assert.equal(item.name, 'Midnight Catch');
  assert.deepEqual(item, items.find(b => b.id === 2));
});

test('GET search handles descriptions, whitespace, case and no matches', async () => {
  const matches = await request('GET', menu + '?search=%20AvOcAdO%20', 200);
  assert.deepEqual(matches.map(b => b.name), ['Kelp Garden']);
  assert.deepEqual(await request('GET', menu + '?search=absent-item', 200), []);
});

test('POST generates an ID, trims strings and stores zero price and false availability', async () => {
  const draft = { ...burger, price: 0, available: false };
  const created = await request('POST', menu, 201, { ...draft, id: 1, name: ' Harbor Burger ' });
  assert.ok(Number.isSafeInteger(created.id) && created.id > 0 && created.id !== 1);
  assert.deepEqual(created, { ...draft, id: created.id });
  assert.deepEqual(await request('GET', menu + '/' + created.id, 200), created);
  assert.equal((await request('GET', menu, 200)).length, 7);
});

test('PUT replaces the item at the URL ID and ignores a conflicting body ID', async () => {
  const original = await request('GET', menu + '/1', 200);
  const updated = await request('PUT', menu + '/2', 200, { ...burger, id: 1 });
  assert.deepEqual(updated, { ...burger, id: 2 });
  assert.deepEqual(await request('GET', menu + '/2', 200), updated);
  assert.deepEqual(await request('GET', menu + '/1', 200), original);
});

test('DELETE returns an empty 204 and the deleted burger disappears', async () => {
  const before = await request('GET', menu, 200);
  await request('DELETE', menu + '/2', 204);
  await request('GET', menu + '/2', 404);
  assert.deepEqual(await request('GET', menu, 200), before.filter(b => b.id !== 2));
});

test('all item routes reject zero, negative, nonnumeric, fractional and unsafe IDs', async () => {
  for (const id of ['0', '-1', 'text', '1.5', '9007199254740992']) {
    for (const method of ['GET', 'PUT', 'DELETE']) {
      const error = await request(method, menu + '/' + id, 400, method === 'PUT' ? burger : undefined);
      assert.equal(error.message, 'Invalid ID');
    }
  }
});

test('all item routes return 404 for a valid but missing ID', async () => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const error = await request(method, menu + '/999', 404, method === 'PUT' ? burger : undefined);
    assert.equal(error.message, 'Burger not found');
  }
});

test('repeated search parameters return a clear 400', async () => {
  const error = await request('GET', menu + '?search=a&search=b', 400);
  assert.equal(error.message, 'Search must be a string');
});

test('empty bodies and arrays cannot create a burger', async () => {
  for (const body of [undefined, '', [], {}]) {
    await request('POST', menu, 400, body);
  }
  assert.equal((await request('GET', menu, 200)).length, 6);
});

test('POST and PUT require every field and identify the missing one', async () => {
  for (const key of Object.keys(burger)) {
    const incomplete = { ...burger };
    delete incomplete[key];
    const post = await request('POST', menu, 400, incomplete);
    const put = await request('PUT', menu + '/1', 400, incomplete);
    assert.equal(post.message, 'Missing required field: ' + key);
    assert.deepEqual(put, post);
  }
});

test('POST rejects blank and non-string text fields', async () => {
  for (const field of ['name', 'description', 'category', 'image']) {
    for (const invalid of ['', '   ', 42]) {
      const error = await request('POST', menu, 400, { ...burger, [field]: invalid });
      assert.ok(error.message.includes(field));
    }
  }
});

test('invalid prices and availability cannot overwrite an existing burger', async () => {
  const original = await request('GET', menu + '/2', 200);
  for (const fields of [{ price: '10' }, { price: -1 }, { available: 'false' }, { available: 1 }]) {
    const error = await request('PUT', menu + '/2', 400, { ...burger, ...fields });
    assert.ok(error.message.includes(Object.keys(fields)[0]));
  }
  assert.deepEqual(await request('GET', menu + '/2', 200), original);
});

test('malformed JSON returns a sanitized 400', async () => {
  const error = await request('POST', menu, 400, '{"name":');
  assert.equal(error.message, 'Invalid JSON body');
});

test('an unknown route returns the JSON fallback', async () => {
  const error = await request('GET', '/missing', 404);
  assert.equal(error.message, 'Not Found');
});

test('Express serves the frontend at the site root', async () => {
  const response = await fetch(origin, { signal: AbortSignal.timeout(5000) });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/html/);
  assert.match(await response.text(), /<title>Rusty Krabs/);
});
