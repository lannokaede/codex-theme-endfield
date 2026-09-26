param([switch]$Settings)
$ErrorActionPreference = 'Stop'
try {
  $themeRoot = Join-Path $env:LOCALAPPDATA 'codex-theme-endfield'
  if ((Get-Content -LiteralPath (Join-Path $themeRoot '.owner') -Raw).Trim() -ne 'codex-theme-endfield') { throw 'Endfield installation is missing.' }
  $panelArgs = @((Join-Path $themeRoot 'scripts\theme-panel.mjs'), "--install-dir=$themeRoot")
  if ($Settings) { $panelArgs += '--settings' }
  & node @panelArgs
  if ($LASTEXITCODE -ne 0) { throw 'Theme panel failed to start. Try reinstalling Endfield.' }
} catch {
  Add-Type -AssemblyName System.Windows.Forms
  [System.Windows.Forms.MessageBox]::Show($_.Exception.Message, 'ChatGPT Endfield') | Out-Null
  exit 1
}
