const test = require('node:test');
const assert = require('node:assert/strict');
const { processLead } = require('../api/lead-core');

const validLead = {
  name: 'Владимир',
  phone: '+7 901 012-10-20',
  siteType: 'Лендинг',
  consent: true,
  website: ''
};

test('rejects an invalid phone number', async () => {
  const response = await processLead({ ...validLead, phone: 'abc' }, { env: {} });
  assert.equal(response.status, 400);
  assert.equal(response.body.error, 'Проверьте номер телефона');
});

test('reports missing email configuration', async () => {
  const response = await processLead(validLead, { env: {} });
  assert.equal(response.status, 503);
  assert.equal(response.body.error, 'Отправка временно не настроена');
});

test('silently accepts honeypot submissions without sending email', async () => {
  let called = false;
  const response = await processLead({ ...validLead, website: 'spam.example' }, {
    env: { RESEND_API_KEY: 'test' },
    fetch: async () => {
      called = true;
      return { ok: true };
    }
  });
  assert.deepEqual(response, { status: 200, body: { ok: true } });
  assert.equal(called, false);
});

test('sends a valid lead through Resend and escapes HTML', async () => {
  let request;
  const response = await processLead({ ...validLead, name: '<Vladimir>' }, {
    env: {
      RESEND_API_KEY: 'test-key',
      LEAD_TO_EMAIL: 'owner@example.com',
      LEAD_FROM_EMAIL: 'ARELT <site@example.com>'
    },
    fetch: async (url, options) => {
      request = { url, options };
      return { ok: true, status: 200 };
    }
  });

  assert.deepEqual(response, { status: 200, body: { ok: true } });
  assert.equal(request.url, 'https://api.resend.com/emails');
  assert.equal(request.options.headers.Authorization, 'Bearer test-key');

  const payload = JSON.parse(request.options.body);
  assert.deepEqual(payload.to, ['owner@example.com']);
  assert.match(payload.html, /&lt;Vladimir&gt;/);
  assert.doesNotMatch(payload.html, /<Vladimir>/);
});

const { deliver } = require('../scripts/vordo');

test('accepts a confirmed VORDO submission without sending email', async () => {
  let payload;
  const response = await processLead(validLead, {
    env: { RESEND_API_KEY: 'test-key' },
    deliver: async data => { payload = data; return true; },
    fetch: async () => assert.fail('Unexpected email')
  });
  assert.equal(response.body.ok, true);
  assert.equal(response.body.delivery, 'vordo');
  assert.deepEqual(payload, { name: validLead.name, phone: validLead.phone, siteType: 'Лендинг' });
});

test('rejects invalid input and traps before contacting VORDO', async () => {
  let calls = 0;
  const options = { deliver: async () => { calls++; return true; }, env: {} };
  for (const change of [{ website: 'bot' }, { consent: false }, { phone: 'not a number' }]) {
    await processLead({ ...validLead, ...change }, options);
  }
  assert.equal(calls, 0);
});

test('a failed tunnel preserves the existing Resend fallback', async () => {
  const response = await processLead(validLead, {
    env: { RESEND_API_KEY: 'test-key' },
    deliver: async () => { throw new Error('offline'); },
    fetch: async url => ({ ok: url === 'https://api.resend.com/emails' })
  });
  assert.deepEqual(response, { status: 200, body: { ok: true } });
  assert.equal((await processLead(validLead, { env: {}, deliver: async () => false })).status, 503);
});

test('a different server cannot read the contact or fake a delivery receipt', async () => {
  const ok = await deliver(validLead, async (url, options) => {
    assert.equal(options.body.length, 512);
    assert.equal(options.body.includes(Buffer.from(validLead.phone)), false);
    assert.equal(options.redirect, 'error');
    return Response.json({ accepted: true, nonce: 'unrelated' });
  });
  assert.equal(ok, false);
});
