param([string]$Language = "ta")
$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot
Write-Host "Sarvam Translate uses API credits. Only static English UI labels are sent."
Write-Host "Target: $Language. Press Ctrl+C to cancel."
$secret = Read-Host "Paste Sarvam API key (hidden)" -AsSecureString
$oldKey = $env:SARVAM_API_KEY
try {
  $env:SARVAM_API_KEY = [System.Net.NetworkCredential]::new("",$secret).Password
  node .\translate.mjs $Language
  if ($LASTEXITCODE -ne 0) { throw "Translation incomplete. Check messages above. Saved entries are kept." }
} finally {
  $env:SARVAM_API_KEY = $oldKey
  $secret.Dispose()
}
