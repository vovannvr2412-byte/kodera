const services = require('../scripts/services');
const SITE_TYPES = new Set([...services.map(service => service.type), 'Не знаю', 'Не указан']);

function clean(value, maxLength) {
  return String(value ?? '').trim().slice(0, maxLength);
}

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function result(status, body) {
  return { status, body };
}

async function processLead(rawBody, options = {}) {
  const body = rawBody && typeof rawBody === 'object' ? rawBody : {};
  const name = clean(body.name, 80);
  const phone = clean(body.phone, 32);
  const requestedSiteType = clean(body.siteType, 40);
  const siteType = SITE_TYPES.has(requestedSiteType) ? requestedSiteType : 'Не указан';
  const consent = body.consent === true;
  const honeypot = clean(body.website, 120);

  if (honeypot) return result(200, { ok: true });
  if (!name || name.length < 2) return result(400, { error: 'Укажите имя' });
  if (!/^\+?[0-9()\s-]{7,24}$/.test(phone)) return result(400, { error: 'Проверьте номер телефона' });
  if (!consent) return result(400, { error: 'Необходимо согласие на обработку данных' });

  const env = options.env || process.env;
  const send = options.fetch || globalThis.fetch;
  if (options.deliver) {
    try {
      if (await options.deliver({ name, phone, siteType })) {
        return result(200, { ok: true, delivery: 'vordo' });
      }
    } catch {
      // Preserve the existing email fallback if the temporary tunnel is offline.
    }
  }

  const apiKey = env.RESEND_API_KEY;
  const toEmail = env.LEAD_TO_EMAIL || 'volodimirnedosekin@yandex.ru';
  const fromEmail = env.LEAD_FROM_EMAIL || 'ARELT <onboarding@resend.dev>';

  if (!apiKey) return result(503, { error: 'Отправка временно не настроена' });
  if (typeof send !== 'function') return result(503, { error: 'Почтовый сервис недоступен' });

  const safeName = escapeHtml(name);
  const safePhone = escapeHtml(phone);
  const safeSiteType = escapeHtml(siteType);
  const submittedAt = new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' });

  try {
    const emailResponse = await send('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `Новая заявка ARELT — ${siteType}`,
        html: `
          <h1>Новая заявка с сайта ARELT</h1>
          <p><strong>Имя:</strong> ${safeName}</p>
          <p><strong>Телефон:</strong> <a href="tel:${safePhone}">${safePhone}</a></p>
          <p><strong>Услуга:</strong> ${safeSiteType}</p>
          <p><strong>Время:</strong> ${submittedAt} (МСК)</p>
        `,
        text: `Новая заявка с сайта ARELT\nИмя: ${name}\nТелефон: ${phone}\nУслуга: ${siteType}\nВремя: ${submittedAt} (МСК)`
      })
    });

    if (!emailResponse.ok) {
      console.error('Resend delivery failed with status', emailResponse.status);
      return result(502, { error: 'Почтовый сервис не принял заявку' });
    }

    return result(200, { ok: true });
  } catch (error) {
    console.error('Lead delivery failed', error instanceof Error ? error.message : 'unknown error');
    return result(502, { error: 'Не удалось доставить заявку' });
  }
}

module.exports = { processLead };
