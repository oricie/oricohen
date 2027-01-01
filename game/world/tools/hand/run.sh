#!/bin/sh
# The player's hands and pistol.  cd <work folder with glb/8416*.glb and gg/glb/67a0*.glb (Objaverse), this folder's *.py beside them>; PY = a python with bpy; sh run.sh  -> gunarms.bin.gz (walk/assets/vm.bin.gz), o_*.webp (vm-hand-*), g_*.webp (vm-gun-*)
# dump: pictures out of the models; sdf: the pistol as a distance field; solve: both hands round it; hold: the left hand under a magazine; bake: the PBR pictures; exp: one packed file; view: a sheet to look at
D=$PWD; mkdir -p tx; for s in dump "sdf $D" "solve $D 300" "hold $D" "bake $D" "exp $D gunarms.bin.gz"; do set -- $s; f=$1; shift; "$PY" -I $f.py "$@" || exit 1; done
