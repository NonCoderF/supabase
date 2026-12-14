$ErrorActionPreference = 'Stop'
$out = Split-Path -Parent $MyInvocation.MyCommand.Path
$md = Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $out 'Nizamuddin_ProgrammersIO_Resume.md')

function Escape([string]$s) { [System.Net.WebUtility]::HtmlEncode($s) }
function InlineHtml([string]$s) {
  $x = Escape $s
  $x = [regex]::Replace($x, '\*\*([^*]+)\*\*', '<strong>$1</strong>')
  $x = [regex]::Replace($x, '\[([^\]]+)\]\(([^)]+)\)', '<a href="$2">$1</a>')
  return $x
}

$htmlParts = New-Object System.Collections.Generic.List[string]
$htmlParts.Add('<!doctype html><html><head><meta charset="utf-8"><style>')
$htmlParts.Add('body{font-family:Arial,Helvetica,sans-serif;color:#17202a;margin:34px 42px;font-size:9.2pt;line-height:1.24}h1{font-size:22pt;margin:0 0 4px;color:#0d2b45}h2{font-size:11.5pt;color:#0d567a;border-bottom:1px solid #b8c9d3;padding-bottom:2px;margin:12px 0 5px}h3{font-size:10pt;color:#173f57;margin:8px 0 2px}p{margin:3px 0}ul{margin:2px 0 5px 17px;padding:0}li{margin:1.5px 0}a{color:#075985;text-decoration:none}.tag{font-size:9.5pt;color:#31576d;font-weight:bold;margin-bottom:8px}.contact{text-align:center;margin-bottom:7px;color:#3e5360}.small{font-size:8.4pt}</style></head><body>')
$inList = $false
foreach ($line in ($md -split "`r?`n")) {
  if ([string]::IsNullOrWhiteSpace($line)) { if ($inList) { $htmlParts.Add('</ul>'); $inList=$false }; continue }
  if ($line -match '^# (.*)$') { $htmlParts.Add('<h1>'+ (InlineHtml $Matches[1]) +'</h1>'); continue }
  if ($line -match '^## (.*)$') { if ($inList) { $htmlParts.Add('</ul>'); $inList=$false }; $htmlParts.Add('<h2>'+ (InlineHtml $Matches[1]) +'</h2>'); continue }
  if ($line -match '^### (.*)$') { if ($inList) { $htmlParts.Add('</ul>'); $inList=$false }; $htmlParts.Add('<h3>'+ (InlineHtml $Matches[1]) +'</h3>'); continue }
  if ($line -match '^- (.*)$') { if (-not $inList) { $htmlParts.Add('<ul>'); $inList=$true }; $htmlParts.Add('<li>'+ (InlineHtml $Matches[1]) +'</li>'); continue }
  if ($inList) { $htmlParts.Add('</ul>'); $inList=$false }
  $class = if ($line -match '^Guwahati,|^\[Portfolio\]') {' class="contact"'} elseif ($line -match '^\*\*FULL') {' class="tag"'} else {''}
  $htmlParts.Add('<p'+$class+'>'+ (InlineHtml $line) +'</p>')
}
if ($inList) { $htmlParts.Add('</ul>') }
$htmlParts.Add('</body></html>')
$html = $htmlParts -join "`n"
$htmlPath = Join-Path $out 'resume-print.html'
[IO.File]::WriteAllText($htmlPath,$html,(New-Object Text.UTF8Encoding($false)))

# Create a minimal, readable WordprocessingML document from the same source.
$tmp = Join-Path $env:TEMP ('resume-docx-' + [guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path (Join-Path $tmp '_rels'),(Join-Path $tmp 'word'),(Join-Path $tmp 'word\_rels') -Force | Out-Null
$content = New-Object System.Text.StringBuilder
[void]$content.Append('<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>')
foreach ($line in ($md -split "`r?`n")) {
  if ([string]::IsNullOrWhiteSpace($line)) { continue }
  $style = if ($line -match '^# ') {'Title'} elseif ($line -match '^## ') {'Heading1'} elseif ($line -match '^### ') {'Heading2'} else {'Normal'}
  $text = $line -replace '^#{1,3} ',' ' -replace '^[-] ','• ' -replace '\*\*',''
  $safe = [System.Security.SecurityElement]::Escape($text.Trim())
  [void]$content.Append('<w:p><w:pPr><w:pStyle w:val="'+$style+'"/></w:pPr><w:r><w:t xml:space="preserve">'+$safe+'</w:t></w:r></w:p>')
}
[void]$content.Append('<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="720" w:right="900" w:bottom="720" w:left="900"/></w:sectPr></w:body></w:document>')
[IO.File]::WriteAllText((Join-Path $tmp 'word\document.xml'),$content.ToString(),(New-Object Text.UTF8Encoding($false)))
[IO.File]::WriteAllText((Join-Path $tmp '[Content_Types].xml'),'<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>', (New-Object Text.UTF8Encoding($false)))
[IO.File]::WriteAllText((Join-Path $tmp '_rels\.rels'),'<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',(New-Object Text.UTF8Encoding($false)))
$docx = Join-Path $out 'Nizamuddin_ProgrammersIO_Resume.docx'
if (Test-Path $docx) { Remove-Item -LiteralPath $docx -Force }
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
$archive = [System.IO.Compression.ZipFile]::Open($docx,[System.IO.Compression.ZipArchiveMode]::Create)
foreach ($item in @(
  @{File=(Join-Path $tmp '[Content_Types].xml'); Name='[Content_Types].xml'},
  @{File=(Join-Path $tmp '_rels\.rels'); Name='_rels/.rels'},
  @{File=(Join-Path $tmp 'word\document.xml'); Name='word/document.xml'}
)) {
  $entry = $archive.CreateEntry($item.Name)
  $input = [IO.File]::OpenRead($item.File)
  $output = $entry.Open()
  $input.CopyTo($output)
  $output.Dispose(); $input.Dispose()
}
$archive.Dispose()
Remove-Item -LiteralPath $tmp -Recurse -Force

$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
$pdf = Join-Path $out 'Nizamuddin_ProgrammersIO_Resume.pdf'
if (Test-Path $pdf) { Remove-Item -LiteralPath $pdf -Force }
& $chrome --headless --disable-gpu --no-sandbox --print-to-pdf="$pdf" --print-to-pdf-no-header "file:///$($htmlPath -replace '\\','/')" | Out-Null
Write-Output "Generated $docx"
Write-Output "Generated $pdf"
