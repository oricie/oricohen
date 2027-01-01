# Materials for the browser: python textures.py <poly haven textures> <models> <art> <out>
import sys,glob,os,json
from PIL import Image
T,Mo,A,O=sys.argv[1:5];os.makedirs(O,exist_ok=True);from kit import M
for n in {d['t'] for d in M.values() if 't' in d}:
    for s,q in(('d',78),('n',80),('r',70)):
        im=Image.open(f'{T}/{n}_{s}.jpg').convert('RGB').resize((1024,1024),3);im.save(f'{O}/t-{n}-{s}.webp',quality=q,method=6)
for f in glob.glob(A+'/*.jpg'):
    im=Image.open(f).convert('RGB');k=min(1,1024/max(im.size)) if 'posters' not in f else .7;im.resize((round(im.width*k),round(im.height*k)),3).save(f"{O}/a-{os.path.basename(f)[:-4]}.webp",quality=84,method=6)
use=set(open(os.path.dirname(os.path.abspath(__file__))+'/streets/lantern_lane.py').read().split("k.prop('")[i].split("'")[0] for i in range(1,99) if i<open(os.path.dirname(os.path.abspath(__file__))+'/streets/lantern_lane.py').read().count("k.prop('")+1)
for n in use:
    g=json.load(open(f'{Mo}/{n}/{n}.gltf'));m=g['materials'][0];im=lambda i:Image.open(f"{Mo}/{n}/{g['images'][g['textures'][i]['source']]['uri']}").convert('RGB').resize((512,512),3);p=m['pbrMetallicRoughness'];im(p['baseColorTexture']['index']).save(f'{O}/p-{n}-d.webp',quality=80,method=6)
    if 'normalTexture' in m:im(m['normalTexture']['index']).save(f'{O}/p-{n}-n.webp',quality=80,method=6)
    if 'metallicRoughnessTexture' in p:im(p['metallicRoughnessTexture']['index']).save(f'{O}/p-{n}-r.webp',quality=75,method=6)
print(len(os.listdir(O)),sum(os.path.getsize(O+'/'+f) for f in os.listdir(O))//1024,'KB',[ (n,len(json.load(open(f'{Mo}/{n}/{n}.gltf'))['materials'])) for n in use if len(json.load(open(f'{Mo}/{n}/{n}.gltf'))['materials'])>1])
