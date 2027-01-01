#!/bin/sh
# Run from the private parent, with the app in a child directory.
set -euC
umask 077
if [ "$#" -ne 1 ]; then
  printf '%s\n' 'Pass the name of the app folder.' >&2
  exit 1
fi
case "$1" in
  ''|.|..|*/*|-*) printf '%s\n' 'Use a child folder name.' >&2; exit 1 ;;
esac
app=$1
if [ ! -d "$app" ] || [ -L "$app" ]; then
  printf '%s\n' 'Use an existing app folder without a symlink.' >&2
  exit 1
fi
source_dir=$(CDPATH= cd -P "$(dirname "$0")/../.." && pwd -P)
for file in "${app:?}/preview.mjs" november-server report+api.mjs finish-november.mjs first-export
do
  if test -e "$file" || test -L "$file"; then
    printf 'Already here. Check %s before setup.\n' "$file" >&2
    exit 1
  fi
done
mkdir november-server
mkdir -p november-server/server november-server/src/app
cp "$source_dir/expo/src/app/report+api.js" november-server/src/app/report+api.mjs
cp "$source_dir/expo/server/november.mjs" "$source_dir/expo/server/expected.mjs" november-server/server/
cp "$source_dir/expo/finish-november.mjs" november-server/
printf '%s\n' "import './november-server/finish-november.mjs'" > finish-november.mjs
cp "$source_dir/examples/vite-export/preview.mjs" "$app/"
