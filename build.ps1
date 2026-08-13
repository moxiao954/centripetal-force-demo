# build.ps1 — 将源码与 three.js 库内联，生成单文件离线演示
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot

$html    = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'src\index.html')
$css     = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'src\style.css')
$physics = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'src\js\physics.js')
$main    = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'src\js\main.js')
$three   = Get-Content -Raw -Encoding UTF8 (Join-Path $root 'vendor\three.min.js')

$html = $html.Replace('<link rel="stylesheet" href="style.css">', "<style>`n$css`n</style>")
$html = $html.Replace('<script src="../vendor/three.min.js"></script>', "<script>`n$three`n</script>")
$html = $html.Replace('<script src="js/physics.js"></script>', "<script>`n$physics`n</script>")
$html = $html.Replace('<script src="js/main.js"></script>', "<script>`n$main`n</script>")

if ($html.Contains('<script src') -or $html.Contains('<link rel')) {
  throw '内联替换失败：产物仍包含外部引用标签'
}

$out = Join-Path $root '向心力演示.html'
[System.IO.File]::WriteAllText($out, $html, (New-Object System.Text.UTF8Encoding($false)))
Write-Host "构建完成: $out ($([math]::Round((Get-Item $out).Length/1KB)) KB)"
