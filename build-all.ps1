# build-all.ps1
# Builds the frontend as a static export and embeds it into ai-gateway's resources,
# so `mvn spring-boot:run` (or the packaged jar) serves both the API and the UI from
# one process, one port.
#
# Run from the project root (the folder containing both `frontend/` and `ai-gateway/`).

$ErrorActionPreference = "Stop"

Write-Host "==> Building frontend as a static export..." -ForegroundColor Cyan
Push-Location frontend
try {
    # NEXT_PUBLIC_API_URL='' -> the built JS calls same-origin relative paths (/v1/..., /health)
    # instead of a hardcoded localhost:8081 - correct once frontend and backend share an origin.
    $env:NEXT_PUBLIC_API_URL = ""
    npm run build
    if ($LASTEXITCODE -ne 0) { throw "Frontend build failed." }
} finally {
    Remove-Item Env:\NEXT_PUBLIC_API_URL -ErrorAction SilentlyContinue
    Pop-Location
}

$staticDir = "ai-gateway\src\main\resources\static"
Write-Host "==> Clearing $staticDir ..." -ForegroundColor Cyan
if (Test-Path $staticDir) {
    Remove-Item "$staticDir\*" -Recurse -Force
} else {
    New-Item -ItemType Directory -Path $staticDir | Out-Null
}

Write-Host "==> Copying frontend/out -> $staticDir ..." -ForegroundColor Cyan
Copy-Item "frontend\out\*" $staticDir -Recurse -Force

Write-Host "==> Building ai-gateway (frontend now embedded)..." -ForegroundColor Cyan
Push-Location ai-gateway
try {
    if (Test-Path ".\mvnw.cmd") {
        .\mvnw.cmd clean package -DskipTests
    } else {
        mvn clean package -DskipTests
    }
    if ($LASTEXITCODE -ne 0) { throw "Backend build failed." }
} finally {
    Pop-Location
}

Write-Host "==> Done. Run with:" -ForegroundColor Green
Write-Host "    cd ai-gateway; java -jar target\ai-gateway-0.0.1-SNAPSHOT.jar"
Write-Host "    Then open http://localhost:8081/admin  (or whatever server.port is configured)"
