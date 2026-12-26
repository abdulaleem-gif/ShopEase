const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const healthController = require('./controllers/healthController');

const frontend = path.join(__dirname, '..', 'frontend');
const pages = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8']
};

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function createServer() {
  return http.createServer(async (req, res) => {
    const pathname = (req.url || '/').split('?')[0];
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return sendJson(res, 405, { error: 'Method not allowed' });
    }
    if (pathname === '/api/health') return healthController(req, res);
    if (!Object.hasOwn(pages, pathname)) {
      return sendJson(res, 404, { error: 'Not found' });
    }
    try {
      const [filename, contentType] = pages[pathname];
      const data = await fs.readFile(path.join(frontend, filename));
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    } catch {
      sendJson(res, 500, { error: 'Unable to load page' });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  createServer().listen(port, '127.0.0.1', () => {
    console.log('ShopEase starter: http://localhost:' + port);
  });
}
module.exports = { createServer };
