param([Parameter(Mandatory = $true)][string]$RepoRoot)

$ErrorActionPreference = 'Stop'
$electron = Join-Path $RepoRoot 'node_modules\electron\dist\electron.exe'
$processes = Get-Process -Name electron -ErrorAction SilentlyContinue |
  Where-Object { $_.Path -and [string]::Equals($_.Path, $electron, [System.StringComparison]::OrdinalIgnoreCase) }
foreach ($process in $processes) {
  Write-Host "[Chorus] stopping old shell pid=$($process.Id)"
  Stop-Process -Id $process.Id -Force
}
Write-Host "[Chorus] old shell processes stopped: $($processes.Count)"
