param(
 [string]$Destination = (Join-Path (Split-Path -Parent $PSScriptRoot) '小牧场.exe'),
 [string]$Package = (Join-Path ([IO.Path]::GetTempPath()) 'microsoft.web.webview2.1.0.3650.58.nupkg')
)
$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$packageHash = '911A472128C82AC8BAA0C486C23342CC9DD6E7DC50D754E676726642CA065C60'
if (!(Test-Path -LiteralPath $Package)) {
    Invoke-WebRequest -UseBasicParsing -Uri 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3650.58/microsoft.web.webview2.1.0.3650.58.nupkg' -OutFile $Package
}
if ((Get-FileHash -LiteralPath $Package -Algorithm SHA256).Hash -ne $packageHash) {throw 'WebView2 package mismatch'}
$cache = Join-Path ([IO.Path]::GetTempPath()) ('PastureSDK-' + $packageHash.Substring(0,10))
New-Item -Path $cache -ItemType Directory -Force | Out-Null
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::OpenRead($Package)
try {
  foreach ($item in @('lib/net462/Microsoft.Web.WebView2.Core.dll','lib/net462/Microsoft.Web.WebView2.WinForms.dll','runtimes/win-x64/native/WebView2Loader.dll')) {
    $file = Join-Path $cache ([IO.Path]::GetFileName($item))
    [IO.Compression.ZipFileExtensions]::ExtractToFile($zip.GetEntry($item),$file,$true)
  }
} finally { $zip.Dispose() }
& node (Join-Path $project '造型\构建衣橱.cjs')
if ($LASTEXITCODE -ne 0) { throw 'HTML build failed' }
$options = @('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/utf8output','/warn:4',
  "/out:$Destination","/win32icon:$PSScriptRoot\小牧场.ico","/win32manifest:$PSScriptRoot\牧场.manifest",
  '/reference:System.dll','/reference:System.Core.dll','/reference:System.Drawing.dll',
  '/reference:System.Windows.Forms.dll','/reference:System.Web.Extensions.dll',
  "/reference:$cache\Microsoft.Web.WebView2.Core.dll","/reference:$cache\Microsoft.Web.WebView2.WinForms.dll",
  "/resource:$cache\Microsoft.Web.WebView2.Core.dll,Microsoft.Web.WebView2.Core.dll",
  "/resource:$cache\Microsoft.Web.WebView2.WinForms.dll,Microsoft.Web.WebView2.WinForms.dll",
  "/resource:$cache\WebView2Loader.dll,WebView2Loader.dll","/resource:$project\小牧场.html,meadow",
  "/resource:$PSScriptRoot\WebView2-许可.txt,webview-notice","/resource:$project\造型\原版\来源与许可.txt,art-notice")
$options += (Get-ChildItem -LiteralPath $PSScriptRoot -Filter '*.cs' -File | ForEach-Object {$_.FullName})
& $compiler @options
if ($LASTEXITCODE -ne 0) {throw 'C# compilation failed'}
Get-Item -LiteralPath $Destination | Select-Object FullName,Length
