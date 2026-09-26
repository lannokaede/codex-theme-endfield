import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { ensureOwnedInstallDirectory, readEnhancedConfig, writeEnhancedConfig } from './enhanced-storage.mjs';

export async function createThemePanel({ installDir, launch, closeAfterLaunch = false }) {
  await ensureOwnedInstallDirectory(installDir);
  const configPath = path.join(installDir, 'config.json');
  const preferencePath = path.join(installDir, 'launcher.json');
  async function preference() {
    try { return JSON.parse(await fs.readFile(preferencePath, 'utf8')).skipPanel === true; }
    catch (error) { if (error.code === 'ENOENT' || error instanceof SyntaxError) return false; throw error; }
  }
  const token = randomBytes(32).toString('hex');
  const assets = new Map([
    ['/', ['panel/index.html', 'text/html; charset=utf-8']],
    ['/panel.css', ['panel/panel.css', 'text/css']], ['/panel.js', ['panel/panel.js', 'text/javascript']],
    ['/preview/enhanced.html', ['preview/enhanced.html', 'text/html; charset=utf-8']],
    ['/preview/enhanced.css', ['preview/enhanced.css', 'text/css']],
    ['/dist/enhanced-runtime.js', ['enhanced-runtime.js', 'text/javascript']],
  ]);
  let busy = false;
  let lastSeen = Date.now();
  let origin;
  const server = http.createServer(async (req, res) => {
    const reply = (status, data) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (req.headers.host !== new URL(origin).host || (req.headers.origin && req.headers.origin !== origin)) return reply(403, { error: 'Origin rejected' });
    const url = new URL(req.url, origin);
    try {
      if (!url.pathname.startsWith('/api/')) {
        const asset = assets.get(url.pathname);
        if (req.method !== 'GET' || !asset) return reply(404, { error: 'Not found' });
        const bytes = await fs.readFile(path.join(installDir, asset[0]));
        res.writeHead(200, { 'content-type': asset[1] }); res.end(bytes); return;
      }
      if (req.headers.authorization !== `Bearer ${token}`) return reply(403, { error: 'Authorization required' });
      lastSeen = Date.now();
      if (req.method === 'GET' && url.pathname === '/api/config') return reply(200, { config: await readEnhancedConfig(configPath), skipPanel: await preference() });
      if (req.method === 'GET' && url.pathname === '/api/ping') return reply(200, { ok: true });
      if (req.method !== 'POST' || !['/api/save', '/api/launch'].includes(url.pathname)) return reply(404, { error: 'Not found' });
      if (!req.headers['content-type']?.startsWith('application/json')) return reply(415, { error: 'JSON required' });
      if (busy) return reply(409, { error: '正在保存或启动，请稍候。' });
      busy = true;
      try {
        let text = '';
        for await (const chunk of req) {
          text += chunk;
          if (Buffer.byteLength(text) > 65536) { reply(413, { error: 'Request too large' }); return; }
        }
        let input;
        try { input = JSON.parse(text); } catch { return reply(400, { error: 'Invalid JSON' }); }
        if (!input || typeof input.config !== 'object' || !input.config || typeof input.skipPanel !== 'boolean') return reply(400, { error: 'Invalid settings' });
        const config = await writeEnhancedConfig(configPath, input.config);
        const temporary = path.join(installDir, `.launcher-${randomUUID()}.tmp`);
        try {
          await fs.writeFile(temporary, JSON.stringify({ skipPanel: input.skipPanel }) + '\n', { flag: 'wx' });
          await fs.rename(temporary, preferencePath);
        } finally { await fs.rm(temporary, { force: true }); }
        if (url.pathname === '/api/launch') await launch();
        reply(200, { config, ok: true });
        if (url.pathname === '/api/launch' && closeAfterLaunch) server.close();
      } finally { busy = false; }
    } catch (error) { if (!res.headersSent) reply(500, { error: error.message }); else res.end(); }
  });
  server.requestTimeout = 15000;
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
  const idle = setInterval(() => { if (!busy && Date.now() - lastSeen > 120000) server.close(); }, 15000);
  server.once('close', () => clearInterval(idle));
  return { url: `${origin}/#${token}`, origin, token, preference, close: () => server.close() };
}
