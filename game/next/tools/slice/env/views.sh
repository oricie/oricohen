. /tmp/claude-0/s/437749166737/scratchpad/env.sh; cd $G/tools/slice; X=$1; shift
printf '%s\n' "$@" | xargs -P2 -I{} sh -c "PCT=\${PCT:-60} $PY scene.py render $S/b/{} {} \${SP:-32} 2>&1 | grep -iE 'Error|assert' | grep -v CUEW; $PY develop.py $S/b/{}.exr $S/b/{}.png $X"
$PY $S/sheet.py $S/b/sheet.jpg 960 $(printf "$S/b/%s.png " "$@")
