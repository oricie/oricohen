import json,os,sys,urllib.request as U
from concurrent.futures import ThreadPoolExecutor as P
B=sys.argv[1];H={'User-Agent':'Mozilla/5.0'}
def g(u):return U.urlopen(U.Request(u,headers=H),timeout=60).read()
def save(u,p):
    p=os.path.normpath(p);assert p.startswith(B)
    if not os.path.exists(p):os.makedirs(os.path.dirname(p),exist_ok=True);open(p,'wb').write(g(u))
M="exterior_aircon_unit plastic_crate_01 plastic_crate_02 metal_trash_can trashbag wooden_stool_01 wooden_stool_02 metal_stool_01 folding_wooden_stool water_manhole_cover utility_box_01 utility_box_02 power_box_01 modular_electric_cables modular_industrial_pipes_01 modular_pipes_plastic_01 modular_metal_gutter rollershutter_door standing_chalkboard_01 industrial_wall_lamp caged_hanging_light cardboard_box_01 wooden_crate_01 small_lpg_tank wine_bottles_01 plastic_broom wooden_bucket_02 garden_hose_wall_mounted_01 security_camera_01".split()
T="asphalt_02 concrete_floor_damaged_01 concrete_pavement japanese_wooden_wall dark_wooden_planks japanese_cedar_planks corrugated_iron rusted_shutter painted_metal_shutter damaged_plaster".split()
def model(n):
    try:
        f=json.loads(g('https://api.polyhaven.com/files/'+n))['gltf']['1k']['gltf'];save(f['url'],f'{B}/m/{n}/{n}.gltf')
        for k,v in f['include'].items():save(v['url'],f'{B}/m/{n}/{k}')
        return n,'ok',(f['size']+sum(v['size'] for v in f['include'].values()))//1024
    except Exception as e:return n,'FAIL',str(e)[:80]
def tex(n):
    try:
        f=json.loads(g('https://api.polyhaven.com/files/'+n));o=[]
        for k,s in (('Diffuse','d'),('nor_gl','n'),('Rough','r')):
            if k in f:save(f[k]['2k']['jpg']['url'],f'{B}/t/{n}_{s}.jpg');o.append(s)
        return n,'ok',''.join(o)
    except Exception as e:return n,'FAIL',str(e)[:80]
with P(8) as p:
    for r in list(p.map(model,M))+list(p.map(tex,T)):print(*r)
