param(
    [Parameter(Mandatory = $true)]
    [string]$Label,

    [string]$Message = ''
)

$ErrorActionPreference = 'Stop'

function Get-Slug([string]$Value) {
    $slug = $Value.Trim().ToLowerInvariant()
    $slug = [System.Text.RegularExpressions.Regex]::Replace($slug, '[^a-z0-9]+', '-')
    $slug = $slug.Trim('-')
    if ([string]::IsNullOrWhiteSpace($slug)) {
        throw 'Label must contain at least one letter or number.'
    }
    return $slug
}

$repoRoot = git rev-parse --show-toplevel 2>$null
if ($LASTEXITCODE -ne 0) {
    throw 'Current directory is not inside a git repository.'
}

$slug = Get-Slug $Label
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$tagName = "snapshot-$timestamp-$slug"
$commitMessage = if ([string]::IsNullOrWhiteSpace($Message)) {
    "snapshot($slug): $timestamp"
} else {
    "snapshot($slug): $Message"
}

git add -A

$statusLines = @(git status --porcelain)
$hasHead = $false
try {
    git rev-parse --verify HEAD 2>$null 1>$null
    $hasHead = $LASTEXITCODE -eq 0
} catch {
    $hasHead = $false
}

if ($statusLines.Count -eq 0 -and $hasHead) {
    Write-Host "No changes to snapshot. Current HEAD is already clean."
    exit 0
}

if ($statusLines.Count -eq 0 -and -not $hasHead) {
    git commit --allow-empty -m $commitMessage
} else {
    git commit -m $commitMessage
}

git tag -a $tagName -m "Snapshot [$Label] $timestamp"

Write-Host "Created snapshot commit and tag:"
Write-Host "  Repo: $repoRoot"
Write-Host "  Tag:  $tagName"
