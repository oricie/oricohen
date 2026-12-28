# game.sh <outdir> view,view   builds, takes the pictures, makes one sheet
. /tmp/claude-0/s/437749166737/scratchpad/env.sh; cd $G; ./build.sh || exit 1; mkdir -p $S/$1; VW=${VW:-960} VH=${VH:-540} node shot.js $S/$1 $2 2>&1 | grep -v "tris" | cut -c1-1200 | head -30
$PY $S/sheet.py $S/$1/sheet.jpg 960 $(echo $2 | tr ',' '\n' | sed "s#.*#$S/$1/&.png#")
