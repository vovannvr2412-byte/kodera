const test = require('node:test');
const assert = require('node:assert/strict');
const { server } = require('../server');

test('serves the Netrun application and lead endpoint', async () => {
  const originalApiKey = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${baseUrl}/healthz`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true });

    const home = await fetch(`${baseUrl}/`);
    assert.equal(home.status, 200);
    assert.match(await home.text(), /Kodvolt Digital/);

    const englishPrice = await fetch(`${baseUrl}/price-en/`);
    assert.equal(englishPrice.status, 200);

    const font = await fetch(`${baseUrl}/assets/fonts/Manrope-Variable.ttf`, { method: 'HEAD' });
    assert.equal(font.status, 200);
    assert.equal(font.headers.get('content-type'), 'font/ttf');

    const invalidLead = await fetch(`${baseUrl}/api/lead`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'V', phone: 'abc', consent: false })
    });
    assert.equal(invalidLead.status, 400);

    const validLead = await fetch(`${baseUrl}/api/lead`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Владимир',
        phone: '+7 901 012-10-20',
        siteType: 'Лендинг',
        consent: true,
        website: ''
      })
    });
    assert.equal(validLead.status, 503);

    const largeRequest = await fetch(`${baseUrl}/api/lead`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A'.repeat(10_100) })
    });
    assert.equal(largeRequest.status, 413);

    const missing = await fetch(`${baseUrl}/missing-page`);
    assert.equal(missing.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (originalApiKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = originalApiKey;
  }
});
