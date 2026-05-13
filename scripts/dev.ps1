$ErrorActionPreference = "Stop"

$RootDir = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location $RootDir

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Write-Error "Docker is required but was not found in PATH."
  exit 1
}

$EnvFile = $env:FARMCONNECT_ENV_FILE
if ([string]::IsNullOrWhiteSpace($EnvFile)) {
  $EnvFile = ".env.docker"
}

if (-not (Test-Path $EnvFile)) {
  Write-Error "Environment file '$EnvFile' was not found. Create it from .env.example or restore the committed .env.docker file."
  exit 1
}

$ComposeArgs = @("--env-file", $EnvFile, "up", "--build") + $args

& docker compose version *> $null
if ($LASTEXITCODE -eq 0) {
  & docker compose @ComposeArgs
  exit $LASTEXITCODE
}

if (Get-Command docker-compose -ErrorAction SilentlyContinue) {
  & docker-compose @ComposeArgs
  exit $LASTEXITCODE
}

Write-Error "Docker Compose is required. Install Docker Compose v2 or docker-compose."
exit 1
