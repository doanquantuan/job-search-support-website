param(
    [Parameter(Mandatory = $true)]
    [ValidateSet('baseline', 'optimized')]
    [string]$Phase,
    [string]$JMeter = 'jmeter',
    [string]$OutputDirectory = 'reports/performance/scale'
)

$ErrorActionPreference = 'Stop'
$plan = Join-Path $PSScriptRoot 'jobloria-scale.jmx'
$compose = Join-Path $PSScriptRoot 'compose.yml'
$origin = 'http://127.0.0.1:15000'
$output = Join-Path $OutputDirectory $Phase
if (Test-Path -LiteralPath $output) {
    throw "Results already exist for $Phase. Choose a new output directory."
}

# Warm all fixture companies using the same requests before the measured run.
for ($page = 1; $page -le 50; $page++) {
    $result = Invoke-RestMethod -TimeoutSec 8 "$origin/api/v1/jobs?limit=20&page=$page"
    if ($result.data.pagination.total -ne 1000 -or $result.data.jobs.Count -ne 20 -or
        @($result.data.jobs | Where-Object { $_.companyName -notlike 'Benchmark Company *' }).Count -gt 0) {
        throw "Isolated benchmark fixture could not be verified on page $page."
    }
}

$users = 100
New-Item -ItemType Directory -Path $output -Force | Out-Null
$prefix = Join-Path $output "$users-users"
docker compose -f $compose exec -T redis redis-cli INFO commandstats | Set-Content "$prefix-redis-before.txt"
if ($LASTEXITCODE -ne 0) { throw 'Could not read benchmark Redis metrics.' }
& $JMeter -n -t $plan "-Jusers=$users" '-Jramp=15' '-Jduration=55' `
    -l "$prefix.jtl" -j "$prefix.log" -e -o "$prefix-dashboard"
if ($LASTEXITCODE -ne 0) { throw "JMeter failed at $users users." }
docker compose -f $compose exec -T redis redis-cli INFO commandstats | Set-Content "$prefix-redis-after.txt"
if ($LASTEXITCODE -ne 0) { throw 'Could not read benchmark Redis metrics.' }
$samples = @(Import-Csv -LiteralPath "$prefix.jtl")
$peak = ($samples | Measure-Object -Property grpThreads -Maximum).Maximum
if ($peak -ne $users -or @($samples | Group-Object label).Count -ne 3) {
    throw "Invalid run. Requested $users threads, observed $peak. See $prefix.jtl."
}
$failures = @($samples | Where-Object { $_.success -ne 'true' })
Write-Output "$Phase ${users}-user run: $($samples.Count) samples, $($failures.Count) errors."
