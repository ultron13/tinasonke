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

Write-Host "Stopping FarmConnect SA local services..."
& $Compose[0] @($Compose[1..($Compose.Length - 1)]) --env-file $EnvFile down
