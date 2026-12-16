param([Parameter(Mandatory=$true)][string]$RuntimeZip)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
Add-Type -AssemblyName System.IO.Compression.FileSystem
$dir=Join-Path $PSScriptRoot ('build-'+[guid]::NewGuid().ToString('N'))
[IO.Compression.ZipFile]::ExtractToDirectory((Resolve-Path $RuntimeZip).Path,$dir)
$pkg=Join-Path $dir 'CatTV-Windows-1.4.0'
Copy-Item 'app/*' $pkg -Force -Recurse
& "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /win32icon:cat.ico "/out:$pkg\CatTV.exe" /reference:System.Security.dll "/reference:$pkg\Microsoft.Web.WebView2.Core.dll" "/reference:$pkg\Microsoft.Web.WebView2.WinForms.dll" Version.cs Desktop.cs Catalog.cs NativeVideo.cs
if($LASTEXITCODE){throw 'C# build failed'}
& "$pkg/python/python.exe" -B -X utf8 make140.py $pkg
if($LASTEXITCODE){throw 'WiX source generation failed'}
& candle.exe -nologo installer140.wxs
if($LASTEXITCODE){throw 'WiX compile failed'}
& light.exe -nologo -sval -spdb installer140.wixobj -out "$pkg.msi"
if($LASTEXITCODE){throw 'WiX link failed'}
Write-Output $pkg
