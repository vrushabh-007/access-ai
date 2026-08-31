#!/usr/bin/env bash
# build-all.sh
# Builds the frontend as a static export and embeds it into ai-gateway's resources,
# so `mvn spring-boot:run` (or the packaged jar) serves both the API and the UI from
# one process, one port.
#
# Run from the project root (the folder containing both frontend/ and ai-gateway/).
set -euo pipefail

echo "==> Building frontend as a static export..."
cd frontend
NEXT_PUBLIC_API_URL='' npm run build
cd ..

STATIC_DIR="ai-gateway/src/main/resources/static"
echo "==> Clearing $STATIC_DIR ..."
rm -rf "${STATIC_DIR:?}"/*
mkdir -p "$STATIC_DIR"

echo "==> Copying frontend/out -> $STATIC_DIR ..."
cp -r frontend/out/* "$STATIC_DIR"/

echo "==> Building ai-gateway (frontend now embedded)..."
cd ai-gateway
if [ -x ./mvnw ]; then
  ./mvnw clean package -DskipTests
else
  mvn clean package -DskipTests
fi
cd ..

echo "==> Done. Run with:"
echo "    cd ai-gateway && java -jar target/ai-gateway-0.0.1-SNAPSHOT.jar"
echo "    Then open http://localhost:8081/admin  (or whatever server.port is configured)"
