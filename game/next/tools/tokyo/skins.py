# The skins of the walls: eight photographed surfaces of true size on one sheet, 4 x 2 tiles of 1024. Red = brightness (mean .5), green and blue = normal.
#   python skins.py <folder with name_d.jpg, name_n.jpg of Poly Haven at 2k> <assets dir>        read in src/facade.js as tK, one layer a tile
import sys,os
import numpy as np
from PIL import Image,ImageFilter
B,O=sys.argv[1:3];Z=1024
# name, spread of the brightness, how much of the big blotches stays, strength of the relief
L=[('concrete_wall_006',.115,.35,1.),    # 0 raw concrete, streaked
   ('concrete_wall_008',.085,.5,1.),     # 1 cast concrete: panel joints and tie holes
   ('grey_plaster_03',.055,.35,.8),      # 2 painted render
   ('scuffed_cement',.065,.3,.9),        # 3 sprayed mortar
   ('long_white_tiles',.10,.5,1.),       # 4 upright tile
   ('rectangular_facade_tiles_02',.10,.5,1.3), # 5 slim tile
   ('exterior_wall_cladding',.10,.6,1.2),# 6 two-inch tile, half bond
   ('box_profile_metal_sheet',.09,.4,1.)]# 7 profiled sheet
S=np.zeros((Z*2,Z*4,3),np.uint8)
def wrapblur(a,r):
    p=np.pad(a,Z//2,mode='wrap');q=Image.fromarray(np.clip(p*255,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r));return np.asarray(q,np.float32)[Z//2:-Z//2,Z//2:-Z//2]/255
for i,(n,sp,big,rel) in enumerate(L):
    d=np.asarray(Image.open(f'{B}/{n}_d.jpg').convert('L').resize((Z,Z),Image.LANCZOS),np.float32)/255;low=wrapblur(d,60);d=d-low*(1-big);d=(d-d.mean())/max(d.std(),1e-3);d=np.clip(.5+np.tanh(d/2.6)*2.6*sp,0,1)
    m=np.asarray(Image.open(f'{B}/{n}_n.jpg').convert('RGB').resize((Z,Z),Image.LANCZOS),np.float32)/255;g=[np.clip(.5+(m[...,k]-m[...,k].mean())*rel,0,1) for k in(0,1)]
    y,x=i//4*Z,i%4*Z;S[y:y+Z,x:x+Z]=(np.stack([d,*g],-1)*255).round()
Image.fromarray(S).save(O+'/skins.webp',quality=70,method=6);print(os.path.getsize(O+'/skins.webp'))
