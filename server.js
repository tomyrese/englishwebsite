const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.manifest': 'text/cache-manifest'
};

const server = http.createServer((req, res) => {
  const start = Date.now();
  const reqUrl = req.url;
  const method = req.method;

  // Translate URL to local file path
  let filePath = reqUrl === '/' || reqUrl === '' 
    ? path.join(__dirname, 'index.html') 
    : path.join(__dirname, reqUrl.split('?')[0]);

  // Read file asynchronously
  fs.stat(filePath, (err, stats) => {
    let statusCode = 200;
    if (err || !stats.isFile()) {
      // Fallback to index.html for SPA router support
      filePath = path.join(__dirname, 'index.html');
    }

    fs.readFile(filePath, (readErr, content) => {
      if (readErr) {
        statusCode = 500;
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Lỗi máy chủ nội bộ (Internal Server Error)');
        logRequest(method, reqUrl, statusCode, Date.now() - start);
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';

      res.writeHead(200, { 
        'Content-Type': contentType,
        // Disable aggressive caching during developer reviews so edits load instantly
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
      });
      res.end(content);
      logRequest(method, reqUrl, statusCode, Date.now() - start);
    });
  });
});

// Real-time colorful request logger using ANSI codes
function logRequest(method, url, status, duration) {
  const time = new Date().toLocaleTimeString();
  let statusColor = '\x1b[32m'; // Green for 200 OK
  if (status >= 500) statusColor = '\x1b[31m'; // Red for 500 Internal Error
  else if (status >= 400) statusColor = '\x1b[33m'; // Yellow for 404/Client Error

  let methodColor = '\x1b[36m'; // Cyan for GET
  if (method === 'POST') methodColor = '\x1b[35m'; // Magenta for POST
  else if (method === 'PUT' || method === 'DELETE') methodColor = '\x1b[33m'; // Yellow for writes

  const cleanUrl = url.split('?')[0];

  console.log(`[${time}] ${methodColor}${method.padEnd(6)}\x1b[0m ${cleanUrl} - ${statusColor}${status}\x1b[0m (${duration}ms)`);
}

server.listen(PORT, () => {
  console.log('\n=============================================================');
  console.log('🚀 TOEIC STUDY COMPANION WEB SERVER STARTED SUCCESSFUL!');
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log('💡 Press Ctrl+C in this window to terminate the server.');
  console.log('-------------------------------------------------------------');
  console.log('📊 REAL-TIME HTTP REQUEST LOGGER:');
  console.log('=============================================================\n');
});
