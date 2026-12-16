set -euo pipefail

fixture_directory="$(mktemp -d "${RUNNER_TEMP:-/tmp}/arcshape-secret-fixture.XXXXXX")"
trap 'rm -rf "$fixture_directory"' EXIT
cat > "$fixture_directory/detectors.yml" <<'EOF'
detectors:
  - name: arcshape-synthetic-secret
    keywords:
      - ARCSHAPE_SYNTHETIC_SECRET
    regex:
      arcshape-synthetic-secret: '(?i)ARCSHAPE_SYNTHETIC_SECRET[ \t]*=[ \t]*([a-z0-9]{16,})'
EOF
printf 'ARCSHAPE_SYNTHETIC_SECRET=ArcShapeFixtureValue1234567890\n' > "$fixture_directory/synthetic.txt"

scanner_output="$fixture_directory/findings.jsonl"
scanner_stderr="$fixture_directory/scanner.stderr"
set +e
docker run --rm -v "$fixture_directory:/tmp" -w /tmp ghcr.io/trufflesecurity/trufflehog:3.99.2 \
  filesystem /tmp/synthetic.txt --config /tmp/detectors.yml --fail --fail-on-scan-errors \
  --no-update --no-verification --json > "$scanner_output" 2> "$scanner_stderr"
scanner_status=$?
set -e

if [ "$scanner_status" -ne 183 ]; then
  printf 'Expected the secret scanner to block the harmless synthetic fixture; got exit code %s.\n' "$scanner_status" >&2
  exit 1
fi

node scripts/test-secret-scan-classifier.mjs "$scanner_output" "$scanner_status" "$scanner_stderr"
