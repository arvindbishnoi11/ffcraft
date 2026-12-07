<#
.SYNOPSIS
  One-command Craftland Studio Auto-Build launcher for "Cursed Duel: 1v1".

.DESCRIPTION
  Run on your Windows PC where Craftland Studio is installed:
    powershell -ExecutionPolicy Bypass -File tools\Setup-CursedDuel.ps1

  What it does:
    1. Locates the repo root, main.gproj, the FC compiler (fccompile.exe) and Craftland Studio.
    2. Copies the complete Studio MCP Auto-Build prompt (Docs/Studio-AutoBuild-Prompt.md) to your clipboard.
    3. Opens main.gproj in Craftland Studio (unless -NoLaunch is passed).
  Then in Studio AI Smith (or Cursor Agent with craftland_studio MCP connected): Ctrl+V -> Enter.
  The local Studio MCP agent builds the scene, 1v1 settings, HUD, all 5 kits, registers assets and
  iterates until Build = 0 errors. You only click Publish.
#>
[CmdletBinding()]
param(
  [switch]$NoLaunch,
  [switch]$Cursor
)

$ErrorActionPreference = 'Stop'
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$ProjectFile = Join-Path $RepoRoot 'main.gproj'
$PromptFile = Join-Path $RepoRoot 'Docs\Studio-AutoBuild-Prompt.md'

if (-not (Test-Path $ProjectFile)) { throw "main.gproj not found at $ProjectFile" }
if (-not (Test-Path $PromptFile)) { throw "Auto-build prompt missing at $PromptFile" }

Write-Host ''
Write-Host '============================================================' -ForegroundColor Magenta
Write-Host '  CURSED DUEL: 1v1 — Craftland Studio Auto-Build Launcher' -ForegroundColor Magenta
Write-Host '============================================================' -ForegroundColor Magenta
Write-Host "Repo: $RepoRoot"

# Copy prompt body (between the COPY markers) to clipboard
$raw = Get-Content -Raw -Encoding UTF8 $PromptFile
$startMarker = '## COPY FROM HERE INTO STUDIO AI SMITH / CURSOR AGENT'
$endMarker = '## END OF PROMPT'
$startIdx = $raw.IndexOf($startMarker)
$endIdx = $raw.IndexOf($endMarker)
if ($startIdx -ge 0 -and $endIdx -gt $startIdx) {
  $lineEnd = $raw.IndexOf("`n", $startIdx)
  $promptBody = $raw.Substring($lineEnd + 1, $endIdx - $lineEnd - 1).Trim()
} else {
  $promptBody = $raw
}
Set-Clipboard -Value $promptBody
Write-Host '[OK] Master Auto-Build prompt copied to clipboard.' -ForegroundColor Green

# Locate FC compiler
$fcConfigPath = Join-Path $RepoRoot 'fcconfig.json'
$compiler = $null
if (Test-Path $fcConfigPath) {
  try {
    $cfg = Get-Content -Raw $fcConfigPath | ConvertFrom-Json
    if ($cfg.CompilerExecutable -and (Test-Path $cfg.CompilerExecutable)) {
      $compiler = $cfg.CompilerExecutable
    }
  } catch {}
}
if (-not $compiler) {
  $localApp = [Environment]::GetFolderPath('LocalApplicationData')
  $candidate = Join-Path $localApp 'Programs\Craftland Studio\resources\LocalData\Utilities\UGCLanguage\release\fccompile.exe'
  if (Test-Path $candidate) { $compiler = $candidate }
}
if ($compiler) {
  Write-Host "[OK] FC compiler found: $compiler" -ForegroundColor Green
} else {
  Write-Host '[WARN] fccompile.exe not found yet. Open the project in Craftland Studio once so it generates Temp/UGCLanguage and installs the FC toolchain.' -ForegroundColor Yellow
}

if ($Cursor) {
  $cursorCmd = Get-Command cursor -ErrorAction SilentlyContinue
  if ($cursorCmd) {
    Write-Host '[OK] Opening repo in Cursor (use Agent mode with craftland_studio MCP, then Ctrl+V)...' -ForegroundColor Green
    Start-Process $cursorCmd.Source -ArgumentList "`"$RepoRoot`""
    return
  } else {
    Write-Host '[WARN] Cursor CLI not on PATH; falling back to Craftland Studio.' -ForegroundColor Yellow
  }
}

if (-not $NoLaunch) {
  $localApp = [Environment]::GetFolderPath('LocalApplicationData')
  $studioExe = Join-Path $localApp 'Programs\Craftland Studio\Craftland Studio.exe'
  if (Test-Path $studioExe) {
    Write-Host '[OK] Launching Craftland Studio with main.gproj...' -ForegroundColor Green
    Start-Process -FilePath $studioExe -ArgumentList "`"$ProjectFile`""
  } else {
    Write-Host "[INFO] Studio exe not auto-detected at $studioExe — opening main.gproj with default handler..." -ForegroundColor Yellow
    Start-Process $ProjectFile
  }
}

Write-Host ''
Write-Host 'NEXT (only 2 actions inside Studio):' -ForegroundColor Cyan
Write-Host '  1. Wait for the project + FC language server to finish loading, then open AI Smith (or Cursor Agent with craftland_studio MCP ON).'
Write-Host '  2. Press Ctrl+V and hit Enter. Let it finish until it reports "Build = 0 errors", then click Publish.'
Write-Host ''
