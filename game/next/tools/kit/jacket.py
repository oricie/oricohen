# The flight jacket, cut from two panels and sewn: a cloth simulation inflates it a little and drops it on the bunk. Writes a .npz mesh.
#   python jacket.py <out.npz> [frames]
import bpy,sys,math,numpy as np
from mathutils import Vector as V
from mathutils.geometry import delaunay_2d_cdt as cdt
bpy.ops.wm.read_factory_settings(use_empty=True)
fr=int(sys.argv[2]) if len(sys.argv)>2 else 50
half=[(0,-338),(66,-340),(96,-328),(180,-304),(262,-276),(318,-236),(356,-170),(376,-80),(388,20),(394,130),(392,214),(312,226),(302,140),(292,50),(280,-30),(272,-84),(273,30),(272,160),(266,286),(254,322),(120,326),(0,327)]   # right half of the back in px, y down
def dens(P,cl,st):
    O=[]
    for a,b in zip(P,P[1:]+([P[0]] if cl else [])):
        n=max(1,round(math.dist(a,b)/st));O+=[(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n) for k in range(n)]
    return O
R=half+[(-x,y) for x,y in half[::-1] if x>0];st=7.5;E=dens(R,True,st)
from PIL import Image,ImageDraw
im=Image.new('L',(1000,1000));ImageDraw.Draw(im).polygon([(x+500,y+500) for x,y in E],fill=255);A=np.asarray(im)>0
from PIL import ImageFilter;A=np.asarray(im.filter(ImageFilter.MinFilter(9)))>0
pts=[V((x/100,-y/100)) for x,y in E];n0=len(pts);j=0;y=-346.
while y<330:
    x=-400+(j%2)*st/2
    while x<400:
        if A[int(y+500),int(x+500)]:pts.append(V((x/100,-y/100)))
        x+=st
    y+=st*.866;j+=1
v,_,f,_,_,_=cdt(pts,[(i,(i+1)%n0) for i in range(n0)],[],1,1e-5);v=[tuple(q) for q in v];n=len(v);print('verts',n)
rim=set(range(n0));top={i:i for i in range(n)};vs=[(x,y,.35+(0 if i in rim else .05)) for i,(x,y) in enumerate(v)];bot={}
for i,(x,y) in enumerate(v):
    if i in rim:bot[i]=i
    else:bot[i]=len(vs);vs.append((x,y,.30))
fs=[tuple(t) for t in f]+[tuple(bot[i] for i in t[::-1]) for t in f]
me=bpy.data.meshes.new('j');me.from_pydata(vs,[],fs);o=bpy.data.objects.new('j',me);sc=bpy.context.scene;sc.collection.objects.link(o);bpy.context.view_layer.objects.active=o
bpy.ops.mesh.primitive_plane_add(size=20,location=(0,0,0));g=bpy.context.object;g.modifiers.new('c','COLLISION');g.collision.thickness_outer=.01;g.collision.cloth_friction=30
t=bpy.data.textures.new('n','CLOUDS');t.noise_scale=1.1;d=o.modifiers.new('d','DISPLACE');d.texture=t;d.strength=.16;d.texture_coords='GLOBAL';bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='d')
c=o.modifiers.new('c','CLOTH');s=c.settings;s.quality=7;s.mass=.25;s.tension_stiffness=18;s.compression_stiffness=14;s.shear_stiffness=6;s.bending_stiffness=.35;s.air_damping=2;s.use_pressure=True;s.uniform_pressure_force=1.5;s.shrink_min=-.055;c.collision_settings.use_collision=True;c.collision_settings.distance_min=.012;c.collision_settings.use_self_collision=True;c.collision_settings.self_distance_min=.012;c.point_cache.frame_end=fr;sc.frame_end=fr
for k in range(1,fr+1):
    sc.frame_set(k)
    if k==int(fr*.55):s.uniform_pressure_force=.35
e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data;co=np.empty(len(e.vertices)*3,'f');e.vertices.foreach_get('co',co);co=co.reshape(-1,3);print('size',co.min(0),co.max(0))
np.savez(sys.argv[1],v=co,f=np.array(fs),rest=np.array(vs,'f')[:,:2])
