# run-dev.ps1
# Starts Postgres (Docker) and then Spring Boot in the correct order.
# Run this from the ai-gateway/ directory.

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "==> Step 1: Starting Postgres via Docker Compose..." -ForegroundColor Cyan

docker compose up -d
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: docker compose up -d failed. Is Docker Desktop running?" -ForegroundColor Red
    exit 1
}

Write-Host "==> Step 2: Waiting for Postgres to be healthy..." -ForegroundColor Cyan

$maxWait = 60
$waited = 0
$interval = 3

while ($waited -lt $maxWait) {
    $health = docker inspect --format="{{.State.Health.Status}}" ai_gateway_postgres 2>$null
    if ($health -eq "healthy") {
        Write-Host "    Postgres is healthy." -ForegroundColor Green
        break
    }
    Write-Host "    Still waiting... ($waited/$maxWait s)" -ForegroundColor Yellow
    Start-Sleep -Seconds $interval
    $waited += $interval
}

if ($waited -ge $maxWait) {
    Write-Host "ERROR: Postgres did not become healthy within ${maxWait}s." -ForegroundColor Red
    Write-Host "       Check: docker compose ps" -ForegroundColor Yellow
    exit 1
}

# Ensure database 'ai_gateway' exists even if volume was initialized earlier with default postgres DB
docker exec ai_gateway_postgres psql -U postgres -d postgres -c "SELECT 'CREATE DATABASE ai_gateway' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'ai_gateway')\gexec" 2>$null


Write-Host ""
Write-Host "==> Step 3: Starting Spring Boot (Ctrl+C to stop)..." -ForegroundColor Cyan
Write-Host "    Backend will be at: http://localhost:8081" -ForegroundColor Green
Write-Host "    Health check:       http://localhost:8081/health" -ForegroundColor Green
Write-Host ""

mvn spring-boot:run
