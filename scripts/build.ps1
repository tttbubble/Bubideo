# Windows PowerShell 5.1 / PowerShell 7，使用项目相对路径，兼容含中文或空格的目录。
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$root = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
$ver = (Get-Content -LiteralPath 'VERSION' -Raw -Encoding UTF8).Trim()
if ($ver -notmatch '^0\.(0[1-9]|[1-9]\d+)\.([1-9]\d*)$') {throw 'Invalid VERSION'}
$minor = [int]$Matches[1]
$patch = [int]$Matches[2]
if ($minor -gt 65534 -or $patch -gt 65534) {throw 'Version exceeds Windows PE field size'}
# 产品版本保留前导零，Win32 文件属性的四个数值段按十进制输出。
$numeric = "0.$minor.$patch.0"
$cache = Join-Path $root '.cache'
$dist = Join-Path $root 'dist'
New-Item -ItemType Directory -Force -Path $cache,$dist | Out-Null
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ProgressPreference = 'SilentlyContinue'
function Get-BubideoDependency([string]$Name,[string]$Url,[string]$Digest) {
    $target = Join-Path $cache $Name
    if (-not (Test-Path -LiteralPath $target)) {
        Write-Host "Downloading $Name ..."
        $temp = "$target.part"
        Invoke-WebRequest -UseBasicParsing -Uri $Url -OutFile $temp
        if ((Get-FileHash -LiteralPath $temp -Algorithm SHA256).Hash -ne $Digest) {throw "Download verification failed: $Name"}
        Move-Item -LiteralPath $temp -Destination $target
    }
    if ((Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash -ne $Digest) {throw "Invalid cached dependency: $Name"}
    return $target
}
$node = Get-BubideoDependency 'runtime.tgz' 'https://registry.npmjs.org/node-win-x64/-/node-win-x64-24.24.0.tgz' '63D831A5FFF0B793B459B5ABCFAA7AB58D36956630AE0674D2A58012A70BA7F1'
$view = Get-BubideoDependency 'view.zip' 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg' 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74'
# 每次创建干净的暂存目录，绝不在用户使用过的目录上重新打包。
$work = Join-Path $cache ([guid]::NewGuid().ToString('N'))
$app = Join-Path $work 'Bubideo'
$assets = Join-Path $app 'resources'
New-Item -ItemType Directory -Path $assets | Out-Null
& tar.exe -xf $node -C $work package/bin/node.exe
if ($LASTEXITCODE -ne 0) {throw 'tar failed'}
Copy-Item -LiteralPath "$work\package\bin\node.exe" -Destination $assets
& "$assets\node.exe" tests/check.mjs
if ($LASTEXITCODE -ne 0) {throw 'Checks failed'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
[IO.Compression.ZipFile]::ExtractToDirectory($view,"$work\sdk")
foreach ($name in 'Core','WinForms') {
    Copy-Item -LiteralPath "$work\sdk\lib\net462\Microsoft.Web.WebView2.$name.dll" -Destination $app
}
Copy-Item -LiteralPath "$work\sdk\runtimes\win-x64\native\WebView2Loader.dll" -Destination $app
foreach ($name in 'Bubideo.ico','Browser.cmd','Bubideo.cmd','VERSION','CHANGELOG.md','README.md','Node-LICENSE.txt','Cue-LICENSE.txt','WebView2-LICENSE.txt','WebView2-NOTICE.txt','Parser-Licenses.txt','NOTICE.txt') {
    Copy-Item -LiteralPath $name -Destination $app
}
# 白名单限定可发布内容，开发者目录中的配置、数据库、缓存不得出现在绿色包。
foreach ($rel in (Get-Content -LiteralPath 'scripts/assets.txt' -Encoding UTF8)) {
    if ($rel -ne 'upgrade.ps1' -and $rel -notmatch '^(posters/)?[a-zA-Z0-9_.-]+\.(js|cjs|mjs|html|css|webp|png|jpg)$') {throw "Invalid asset: $rel"}
    $dest = Join-Path $assets $rel
    New-Item -ItemType Directory -Path (Split-Path -Parent $dest) -Force | Out-Null
    Copy-Item -LiteralPath (Join-Path 'resources' $rel) -Destination $dest
}
$identity = @"
using System.Reflection;
[assembly: AssemblyTitle("Bubideo")]
[assembly: AssemblyVersion("$numeric")]
[assembly: AssemblyFileVersion("$numeric")]
[assembly: AssemblyInformationalVersion("$ver")]
static class ReleaseIdentity { internal const string Version = "$ver"; }
"@
[IO.File]::WriteAllText("$work\Version.cs",$identity)
$csc = "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
& $csc /nologo /target:winexe /platform:x64 /win32icon:Bubideo.ico "/out:$app\Bubideo.exe" "/r:$app\Microsoft.Web.WebView2.Core.dll" "/r:$app\Microsoft.Web.WebView2.WinForms.dll" Bubideo.cs "$work\Version.cs"
if ($LASTEXITCODE -ne 0) {throw 'C# build failed'}
if ((Get-Item -LiteralPath "$app\Bubideo.exe").VersionInfo.ProductVersion -ne $ver) {throw 'Version mismatch'}
$archive = "Bubideo-$ver-Windows-iPad.zip"
[IO.Compression.ZipFile]::CreateFromDirectory($app,"$work\$archive",[IO.Compression.CompressionLevel]::Optimal,$true)
Copy-Item -LiteralPath "$work\$archive" -Destination $dist -Force
$sum = (Get-FileHash -LiteralPath "$dist\$archive").Hash.ToLowerInvariant()
Set-Content -LiteralPath "$dist\$archive.sha256" -Encoding ASCII -Value "$sum  $archive"
Write-Host "Ready: $dist\$archive"

