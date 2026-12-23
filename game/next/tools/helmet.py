# python tools/helmet.py <workdir> [spp] (bpy 5): the hardware at the lower edge of the flight helmet, a hand's breadth from the eye and so out of focus:
# the tube of the monocle on its bracket, right, and the boom microphone, left. Red: light from the left; green: from the right; blue: from the front. -> <workdir>/helmet.png, then blurred into assets/helmet.webp
import bpy,sys,math,os
from mathutils import Vector as V
O=sys.argv[1];S=int(sys.argv[2]) if len(sys.argv)>2 else 48;bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;C=bpy.context.collection
def mat(n,c,r,m=0):
    k=bpy.data.materials.new(n);k.use_nodes=True;b=k.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(c,c,c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m;return k
BLK=mat('b',.045,.32);FOAM=mat('f',.02,.95);MET=mat('m',.35,.28,1);WIRE=mat('w',.03,.5)
def obj(o,m,smooth=True):
    o.data.materials.append(m)
    if smooth and o.type=='MESH':o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
    return o
def cyl(a,b,r,m,bev=.05):
    a,b=V(a),V(b);d=b-a;bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d.length,vertices=48,location=(a+b)/2);o=bpy.context.object;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();k=o.modifiers.new('b','BEVEL');k.width=bev;k.segments=3;return obj(o,m,False)
def curve(p,r,m):
    c=bpy.data.curves.new('c','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=6;s=c.splines.new('BEZIER');s.bezier_points.add(len(p)-1)
    for q,a in zip(s.bezier_points,p):q.co=a;q.handle_left_type=q.handle_right_type='AUTO'
    o=bpy.data.objects.new('c',c);C.objects.link(o);return obj(o,m,False)
# monocle: tube with stepped collars, prism foot at the glass, bracket and cable
d=V((.62,-2.25,.3)).normalized();a=V((1.72,-1.84,0))
cyl(a,a+d*.35,.20,BLK);cyl(a+d*.30,a+d*.42,.27,MET);cyl(a+d*.40,a+d*1.25,.30,BLK)
for i in range(6):cyl(a+d*(.55+.10*i),a+d*(.60+.10*i),.325,BLK,.015)
cyl(a+d*1.25,a+d*1.33,.36,MET);cyl(a+d*1.33,a+d*3.2,.34,BLK);curve([a+d*1.6+V((.3,.2,.1)),a+d*2.0+V((.7,.35,.1)),a+d*2.6+V((1.1,.1,0))],.06,WIRE)
curve([(1.30,-1.62,0),(1.50,-1.62,.02),(1.66,-1.78,.05)],.085,MET)
# microphone: foam muff on a flexible boom
bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=32,radius=.40,location=(-1.30,-3.42,0));o=bpy.context.object;o.scale=(1.25,.86,1);t=o.modifiers.new('d','DISPLACE');x=bpy.data.textures.new('n','CLOUDS');x.noise_scale=.05;t.texture=x;t.strength=.05;obj(o,FOAM)
cyl((-1.72,-3.46,0),(-2.02,-3.52,0),.15,MET);curve([(-1.95,-3.50,0),(-2.5,-3.52,.05),(-3.2,-3.28,.1),(-4.4,-2.55,.1)],.085,BLK)
for i in range(16):
    t=i/15;p=V((-2.05,-3.51,0)).lerp(V((-2.75,-3.47,.06)),t);cyl(p-V((.012,0,0)),p+V((.012,0,0)),.105,MET,.004)
def area(p,s,c,e):
    l=bpy.data.lights.new('l','AREA');l.size=s;l.color=c;l.energy=e;o=bpy.data.objects.new('l',l);C.objects.link(o);o.location=p;o.rotation_euler=(V((.5,-2.6,0))-V(p)).to_track_quat('-Z','Y').to_euler()
area((-6,1.5,3),2.5,(1,0,0),1500);area((-5,2,-2.5),2,(1,0,0),900);area((7,1.5,3),2.5,(0,1,0),1500);area((6,2,-2.5),2,(0,1,0),900);area((0,2,7),5,(0,0,1),700)
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=8.6;o=bpy.data.objects.new('c',c);C.objects.link(o);o.location=(.1,-.5,10);sc.camera=o
sc.render.engine='CYCLES';sc.cycles.samples=S;sc.render.film_transparent=True;sc.render.resolution_x=860;sc.render.resolution_y=620;sc.render.threads_mode='FIXED';sc.render.threads=3;sc.view_settings.view_transform='Standard';sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.filepath=O+'/helmet.png';sc.world=bpy.data.worlds.new('w');sc.world.color=(0,0,0);bpy.ops.render.render(write_still=True)
