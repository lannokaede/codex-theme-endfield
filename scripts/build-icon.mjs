import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { CdpPageSession, listCdpTargets } from '../src/enhanced-cdp.mjs';

// Render the existing vector, rather than introducing a different logo.
const source = await fs.readFile(new URL('../assets/endfield-industries.svg', import.meta.url), 'utf8');
const logo = source.slice(source.indexOf('<svg')).replace(/^<svg\b[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/[\t ]+\r?$/gm, '');
// A single vector coordinate system, opaque white paths and a small safe margin
// give the emblem more usable pixels at desktop sizes. No bitmap is embedded.
const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="-8 -8 528 528" fill="#fff" role="img" aria-labelledby="title"><title id="title">ENDFIELD INDUSTRIES</title>${logo}</svg>`;
const server = http.createServer((req, res) => { res.end('<!doctype html><title>Codex icon fixture</title>'); });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const portProbe = net.createServer();
await new Promise(resolve => portProbe.listen(0, '127.0.0.1', resolve));
const port = portProbe.address().port;
await new Promise(resolve => portProbe.close(resolve));
const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'endfield-icon-'));
const chrome = spawn(process.env.ENDFIELD_CHROME ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', [
  '--headless=new', '--no-first-run', '--disable-extensions', '--remote-debugging-address=127.0.0.1', '--remote-allow-origins=http://127.0.0.1',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `http://127.0.0.1:${server.address().port}`,
], { windowsHide: true, stdio: 'ignore' });
let session;
try {
  let targets;
  for (let attempt = 0; attempt < 80; attempt++) {
    targets = await listCdpTargets(port).catch(() => []);
    if (targets.length) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!targets?.length) throw new Error('Icon renderer did not start');
  session = new CdpPageSession(targets[0]);
  await session.connect();
  const sizes = [16, 24, 32, 48, 64, 128, 256];
  const pngs = [];
  for (const size of [...sizes, 1024]) {
    const result = await session.send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `(async () => {
      const img = new Image(); img.src = ${JSON.stringify('data:image/svg+xml;base64,' + Buffer.from(artwork).toString('base64'))};
      await img.decode(); const canvas = document.createElement('canvas'); canvas.width = canvas.height = ${size};
      canvas.getContext('2d').drawImage(img, 0, 0, ${size}, ${size}); return canvas.toDataURL('image/png').split(',')[1];
    })()` });
    if (result.exceptionDetails) throw new Error('SVG rasterization failed');
    pngs.push(Buffer.from(result.result.value, 'base64'));
  }
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  sizes.forEach((size, index) => {
    const entry = 6 + index * 16;
    header[entry] = header[entry + 1] = size === 256 ? 0 : size;
    header.writeUInt16LE(1, entry + 4); header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(pngs[index].length, entry + 8); header.writeUInt32LE(offset, entry + 12);
    offset += pngs[index].length;
  });
  await fs.writeFile(new URL('../assets/endfield-industries-icon.svg', import.meta.url), artwork + '\n');
  await fs.writeFile(new URL('../assets/endfield-industries.ico', import.meta.url), Buffer.concat([header, ...pngs.slice(0, sizes.length)]));
  await fs.writeFile(new URL('../assets/endfield-industries-icon.png', import.meta.url), pngs.at(-1));
  console.log('Generated vector SVG, 1024px transparent PNG and 16–256px shortcut ICO.');
} finally {
  session?.close();
  if (chrome.exitCode === null) {
    chrome.kill();
    await new Promise(resolve => chrome.once('exit', resolve));
  }
  await new Promise(resolve => server.close(resolve));
  await fs.rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
