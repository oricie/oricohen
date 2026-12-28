# Tokyo on foot: a world made of real photographs (experiment, 28 Dec 2026)

Each photograph gets its depth (Depth Anything V2 Small, Apache 2.0), is set up in true metres from the slope of its floor, and is split into what is seen and what stands behind it. `main.js` walks through them and dissolves one into the next.

- New place: `python layers.py <depth_anything_v2_vits_dynamic.onnx> <photo.jpg> scenes/<id> "" <horizon> <floor x0,x1,y0> 54.4`, then a line in `SC` of `main.js`. The model is a release file of fabio-sim/Depth-Anything-ONNX.
- `NM=<node_modules> ./build.sh` gives `page.html`; `node look.js <dir> s:yaw:pitch` takes pictures.
- Works: straight ahead, a few metres in, looking about 25 degrees to each side. Does not: turning round, side streets, flying. Those need more photographs of the same place, or a film walked through it.
- Photographs: Pexels, free licence, numbers 19758359, 31001131, 30970419, 33584293.
