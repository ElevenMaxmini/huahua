param()

$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$levelDir = Join-Path $repoRoot 'assets\scripts\presentation\level'

Write-Host '[1/3] TypeScript typecheck'
Push-Location $repoRoot
try {
    npm run typecheck
} finally {
    Pop-Location
}

Write-Host '[2/3] Replacement-character scan'
$replacementCharPattern = [regex]::Escape([string][char]0xFFFD)
$mojibakeHits = rg -n $replacementCharPattern $levelDir 2>$null
if ($LASTEXITCODE -eq 0 -and $mojibakeHits) {
    Write-Host $mojibakeHits
    throw 'Found replacement-character mojibake text in level presentation files.'
}
Write-Host 'No replacement-character mojibake hits.'

Write-Host '[3/3] Missing .meta scan'
$missingMeta = Get-ChildItem $levelDir -Filter *.ts |
    Where-Object { -not (Test-Path "$($_.FullName).meta") } |
    Select-Object -ExpandProperty FullName

if ($missingMeta) {
    Write-Host 'Files without .meta:'
    $missingMeta | ForEach-Object { Write-Host "  $_" }
    Write-Host 'Cocos Creator should regenerate these after the asset database refreshes.'
} else {
    Write-Host 'All level scripts have matching .meta files.'
}

Write-Host 'Level structure check completed.'
