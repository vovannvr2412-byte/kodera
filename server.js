const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { processLead } = require('./api/lead-core');

const HOST = '0.0.0.0';
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIRECTORY = path.resolve(__dirname, 'dist');
const MAX_BODY_SIZE = 10_000;

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpeg': 'image/jpeg',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
};

function sendJson(response, status, body) {
  response.writeHead(status, {
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff'
  });
  response.end(JSON.stringify(body));
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    let tooLarge = false;

    request.on('data', (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > MAX_BODY_SIZE) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });

    request.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { status: 400 }));
      }
    });

    request.on('error', reject);
  });
}

function resolvePublicFile(urlPathname) {
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(urlPathname);
  } catch {
    return null;
  }

  const relativePath = decodedPath.endsWith('/') ? `${decodedPath}index.html` : decodedPath;
  const filePath = path.resolve(PUBLIC_DIRECTORY, `.${relativePath}`);
  if (filePath !== PUBLIC_DIRECTORY && !filePath.startsWith(`${PUBLIC_DIRECTORY}${path.sep}`)) return null;
  return filePath;
}

function serveStatic(request, response, urlPathname) {
  const filePath = resolvePublicFile(urlPathname);
  if (!filePath) {
    sendJson(response, 400, { error: 'Некорректный путь' });
    return;
  }

  fs.stat(filePath, (statError, stats) => {
    let resolvedFile = filePath;
    if (!statError && stats.isDirectory()) resolvedFile = path.join(filePath, 'index.html');

    fs.stat(resolvedFile, (error, fileStats) => {
      if (error || !fileStats.isFile()) {
        response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        response.end('Страница не найдена');
        return;
      }

      const extension = path.extname(resolvedFile).toLowerCase();
      const cacheControl = extension === '.html' ? 'no-cache' : 'public, max-age=604800, immutable';
      response.writeHead(200, {
        'Cache-Control': cacheControl,
        'Content-Length': fileStats.size,
        'Content-Type': MIME_TYPES[extension] || 'application/octet-stream',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'SAMEORIGIN'
      });

      if (request.method === 'HEAD') {
        response.end();
        return;
      }

      const stream = fs.createReadStream(resolvedFile);
      stream.on('error', () => {
        if (!response.headersSent) sendJson(response, 500, { error: 'Ошибка чтения файла' });
        else response.destroy();
      });
      stream.pipe(response);
    });
  });
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

  if (url.pathname === '/healthz') {
    sendJson(response, 200, { ok: true });
    return;
  }

  if (url.pathname === '/api/lead') {
    if (request.method !== 'POST') {
      response.setHeader('Allow', 'POST');
      sendJson(response, 405, { error: 'Метод не поддерживается' });
      return;
    }

    if (request.headers['sec-fetch-site'] === 'cross-site') {
      sendJson(response, 403, { error: 'Запрос отклонён' });
      return;
    }

    try {
      const body = await readJsonBody(request);
      const result = await processLead(body);
      sendJson(response, result.status, result.body);
    } catch (error) {
      sendJson(response, error.status || 400, { error: error.status === 413 ? 'Слишком большой запрос' : 'Некорректный запрос' });
    }
    return;
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    sendJson(response, 405, { error: 'Метод не поддерживается' });
    return;
  }

  serveStatic(request, response, url.pathname);
});

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`Kodvolt Digital is running on http://${HOST}:${PORT}`);
  });

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

module.exports = { server };
