#!/bin/sh
set -eu
cd "$(dirname "$0")"

# DOCKER_CONTEXT takes precedence even when DOCKER_HOST points at a local socket.
if [ -n "${DOCKER_CONTEXT:-}" ]; then
  endpoint=$(docker context inspect --format '{{.Endpoints.docker.Host}}' "$DOCKER_CONTEXT")
else
  endpoint="${DOCKER_HOST:-$(docker context inspect --format '{{.Endpoints.docker.Host}}')}"
fi
case "$endpoint" in
  unix://*|npipe://*) ;;
  *) echo "Use a local Docker engine." >&2; exit 1 ;;
esac

random_hex() {
  value=$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')
  [ "${#value}" -eq 32 ] || exit 1
  printf %s "$value"
}
project="bills-$(random_hex)"
BILLS_IMAGE="$project:check"
BILLS_ADMIN=$(random_hex)
BILLS_PASSWORD=$(random_hex)
export BILLS_IMAGE BILLS_ADMIN BILLS_PASSWORD
compose() { docker compose --progress quiet --env-file /dev/null -f compose.yaml -p "$project" "$@"; }

# Never adopt an existing project or remove a shared image.
existing=$(compose ps --all --quiet)
if [ -n "$existing" ] || docker image inspect "$BILLS_IMAGE" >/dev/null 2>&1; then
  echo "Project or image already exists. Stop here." >&2
  exit 1
fi
cleanup() {
  status=$?
  trap - EXIT
  compose down --timeout 5 --volumes >&2 || status=1
  if [ "$built" = yes ]; then docker image rm "$BILLS_IMAGE" >&2 || status=1; fi
  if [ "$status" -eq 0 ]; then printf '%s\n' "$result"; fi
  exit "$status"
}
built=no
trap cleanup EXIT
trap 'exit 130' HUP INT TERM
compose build --quiet check >&2
built=yes
compose up -d --wait db >&2
compose exec -T -e BILLS_PASSWORD db psql -qX -v ON_ERROR_STOP=1 -U postgres >&2 <<'SQL'
\getenv pass BILLS_PASSWORD
CREATE ROLE bills_demo LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD :'pass';
CREATE DATABASE primitive_worker_demo OWNER bills_demo;
SQL
result=$(compose run --rm -T check)
if [ "$result" != '{"status":"verified","id":"due-1","alice":2,"bob":1}' ]; then
  echo "Expected a verified result for each owner." >&2
  exit 1
fi
