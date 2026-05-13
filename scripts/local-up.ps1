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

Write-Host "Starting FarmConnect SA locally using $EnvFile..."
& $Compose[0] @($Compose[1..($Compose.Length - 1)]) --env-file $EnvFile up --build -d

$ApiPort = if ($env:API_PORT) { $env:API_PORT } else { "3000" }
$FrontendPort = if ($env:FRONTEND_PORT) { $env:FRONTEND_PORT } else { "5173" }

Write-Host ""
Write-Host "FarmConnect SA is starting."
Write-Host "API:      http://localhost:$ApiPort/api/v1/health"
Write-Host "Docs:     http://localhost:$ApiPort/api/v1/docs"
Write-Host "Metrics:  http://localhost:$ApiPort/api/v1/metrics"
Write-Host "Frontend: http://localhost:$FrontendPort"
Write-Host ""
Write-Host "View logs with:"
Write-Host "  docker compose logs -f api worker frontend"
