cd /home/user/oricohen/game/next; : ${S:?set S to the scratch folder}; export NAGA=$S/naga/bin/naga NM=$S/nm/node_modules NODE_PATH=$S/nm/node_modules:/opt/node22/lib/node_modules
t(){ n=$1; shift; r=$(timeout 1700 "$@" 2>&1); c=$?; echo "[$n] exit $c: $(echo "$r" | tail -2 | cut -c1-420 | tr '\n' ' ')"; }
./build.sh 2>&1 | tail -2
for k in places night warm; do t tour-$k node wg/tour.js $S/wg/$k.json $k & done; wait
node wg/bake.js $S/wg/places.json $S/wg/night.json $S/wg/warm.json 2>&1 | tail -4 | cut -c1-300
node wg/pipes.js $S/wg/places.json.pipes $S/wg/night.json.pipes $S/wg/warm.json.pipes; ./build.sh 2>&1 | tail -2
rm -rf $S/prev/page; cp -r page $S/prev/; node pack.js | tail -1; (cd page && find . -type f | while read f; do cmp -s "$f" "$S/prev/page/$f" || echo "changed $f"; done; cd $S/prev/page && find . -type f | while read f; do [ -e /home/user/oricohen/game/next/page/$f ] || echo "gone $f"; done)
( t tour2-places node wg/tour.js $S/wg/places2.json places; WAIT=600000 t packed node packed.js $S/packed.png; t link node linktest.js; t link-house node linktest.js house ) &
( t tour2-warm node wg/tour.js $S/wg/warm2.json warm; t keys node keys.js; t chapters node chapters.js ) &
( t play node play.js --order=c; t doctest node doctest.js ) & wait; echo ALL DONE
