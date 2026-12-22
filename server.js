const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 8080;
const ROOT = __dirname;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  const parsedUrl = new URL(req.url || '/', `http://localhost:${PORT}`);
  const cleanUrl = parsedUrl.pathname;

  // Local TTS proxy so PC browser gets real Google Translate audio without ORB/CORS blocks
  if (cleanUrl === '/tts') {
    const q = parsedUrl.searchParams.get('q') || '';
    const tl = parsedUrl.searchParams.get('tl') || 'en';
    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(q)}`;
    https
      .get(ttsUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (proxyRes) => {
        res.writeHead(proxyRes.statusCode || 200, {
          'Content-Type': proxyRes.headers['content-type'] || 'audio/mpeg',
          'Cache-Control': 'public, max-age=86400'
        });
        proxyRes.pipe(res);
      })
      .on('error', () => {
        res.writeHead(502);
        res.end('TTS unavailable');
      });
    return;
  }

  let filePath = path.join(ROOT, cleanUrl === '/' ? 'index.html' : cleanUrl);

  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not found');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Little Writing is running at http://localhost:${PORT}`);
  console.log('Press Ctrl+C to stop.');
});
