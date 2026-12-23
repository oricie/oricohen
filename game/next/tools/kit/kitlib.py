# Shared bench for the kit stills: one Blender unit is 100 css pixels, x right, y down on the sheet, z up to the lens.
import bpy,math,random,glob,sys
from mathutils import Vector as V
def fresh(seed=5):
    random.seed(seed);bpy.ops.wm.read_factory_settings(use_empty=True);return bpy.context.scene
P=lambda x,y,z=0:V((x/100,-y/100,z/100))
link=lambda o:(bpy.context.scene.collection.objects.link(o),o)[1]
def img(p,data=False):
    i=bpy.data.images.load(p,check_existing=True)
    if data:i.colorspace_settings.name='Non-Color'
    return i
# paint/plastic/metal with noise relief, scratches, and paint worn off at the edges (difference of a bevelled and the true normal)
def mat(n,col=(.5,.5,.5),ro=.5,me=0,wear=0,wcol=(.42,.42,.40),bump=0,bs=60,tex=None,ts=1.,nor=None,ns=.4,coat=0,emit=None,es=0,alpha=1,trans=0,sheen=0,grime=0,mapping='Object',mul=1.):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;N=t.nodes;b=N['Principled BSDF'];k=t.links.new
    b.inputs['Roughness'].default_value=ro;b.inputs['Metallic'].default_value=me;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.12;b.inputs['Sheen Weight'].default_value=sheen;b.inputs['Alpha'].default_value=alpha;b.inputs['Transmission Weight'].default_value=trans
    if emit:b.inputs['Emission Color'].default_value=(*emit,1);b.inputs['Emission Strength'].default_value=es
    co=N.new('ShaderNodeTexCoord').outputs[mapping];c=N.new('ShaderNodeRGB');c.outputs[0].default_value=(*col,1);C=c.outputs[0]
    if tex:
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(ts,)*3;k(co,mp.inputs[0]);i=N.new('ShaderNodeTexImage');i.image=img(tex);i.projection='BOX' if mapping=='Object' else 'FLAT';k(mp.outputs[0],i.inputs[0]);x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;k(i.outputs[0],x.inputs[6]);x.inputs[7].default_value=(*[q*mul for q in col],1);C=x.outputs[2]
    if grime:
        q=N.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=2.6;q.inputs['Detail'].default_value=8;k(co,q.inputs['Vector']);r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=.35;r.inputs[2].default_value=.75;r.inputs[3].default_value=1;r.inputs[4].default_value=1-grime;k(q.outputs[0],r.inputs[0]);x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;k(C,x.inputs[6]);k(r.outputs[0],x.inputs[7]);C=x.outputs[2]
    if wear:
        bv=N.new('ShaderNodeBevel');bv.inputs[0].default_value=.018;bv.samples=6;ge=N.new('ShaderNodeNewGeometry');d=N.new('ShaderNodeVectorMath');d.operation='DOT_PRODUCT';k(bv.outputs[0],d.inputs[0]);k(ge.outputs['Normal'],d.inputs[1]);q=N.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=9;q.inputs['Detail'].default_value=9;q.inputs['Roughness'].default_value=.7;k(co,q.inputs['Vector'])
        a=N.new('ShaderNodeMath');a.operation='MULTIPLY_ADD';a.inputs[1].default_value=-1;a.inputs[2].default_value=1;k(d.outputs['Value'],a.inputs[0]);e=N.new('ShaderNodeMath');e.operation='MULTIPLY_ADD';e.inputs[1].default_value=9;k(a.outputs[0],e.inputs[0]);k(q.outputs[0],e.inputs[2]);r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=1.0-wear*.5;r.inputs[2].default_value=1.08-wear*.45;k(e.outputs[0],r.inputs[0])
        x=N.new('ShaderNodeMix');x.data_type='RGBA';k(r.outputs[0],x.inputs[0]);k(C,x.inputs[6]);x.inputs[7].default_value=(*wcol,1);C=x.outputs[2];k(r.outputs[0],b.inputs['Metallic'])
    k(C,b.inputs['Base Color']);nn=None
    if nor:
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(ts,)*3;k(co,mp.inputs[0]);i=N.new('ShaderNodeTexImage');i.image=img(nor,True);i.projection='BOX' if mapping=='Object' else 'FLAT';k(mp.outputs[0],i.inputs[0]);nm=N.new('ShaderNodeNormalMap');nm.inputs[0].default_value=ns;k(i.outputs[0],nm.inputs[1]);nn=nm.outputs[0]
    if bump:
        q=N.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=bs;q.inputs['Detail'].default_value=3;k(co,q.inputs['Vector']);bu=N.new('ShaderNodeBump');bu.inputs['Strength'].default_value=bump;bu.inputs['Distance'].default_value=.02;k(q.outputs[0],bu.inputs['Height'])
        if nn:k(nn,bu.inputs['Normal'])
        nn=bu.outputs[0]
    if nn:k(nn,b.inputs['Normal'])
    return m
