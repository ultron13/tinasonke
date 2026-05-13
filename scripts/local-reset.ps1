$ErrorActionPreference = "Stop"

$RootDir = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $RootDir

try {
  docker compose version | Out-Null
  $Compose = @("docker", "compose")
} catch {
  try {
    docker-compose version | Out-Null
    $Compose = @("docker-compose")
  } catch {
    Write-Error "Docker Compose is required but was not found."
    exit 1
  }
}

$EnvFile = ".env.docker"
if (Test-Path ".env") {
  $EnvFile = ".env"
}

$env:FARMCONNECT_ENV_FILE = $EnvFile

Write-Host "This will stop services and delete local PostgreSQL/Redis Docker volumes."
$Answer = Read-Host "Continue? [y/N]"

if ($Answer -match "^(y|yes)$") {
  & $Compose[0] @($Compose[1..($Compose.Length - 1)]) --env-file $EnvFile down -v --remove-orphans
  & $Compose[0] @($Compose[1..($Compose.Length - 1)]) --env-file $EnvFile up --build -d
  Write-Host "FarmConnect SA local environment has been reset."
} else {
  Write-Host "Reset cancelled."
}
