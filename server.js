'use strict';

// Serveur de développement local, sans dépendance :
// - sert les fichiers de public/ avec des URL propres (/meteo -> meteo.html), comme Vercel ;
// - exécute api/transport.js sur /api/transport, avec la clé IDFM lue dans .env.

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

try {
  process.loadEnvFile(path.join(__dirname, '.env'));
} catch {
  // Pas de fichier .env : la page transport affichera « Connexion à finaliser ».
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
  '.ico': 'image/x-icon',
};

const server = http.createServer(async (request, response) => {
  const { pathname } = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

  if (pathname === '/api/transport') {
    return runApi(transportHandler, request, response);
  }

  return serveStatic(pathname, response);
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

function serveStatic(pathname, response) {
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

  fs.readFile(filePath, (error, content) => {
    if (error) return sendText(response, 404, 'Page introuvable');

    const type = CONTENT_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' });
    response.end(content);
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
  console.log(`  Transport  ${base}/transport   (démo : ${base}/transport?demo)`);
  if (!process.env.IDFM_API_KEY) {
    console.log('  IDFM_API_KEY absente : ajoutez-la dans .env pour les horaires T2 en temps réel.');
  }
});
