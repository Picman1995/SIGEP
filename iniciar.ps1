$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$tools = Join-Path $env:LOCALAPPDATA "sigep-tools"
$pgBin = "C:\Program Files\PostgreSQL\18\bin"
$data = Join-Path $env:LOCALAPPDATA "sigep-pgdata"
$env:PGPASSWORD = "sigep"

$nodeHome = Get-ChildItem $tools -Directory -Filter "node-v*" -ErrorAction SilentlyContinue | Select-Object -First 1
if ($nodeHome) {
    $env:PATH = "$($nodeHome.FullName);$env:PATH"
}
$mavenHome = Get-ChildItem $tools -Directory -Filter "apache-maven-*" -ErrorAction SilentlyContinue | Select-Object -First 1
if ($mavenHome) {
    $env:PATH = "$(Join-Path $mavenHome.FullName 'bin');$env:PATH"
}

if (Test-Path $pgBin) {
    & (Join-Path $pgBin "pg_isready.exe") -h localhost -p 5432 | Out-Null
    if ($LASTEXITCODE -ne 0 -and (Test-Path $data)) {
        & (Join-Path $pgBin "pg_ctl.exe") -D $data -l (Join-Path $data "server.log") start
    }
    & (Join-Path $pgBin "psql.exe") -h localhost -U sigep -d postgres -tc "SELECT 1 FROM pg_database WHERE datname = 'sigep'" | Out-Null
    $exists = & (Join-Path $pgBin "psql.exe") -h localhost -U sigep -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname = 'sigep'"
    if ($exists.Trim() -ne "1") {
        & (Join-Path $pgBin "psql.exe") -h localhost -U sigep -d postgres -c "CREATE DATABASE sigep"
    }
    & (Join-Path $pgBin "psql.exe") -h localhost -U sigep -d sigep -v ON_ERROR_STOP=1 -f (Join-Path $root "database\sigep.sql")
}

$nodeDir = if ($nodeHome) { $nodeHome.FullName } else { "" }
$mvnDir = if ($mavenHome) { Join-Path $mavenHome.FullName "bin" } else { "" }
$prefix = "`$env:PATH = '$nodeDir;$mvnDir;' + `$env:PATH; "
Start-Process powershell -ArgumentList "-NoExit", "-Command", "${prefix}Set-Location '$root\backend'; mvn spring-boot:run"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "${prefix}Set-Location '$root\frontend'; if (-not (Test-Path node_modules)) { npm install }; npm start"
Write-Output "SIGEP: backend en http://localhost:8080 y frontend en http://localhost:4200"
