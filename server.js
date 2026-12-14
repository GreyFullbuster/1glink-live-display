'use strict';

// Serveur de développement local, sans dépendance :
// - sert les fichiers de public/ avec des URL propres (/meteo -> meteo.html), comme Vercel ;
// - exécute api/transport.js sur /api/transport, avec la clé IDFM lue dans .env ou .env.local.

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

if (!process.env.IDFM_API_KEY) {
  const local = path.join(__dirname, '.env.local');
  if (fs.existsSync(local)) {
    const { IDFM_API_KEY } = require('node:util').parseEnv(fs.readFileSync(local, 'utf8'));
    if (IDFM_API_KEY) process.env.IDFM_API_KEY = IDFM_API_KEY;
  }
}
try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch {
  // Fichier facultatif.
}

const transportHandler = require('./api/transport.js');

const PUBLIC_DIR = path.join(__dirname, 'public');
const HOST = process.env.HOST || 'localhost';
const PORT = Number(process.env.PORT) || 4200;

const CONTENT_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ico': 'image/x-icon',
};

const server = http.createServer(async (request, response) => {
  const { pathname } = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

  if (pathname === '/api/transport') {
    return runApi(transportHandler, request, response);
  }

  return serveStatic(pathname, request, response);
});

/** Ajoute à la réponse Node les méthodes `status()` et `json()` des fonctions Vercel. */
async function runApi(handler, request, response) {
  response.status = (code) => {
    response.statusCode = code;
    return response;
  };
  response.json = (body) => {
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.end(JSON.stringify(body));
    return response;
  };

  try {
    await handler(request, response);
  } catch (error) {
    console.error(error);
    if (!response.headersSent) response.status(500).json({ message: 'Erreur interne.' });
  }
}

function serveStatic(pathname, request, response) {
  let relativePath;
  try {
    relativePath = decodeURIComponent(pathname);
  } catch {
    return sendText(response, 400, 'Requête invalide');
  }

  if (relativePath.endsWith('/')) relativePath += 'index.html';
  if (!path.extname(relativePath)) relativePath += '.html';

  const filePath = path.join(PUBLIC_DIR, relativePath);
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) {
    return sendText(response, 403, 'Accès refusé');
  }

  const type = CONTENT_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
  if (type.startsWith('video/')) return serveVideo(filePath, type, request, response);

  fs.readFile(filePath, (error, content) => {
    if (error) return sendText(response, 404, 'Page introuvable');

    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    response.end(content);
  });
}

// Le lecteur peut demander la fin d'un MP4 avant de décoder sa première image.
// Limiter la lecture à la plage demandée évite de charger tout le film en mémoire.
function serveVideo(filePath, type, request, response) {
  fs.stat(filePath, (error, stat) => {
    if (error || !stat.isFile() || !stat.size) return sendText(response, 404, 'Vidéo introuvable');
    const size = stat.size;
    const headers = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' };
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range || '');
    let start = 0;
    let end = size - 1;
    if (range) {
      start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
      if (range[1] && range[2]) end = Math.min(end, Number(range[2]));
      if (start > end) {
        response.writeHead(416, { 'Content-Range': `bytes */${size}` });
        return response.end();
      }
      headers['Content-Range'] = `bytes ${start}-${end}/${size}`;
    }
    headers['Content-Length'] = end - start + 1;
    response.writeHead(range ? 206 : 200, headers);
    if (request.method === 'HEAD') return response.end();
    const stream = fs.createReadStream(filePath, { start, end });
    response.on('close', () => stream.destroy());
    stream.on('error', () => response.destroy());
    stream.pipe(response);
  });
}

function sendText(response, status, message) {
  response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
  response.end(message);
}

server.listen(PORT, HOST, () => {
  const base = `http://${HOST}:${PORT}`;
  console.log(`1G-Link Live Display : ${base}`);
  console.log(`  Météo      ${base}/meteo`);
  console.log(`  Social     ${base}/social`);
  console.log(`  Digi-news  ${base}/digi-news`);
  console.log(`  Transport  ${base}/transport`);
  if (!process.env.IDFM_API_KEY) {
    console.log('  IDFM_API_KEY absente : ajoutez-la dans .env pour les horaires T2 en temps réel.');
  }
});
