const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('../server');

test('starter serves HTML, CSS and JSON; rejects missing routes', async (t) => {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port;

  const home = await fetch(url + '/');
  assert.equal(home.status, 200);
  assert.match(home.headers.get('content-type'), /text\/html/);
  assert.match(await home.text(), /Welcome to ShopEase/);
  const css = await fetch(url + '/styles.css');
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type'), /text\/css/);
  const health = await fetch(url + '/api/health');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok', project: 'ShopEase' });
  const missing = await fetch(url + '/missing');
  assert.equal(missing.status, 404);
  const rejected = await fetch(url + '/', { method: 'POST' });
  assert.equal(rejected.status, 405);
});
