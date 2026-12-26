#!/bin/sh
# Met à jour UNE application : outils/version.sh imposteur   (ou quiz-departements, quiz-monde, accueil)
# Le champ "v" de version.json reste figé à 3 : il sert aux anciennes copies en cache.
set -e
cd "$(dirname "$0")/.."
a=$1; [ "$a" = accueil ] && p=index.html || p=$a/index.html
[ -n "$a" ] && [ -f "$p" ] || { echo "Usage : outils/version.sh accueil|quiz-departements|quiz-monde|imposteur"; exit 1; }
n=$(( $(sed -n "s/.*\"$a\": *\"\([0-9]*\)\".*/\1/p" version.json) + 1 ))
sed -i "s/\"$a\": *\"[0-9]*\"/\"$a\": \"$n\"/" version.json
sed -i -E "s/data-v=\"[0-9]+\"/data-v=\"$n\"/; s/\\?v=[0-9]+/?v=$n/g" "$p"
echo "$a : version $n"
