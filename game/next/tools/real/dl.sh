mkdir -p glb; python3 -I -c "
import json,gzip,sys
P=json.load(gzip.open('paths.gz'))
for u in sys.argv[1:]:print(u,P[u])" "$@" | xargs -P 8 -L1 sh -c '[ -s glb/$0.glb ] || curl -sL -m 250 --retry 2 https://huggingface.co/datasets/allenai/objaverse/resolve/main/$1 -o glb/$0.glb'
