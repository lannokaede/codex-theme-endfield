import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = fileURLToPath(new URL('..', import.meta.url));
const quote = value => `'${value.replaceAll("'", "''")}'`;
async function waitFor(predicate, description) {
  const deadline = Date.now() + 12000;
  while (Date.now() < deadline) {
    if (await predicate()) return;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out: ${description}`);
}
function alive(pid) {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

test('Windows launcher exits while host survives, reconnects, then exits with client',
  { skip: process.platform !== 'win32', timeout: 30000 }, async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'endfield background '));
    let launcher;
    let clientPid;
    let hostPid;
    try {
      await fs.mkdir(path.join(directory, 'scripts'));
      await fs.mkdir(path.join(directory, 'app'));
      await fs.writeFile(path.join(directory, '.owner'), 'codex-theme-endfield\n');
      await fs.writeFile(path.join(directory, 'enhanced-runtime.js'), 'globalThis.fixture = true;');
      await fs.writeFile(path.join(directory, 'app', 'ChatGPT.exe'), 'fixture placeholder');
      await fs.copyFile(path.join(root, 'scripts/enhanced-launch.ps1'), path.join(directory, 'enhanced-launch.ps1'));
      await fs.writeFile(path.join(directory, 'scripts/package-activate.ps1'), `
        function Start-EndfieldPackage($AppUserModelId, $Arguments) {
          if ($AppUserModelId -ne 'fixture.family!App') { throw 'Incorrect package identity' }
          if ($Arguments -notmatch '--remote-debugging-port=([0-9]+)') { throw 'Missing CDP port' }
          Microsoft.PowerShell.Management\\Start-Process -FilePath ${quote(process.execPath)} -ArgumentList @('${'"'}${path.join(directory, 'client.mjs')}${'"'}', $Matches[1]) -WindowStyle Hidden -PassThru
        }
      `);
      await fs.writeFile(path.join(directory, 'scripts/enhanced-host.mjs'),
        `import fs from 'node:fs'; fs.writeFileSync(${JSON.stringify(path.join(directory, 'host.pid'))}, String(process.pid)); await import(${JSON.stringify(pathToFileURL(path.join(root, 'scripts/enhanced-host.mjs')).href)});`);
      // A fake client exposes CDP; no real ChatGPT process is opened or closed.
      await fs.writeFile(path.join(directory, 'client.mjs'), `
        import http from 'node:http';
        import fs from 'node:fs';
        import { WebSocketServer } from ${JSON.stringify(pathToFileURL(path.join(root, 'node_modules/ws/wrapper.mjs')).href)};
        const port = Number(process.argv[2]);
        fs.writeFileSync(${JSON.stringify(path.join(directory, 'client.pid'))}, String(process.pid));
        let revision = 0;
        const server = http.createServer((req,res) => {
          revision = fs.existsSync(${JSON.stringify(path.join(directory, 'navigate'))}) ? 1 : 0;
          res.end(JSON.stringify([{id:'fixture-' + revision,type:'page',url:'app://fixture',webSocketDebuggerUrl:'ws://127.0.0.1:' + port}]));
        });
        const ws = new WebSocketServer({server});
        ws.on('connection', socket => socket.on('message', data => {
          const message = JSON.parse(data);
          if (message.method === 'Runtime.evaluate') fs.writeFileSync(${JSON.stringify(path.join(directory, 'injected-'))} + revision, 'yes');
          socket.send(JSON.stringify({id:message.id,result:{}}));
        }));
        server.listen(port,'127.0.0.1');
      `);
      await fs.writeFile(path.join(directory, 'run.ps1'), `
        function Get-Process { return @() }
        function Get-AppxPackage { [pscustomobject]@{Version='1.0'; InstallLocation=${quote(directory)}; PackageFamilyName='fixture.family'} }
        function Get-Command {
          param($Name,$CommandType,$ErrorAction)
          if ($Name -eq 'node.exe') {
            [pscustomobject]@{Source=${quote(process.execPath)}}
            [pscustomobject]@{Source='C:\\missing-secondary-node\\node.exe'}
          } else { Microsoft.PowerShell.Core\\Get-Command @PSBoundParameters }
        }
        & ${quote(path.join(directory, 'enhanced-launch.ps1'))}
        exit $LASTEXITCODE
      `);
      launcher = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(directory, 'run.ps1')], { windowsHide: true });
      let output = '';
      launcher.stdout.on('data', data => { output += data; });
      launcher.stderr.on('data', data => { output += data; });
      await waitFor(() => launcher.exitCode !== null, 'launcher to return');
      assert.equal(launcher.exitCode, 0, output);
      hostPid = Number(await fs.readFile(path.join(directory, 'host.pid'), 'utf8'));
      clientPid = Number(await fs.readFile(path.join(directory, 'client.pid'), 'utf8'));
      assert.ok(alive(hostPid), 'host survives the launching PowerShell process');
      await fs.writeFile(path.join(directory, 'navigate'), 'yes');
      await waitFor(() => fs.stat(path.join(directory, 'injected-1')).catch(() => false), 'reinjection after launcher has exited');
      process.kill(clientPid);
      await waitFor(() => !alive(hostPid), 'host to exit with client');
    } finally {
      if (launcher?.exitCode === null) launcher.kill();
      for (const name of ['client', 'host']) {
        const pid = Number(await fs.readFile(path.join(directory, `${name}.pid`), 'utf8').catch(() => '0'));
        if (pid && alive(pid)) process.kill(pid);
      }
      await fs.rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
  });
