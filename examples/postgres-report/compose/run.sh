#!/bin/sh
set -eu
CDPATH="" cd "$(dirname "$0")"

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
BILLS_RUN="$project-$(random_hex)"
export BILLS_IMAGE BILLS_ADMIN BILLS_PASSWORD BILLS_RUN
owner="label=dev.primitivesystems.bills-run=$BILLS_RUN"
compose() { docker compose --progress quiet --env-file /dev/null -f compose.yaml -p "$project" "$@"; }

# An empty listing means absent. An inspection error means stop.
empty_project() {
  existing=$(compose ps --all --quiet)
  if [ -n "$existing" ]; then echo "Project already exists. Stop here." >&2; exit 1; fi
}
own_image() { docker image ls --no-trunc --quiet --filter "$owner" "$BILLS_IMAGE"; }
empty_project
existing=$(docker image ls --quiet "$BILLS_IMAGE")
if [ -n "$existing" ]; then echo "Image already exists. Stop here." >&2; exit 1; fi

# Even a failed or interrupted build can have published its tag. Only remove
# this run's IDs, never a whole project or whatever now holds the same tag.
cleanup() {
  status=$?
  trap - EXIT
  trap '' HUP INT TERM
  if containers=$(docker container ls --all --no-trunc --quiet --filter "$owner"); then
    for id in $containers; do
      docker container rm --force --volumes "$id" >&2 || status=1
    done
  else
    status=1
  fi
  if image=$(own_image); then
    if [ -n "$image" ]; then
      docker image rm --no-prune "$image" >&2 || status=1
    elif [ "$status" -eq 0 ]; then
      echo "Could not confirm the trial image." >&2
      status=1
    fi
  else
    status=1
  fi
  if [ "$status" -eq 0 ]; then printf '%s\n' "$result"; fi
  exit "$status"
}
trap cleanup EXIT
trap 'exit 130' HUP INT TERM
compose build --quiet check >&2
image=$(own_image)
[ -n "$image" ] || { echo "Could not confirm the trial image." >&2; exit 1; }
empty_project
compose up -d --wait db >&2
# Only db has started. Pass the exact owned ID to exec.
db=$(docker container ls --no-trunc --quiet --filter "$owner")
if [ -z "$db" ]; then
  echo "Could not confirm the trial database." >&2
  exit 1
fi
docker exec -i -e BILLS_PASSWORD "$db" psql -qX -v ON_ERROR_STOP=1 -U postgres >&2 <<'SQL'
\getenv pass BILLS_PASSWORD
CREATE ROLE bills_demo LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE PASSWORD :'pass';
CREATE DATABASE primitive_worker_demo OWNER bills_demo;
SQL
current=$(own_image)
if [ "$current" != "$image" ]; then
  echo "Trial image changed. Stop here." >&2
  exit 1
fi
result=$(compose run --rm --no-deps -T check)
if [ "$result" != '{"status":"verified","id":"due-1","alice":2,"bob":1}' ]; then
  echo "Expected a verified result for each owner." >&2
  exit 1
fi
