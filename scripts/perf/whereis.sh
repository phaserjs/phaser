#!/bin/sh
# Usage: whereis.sh <bundle> <line> [<line> ...]
# Prints the webpack module and the source line for each line number of a bundle.
# Used to read the output of the browser profiler.
bundle=$1; shift
for n in "$@"; do
  mod=$(head -n "$n" "$bundle" | grep -n '^/\*\*\*/ "\./' | tail -1 | sed 's/.*"\(\.\/[^"]*\)".*/\1/')
  src=$(sed -n "${n}p" "$bundle" | sed 's/^ *//' | cut -c1-90)
  echo "$n  $mod  |  $src"
done
