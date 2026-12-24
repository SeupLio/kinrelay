import express from 'express';
import cors from 'cors';
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { createApiRouter } from './routes/api.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3088);

function getLanIp() {
  const ifaces = os.networkInterfaces();
  for (const list of Object.values(ifaces)) {
    for (const info of list || []) {
      if (info.family === 'IPv4' && !info.internal) {
        return info.address;
      }
    }
  }
  return '127.0.0.1';
}

export function startServer(port = PORT) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '15mb' }));

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const clients = new Set();
  wss.on('connection', (ws) => {
    clients.add(ws);
    ws.send(JSON.stringify({ type: 'connected', ts: new Date().toISOString() }));
    ws.on('close', () => clients.delete(ws));
  });

  function broadcast(type, payload) {
    const packet = JSON.stringify({ type, payload, ts: new Date().toISOString() });
    for (const ws of clients) {
      if (ws.readyState === 1) {
        ws.send(packet);
      }
    }
  }

  function getServerNetworkInfo() {
    const lanIp = getLanIp();
    return {
      port,
      lanIp,
      elderMobileUrl: `http://${lanIp}:${port}/?mode=elder`,
      childUrl: `http://${lanIp}:${port}/?mode=child`,
      demoUrl: `http://${lanIp}:${port}/?mode=demo`
    };
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'kinrelay-server', clients: clients.size });
  });

  app.use('/api', createApiRouter({ broadcast, getServerNetworkInfo }));

  // Serve built frontend PWA if present
  const webDist = path.resolve(__dirname, '../../web/dist');
  if (fs.existsSync(webDist)) {
    app.use(express.static(webDist));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }

  return new Promise((resolve) => {
    server.listen(port, '0.0.0.0', () => {
      const net = getServerNetworkInfo();
      console.log(`[KinRelay Server] Running at http://localhost:${port}`);
      console.log(`[KinRelay Mobile PWA] Scan or open on iPhone/Android: ${net.elderMobileUrl}`);
      resolve({ server, app, wss, port });
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer(PORT);
}
