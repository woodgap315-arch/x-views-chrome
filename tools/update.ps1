# X Views Badge 一键更新脚本（Windows PowerShell 7+）
# 用法：pwsh tools\update.ps1                 更新默认目录 C:\Users\kil\Downloads\x-views-chrome
#       pwsh tools\update.ps1 -Dir D:\程序开发\x-views-chrome
# 说明：未打包扩展无法绕过浏览器静默自更新，本脚本负责「查最新版 → 下载 → 解压 → 覆盖插件目录」，
#       完成后到 chrome://extensions/ 点该扩展的「重新加载」即可生效。
param(
  [string]$Dir = "C:\Users\kil\Downloads\x-views-chrome",
  [string]$Base = "https://43-156-84-100.sslip.io/xviews"
)

$ErrorActionPreference = "Stop"

function Get-Json($url) {
  $raw = & curl.exe -s -L --max-time 20 $url
  if (-not $raw) { throw "无法访问 $url" }
  return ($raw -join "`n") | ConvertFrom-Json
}

if (-not (Test-Path (Join-Path $Dir "manifest.json"))) {
  throw "目录里没有 manifest.json：$Dir（请用 -Dir 指定插件所在文件夹）"
}

$localVer = (Get-Content (Join-Path $Dir "manifest.json") -Raw -Encoding UTF8 | ConvertFrom-Json).version
Write-Host "本地版本：v$localVer，正在检查更新…"
$meta = Get-Json "$Base/latest.json?t=$([DateTimeOffset]::Now.ToUnixTimeMilliseconds())"
Write-Host "线上版本：v$($meta.version)"

function Cmp-SemVer([string]$a, [string]$b) {
  $pa = $a.Split('.') | ForEach-Object { [int]$_ }
  $pb = $b.Split('.') | ForEach-Object { [int]$_ }
  $n = [Math]::Max($pa.Count, $pb.Count)
  for ($i = 0; $i -lt $n; $i++) {
    $x = if ($i -lt $pa.Count) { $pa[$i] } else { 0 }
    $y = if ($i -lt $pb.Count) { $pb[$i] } else { 0 }
    if ($x -gt $y) { return 1 }
    if ($x -lt $y) { return -1 }
  }
  return 0
}

if ((Cmp-SemVer $meta.version $localVer) -le 0) {
  Write-Host "已是最新版本，无需更新。"
  exit 0
}

$tmp = Join-Path $env:TEMP ("xviews-update-" + [Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tmp -Force | Out-Null
$zip = Join-Path $tmp "update.zip"
$dl = if ($meta.downloadUrl) { $meta.downloadUrl } else { "$Base/download" }
Write-Host "正在下载 v$($meta.version)…"
& curl.exe -s -L --max-time 120 -o $zip $dl
if ($LASTEXITCODE -ne 0 -or -not (Test-Path $zip)) { throw "下载失败" }
if ($meta.sha256) {
  $sha = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
  if ($sha -ne $meta.sha256.ToLower()) { throw "校验失败：sha256 不一致，已中止" }
}
Expand-Archive -Path $zip -DestinationPath $tmp -Force
$root = Join-Path $tmp "x-views-chrome"
if (-not (Test-Path (Join-Path $root "manifest.json"))) { throw "压缩包结构异常" }

# 覆盖插件文件（保留目录内其它文件）
Get-ChildItem $root -Force | ForEach-Object {
  Copy-Item $_.FullName -Destination $Dir -Recurse -Force
}
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
Write-Host "已更新到 v$($meta.version)：$Dir"
Write-Host "请打开 chrome://extensions/ ，点 X Views Badge 卡片上的「重新加载」(↻) 生效。"