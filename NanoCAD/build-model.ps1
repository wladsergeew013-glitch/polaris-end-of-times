param(
    [string]$NanoCadRefs = 'C:\Program Files\Nanosoft AS\nanoCAD x64 26.0\bin',
    [string]$OutputPath = 'dist/Polaris-0.5.0',
    [switch]$PluginOnly,
    [switch]$Offline
)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    foreach ($name in 'hostmgd.dll', 'hostdbmgd.dll') {
        if (!(Test-Path -LiteralPath (Join-Path $NanoCadRefs $name) -PathType Leaf)) {
            throw "nanoCAD 26 x64: $name missing in $NanoCadRefs. Specify -NanoCadRefs with the path to bin."
        }
    }
    $refs = (Resolve-Path -LiteralPath $NanoCadRefs).Path
    if (!$PluginOnly) {
        & .\build-preview.ps1 -OutputPath $OutputPath -Offline:$Offline
    }
    $out = (Resolve-Path -LiteralPath $OutputPath).Path
    foreach ($name in 'LastBell.exe', 'game/index.html', 'game/atelier-data.js', 'LICENSE', 'THIRD-PARTY.txt', 'README.md') {
        if (!(Test-Path -LiteralPath (Join-Path $out $name) -PathType Leaf)) {
            throw "Missing $name in $out. Run the full build without -PluginOnly."
        }
    }

    $project = 'NanoCAD/LastBell.NanoCAD.csproj'
    $source = if ($Offline) { (Resolve-Path -LiteralPath 'deps').Path } else { 'https://api.nuget.org/v3/index.json' }
    $options = @()
    if ($Offline) { $options += '-p:NuGetAudit=false' }
    dotnet build $project -c Release "-p:NanoCadRefs=$refs" --source $source @options -p:UseSharedCompilation=false --disable-build-servers
    if ($LASTEXITCODE) { throw 'CAD build failed' }

    # Use the x64 loader from this build, independent of the location of the NuGet cache.
    $bin = Join-Path $PSScriptRoot 'bin/Release/net6.0-windows'
    foreach ($name in 'LastBell.NanoCAD.dll', 'Microsoft.Web.WebView2.Core.dll', 'runtimes/win-x64/native/WebView2Loader.dll') {
        Copy-Item -LiteralPath (Join-Path $bin $name) -Destination $out -Force
    }
    Copy-Item -LiteralPath 'NanoCAD/Play-nanoCAD.cmd', 'NanoCAD/Model.md' -Destination $out -Force
    Write-Output (Join-Path $out 'LastBell.NanoCAD.dll')
} finally {
    Pop-Location
}
