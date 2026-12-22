import bpy,sys,math,glob,random
from mathutils import Vector as V
sm,px=int(sys.argv[1]),int(sys.argv[2]);random.seed(3)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;L=sc.collection.objects
def mat(n,img=None,col=(1,1,1,1),ro=.8,me=0,nor=None,ns=.3,sc_=1,tint=None):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=ro;b.inputs['Metallic'].default_value=me;b.inputs['Base Color'].default_value=col
    uv=t.nodes.new('ShaderNodeTexCoord');mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(sc_,)*3;t.links.new(uv.outputs['UV'],mp.inputs[0])
    if img:
        i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(img);t.links.new((uv.outputs['UV'] if not tint else mp.outputs[0]),i.inputs[0])
        if tint:
            x=t.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;t.links.new(i.outputs[0],x.inputs[6]);x.inputs[7].default_value=tint;t.links.new(x.outputs[2],b.inputs['Base Color'])
        else:t.links.new(i.outputs[0],b.inputs['Base Color'])
    if nor:
        i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(nor);i.image.colorspace_settings.name='Non-Color';t.links.new(mp.outputs[0],i.inputs[0]);nm=t.nodes.new('ShaderNodeNormalMap');nm.inputs[0].default_value=ns;t.links.new(i.outputs[0],nm.inputs[1]);t.links.new(nm.outputs[0],b.inputs['Normal'])
    return m
def sheet(n,x,y,w,h,z,m,rot=0,f=None,nx=48,ny=60,cut=None):
    vs=[];fs=[];uv=[]
    for j in range(ny+1):
        for i in range(nx+1):
            u,v=i/nx,j/ny;X,Y=(u-.5)*w,(v-.5)*h;vs.append((X,Y,f(u,v) if f else 0));uv.append((u,v))
    for j in range(ny):
        for i in range(nx):
            a=j*(nx+1)+i;fs.append((a,a+1,a+nx+2,a+nx+1))
    me=bpy.data.meshes.new(n);me.from_pydata(vs,[],fs);l=me.uv_layers.new()
    for p in me.polygons:
        p.use_smooth=True
        for k in p.loop_indices:l.data[k].uv=uv[me.loops[k].vertex_index]
    o=bpy.data.objects.new(n,me);o.location=(x,y,z);o.rotation_euler=(0,0,math.radians(rot));L.link(o);me.materials.append(m);s=o.modifiers.new('s','SOLIDIFY');s.thickness=.012;s.offset=-1;return o
T=lambda n,k:next(iter(glob.glob(f'tex/{n}/*{k}*.jpg')+glob.glob(f'tex/{n}/*{k}*.png')))

