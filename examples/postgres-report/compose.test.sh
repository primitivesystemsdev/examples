#!/bin/sh
# Run with sh compose.test.sh. No engine, packages or network required.
set -eu
here=$(CDPATH="" cd "$(dirname "$0")" && pwd -P)
tmp=$(mktemp -d "${TMPDIR:-/tmp}/bills-test.XXXXXXXX")
trap 'rm -f "$tmp/stub" "$tmp/log" "$tmp/out" "$tmp/err"; rmdir "$tmp"' EXIT
verified='{"status":"verified","id":"due-1","alice":2,"bob":1}'

# A separate shell gives the TERM test its own PID. Do not look up a real docker.
cat >"$tmp/stub" <<'SH'
PATH=/dev/null
mode=$1
answer=$2
tag=
running=
dirname() { printf '%s\n' "${1%/*}"; }
od() { echo 0123456789abcdef0123456789abcdef; }
tr() { /usr/bin/tr "$@"; }
docker() {
  filter="label=dev.primitivesystems.bills-run=$BILLS_RUN"
  case "$*" in
    "compose --progress quiet --env-file /dev/null -f compose.yaml -p $project "*)
      shift 9
      case "$1" in
        ps) if [ "$mode" = existing ] || { [ "$mode" = appeared ] && [ -n "$tag" ]; }; then echo other; fi ;;
        build)
          printf 'build ' >&3
          tag=our-image
          case "$mode" in
            interrupt) kill -TERM "$$" ;;
            failed) return 9 ;;
          esac ;;
        up) printf 'up ' >&3; if [ "$mode" != foreign ]; then running=our-db; fi ;;
        run) printf 'run ' >&3; echo "$answer" ;;
        *) printf 'unexpected ' >&3; return 91 ;;
      esac ;;
    "image ls --quiet $BILLS_IMAGE")
      case "$mode" in
        denied) return 12 ;;
        collision) echo shared-image ;;
      esac ;;
    "image ls --no-trunc --quiet --filter $filter $BILLS_IMAGE")
      if [ "$mode" = losttag ] && [ -n "$running" ]; then return 15; fi
      if [ "$mode" != retagged ] || [ -z "$running" ]; then echo "$tag"; fi ;;
    "container ls --no-trunc --quiet --filter $filter") echo "$running" ;;
    "exec -i -e BILLS_PASSWORD our-db psql "*)
      printf 'exec ' >&3
      if [ "$mode" = lost ]; then kill -TERM "$$"; fi ;;
    "container ls --all --no-trunc --quiet --filter $filter")
      if [ "$mode" = uncertain ]; then return 14; fi
      echo "$running" ;;
    "container rm --force --volumes our-db") printf 'remove-db ' >&3 ;;
    "image rm --no-prune our-image") printf 'remove-image ' >&3 ;;
    *) printf 'unexpected ' >&3; return 92 ;;
  esac
}
. "$0"
SH
check() {
  code=0
  # The child shell reads its own third argument.
  # shellcheck disable=SC2016
  env -i DOCKER_HOST=unix:///stub.sock /bin/sh -c '. "$3"' "$here/compose/run.sh" "$1" "$verified" "$tmp/stub" \
    3>"$tmp/log" >"$tmp/out" 2>"$tmp/err" || code=$?
  expected=
  if [ "$2" = 0 ]; then expected=$verified; fi
  if [ "$code" != "$2" ] || [ "$(cat "$tmp/log")" != "$3" ] || [ "$(cat "$tmp/out")" != "$expected" ]; then
    echo "Unexpected $1 exit $code or output" >&2
    cat "$tmp/log" "$tmp/err" >&2
    exit 1
  fi
}
check existing 1 ""
check collision 1 ""
check denied 12 ""
check appeared 1 "build remove-image "
check interrupt 130 "build remove-image "
check failed 9 "build remove-image "
check foreign 1 "build up remove-image "
check lost 130 "build up exec remove-db remove-image "
check uncertain 1 "build up exec run remove-image "
check retagged 1 "build up exec remove-db "
check losttag 1 "build up exec remove-db "
check normal 0 "build up exec run remove-db remove-image "
echo "Trial ownership and cleanup checks passed."
