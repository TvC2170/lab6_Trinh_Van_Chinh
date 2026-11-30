#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"
mkdir -p results
BASE_URL="${BASE_URL:-http://127.0.0.1:3000}"
ZAP_TARGET_URL="${ZAP_TARGET_URL:-$BASE_URL}"
SONAR_HOST_URL="${SONAR_HOST_URL:-http://127.0.0.1:9000}"

echo '========================================='
echo ' DEVOPS LAB 6 — CI TESTING PIPELINE'
echo '========================================='

echo '[1/4] SAST — SonarQube static analysis'
if [[ -z "${SONAR_TOKEN:-}" ]]; then
  echo 'ERROR: SONAR_TOKEN is required (the workflow provisions a temporary token).'
  exit 1
fi
docker run --rm --network host \
  -e SONAR_HOST_URL="$SONAR_HOST_URL" \
  -e SONAR_TOKEN="$SONAR_TOKEN" \
  -v "$ROOT_DIR:/usr/src" \
  -w /usr/src \
  sonarsource/sonar-scanner-cli \
  -Dsonar.projectKey=devops-lab6 \
  -Dsonar.projectName='DevOps Lab 6 - Student API' \
  -Dsonar.sources=server.js \
  -Dsonar.tests=server.test.js \
  -Dsonar.exclusions=node_modules/**,results/**,screenshots/**,scripts/** \
  -Dsonar.sourceEncoding=UTF-8 2>&1 | tee results/sonar-scanner.log
echo 'SAST scan completed.'

echo '[2/4] Unit tests — Node.js test runner'
npm test 2>&1 | tee results/unit-tests.log

echo '[3/4] API functional tests — Newman'
node server.js > results/api-server.log 2>&1 &
SERVER_PID=$!
cleanup() {
  kill "$SERVER_PID" 2>/dev/null || true
  wait "$SERVER_PID" 2>/dev/null || true
}
trap cleanup EXIT

for attempt in $(seq 1 30); do
  if curl --fail --silent "$BASE_URL/api/students" >/dev/null; then
    break
  fi
  sleep 1
done
curl --fail --silent "$BASE_URL/api/students" >/dev/null
npx --no-install newman run Student-API-Tests.json \
  --reporters cli,json \
  --reporter-json-export results/newman-report.json \
  --color off 2>&1 | tee results/newman.log

echo '[4/4] DAST — OWASP ZAP full scan'
chmod 0777 "$ROOT_DIR/results"
set +e
docker run --rm --network host \
  -v "$ROOT_DIR/results:/zap/wrk/:rw" \
  zaproxy/zap-stable \
  zap-full-scan.py -t "$ZAP_TARGET_URL" -m 3 -T 8 \
  -r zap-report.html -J zap-report.json 2>&1 | tee results/zap-scan.log
ZAP_STATUS=${PIPESTATUS[0]}
set -e
if [[ ! -s results/zap-report.html || ! -s results/zap-report.json ]]; then
  echo "ERROR: ZAP did not produce both reports (exit code $ZAP_STATUS)."
  exit 1
fi
echo "ZAP report generated (scanner exit code $ZAP_STATUS; alerts are expected in this intentionally vulnerable lab app)."
echo 'All four CI stages completed.'
