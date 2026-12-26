#!/bin/sh
# Passe toutes les pages à la version suivante, pour que les applis installées se mettent à jour.
set -e
cd "$(dirname "$0")/.."
n=$(( $(sed 's/[^0-9]//g' version.json) + 1 ))
echo "{\"v\": \"$n\"}" > version.json
sed -i -E "s/data-v=\"[0-9]+\"/data-v=\"$n\"/; s/\?v=[0-9]+/?v=$n/g" index.html quiz-*/index.html
echo "Version $n"
