import path from 'node:path';
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createThemePanel } from '../src/theme-panel-server.mjs';

const installDir = process.argv.find(value => value.startsWith('--install-dir='))?.slice(14);
if (!installDir) throw new Error('Missing install directory');
function launch(shortcut = false) {
  return new Promise((resolve, reject) => {
    const child = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(installDir, 'enhanced-launch.ps1'), ...(shortcut ? ['-Shortcut'] : [])], { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    for (const stream of [child.stdout, child.stderr]) {
      stream.setEncoding('utf8');
      stream.on('data', text => { output = (output + text).slice(-8192); });
    }
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve() : reject(new Error(code === 2 ? 'ChatGPT 已在运行。请从系统托盘完全退出，再点击启动。设置已保存，将在下次增强启动时生效。' : `启动未成功：${output.trim() || `启动器退出码 ${code}`}。设置已保存。`)));
  });
}
const panel = await createThemePanel({ installDir, launch, closeAfterLaunch: true });
try {
  if (!process.argv.includes('--settings') && await panel.preference()) {
    await launch(true); panel.close();
  } else {
    const candidates = [
      path.join(process.env['ProgramFiles(x86)'] ?? '', 'Microsoft/Edge/Application/msedge.exe'),
      path.join(process.env.ProgramFiles ?? '', 'Microsoft/Edge/Application/msedge.exe'),
      path.join(process.env.ProgramFiles ?? '', 'Google/Chrome/Application/chrome.exe'),
    ];
    let browser;
    for (const candidate of candidates) { if (await fs.stat(candidate).catch(() => false)) { browser = candidate; break; } }
    if (!browser) throw new Error('Theme panel requires Microsoft Edge or Google Chrome.');
    const child = spawn(browser, [`--app=${panel.url}`, '--window-size=1160,820'], { detached: true, windowsHide: true, stdio: 'ignore' });
    child.once('error', error => { console.error(error.message); panel.close(); process.exitCode = 1; });
    child.unref();
  }
} catch (error) { panel.close(); throw error; }
