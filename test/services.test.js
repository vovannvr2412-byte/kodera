const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const services = require('../scripts/services');
const { processLead } = require('../api/lead-core');
const root = path.join(__dirname, '..');

function page(file) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  assert.equal(fs.readFileSync(path.join(root, 'dist', file), 'utf8'), html, file);
  return html;
}

test('published services link to the same selection and price in both languages', () => {
  const home = page('index.html');
  assert.equal(new Set(services.map(s => s.slug)).size, services.length);
  for (const lang of ['ru', 'en']) {
    const suffix = lang === 'ru' ? '' : '-en';
    const list = page(`price${suffix}/index.html`);
    for (const s of services) {
      const url = `services${suffix}/${s.slug}/`;
      const detail = page(url + 'index.html');
      const amount = detail.match(/<div class="service-actions"><strong>([^<]+)<\/strong>/)[1];
      assert.ok(list.includes(`href="../${url}"`));
      assert.ok(list.split(`href="../${url}"`)[1].split('</a>')[0].includes(amount));
      assert.ok(detail.includes(`lang=${lang}&amp;service=${s.slug}#order`));
      const option = home.split(`value="${s.type}" data-slug="${s.slug}"`)[1].split('</option>')[0];
      assert.ok(option.includes(`data-price-${lang}="${amount}"`));
      if (home.includes(`data-service="${s.slug}"`)) {
        assert.ok(home.split(`data-service="${s.slug}"`)[1].split('</a>')[0].includes(amount));
      }
      for (const [, file] of detail.matchAll(/(?:src|href)="(\.\.\/[^"?#]+)(?:[?#][^"]*)?"/g)) {
        assert.ok(fs.existsSync(path.resolve(root, 'dist', url, file)), file);
      }
    }
  }
  assert.ok(home.includes('>7 500 ₽</span>'));
  assert.ok(home.includes('>от 100 000 ₽</span>'));
});

test('each service reaches the notification with its own label', async () => {
  for (const { type } of services) {
    let message;
    const result = await processLead({
      name: 'Тест', phone: '+79010000000', consent: true, siteType: type
    }, {
      env: { RESEND_API_KEY: 'test', LEAD_TO_EMAIL: 'owner@example.com', LEAD_FROM_EMAIL: 'site@example.com' },
      fetch: async (url, options) => {
        message = JSON.parse(options.body);
        return { ok: true, status: 200 };
      }
    });
    assert.equal(result.status, 200);
    assert.ok(message.text.includes(`Услуга: ${type}`));
  }
});
