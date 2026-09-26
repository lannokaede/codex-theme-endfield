import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { createThemePanel } from '../src/theme-panel-server.mjs';
import { CdpPageSession } from '../src/enhanced-cdp.mjs';

test('launch closes the panel service only after a successful response', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'endfield-panel-exit-'));
  let fail = true;
  const panel = await createThemePanel({ installDir: directory, closeAfterLaunch: true,
    launch: async () => { if (fail) throw new Error('launch failed'); } });
  try {
    const headers = { Authorization: `Bearer ${panel.token}`, 'Content-Type': 'application/json' };
    const { config } = await (await fetch(`${panel.origin}/api/config`, { headers })).json();
    const launch = () => fetch(`${panel.origin}/api/launch`, { method: 'POST', headers, body: JSON.stringify({ config, skipPanel: false }) });
    assert.equal((await launch()).status, 500);
    assert.equal((await fetch(`${panel.origin}/api/ping`, { headers })).status, 200);
    fail = false;
    assert.equal((await (await launch()).json()).ok, true);
    await assert.rejects(fetch(`${panel.origin}/api/ping`, { headers }));
  } finally {
    panel.close();
    await fs.rm(directory, { recursive: true, force: true });
  }
});

test('GUI shortcut wrapper forwards settings and propagates exit without a terminal launcher',
  { skip: process.platform !== 'win32', timeout: 10000 }, async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'endfield gui entry '));
    try {
      await fs.copyFile(new URL('../scripts/theme-panel.vbs', import.meta.url), path.join(directory, 'theme-panel.vbs'));
      await fs.writeFile(path.join(directory, 'theme-panel.ps1'), `param([switch]$Settings)\n[IO.File]::WriteAllText((Join-Path $PSScriptRoot 'receipt.txt'), [string]$Settings.IsPresent)\nexit 7\n`);
      const child = spawn(path.join(process.env.SystemRoot, 'System32', 'wscript.exe'),
        ['//B', '//Nologo', path.join(directory, 'theme-panel.vbs'), '-Settings'], { stdio: 'ignore', windowsHide: true });
      const code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('exit', resolve); });
      assert.equal(code, 7);
      assert.equal(await fs.readFile(path.join(directory, 'receipt.txt'), 'utf8'), 'True');
    } finally { await fs.rm(directory, { recursive: true, force: true }); }
  });

