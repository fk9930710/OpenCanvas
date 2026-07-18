import http from 'node:http';

const PORT = 1972;
type SSEClient = http.ServerResponse<http.IncomingMessage> & { req: http.IncomingMessage };
const clients = new Set<SSEClient>();

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://${req.headers.host}`);

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/commands') {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const msg = `data: ${JSON.stringify(data)}\n\n`;
        clients.forEach(client => {
          client.write(msg);
        });
        console.log(`[server] forwarded: ${data.description ?? 'unnamed batch'}`);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
      } catch {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'invalid JSON' }));
      }
    });
    return;
  }

  if (url.pathname === '/api/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    });
    res.write('data: {"type":"connected"}\n\n');
    clients.add(res as SSEClient);
    req.on('close', () => {
      clients.delete(res as SSEClient);
    });
    return;
  }

  res.writeHead(404);
  res.end('not found');
});

server.listen(PORT, () => {
  console.log(`[server] OpenCanvas command server running on http://localhost:${PORT}`);
  console.log(`[server] POST /api/commands  -- send commands to canvas`);
  console.log(`[server] GET  /api/events    -- SSE endpoint for browser`);
});
