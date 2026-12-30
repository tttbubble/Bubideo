param([string]$Root,[int]$Owner,[string]$Version)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath $PSScriptRoot
Expand-Archive -LiteralPath upgrade.zip -DestinationPath unpacked
$src=Join-Path $PSScriptRoot 'unpacked\Bubideo'
if((Get-Content -LiteralPath "$src\VERSION" -Raw).Trim() -ne $Version -or !(Test-Path -LiteralPath "$src\Bubideo.exe")){throw 'Invalid package'}
# 只替换程序目录和发行文件。片库、额外工具和用户配置保留原位。
$files=@(Get-ChildItem -LiteralPath $src | Where-Object {$_.Name -eq 'resources' -or (!$_.PSIsContainer -and $_.Name -match '^(Bubideo\.(exe|cmd|ico)|Browser\.cmd|Microsoft\.Web\.WebView2\.(Core|WinForms)\.dll|WebView2Loader\.dll|VERSION|CHANGELOG\.md|README\.md|[a-zA-Z0-9-]+\.txt)$')})
$parent=Get-Process -Id $Owner
New-Item -ItemType File ready | Out-Null
if(!$parent.WaitForExit(90000)){exit 2}
Start-Sleep -Milliseconds 800
$backup=New-Item -ItemType Directory -Path (Join-Path $Root ('.backup-'+[guid]::NewGuid()))
$changed=@()
try{
 foreach($file in $files){
  $dest=Join-Path $Root $file.Name
  if(Test-Path -LiteralPath $dest){Move-Item -LiteralPath $dest -Destination $backup.FullName}
  $changed+=$file.Name
  Copy-Item -LiteralPath $file.FullName -Destination $dest -Recurse
 }
 Start-Process -FilePath (Join-Path $Root 'Bubideo.exe') -WorkingDirectory $Root
}catch{
 foreach($name in $changed){
  $dest=Join-Path $Root $name
  if(Test-Path -LiteralPath $dest){Move-Item -LiteralPath $dest -Destination (Join-Path $backup.FullName ('failed-'+$name))}
  $original=Join-Path $backup.FullName $name
  if(Test-Path -LiteralPath $original){Move-Item -LiteralPath $original -Destination $Root}
 }
 Start-Process -FilePath (Join-Path $Root 'Bubideo.exe') -WorkingDirectory $Root
 throw
}
