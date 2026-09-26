import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';

test('PowerShell entry points keep install ownership checks and repo delegation', async () => {
  const launch = await fs.readFile(new URL('../scripts/enhanced-launch.ps1', import.meta.url), 'utf8');
  const install = await fs.readFile(new URL('../scripts/enhanced-install.ps1', import.meta.url), 'utf8');
  const uninstall = await fs.readFile(new URL('../scripts/enhanced-uninstall.ps1', import.meta.url), 'utf8');
  const doctor = await fs.readFile(new URL('../scripts/enhanced-doctor.mjs', import.meta.url), 'utf8');

  assert.match(launch, /127\.0\.0\.1/);
  assert.match(launch, /remote-debugging-port/);
  assert.match(launch, /Enhanced mode is not installed/);
  assert.match(launch, /ReparsePoint/);
  assert.match(install, /codex-theme-endfield/);
  assert.match(install, /WriteAllText|NoNewline/);
  assert.match(install, /ReparsePoint/);
  assert.match(uninstall, /owner marker|unowned directory/i);
  assert.match(uninstall, /ReparsePoint/);
  assert.match(uninstall, /Recurse/);
  assert.match(install, /ChatGPT Endfield\.lnk/);
  assert.match(install, /GetFolderPath\('Desktop'\)/);
  assert.match(launch, /ChatGPT is already running/);
  assert.match(launch, /param\(\[switch\]\$Shortcut\)/);
  assert.match(launch, /MessageBox/);
  const shortcutWrapper = await fs.readFile(new URL('../scripts/theme-panel.vbs', import.meta.url), 'utf8');
  assert.match(shortcutWrapper, /shell\.Run\(command, 0, True\)/);
  assert.match(shortcutWrapper, /-WindowStyle Hidden/);
  assert.match(install, /\$relative -eq 'scripts\\enhanced-host\.mjs'/);
  assert.match(launch, /scripts\\enhanced-host\.mjs/);
  assert.match(launch, /Start-EndfieldPackage/);
  assert.doesNotMatch(launch, /Start-Process\s+-FilePath\s+\$codexExe/);
  assert.match(install, /scripts\\package-activate\.ps1/);
  assert.match(doctor, /package-activate\.ps1/);
  assert.match(uninstall, /Codex Endfield\.lnk/);
  assert.match(uninstall, /ChatGPT Endfield\.lnk/);
  assert.match(uninstall, /GetFolderPath\('Desktop'\)/);
  assert.match(doctor, /ChatGPT/);
  assert.match(doctor, /scripts.*enhanced-host\.mjs/s);
  assert.match(doctor, /install is incomplete/);
});

test('direct patch entry point is explicit, version-gated and restorable', async () => {
  const direct = await fs.readFile(new URL('../scripts/direct-patch.mjs', import.meta.url), 'utf8');
  const module = await fs.readFile(new URL('../src/direct-patch.mjs', import.meta.url), 'utf8');
  assert.match(direct, /--apply/);
  assert.match(module, /app\.asar/);
  assert.match(module, /26\.903\.9818\.0/);
  assert.match(module, /backup/i);
  assert.match(module, /refus/i);
});
