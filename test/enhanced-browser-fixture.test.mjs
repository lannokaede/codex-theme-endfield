import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

import { CdpPageSession, listCdpTargets } from '../src/enhanced-cdp.mjs';

const chromePath = process.env.ENDFIELD_CHROME ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

async function waitForTargets(port) {
  const deadline = Date.now() + 8000;
  while (Date.now() < deadline) {
    try {
      const targets = await listCdpTargets(port);
      if (targets.length) return targets;
    } catch { /* Chrome is still starting. */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error('Timed out waiting for isolated Chromium target');
}

test('runtime renders its interactive surfaces and responds to turn completion events', { timeout: 30000 }, async () => {
  if (!(await fs.stat(chromePath).catch(() => null))) {
    assert.ok(true, 'Chrome is not installed; isolated browser fixture skipped');
    return;
  }
  const cdpPort = await freePort();
  const httpServer = http.createServer((request, response) => {
    response.setHeader('content-type', 'text/html');
    response.end(`<!doctype html><html><head><title>Codex fixture</title></head><body><main id="root"><button>Run</button></main><script>
      setTimeout(() => {
        window.postMessage({ method: 'turn/started', params: { threadId: 'fixture', turn: { id: 'one', status: 'inProgress' } } }, '*');
        window.dispatchEvent(new CustomEvent('codex:notification', { detail: { method: 'turn/completed', params: { threadId: 'fixture', turn: { id: 'one', status: 'completed' } } } }));
        window.postMessage({ method: 'turn/started', params: { threadId: 'fixture', turn: { id: 'two', status: 'inProgress' } } }, '*');
        window.postMessage({ method: 'turn/completed', params: { threadId: 'fixture', turn: { id: 'two', status: 'completed' } } }, '*');
      }, 250);
    </script></body></html>`);
  });
  await new Promise((resolve) => httpServer.listen(0, '127.0.0.1', resolve));
  const pagePort = httpServer.address().port;
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'endfield-chrome-'));
  const chrome = spawn(chromePath, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--disable-extensions',
    '--remote-debugging-address=127.0.0.1', `--remote-debugging-port=${cdpPort}`, '--remote-allow-origins=http://127.0.0.1',
    `--user-data-dir=${profile}`, `http://127.0.0.1:${pagePort}/conversation/fixture`,
  ], { windowsHide: true, stdio: 'ignore' });
  let session;
  try {
    const targets = await waitForTargets(cdpPort);
    session = new CdpPageSession(targets[0]);
    await session.connect();
    const runtime = await fs.readFile(new URL('../runtime/enhanced-runtime.js', import.meta.url), 'utf8');
    const config = {
      schemaVersion: 1, enabled: true, palette: 'wuling-cyan', corner: 'square', interactions: true,
      contour: { enabled: true, animated: false, fps: 24, speed: 1, pauseOnScroll: true },
      watermark: { enabled: true, persistent: true }, loader: { mode: 'always' },
      taskPlate: { start: false, complete: true, animation: false, durationMs: 3000 },
    };
    await session.inject(`globalThis.__codexEndfieldInitialConfig=${JSON.stringify(config)};${runtime}`);
    await session.send('Page.navigate', { url: `http://127.0.0.1:${pagePort}/conversation/fixture` });
    await new Promise((resolve) => setTimeout(resolve, 600));
    const surfaces = await session.send('Runtime.evaluate', { expression: `({
      canvas: Boolean(document.querySelector('#codex-endfield-canvas')),
      watermark: document.querySelector('#codex-endfield-watermark svg title')?.textContent,
      panel: Boolean(document.querySelector('#codex-endfield-settings')?.shadowRoot?.querySelector('#tab')),
      loader: Boolean(document.querySelector('#codex-endfield-loader')),
      accent: getComputedStyle(document.documentElement).getPropertyValue('--codex-base-accent').trim(),
    })`, returnByValue: true });
    assert.deepEqual(surfaces.result.value, { canvas: true, watermark: 'ENDFIELD INDUSTRIES', panel: true, loader: true, accent: '#14d0d0' });

    const plate = await session.send('Runtime.evaluate', { expression: 'document.querySelector("#codex-endfield-task-plate")?.textContent ?? null', returnByValue: true });
    assert.equal(plate.result.value, '任务完成');

    // Reproduce 26.915: the home surface is Body, while conversation uses Root.
    await session.send('Runtime.evaluate', { expression: `(() => {
      const fixture = document.createElement('section');
      fixture.innerHTML = '<style>.fixture-body { border-radius: 28px; background: white; box-shadow: 0 4px 12px #888; } .fixture-chip { border-radius: 12px; }</style>' +
        '<form id="composer-form"><div id="home-composer" class="_ComposerLayoutRoot_fixture" data-composer-radius-variant="large" data-composer-utility-bar-variant="home"><div>Project / main</div><div id="home-body" class="_ComposerLayoutBody_fixture fixture-body"><div contenteditable="true" role="textbox">Input</div><span class="fixture-chip">Attachment</span></div></div></form>' +
        '<div id="thread-composer" class="_ComposerLayoutRoot_fixture fixture-body" data-composer-radius-variant="default"><div contenteditable="true" role="textbox">Input</div></div>';
      document.querySelector('main').append(fixture);
    })()` });
    for (const corner of ['square', 'rounded']) {
      for (const width of [520, 1280]) {
        await session.send('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
        const geometry = await session.send('Runtime.evaluate', { expression: `(() => {
          globalThis.__codexEndfieldRuntime.refresh(${JSON.stringify({ ...config, corner, loader: { mode: 'off' } })});
          const css = id => getComputedStyle(document.getElementById(id));
          return {
            homeRadius: css('home-body').borderTopLeftRadius,
            threadRadius: css('thread-composer').borderTopLeftRadius,
            homeBorder: css('home-body').borderTopWidth,
            wrapperBorder: css('home-composer').borderTopWidth,
            formBorder: css('composer-form').borderTopWidth,
            background: css('home-body').backgroundColor,
            shadow: css('home-body').boxShadow,
            overflow: css('home-body').overflow,
            chipRadius: getComputedStyle(document.querySelector('.fixture-chip')).borderTopLeftRadius,
            pageOverflow: document.documentElement.scrollWidth > innerWidth
          };
        })()`, returnByValue: true });
        assert.deepEqual(geometry.result.value, {
          homeRadius: corner === 'square' ? '0px' : '8px',
          threadRadius: corner === 'square' ? '0px' : '8px',
          homeBorder: '2px', wrapperBorder: '0px', formBorder: '0px',
          background: 'rgb(242, 242, 236)', shadow: 'none', overflow: 'visible',
          chipRadius: '12px', pageOverflow: false,
        });
      }
    }

    // 26.924 separates the conversation focus area from the shell/right panel.
    await session.send('Runtime.evaluate', { expression: `(() => {
      const main = document.querySelector('main');
      main.dataset.appShellMainSurface = 'default';
      main.insertAdjacentHTML('afterbegin', '<div data-app-shell-focus-area="main"><button>Tabs</button></div><div role="toolbar" data-app-shell-focus-area="main">Tools</div>');
      main.insertAdjacentHTML('beforeend', '<div data-app-shell-focus-area="main" data-app-shell-titlebar-slot="main"></div><div id="conversation-surface" data-app-shell-focus-area="main" style="height:400px"></div><aside data-app-shell-focus-area="right-panel">Review</aside>');
      const body = document.getElementById('home-body');
      body.style.setProperty('--composer-surface-border-radius', '999px');
      globalThis.__codexEndfieldRuntime.refresh(${JSON.stringify(config)});
    })()` });
    const modern = await session.send('Runtime.evaluate', { expression: `({
      parent: document.querySelector('#codex-endfield-watermark').parentElement.id,
      shellRadius: getComputedStyle(document.querySelector('main')).borderTopLeftRadius,
      surfaceRadius: getComputedStyle(document.getElementById('home-body')).getPropertyValue('--composer-surface-border-radius').trim(),
      surfaceColor: getComputedStyle(document.documentElement).getPropertyValue('--color-surface').trim(),
    })`, returnByValue: true });
    assert.deepEqual(modern.result.value, { parent: 'conversation-surface', shellRadius: '0px', surfaceRadius: '0px', surfaceColor: '#e8e8e2' });
    for (const palette of ['valley-yellow', 'wuling-cyan']) {
      for (const mode of ['light', 'dark']) {
        for (const width of [520, 1280, 2560]) {
          await session.send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
          const themed = await session.send('Runtime.evaluate', { expression: `(() => {
            document.documentElement.dataset.theme = '${mode}';
            globalThis.__codexEndfieldRuntime.refresh(${JSON.stringify({ ...config, palette, loader: { mode: 'off' } })});
            return { background: getComputedStyle(document.querySelector('main')).backgroundColor,
              accent: getComputedStyle(document.documentElement).getPropertyValue('--codex-base-accent').trim(),
              overflow: document.documentElement.scrollWidth > innerWidth };
          })()`, returnByValue: true });
          assert.deepEqual(themed.result.value, { background: mode === 'dark' ? 'rgb(16, 17, 16)' : 'rgb(232, 232, 226)',
            accent: palette === 'valley-yellow' ? '#fff500' : '#14d0d0', overflow: false });
        }
      }
    }
    await session.send('Runtime.evaluate', { expression: `(() => {
      document.getElementById('conversation-surface').hidden = true;
      document.querySelector('main').insertAdjacentHTML('beforeend', '<div id="next-conversation" data-app-shell-focus-area="main" style="height:400px">New tab</div>');
    })()` });
    // Flush the mutation observer, verifying tab switches reparent decorations.
    const switched = await session.send('Runtime.evaluate', { expression: `document.querySelector('#codex-endfield-watermark').parentElement.id`, returnByValue: true });
    assert.equal(switched.result.value, 'next-conversation');
    await session.send('Runtime.evaluate', { expression: `globalThis.__codexEndfieldRuntime.refresh({enabled:false})` });
    const disabled = await session.send('Runtime.evaluate', { expression: `document.documentElement.style.getPropertyValue('--color-surface')`, returnByValue: true });
    assert.equal(disabled.result.value, '');
    await session.send('Runtime.evaluate', { expression: `globalThis.__codexEndfieldRuntime.refresh(${JSON.stringify(config)})` });

    const bounds = await session.send('Runtime.evaluate', { expression: `({
      contained: document.querySelector('main').contains(document.querySelector('#codex-endfield-watermark')),
      tabHidden: getComputedStyle(document.querySelector('#codex-endfield-settings').shadowRoot.querySelector('#tab')).display === 'none',
      overflow: document.documentElement.scrollWidth > innerWidth
    })`, returnByValue: true });
    assert.deepEqual(bounds.result.value, { contained: true, tabHidden: true, overflow: false });
    await session.send('Page.navigate', { url: `http://127.0.0.1:${pagePort}/pet-overlay` });
    await new Promise((resolve) => setTimeout(resolve, 300));
    const auxiliary = await session.send('Runtime.evaluate', { expression: 'Boolean(document.querySelector("#codex-endfield-style, #codex-endfield-settings"))', returnByValue: true });
    assert.equal(auxiliary.result.value, false, 'auxiliary window must not receive theme surfaces');
  } finally {
    session?.close();
    if (chrome.exitCode == null) chrome.kill();
    if (chrome.exitCode == null) await new Promise((resolve) => chrome.once('exit', resolve));
    await new Promise((resolve) => httpServer.close(resolve));
    await fs.rm(profile, { recursive: true, force: true }).catch(() => undefined);
  }
});