# flat shape with bevelled edge from outlines in sheet pixels; holes are further outlines
def slab(outs,z,h,m,bev=1.5,res=4,smooth=True):
    c=bpy.data.curves.new('s','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=max(.0005,h/200-bev/100);c.bevel_depth=bev/100;c.bevel_resolution=res
    for o in outs if isinstance(outs[0][0],(tuple,list)) else [outs]:
        s=c.splines.new('POLY');s.points.add(len(o)-1);s.use_cyclic_u=True
        for a,q in zip(s.points,o):a.co=(q[0]/100,-q[1]/100,0,1)
    o=bpy.data.objects.new('s',c);o.location=(0,0,(z+h/2)/100);link(o);c.materials.append(m);return o
def rr(x,y,w,h,r=4,n=7):
    r=min(r,w/2,h/2);L=[]
    for cx,cy,a0 in((x+w-r,y+r,-90),(x+w-r,y+h-r,0),(x+r,y+h-r,90),(x+r,y+r,180)):
        for k in range(n+1):a=math.radians(a0+k*90/n);L.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return L
circ=lambda x,y,r,n=72:[(x+r*math.cos(i/n*math.tau),y+r*math.sin(i/n*math.tau)) for i in range(n)]
def cyl(x,y,z,r,h,m,bev=1,n=64,top=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,location=P(x,y,z+h/2),radius=r/100,depth=h/100);o=bpy.context.object;o.data.materials.append(m)
    if top:
        for v in o.data.vertices:
            if v.co.z>0:v.co.x*=top;v.co.y*=top
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev/100;b.segments=4;b.limit_method='ANGLE'
    for p in o.data.polygons:p.use_smooth=True
    return o
def ball(x,y,z,r,m,sc=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,location=P(x,y,z),radius=r/100);o=bpy.context.object;o.scale=sc;o.rotation_euler=rot;o.data.materials.append(m)
    for p in o.data.polygons:p.use_smooth=True
    return o
def tube(pts,r,m,cyc=False,order=4):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r/100;c.bevel_resolution=6;c.resolution_u=16;s=c.splines.new('NURBS');s.points.add(len(pts)-1);s.use_cyclic_u=cyc;s.order_u=order;s.use_endpoint_u=True
    for a,q in zip(s.points,pts):a.co=(*P(*q),1)
    o=bpy.data.objects.new('t',c);link(o);c.materials.append(m);c.use_fill_caps=True;return o
def torus(x,y,z,R,r,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(location=P(x,y,z),major_radius=R/100,minor_radius=r/100,major_segments=96,minor_segments=20,rotation=rot);o=bpy.context.object;o.data.materials.append(m)
    for p in o.data.polygons:p.use_smooth=True
    return o
def screw(x,y,z,r,m,slot,a=None,cross=False):
    cyl(x,y,z,r,r*.45,m,r*.22);a=random.uniform(0,math.pi) if a is None else a
    for q in ([a,a+math.pi/2] if cross else [a]):
        c,s=math.cos(q),math.sin(q);l,w=r*.86,r*.17;slab([(x+c*u-s*v,y+s*u+c*v) for u,v in((-l,-w),(l,-w),(l,w),(-l,w))],z+r*.42,.25,slot,.05,1)
def plane(x,y,w,h,z,m,nx=1,ny=1,f=None,rot=0):
    vs=[];fs=[];uv=[];a=math.radians(rot);ca,sa=math.cos(a),math.sin(a);cx,cy=x+w/2,y+h/2
    for j in range(ny+1):
        for i in range(nx+1):
            u,v=i/nx,j/ny;X,Y=(u-.5)*w,(v-.5)*h;vs.append(P(cx+X*ca-Y*sa,cy+X*sa+Y*ca,z+(f(u,v) if f else 0)));uv.append((u,1-v))
    for j in range(ny):
        for i in range(nx):q=j*(nx+1)+i;fs.append((q,q+nx+1,q+nx+2,q+1))
    me=bpy.data.meshes.new('p');me.from_pydata(vs,[],fs);l=me.uv_layers.new()
    for p in me.polygons:
        p.use_smooth=True
        for k in p.loop_indices:l.data[k].uv=uv[me.loops[k].vertex_index]
    o=bpy.data.objects.new('p',me);link(o);me.materials.append(m);return o
def text(s,x,y,z,size,m,font,al='CENTER',ext=0,sp=1,rot=0):
    c=bpy.data.curves.new('t','FONT');c.body=s;c.size=size/100;c.font=bpy.data.fonts.load(font,check_existing=True);c.align_x=al;c.align_y='CENTER';c.extrude=ext/100;c.space_character=sp;o=bpy.data.objects.new('t',c);o.location=P(x,y,z);o.rotation_euler=(0,0,-math.radians(rot));link(o);c.materials.append(m);return o
def area(loc,to,size,e,col):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler();link(o);return o
# the city that lights everything you carry: sodium from the upper left, wet green-white from above, cyan from the right
def city(w,h,k=1.):
    c=V((w/200,-h/200,0));s=max(w,h)/100
    area(c+V((-.75*s,.8*s,.95*s)),c,.22*s,34*s*s*k,(1,.80,.55));area(c+V((1.0*s,-.35*s,.55*s)),c,.35*s,9*s*s*k,(.45,.80,1));area(c+V((0,.1*s,1.8*s)),c,1.2*s,26*s*s*k,(.93,1,.93))
    wo=bpy.data.worlds.new('w');bpy.context.scene.world=wo;wo.use_nodes=True;b=wo.node_tree.nodes['Background'];b.inputs[0].default_value=(.07,.08,.085,1)
def shoot(out,w,h,scale=2,samples=48,exp=0.,crop=None,shadow=True):
    sc=bpy.context.scene;r=sc.render;c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(w,h)/100;o=bpy.data.objects.new('c',c);o.location=(w/200,-h/200,20);link(o);sc.camera=o
    r.engine='CYCLES';C=sc.cycles;C.samples=samples;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=5;C.transparent_max_bounces=12;r.film_transparent=True;r.resolution_x=int(w*scale);r.resolution_y=int(h*scale);r.threads_mode='FIXED';r.threads=3
    if crop:r.use_border=True;r.use_crop_to_border=True;x,y,cw,ch=crop;r.border_min_x=x/w;r.border_max_x=(x+cw)/w;r.border_min_y=1-(y+ch)/h;r.border_max_y=1-y/h
    v=sc.view_settings;v.view_transform='AgX';v.look='AgX - Medium High Contrast';v.exposure=exp;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.filepath=out;bpy.ops.render.render(write_still=True)
