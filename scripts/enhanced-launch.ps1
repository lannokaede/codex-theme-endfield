param([switch]$Shortcut)

$ErrorActionPreference = 'Stop'

function Show-LaunchMessage([string]$Message, [string]$Kind = 'Error') {
  [Console]::Error.WriteLine($Message)
  if (-not $Shortcut) { return }

  try {
    Add-Type -AssemblyName System.Windows.Forms
    $icon = if ($Kind -eq 'Information') {
      [System.Windows.Forms.MessageBoxIcon]::Information
    } else {
      [System.Windows.Forms.MessageBoxIcon]::Error
    }
    [System.Windows.Forms.MessageBox]::Show(
      $Message,
      'ChatGPT Endfield',
      [System.Windows.Forms.MessageBoxButtons]::OK,
      $icon
    ) | Out-Null
  } catch {
    # The console message remains available for command-line launches.
  }
}

trap {
  Show-LaunchMessage $_.Exception.Message
  exit 1
}

$installRoot = [IO.Path]::GetFullPath($PSScriptRoot)
$ownerPath = Join-Path $installRoot '.owner'
if (-not (Test-Path -LiteralPath $ownerPath) -or (Get-Content -Raw -LiteralPath $ownerPath).Trim() -ne 'codex-theme-endfield') {
  $localBase = if ([string]::IsNullOrWhiteSpace($env:LOCALAPPDATA)) { $env:TEMP } else { $env:LOCALAPPDATA }
  $installedRoot = [IO.Path]::GetFullPath((Join-Path $localBase 'codex-theme-endfield'))
  $installedLaunch = Join-Path $installedRoot 'enhanced-launch.ps1'
  $installedOwner = Join-Path $installedRoot '.owner'
  if ((Test-Path -LiteralPath $installedLaunch) -and (Test-Path -LiteralPath $installedOwner) -and (Get-Content -Raw -LiteralPath $installedOwner).Trim() -eq 'codex-theme-endfield') {
    $delegateArguments = @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', $installedLaunch)
    if ($Shortcut) { $delegateArguments += '-Shortcut' }
    & powershell.exe @delegateArguments
    exit $LASTEXITCODE
  }
  throw "Enhanced mode is not installed. Run npm run enhanced:install first."
}
$installItem = Get-Item -LiteralPath $installRoot -Force
if (($installItem.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) {
  throw "Refusing to launch from a reparse-point directory: $installRoot"
}

$existing = @(Get-Process -Name ChatGPT -ErrorAction SilentlyContinue)
if ($existing.Count -gt 0) {
  Show-LaunchMessage 'ChatGPT is already running. Endfield cannot attach to an app that is already open. Fully quit ChatGPT from the system tray, confirm that no ChatGPT.exe process remains, then try this shortcut again.' 'Information'
  exit 2
}

$package = Get-AppxPackage -Name OpenAI.Codex | Sort-Object { [version]$_.Version } | Select-Object -Last 1
if (-not $package) { throw 'OpenAI.Codex MSIX package was not found.' }
$codexExe = Join-Path $package.InstallLocation 'app\ChatGPT.exe'
if (-not (Test-Path -LiteralPath $codexExe)) { throw "ChatGPT executable was not found: $codexExe" }

$listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Parse('127.0.0.1'), 0)
$listener.Start()
$port = $listener.LocalEndpoint.Port
$listener.Stop()

$nodeExe = (Get-Command node.exe -CommandType Application -ErrorAction Stop |
  Select-Object -First 1).Source
$hostScript = Join-Path $installRoot 'scripts\enhanced-host.mjs'
if (-not (Test-Path -LiteralPath $hostScript)) { throw 'Enhanced host is missing. Reinstall the enhancement layer.' }
$outputLog = Join-Path $installRoot 'enhanced-host.log'
$errorLog = Join-Path $installRoot 'enhanced-host-error.log'
foreach ($logPath in @($outputLog, $errorLog)) {
  if ((Test-Path -LiteralPath $logPath) -and ((Get-Item -LiteralPath $logPath -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) {
    throw "Refusing a reparse-point log file: $logPath"
  }
}

$activationScript = Join-Path $PSScriptRoot 'scripts\package-activate.ps1'
if (-not (Test-Path -LiteralPath $activationScript)) { throw 'Package activation helper is missing. Reinstall the enhancement layer.' }
. $activationScript
$appUserModelId = "$($package.PackageFamilyName)!App"
$codex = Start-EndfieldPackage $appUserModelId "--remote-debugging-address=127.0.0.1 --remote-debugging-port=$port --remote-allow-origins=http://127.0.0.1"

# The host runs independently so closing the launcher does not end the theme.
$enhancementHost = Start-Process -FilePath $nodeExe -ArgumentList @(
  "`"$hostScript`"", "--port=$port", "--pid=$($codex.Id)", "`"--install-dir=$installRoot`""
) -WindowStyle Hidden -WorkingDirectory $installRoot -RedirectStandardOutput $outputLog -RedirectStandardError $errorLog -PassThru

$deadline = [DateTime]::UtcNow.AddSeconds(25)
while ([DateTime]::UtcNow -lt $deadline) {
  $enhancementHost.Refresh()
  if ($enhancementHost.HasExited) {
    throw "Endfield background host exited before it was ready. See $errorLog"
  }
  if ((Test-Path -LiteralPath $outputLog) -and (Select-String -LiteralPath $outputLog -Pattern 'ChatGPT Endfield enhancement attached to' -Quiet)) {
    Write-Host 'ChatGPT Endfield is running in the background. You can close this terminal.'
    exit 0
  }
  Start-Sleep -Milliseconds 200
}
throw "Endfield could not confirm injection. See $errorLog. ChatGPT has been left open."
