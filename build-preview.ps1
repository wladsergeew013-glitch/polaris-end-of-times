param(
    [string]$OutputPath = 'preview4',
    [switch]$Offline
)
$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    $project = 'Host/LastBell.csproj'
    $source = if ($Offline) { (Resolve-Path -LiteralPath 'deps').Path } else { 'https://api.nuget.org/v3/index.json' }
    $options = @()
    if ($Offline) { $options += '-p:NuGetAudit=false' }
    dotnet restore $project --source $source @options
    if ($LASTEXITCODE) { throw 'Package restore failed' }
    dotnet publish $project -c Release -o $OutputPath --no-restore -p:UseSharedCompilation=false --disable-build-servers
    if ($LASTEXITCODE) { throw 'EXE publish failed' }
    Copy-Item -LiteralPath 'assets/LastBell.ico','LICENSE','THIRD-PARTY.txt' -Destination $OutputPath
    $licenses = Join-Path $OutputPath 'licenses'
    New-Item -ItemType Directory -Force -Path $licenses | Out-Null
    Get-ChildItem -LiteralPath 'licenses' -File | Copy-Item -Destination $licenses
    Copy-Item -LiteralPath 'docs/Preview.md' -Destination (Join-Path $OutputPath 'README.md')
} finally {
    Pop-Location
}
