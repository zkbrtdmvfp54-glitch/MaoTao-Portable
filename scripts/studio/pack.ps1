# Run with pwsh after building the isolated local-preview binary, never the production binary.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$delivery = Join-Path (Split-Path -Parent $root) 'delivery'
$stage = Join-Path $delivery 'Windows本地体验'
$source = Join-Path $root 'src-tauri/target/release'
$binary = Join-Path $source 'maotao-desktop-pet.exe'
$name = '毛桃桌宠-本地体验.exe'
$archive = Join-Path $delivery '毛桃桌宠-2.3.0-本地体验版.zip'
$ascii = [Text.Encoding]::ASCII.GetString([IO.File]::ReadAllBytes($binary))
foreach ($marker in @('studio.maotao.desktop.pet.studio230','MAOTAO_LOCAL_QA','MAOTAO-Studio-Test')) {
    if (!$ascii.Contains($marker)) {throw 'Expected isolated Studio binary'}
}
$null = New-Item -ItemType Directory -Force -Path $stage
$utf = [Text.UTF8Encoding]::new($true)
function Write-LocalText([string] $Name, [string] $Body) {
    [IO.File]::WriteAllText((Join-Path $stage $Name),($Body -replace "\r?\n", [Environment]::NewLine),$utf)
}
Copy-Item -LiteralPath $binary -Destination (Join-Path $stage $name) -Force
Copy-Item -LiteralPath (Join-Path $source 'WebView2Loader.dll') -Destination $stage -Force
Write-LocalText '先读我.txt' ([IO.File]::ReadAllText((Join-Path $PSScriptRoot 'readme.txt')))
$licenses = @(
  'LICENSE','assets/pet/third-party/7paws/LICENSE-7PAWS','assets/pet/third-party/7paws/LICENSE-THREE',
  'src/renderer/kitten/siamese/NOTICE.md','src/renderer/kitten/siamese/LICENSE.txt',
  'src/renderer/SnowTale-LICENSE.txt','src/renderer/vendor/auth-client.LICENSE.txt',
  'src/wok/vendor/LICENSE.cannon-es','src/renderer/piano/samples/LICENSE.txt'
)
$notes = foreach ($ref in $licenses) {
    "────────  $ref"
    [IO.File]::ReadAllText((Join-Path $root $ref))
}
Write-LocalText '项目许可与来源.txt' ($notes -join [Environment]::NewLine)
$items = @($name,'WebView2Loader.dll','先读我.txt','项目许可与来源.txt')
# An explicit allowlist excludes test accounts, preferences, WebView data, and keys.
$files = foreach ($item in $items) { Join-Path $stage $item }
Compress-Archive -LiteralPath $files -DestinationPath $archive -CompressionLevel Optimal -Force
$check = Join-Path (Split-Path -Parent $root) 'studio/check-zip'
Expand-Archive -LiteralPath $archive -DestinationPath $check -Force
$zip = [IO.Compression.ZipFile]::OpenRead($archive)
try {
    if ($zip.Entries.Count -ne $items.Count) {throw 'Unexpected ZIP contents'}
    foreach ($item in $items) {
        if (!$zip.GetEntry($item)) {throw "Missing $item"}
        if ((Get-FileHash -LiteralPath (Join-Path $stage $item)).Hash -ne (Get-FileHash -LiteralPath (Join-Path $check $item)).Hash) {throw "Mismatch after extraction $item"}
    }
} finally {$zip.Dispose()}
$report = foreach ($file in @($archive) + $files) {
    '{0}  {1}' -f (Get-FileHash -Algorithm SHA256 -LiteralPath $file).Hash.ToLowerInvariant(),([IO.Path]::GetFileName($file))
}
[IO.File]::WriteAllLines((Join-Path $delivery 'SHA256.txt'),[string[]]$report,$utf)
$report
