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
# the medal, in inches: ribbon 1 3/8 wide, cross 1 1/2, propeller 1 11/16, five rays in each angle that make a square of one inch
U=.98;cx,cy=4.53,-5.1+4.3-3.35;import numpy as np
im=bpy.data.images.new('rb',704,96);px_=np.ones((96,704,4),'f');ST=((3,(.018,.045,.19)),(4.5,(.74,.70,.58)),(11,(.018,.045,.19)),(1.5,(.74,.70,.58)),(3,(.36,.012,.018)));ST=ST+ST[3::-1];x=0;rg=np.random.default_rng(3)
for w,c in ST:a,b_=round(x/43*704),round((x+w)/43*704);px_[:,a:b_,:3]=c;x+=w      # 1/32 inch steps: 3, 4.5, 11, 1.5, 3 and back
assert abs(x-43)<1.1 or x==43,x
yy,xx=np.mgrid[0:96,0:704];w=(.74+.26*np.sin(yy*math.tau/4)**2)*(.90+.10*np.sin(xx*math.tau/5))*rg.normal(1,.05,(96,704));dirt=1-.30*np.clip((yy<20)*(20-yy)/20+rg.normal(0,.1,(96,704)),0,1);px_[...,:3]*=(w*dirt)[...,None];im.pixels=px_.ravel().tolist();im.pack()
m=mat('rib',ro=.62);t=m.node_tree;q=t.nodes.new('ShaderNodeTexImage');q.image=im;t.links.new(q.outputs[0],t.nodes['Principled BSDF'].inputs['Base Color']);t.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value=.25;bu=t.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.4;bu.inputs['Distance'].default_value=.006;t.links.new(q.outputs[0],bu.inputs['Height']);t.links.new(bu.outputs[0],t.nodes['Principled BSDF'].inputs['Normal'])
sheet('rib',cx,cy+1.03*U+.22,1.375*U,.50,.14,m,0,lambda u,v:.05+.018*math.cos(u*3.1)+.012*math.sin(v*7+u*3),60,24)
# bronze: brown in the hollows, rubbed to yellow on what stands up
br=mat('bronze',ro=.40,me=1);t=br.node_tree;N=t.nodes;k_=t.links.new;b=N['Principled BSDF'];ao=N.new('ShaderNodeAmbientOcclusion');ao.inputs['Distance'].default_value=.10;ao.samples=8;n=N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=9;n.inputs['Detail'].default_value=8;co=N.new('ShaderNodeTexCoord');k_(co.outputs['Object'],n.inputs['Vector'])
ad=N.new('ShaderNodeMath');ad.operation='MULTIPLY_ADD';ad.inputs[1].default_value=.45;k_(n.outputs[0],ad.inputs[0]);k_(ao.outputs['AO'],ad.inputs[2]);cr=N.new('ShaderNodeValToRGB');e=cr.color_ramp.elements;e[0].position=.62;e[0].color=(.030,.017,.009,1);e[1].position=1.22 if 0 else 1.;e[1].color=(.36,.205,.085,1);q=e.new(.84);q.color=(.15,.080,.034,1);mu=N.new('ShaderNodeMath');mu.operation='MULTIPLY';mu.inputs[1].default_value=.80;k_(ad.outputs[0],mu.inputs[0]);k_(mu.outputs[0],cr.inputs[0])
bv=N.new('ShaderNodeBevel');bv.inputs[0].default_value=.012;ge=N.new('ShaderNodeNewGeometry');dp=N.new('ShaderNodeVectorMath');dp.operation='DOT_PRODUCT';k_(bv.outputs[0],dp.inputs[0]);k_(ge.outputs['Normal'],dp.inputs[1]);mr=N.new('ShaderNodeMapRange');k_(dp.outputs['Value'],mr.inputs[0]);mr.inputs[1].default_value=1.;mr.inputs[2].default_value=.86;mr.inputs[4].default_value=.6;mx=N.new('ShaderNodeMix');mx.data_type='RGBA';k_(mr.outputs[0],mx.inputs[0]);k_(cr.outputs[0],mx.inputs[6]);mx.inputs[7].default_value=(.62,.40,.17,1);k_(mx.outputs[2],b.inputs['Base Color'])
n2=N.new('ShaderNodeTexNoise');n2.inputs['Scale'].default_value=70;k_(co.outputs['Object'],n2.inputs['Vector']);bu=N.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.22;bu.inputs['Distance'].default_value=.008;k_(n2.outputs[0],bu.inputs['Height']);k_(bu.outputs[0],b.inputs['Normal'])
def solid(pts,z,th,bev,m=br):
    c=bpy.data.curves.new('s','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=th/2;c.bevel_depth=bev;c.bevel_resolution=4;s=c.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=True
    for a,q in zip(s.points,pts):a.co=(*[v*U for v in q],0,1)
    o=bpy.data.objects.new('s',c);o.location=(cx,cy,z);L.link(o);c.materials.append(m);return o
def rot(P,a):return[(x*math.cos(a)-y*math.sin(a),x*math.sin(a)+y*math.cos(a)) for x,y in P]
def blade(pr,l,z,h,n=22,m_=10):                             # a real blade: domed across, twisted, thin at the tip
    vs=[];fs=[]
    for i in range(n+1):
        t=i/n;w=pr(t)
        for j in range(m_+1):s=2*j/m_-1;vs.append((s*w,t*l,h*(1-t*.55)*(1-s*s)**.6+s*w*.35*(1-t)))
    for i in range(n):
        for j in range(m_):a=i*(m_+1)+j;fs.append((a,a+1,a+m_+2,a+m_+1))
    return vs,fs
def put(vs,fs,ang,z):
    me=bpy.data.meshes.new('b');me.from_pydata([(*[v*U for v in rot([(x,y)],ang)[0]],q*U) for x,y,q in vs],[],fs);[setattr(p,'use_smooth',True) for p in me.polygons];o=bpy.data.objects.new('b',me);o.location=(cx,cy,z);L.link(o);me.materials.append(br);s=o.modifiers.new('s','SOLIDIFY');s.thickness=.02;s.offset=-1
arm=[]
for k in range(4):arm+=rot([(.10,.11),(.125,.26),(.18,.45),(.285,.72),(.27,.75),(-.27,.75),(-.285,.72),(-.18,.45),(-.125,.26),(-.10,.11)],-k*math.pi/2)
for k in range(4):                                          # five rays from each corner between the arms, cut off by the square
    for i in range(5):a=math.pi/2*k+math.radians(45+(i-2)*14.2);d=.5/max(abs(math.cos(a)),abs(math.sin(a)));w=.092;solid([(math.cos(a)*.08+math.sin(a)*.012,math.sin(a)*.08-math.cos(a)*.012),(math.cos(a-w)*d,math.sin(a-w)*d),(math.cos(a+w)*d,math.sin(a+w)*d),(math.cos(a)*.08-math.sin(a)*.012,math.sin(a)*.08+math.cos(a)*.012)],.150,.030,.018)
solid(arm,.20,.05,.024);solid([(x*.90,y*.95) for x,y in arm],.232,.008,.008)
for k in range(4):vs,fs=blade(lambda t:.030+.062*math.sin(min(1,t*1.5+.05)*math.pi/2)*(1-max(0,(t-.80)/.20)**2.2*.97),.8437,0,.045);put(vs,fs,k*math.pi/2,.262)
for r_,z,h in((.095,.285,.06),(.055,.325,.05),(.024,.352,.04)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,location=(cx,cy,z),radius=r_*U,depth=h);o=bpy.context.object;o.data.materials.append(br);bv=o.modifiers.new('b','BEVEL');bv.width=.015;bv.segments=4;[setattr(p,'use_smooth',True) for p in o.data.polygons]
solid([(-.09,.74),(.09,.74),(.055,.86),(-.055,.86)],.19,.03,.012);bpy.ops.mesh.primitive_torus_add(location=(cx,cy+.87*U,.21),major_radius=.052,minor_radius=.015);bpy.context.object.data.materials.append(br)
for y in(.905,1.0):solid([(-.74,y),(.74,y),(.74,y+.035),(-.74,y+.035)],.20,.035,.014)
for x in(-.725,.725):solid([(x-.018,.905),(x+.018,.905),(x+.018,1.03),(x-.018,1.03)],.20,.035,.014)
# light: one warm lamp low from upper left, blue city from the right
def area(loc,to,size,e,col):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler();L.link(o)
area((-3.5,3.2,7.5),(4.5,-5,0),1.5,1500,(1,.84,.64));area((13.5,-8,6),(5,-6,0),4,300,(.55,.72,1));area((4.5,-5,16),(4.5,-5,0),10,300,(1,.95,.88))
wo=bpy.data.worlds.new('w');sc.world=wo;wo.use_nodes=True;wo.node_tree.nodes['Background'].inputs[0].default_value=(.05,.06,.09,1);wo.node_tree.nodes['Background'].inputs[1].default_value=1
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=9.0;o=bpy.data.objects.new('c',c);o.location=(4.53,-5.1,20);L.link(o);sc.camera=o
r=sc.render;r.engine='CYCLES';sc.cycles.samples=sm;sc.cycles.use_denoising=True;sc.cycles.denoiser='OPENIMAGEDENOISE';sc.cycles.max_bounces=5;r.film_transparent=True;r.resolution_y=px;r.resolution_x=int(px*8.8/9.0);r.threads_mode='FIXED';r.threads=2
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=float(sys.argv[4]) if len(sys.argv)>4 else .3
r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.filepath=sys.argv[3];bpy.ops.render.render(write_still=True)
