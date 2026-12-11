# Build and push the verified static release to the dedicated Pages branch.
param([switch]$UseExistingBuild)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
function Run-Git {
    & git @args
    if ($LASTEXITCODE -ne 0) { throw 'Git command failed.' }
}
$remote = (Run-Git -C $root remote get-url origin).Trim()
if ($remote -notmatch '^https://github\.com/[A-Za-z0-9-]+/[A-Za-z0-9._-]+(?:\.git)?$') {
    throw 'Set origin to the HTTPS URL of the GitHub repository.'
}
$author = (Run-Git -C $root log -1 --format=%an).Trim()
$email = (Run-Git -C $root log -1 --format=%ae).Trim()
if (-not $UseExistingBuild) {
    Push-Location $root
    try {
        & pnpm test
        if ($LASTEXITCODE -ne 0) { throw 'Calculation tests failed.' }
        & pnpm build
        if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
    } finally { Pop-Location }
}
$dist = Join-Path $root 'dist'
if (-not (Test-Path -LiteralPath (Join-Path $dist 'index.html') -PathType Leaf)) { throw 'dist/index.html is missing.' }
$temp = [System.IO.Path]::GetFullPath([System.IO.Path]::GetTempPath())
$release = [System.IO.Path]::GetFullPath((Join-Path $temp ('tako-pages-' + [guid]::NewGuid())))
if (-not $release.StartsWith($temp,[StringComparison]::OrdinalIgnoreCase)) { throw 'Invalid temporary directory.' }
New-Item -ItemType Directory -Path $release | Out-Null
try {
    Run-Git init --initial-branch=gh-pages $release
    Run-Git -C $release remote add origin $remote
    $existing = Run-Git -C $release -c credential.helper= -c 'credential.helper=!gh auth git-credential' ls-remote --heads origin refs/heads/gh-pages
    if ($existing) {
        Run-Git -C $release -c credential.helper= -c 'credential.helper=!gh auth git-credential' fetch --depth=1 origin gh-pages
        Run-Git -C $release checkout -B gh-pages FETCH_HEAD
        Run-Git -C $release rm -q -r -- .
    }
    Get-ChildItem -LiteralPath $dist -Force | ForEach-Object { Copy-Item -LiteralPath $_.FullName -Destination $release -Recurse }
    New-Item -ItemType File -Path (Join-Path $release '.nojekyll') -Force | Out-Null
    Run-Git -C $release add --all
    & git -C $release diff --cached --quiet
    if ($LASTEXITCODE -eq 1) {
        $revision = (Run-Git -C $root rev-parse --short HEAD).Trim()
        Run-Git -C $release -c "user.name=$author" -c "user.email=$email" commit -m "Publish TAKO ($revision)"
        Run-Git -C $release -c credential.helper= -c 'credential.helper=!gh auth git-credential' push origin gh-pages
    } elseif ($LASTEXITCODE -ne 0) { throw 'Could not verify the deployment tree.' }
} finally {
    $resolved = (Resolve-Path -LiteralPath $release).Path
    if ($resolved -eq $release -and $resolved.StartsWith($temp,[StringComparison]::OrdinalIgnoreCase)) {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
