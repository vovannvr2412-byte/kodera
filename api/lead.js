const { deliver } = require('../scripts/vordo');
const { processLead } = require('./lead-core');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Kodvolt-Form', 'vordo-v1');

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Метод не поддерживается' });
  }

  const contentLength = Number(req.headers['content-length'] || 0);
  if (contentLength > 10_000) return res.status(413).json({ error: 'Слишком большой запрос' });
  if (req.headers['sec-fetch-site'] === 'cross-site') return res.status(403).json({ error: 'Запрос отклонён' });

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Некорректный запрос' });
    }
  }

  const production = req.headers.host === 'kodvoltdigital.vercel.app';
  const response = await processLead(body, production ? { deliver } : {});
  return res.status(response.status).json(response.body);
};
