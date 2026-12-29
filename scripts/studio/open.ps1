# A user-initiated launcher. No startup task, no remote requests, no installation.
param([switch]$NoBrowser)
$ErrorActionPreference = 'Stop'
$base = 'http://127.0.0.1:23230/'
$project = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
function Test-MaoTaoLocalStudio {
    try {
        $info = Invoke-RestMethod -Uri ($base + 'lab/ready') -NoProxy -MaximumRedirection 0 -TimeoutSec 2
        return ($info.studio -eq 'maotao-local-230' -and $info.version -eq '2.3.0')
    } catch { return $false }
}
if (!(Test-MaoTaoLocalStudio)) {
    if (!(Test-Path -LiteralPath (Join-Path $project 'dist-web-studio/src/renderer/wardrobe.html'))) {
        throw 'The test files are missing. Please check the project directory.'
    }
    $node = (Get-Command node.exe -CommandType Application -ErrorAction Stop | Select-Object -First 1).Source
    $server = Start-Process -FilePath $node -WorkingDirectory $project -ArgumentList @('scripts/studio/server.cjs') -PassThru -WindowStyle Hidden
    for ($i=0; $i -lt 30; $i++) {
        if ((Test-MaoTaoLocalStudio) -or $server.HasExited) { break }
        Start-Sleep -Milliseconds 160
    }
}
if (!(Test-MaoTaoLocalStudio)) { throw 'Port 23230 is unavailable. You can still launch the desktop preview directly.' }
Write-Output $base
if (!$NoBrowser) { Start-Process -FilePath $base }