test('panel authorizes settings, preserves advanced options, previews and launches', { timeout: 30000 }, async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'endfield-panel-test-'));
  let launched = 0;
  let failLaunch = false;
  const panel = await createThemePanel({ installDir: directory, launch: async () => { if (failLaunch) throw new Error('fixture launch failed'); launched++; } });
  let chrome;
  let session;
  try {
    for (const folder of ['panel', 'preview']) await fs.cp(new URL(`../${folder}`, import.meta.url), path.join(directory, folder), { recursive: true });
    await fs.copyFile(new URL('../dist/enhanced-runtime.js', import.meta.url), path.join(directory, 'enhanced-runtime.js'));
    const headers = { Authorization: `Bearer ${panel.token}`, 'Content-Type': 'application/json' };
    assert.equal((await fetch(`${panel.origin}/api/config`)).status, 403);
    assert.equal((await fetch(`${panel.origin}/api/config`, { headers: { ...headers, Origin: 'https://example.com' } })).status, 403);
    const initial = await (await fetch(`${panel.origin}/api/config`, { headers })).json();
    assert.equal(initial.skipPanel, false);
    initial.config.contour.fps = 17;
    let response = await fetch(`${panel.origin}/api/save`, { method: 'POST', headers, body: JSON.stringify({ config: initial.config, skipPanel: true }) });
    assert.equal(response.status, 200);
    assert.equal(await panel.preference(), true);
    assert.equal(launched, 0);
    assert.equal(JSON.parse(await fs.readFile(path.join(directory, 'config.json'))).contour.fps, 17);
    response = await fetch(`${panel.origin}/api/save`, { method: 'POST', headers, body: 'bad json' });
    assert.equal(response.status, 400);
    assert.equal((await fetch(`${panel.origin}/config.json`)).status, 404);

    const chromePath = process.env.ENDFIELD_CHROME ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
    if (!(await fs.stat(chromePath).catch(() => null))) return;
    const probe = net.createServer(); await new Promise(resolve => probe.listen(0, '127.0.0.1', resolve));
    const port = probe.address().port; await new Promise(resolve => probe.close(resolve));
    chrome = spawn(chromePath, ['--headless=new', '--no-first-run', '--disable-extensions', '--remote-allow-origins=http://127.0.0.1', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(directory, 'chrome')}`, panel.url], { windowsHide: true, stdio: 'ignore' });
    let target;
    for (let attempt = 0; attempt < 60; attempt++) {
      const targets = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json()).catch(() => []);
      target = targets.find(t => t.type === 'page' && t.url.startsWith(panel.origin)); if (target) break;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.ok(target);
    session = new CdpPageSession({ ...target, title: 'Codex isolated panel fixture' }); await session.connect();
    for (let attempt = 0; attempt < 60; attempt++) {
      const ready = await session.send('Runtime.evaluate', { expression: 'document.readyState === "complete" && !!document.querySelector("#save")', returnByValue: true }).catch(() => null);
      if (ready?.result?.value) break;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    const evaluate = async expression => {
      const result = await session.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      assert.equal(result.exceptionDetails, undefined); return result.result.value;
    };
    assert.equal(await evaluate(`new Promise(resolve => { let tries=0;const timer=setInterval(()=>{if(!document.querySelector('#save').disabled || ++tries>60){clearInterval(timer);resolve(!document.querySelector('#save').disabled)}},50)})`), true);
    for (const width of [1160, 520]) {
      await session.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
      assert.equal(await evaluate('document.documentElement.scrollWidth > innerWidth'), false);
    }
    await evaluate(`document.querySelector('#palette').value='wuling-cyan';document.querySelector('#palette').dispatchEvent(new Event('change',{bubbles:true}));`);
    await new Promise(resolve => setTimeout(resolve, 200));
    assert.equal(await evaluate(`document.querySelector('iframe').contentDocument.documentElement.dataset.codexEndfield`), 'wuling-cyan');
    await evaluate(`window.originalClose = window.close; window.closeCalls = 0; window.close = () => { window.closeCalls++; }; document.querySelector('#save').click()`);
    const waitForSave = () => evaluate(`new Promise(resolve=>{let tries=0;const timer=setInterval(()=>{if(!document.querySelector('#launch').disabled||++tries>60){clearInterval(timer);resolve(document.querySelector('#status').textContent)}},50)})`);
    await waitForSave();
    assert.equal(await evaluate('window.closeCalls'), 0, 'save only keeps panel open');
    failLaunch = true;
    await evaluate(`document.querySelector('#launch').click()`);
    assert.match(await waitForSave(), /fixture launch failed/);
    assert.equal(await evaluate('window.closeCalls'), 0, 'failed launch keeps panel open');
    failLaunch = false;
    await evaluate(`document.querySelector('#launch').click()`);
    assert.equal(await evaluate(`new Promise(resolve=>{let tries=0;const timer=setInterval(()=>{if(!document.querySelector('#launch').disabled||++tries>60){clearInterval(timer);resolve(document.querySelector('#status').textContent)}},50)})`).then(text => text.includes('增强层已连接')), true);
    assert.equal(launched, 1);
    assert.equal(await evaluate('window.closeCalls'), 1, 'successful launch closes panel');
    assert.equal(JSON.parse(await fs.readFile(path.join(directory, 'config.json'))).contour.fps, 17);
    await session.send('Emulation.setDeviceMetricsOverride', { width: 1160, height: 900, deviceScaleFactor: 1, mobile: false });
    const screenshot = await session.send('Page.captureScreenshot', { format: 'png' });
    await fs.writeFile(path.join(os.tmpdir(), 'endfield-panel-review.png'), Buffer.from(screenshot.data, 'base64'));
    // Also exercise the browser's real close permission, not just the callback.
    await evaluate('window.close = window.originalClose; setTimeout(() => document.querySelector("#launch").click(), 50)');
    let closed = false;
    for (let attempt = 0; attempt < 40; attempt++) {
      const pages = await fetch(`http://127.0.0.1:${port}/json/list`).then(r => r.json());
      if (!pages.some(page => page.id === target.id)) { closed = true; break; }
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    assert.equal(closed, true, 'browser actually closes the panel target');
  } finally {
    session?.close();
    if (chrome?.exitCode === null) { chrome.kill(); await new Promise(resolve => chrome.once('exit', resolve)); }
    panel.close();
    await fs.rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});
