# Fetch only the 2K material maps used in this specific local scene.
$ErrorActionPreference = 'Stop'
$root = Join-Path $PSScriptRoot 'textures'
New-Item -ItemType Directory -Path $root -Force | Out-Null
$assets = Get-Content -LiteralPath (Join-Path $PSScriptRoot 'assets.json') -Raw | ConvertFrom-Json
foreach ($asset in $assets) {
    if ($asset.file -notmatch '^[a-z0-9_]+_(diff|nor_gl|rough)_2k\.jpg$' -or
        $asset.url -notmatch '^https://dl\.polyhaven\.org/file/ph-assets/Textures/jpg/2k/[a-z0-9_]+/[a-z0-9_]+\.jpg$') {
        throw "Invalid material reference $($asset.file)."
    }
    $file = Join-Path $root $asset.file
    if (-not (Test-Path -LiteralPath $file)) {
        $partial = "$file.part"
        Invoke-WebRequest -Uri $asset.url -UserAgent 'TarkovFieldMapArt/1.0 (non-commercial local model study)' -OutFile $partial
        if ((Get-FileHash -LiteralPath $partial -Algorithm SHA256).Hash -ne $asset.sha256) {
            throw "Unexpected download hash for $($asset.file)."
        }
        Move-Item -LiteralPath $partial -Destination $file
    }
    if ((Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $asset.sha256) {
        throw "Check the local file $($asset.file) before continuing."
    }
}
Write-Output "Verified $($assets.Count) texture maps."
