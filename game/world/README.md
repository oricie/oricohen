# A world built from a kit
`kit.py` parts of a street, `streets/*.py` recipes, `art.py` printed art, `bake.py` light baked onto the vertices, `textures.py` web textures, `walk/` the page to walk in.

    python streets/lantern_lane.py <textures> <art> shot <out.jpg> [exposure]
    python streets/lantern_lane.py <textures> <art> bake <out dir> [samples]     # then gzip street.bin into walk/assets, copy street.json
    NM=<node_modules> walk/build.sh

Textures and models: Poly Haven (CC0). Fonts: Yuji Syuku, Noto Sans JP (SIL OFL).