sheet('cert',4.53,-5.1,8.4,8.6,.1,mat('cert','t_cert.png',ro=.82,nor=T('Paper003','NormalGL'),ns=.3,sc_=1),0,lambda u,v:.012*math.sin(u*5+v*3)+.05*max(0,(u-.9)/.1)**2*max(0,(.15-v)/.15)*3,80,80)
def rib(u,v):return .10+.02*math.sin(u*9)
im=bpy.data.images.new('rb',256,8);px_=[]
for y in range(8):
    for x in range(256):
        t=x/255;c=(.02,.05,.24) if t<.3 or t>.7 else (.85,.83,.76) if t<.38 or t>.62 else (.42,.01,.02);w=.82+.18*((x//2+y)%2);px_+=[c[0]*w,c[1]*w,c[2]*w,1]
im.pixels=px_;im.pack()
m=mat('rib',ro=.6);t=m.node_tree;q=t.nodes.new('ShaderNodeTexImage');q.image=im;t.links.new(q.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']);t.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.3
cx,cy=4.53,-5.1+4.3-3.22                       # heart of the cross
def rr3(w,h,x,y,z,m,sm_=.02,th=.05):return None
sheet('rib',cx,cy+1.03,.86,.62,.14,m,0,lambda u,v:.05+.02*math.cos(u*3.1),24,12)
br=mat('bronze',col=(.50,.285,.115,1),ro=.34,me=1);t=br.node_tree;n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=60;b=t.nodes.new('ShaderNodeBump');b.inputs['Strength'].default_value=.12;b.inputs['Distance'].default_value=.01;t.links.new(n.outputs[0],b.inputs['Height']);t.links.new(b.outputs[0],t.nodes['Principled BSDF'].inputs['Normal'])
def solid(pts,z,th,bev,m=br):
    c=bpy.data.curves.new('s','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=th/2;c.bevel_depth=bev;c.bevel_resolution=3;s=c.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=True
    for a,q in zip(s.points,pts):a.co=(*q,0,1)
    o=bpy.data.objects.new('s',c);o.location=(cx,cy,z);L.link(o);c.materials.append(m);return o
def rot(P,a):return[(x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a)) for x,y in P]
arm=[]                                            # cross pattee with hollowed sides
for k in range(4):
    e=[(.12,.13),(.15,.30),(.22,.50),(.34,.70),(-.34,.70),(-.22,.50),(-.15,.30),(-.12,.13)];arm+=rot(e,-k*math.pi/2)
R0=[];N=16
for k in range(4):                               # the square of rays behind it
    for i in range(N):
        a=math.pi/2*k+math.pi/2*(i+.5)/N;d=.50/max(abs(math.cos(a)),abs(math.sin(a)));w=.012+.011*d
        ob=solid([(math.cos(a-.045)*.1,math.sin(a-.045)*.1),(math.cos(a-.042)*d,math.sin(a-.042)*d),(math.cos(a+.042)*d,math.sin(a+.042)*d),(math.cos(a+.045)*.1,math.sin(a+.045)*.1)],.155,.02,.008)
solid(arm,.20,.05,.022)
inn=[(x*.86,y*.93) for x,y in arm];solid(inn,.235,.012,.010)
for k in range(4):                               # four blades
    e=[(.03,.05),(.075,.20),(.085,.38),(.06,.52),(0,.56),(-.05,.50),(-.06,.36),(-.045,.18),(-.03,.05)];o=solid(rot(e,math.pi/2*k),.285,.03,.018);
for r_,z,h in((.10,.30,.07),(.055,.345,.06)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,location=(cx,cy,z),radius=r_,depth=h);o=bpy.context.object;o.data.materials.append(br);bv=o.modifiers.new('b','BEVEL');bv.width=.015;bv.segments=4;[setattr(p,'use_smooth',True) for p in o.data.polygons]
bpy.ops.mesh.primitive_torus_add(location=(cx,cy+.79,.21),major_radius=.075,minor_radius=.02);bpy.context.object.data.materials.append(br)
solid([(-.47,.70+.02),(.47,.72),(.47,.76),(-.47,.76)],.19,.03,.015)
# light: one warm lamp low from upper left, blue city from the right
def area(loc,to,size,e,col):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler();L.link(o)
area((-3.5,3.2,7.5),(4.5,-5,0),1.5,1500,(1,.84,.64));area((13.5,-8,6),(5,-6,0),4,300,(.55,.72,1));area((4.5,-5,16),(4.5,-5,0),10,300,(1,.95,.88))
wo=bpy.data.worlds.new('w');sc.world=wo;wo.use_nodes=True;wo.node_tree.nodes['Background'].inputs[0].default_value=(.05,.06,.09,1);wo.node_tree.nodes['Background'].inputs[1].default_value=1
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=9.0;o=bpy.data.objects.new('c',c);o.location=(4.53,-5.1,20);L.link(o);sc.camera=o
r=sc.render;r.engine='CYCLES';sc.cycles.samples=sm;sc.cycles.use_denoising=True;sc.cycles.denoiser='OPENIMAGEDENOISE';sc.cycles.max_bounces=5;r.film_transparent=True;r.resolution_y=px;r.resolution_x=int(px*8.8/9.0);r.threads_mode='FIXED';r.threads=3
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=float(sys.argv[4]) if len(sys.argv)>4 else .3
r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.filepath=sys.argv[3];bpy.ops.render.render(write_still=True)
