#!/usr/bin/env node
/* 자산 관리기 로컬 서버(설치할 것 없음, Node 18 이상)
 *   node server.js            → http://localhost:8080
 *   PORT=9000 node server.js  → 다른 포트
 *
 * 1) 이 폴더의 파일을 그대로 보여 줍니다.
 * 2) /proxy?url=… 로 한국부동산원·국토교통부 공개 API를 대신 불러 옵니다.
 *    브라우저는 보안 정책(CORS) 때문에 이 API들을 직접 부를 수 없기 때문입니다.
 *    허용된 주소(아래 ALLOW)만 중계하고, 내 컴퓨터(127.0.0.1)에서만 접속할 수 있습니다.
 *    인증키가 들어 있는 주소는 화면이나 파일에 남기지 않습니다. */
'use strict';
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const HOST = process.env.HOST || '127.0.0.1';
const START_PORT = +process.env.PORT || 8080;
const ALLOW = new Set(['api.odcloud.kr', 'apis.data.go.kr', 'www.reb.or.kr', 'reb.or.kr']);
const MAX_BYTES = 30 * 1024 * 1024;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
  '.csv': 'text/csv; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
};

function send(res, status, body, type) {
  res.writeHead(status, { 'Content-Type': type || 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(body);
}

function proxy(target, res, hops) {
  let u;
  try { u = new URL(target); } catch (e) { return send(res, 400, '잘못된 주소입니다.'); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return send(res, 400, 'http(s) 주소만 중계합니다.');
  if (!ALLOW.has(u.hostname)) return send(res, 403, `허용되지 않은 주소입니다: ${u.hostname}`);
  const lib = u.protocol === 'https:' ? https : http;
  const req = lib.get(u, { headers: { 'User-Agent': 'asset-manager-local/1.0', Accept: 'application/json, application/xml, text/xml, */*' }, timeout: 20000 }, (up) => {
    if ([301, 302, 303, 307, 308].includes(up.statusCode) && up.headers.location && hops < 3) {
      up.resume();
      return proxy(new URL(up.headers.location, u).toString(), res, hops + 1);
    }
    const chunks = []; let size = 0;
    up.on('data', (c) => { size += c.length; if (size > MAX_BYTES) { up.destroy(); return; } chunks.push(c); });
    up.on('end', () => send(res, up.statusCode || 502, Buffer.concat(chunks), up.headers['content-type'] || 'application/octet-stream'));
    up.on('error', () => send(res, 502, '원격 서버 응답을 읽지 못했습니다.'));
  });
  req.on('timeout', () => req.destroy(new Error('timeout')));
  req.on('error', (e) => { if (!res.headersSent) send(res, 502, e.message === 'timeout' ? '원격 서버가 응답하지 않습니다(20초).' : '원격 서버에 연결하지 못했습니다.'); });
}

function serveFile(pathname, res) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch (e) { return send(res, 400, 'bad path'); }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep) && file !== ROOT) return send(res, 403, 'forbidden');
  if (/(^|[\\/])\.|node_modules|server\.js$/.test(path.relative(ROOT, file))) return send(res, 404, 'not found');
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, 'not found');
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' });
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'GET만 지원합니다.');
  // 한 파일 버전(dist/자산관리기.html)도 같은 서버로 열 수 있게 어느 폴더 아래의 proxy든 받는다
  if (/(^|\/)proxy\/ping$/.test(u.pathname)) return send(res, 200, 'ok');
  if (/(^|\/)proxy$/.test(u.pathname)) return proxy(u.searchParams.get('url') || '', res, 0);
  return serveFile(u.pathname, res);
});

function listen(port, tries) {
  server.once('error', (e) => {
    if (e.code === 'EADDRINUSE' && tries > 0) return listen(port + 1, tries - 1);
    console.error('서버를 시작하지 못했습니다:', e.message); process.exit(1);
  });
  server.listen(port, HOST, () => {
    console.log(`자산 관리기: http://localhost:${port}  (끝내려면 Ctrl+C)`);
    console.log('한국부동산원·국토교통부 자료는 이 서버를 거쳐 불러옵니다.');
  });
}
listen(START_PORT, 10);
