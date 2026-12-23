import os,bpy,sys,math,glob,random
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
# world: x 0..9, y 0..-10.2 (image top = 0)
fold=mat('fold','t_fold.png',ro=.80,nor=T('Paper003','NormalGL'),ns=.5,sc_=1.6)
def poly(pts,z,th,m,bev=.012):
    c=bpy.data.curves.new('p','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=th/2;c.bevel_depth=bev;s=c.splines.new('POLY');s.points.add(len(pts)-1);s.use_cyclic_u=True
    for a,b in zip(s.points,pts):a.co=(*b,0,1)
    o=bpy.data.objects.new('p',c);o.location=(0,0,z);L.link(o);dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(o.evaluated_get(dg));L.unlink(o);o=bpy.data.objects.new('p',me);o.location=(0,0,z);L.link(o)
    me.uv_layers.new() if not me.uv_layers else 0
    for l in me.loops:me.uv_layers[0].data[l.index].uv=(me.vertices[l.vertex_index].co.x/9.06,(me.vertices[l.vertex_index].co.y+10.2)/10.2)
    me.materials.clear();me.materials.append(m);return o
def rr(x0,y0,x1,y1,r,tab=None):
    P=[]
    for cx,cy,a0 in((x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180),(x1-r,y0+r,270)):
        for k in range(7):a=math.radians(a0+k*15);P.append((cx+r*math.cos(a),cy+r*math.sin(a)))
        if tab and a0==0:P+=[(tab[1]+.28,y1),(tab[1]+.1,y1+.12),(tab[1],y1+.36),(tab[1]-.1,y1+.42),(tab[0]+.1,y1+.42),(tab[0],y1+.36),(tab[0]-.1,y1+.12),(tab[0]-.28,y1)]
    return P
poly(rr(.28,-10.02,8.78,-.55,.14,(.75,3.55)),.0,.03,fold)
under=mat('under',T('Paper005','Color'),ro=.85,tint=(.82,.79,.70,1))
sheet('u2',4.66,-5.37,7.7,9.1,.05,mat('flimsy',T('Paper003','Color'),ro=.9,tint=(.86,.66,.36,1)),1.3);sheet('u1',4.46,-5.33,7.7,9.1,.075,under,-.9)
SX,SY,SW,SH=4.53,-5.33,7.7,9.15
bend=lambda u,v:.02+.09*max(0,(u-.86)/.14)**2*max(0,(.2-v)/.2)**1.2*2.4+.018*math.sin(u*5+v*3)+.012*math.sin(v*11)
sheet('page',SX,SY,SW,SH,.10,mat('page','t_page.png',ro=.86,nor=T('Paper001','NormalGL'),ns=.35,sc_=1.),0,bend,90,110)
P=lambda x,y:(SX-SW/2+x,SY+SH/2-y)
# tab label
lb=mat('lab','t_lab.png',ro=.8);x=2.15;sheet('lab',x,-.42,2.5,.32,.035,lb,0,None,4,4)
def text(s,x,y,z,size,m,font,al='CENTER',rot=0):
    c=bpy.data.curves.new('t','FONT');c.body=s;c.size=size;c.font=font;c.align_x=al;c.align_y='CENTER';o=bpy.data.objects.new('t',c);o.location=(x,y,z);o.rotation_euler=(0,0,rot);L.link(o);c.materials.append(m);return o
# silver prints under paper clips
steel=mat('steel',col=(.72,.73,.75,1),ro=.22,me=1)
def clip(x,y,z,rot,s=1.):
    pts=[(-.075,-.33),(-.075,.12),(-.06,.2),(0,.235),(.06,.2),(.075,.12),(.075,-.42),(.055,-.49),(0,-.52),(-.05,-.49),(-.065,-.42)]
    pts=[(.05,-.30),(.05,.10),(.03,.17),(-.02,.19),(-.07,.17),(-.09,.10),(-.09,-.40),(-.07,-.48),(0,-.52),(.07,-.48),(.09,-.40),(.09,.17),(.065,.25),(-.02,.285),(-.105,.25),(-.13,.17),(-.13,-.27)]
    c=bpy.data.curves.new('cl','CURVE');c.dimensions='3D';c.bevel_depth=.0135;c.bevel_resolution=5;q=c.splines.new('NURBS');q.points.add(len(pts)-1);q.use_endpoint_u=True;q.order_u=3
    for i,(a,b) in enumerate(zip(q.points,pts)):a.co=(b[0]*s,b[1]*s,.016+(.012 if i>10 else 0),1)
    o=bpy.data.objects.new('cl',c);o.location=(x,y,z);o.rotation_euler=(0,0,math.radians(rot));L.link(o);c.materials.append(steel)
R=[-2.2,1.4,-.8,2.1,-1.5]
for i,n in enumerate('dusty sparks bull rosie doc'.split()):
    x,y=P(.52+.6+i*1.36,4.62);cu=random.uniform(.03,.07)
    m=mat(n,f't_{n}.png',ro=.30);b=m.node_tree.nodes['Principled BSDF'];b.inputs['Coat Weight'].default_value=.25;b.inputs['Coat Roughness'].default_value=.12
    sheet(n,x,y,1.24,1.52,.155,m,R[i],lambda u,v,cu=cu:cu*(2*u-1)**2+cu*1.2*(1-v)**2,24,28);clip(x-.40,y+.80,.235,R[i]+random.uniform(-5,5),.95)
# the lighter that belongs to somebody
def bring(name,want,x,y,z,s,rot,flat=None):
    old=set(sc.objects);bpy.ops.import_scene.gltf(filepath=f'tex/m/{name}/a.gltf');new=[o for o in sc.objects if o not in old];r=bpy.data.objects.new('r',None);L.link(r)
    for o in new:
        if o.type=='MESH' and want and want not in o.name:bpy.data.objects.remove(o);continue
        if o.parent is None:o.parent=r
    r.scale=(s,)*3;r.rotation_euler=rot;bpy.context.view_layer.update();ms=[o for o in sc.objects if o not in old and o.type=='MESH'];c=[o.matrix_world@V(k) for o in ms for k in o.bound_box];mn=[min(q[i] for q in c) for i in range(3)];mx=[max(q[i] for q in c) for i in range(3)]
    r.location=(x-(mn[0]+mx[0])/2,y-(mn[1]+mx[1])/2,z-mn[2])
bring('vintage_lighter',None,*P(6.72,7.02),.14,25,(math.radians(90),0,math.radians(152)))
# brushed chrome, thirty thousand times in a pocket: scratches, a greasy thumb, brass at the corners
for m in bpy.data.materials:
    if m.name in('fold','flimsy','under','page','lab','steel') or m.name in 'dusty sparks bull rosie doc'.split() or not m.use_nodes:continue
    t=m.node_tree;b=next((n for n in t.nodes if n.type=='BSDF_PRINCIPLED'),None);print('LIGHTER',m.name)
    if not b or not b.inputs['Base Color'].links:continue
    src=b.inputs['Base Color'].links[0].from_socket;hs=t.nodes.new('ShaderNodeHueSaturation');hs.inputs['Saturation'].default_value=.12;hs.inputs['Value'].default_value=1.12;t.links.new(src,hs.inputs['Color']);co=t.nodes.new('ShaderNodeTexCoord');G_='/tmp' if 0 else os.environ['GRIT'];x=hs.outputs[0]
    for f,sc_,k,cc in(('Scratches005',2.2,.55,(.95,.94,.9,1)),('Fingerprints002',1.6,.5,(.20,.18,.15,1)),('SurfaceImperfections013',1.4,.35,(.16,.12,.07,1))):
        i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(glob.glob(f'{G_}/{f}/*_Opacity*')[0]);i.image.colorspace_settings.name='Non-Color';i.projection='BOX';mp=t.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(sc_*9,)*3;t.links.new(co.outputs['Object'],mp.inputs[0]);t.links.new(mp.outputs[0],i.inputs[0]);mu=t.nodes.new('ShaderNodeMath');mu.operation='MULTIPLY';mu.inputs[1].default_value=k;t.links.new(i.outputs[0],mu.inputs[0]);mx=t.nodes.new('ShaderNodeMix');mx.data_type='RGBA';t.links.new(mu.outputs[0],mx.inputs[0]);t.links.new(x,mx.inputs[6]);mx.inputs[7].default_value=cc;x=mx.outputs[2]
    t.links.new(x,b.inputs['Base Color'])
# TAKE OFF: a red REMOVE BEFORE FLIGHT streamer, blank; the page writes on it
rx,ry=P(5.62,8.46);cloth=mat('cloth',col=(.56,.012,.016,1),ro=.72);t=cloth.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Sheen Weight'].default_value=.35
w=t.nodes.new('ShaderNodeTexWave');w.inputs['Scale'].default_value=34;w.wave_type='BANDS';w2=t.nodes.new('ShaderNodeTexWave');w2.inputs['Scale'].default_value=34;w2.bands_direction='Y';oc=t.nodes.new('ShaderNodeTexCoord');a=t.nodes.new('ShaderNodeMath');bu=t.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.35;bu.inputs['Distance'].default_value=.01
for q in(w,w2):t.links.new(oc.outputs['Object'],q.inputs['Vector'])
t.links.new(w.outputs[1],a.inputs[0]);t.links.new(w2.outputs[1],a.inputs[1]);t.links.new(a.outputs[0],bu.inputs['Height']);t.links.new(bu.outputs[0],b.inputs['Normal'])
def stain(m,col,a,b_,sc_,k):
    t=m.node_tree;b=t.nodes['Principled BSDF'];n=t.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc_;n.inputs['Detail'].default_value=7;n.inputs['Roughness'].default_value=.65;co=t.nodes.new('ShaderNodeTexCoord');t.links.new(co.outputs['Object'],n.inputs['Vector']);q=t.nodes.new('ShaderNodeMapRange');t.links.new(n.outputs[0],q.inputs[0]);q.inputs[1].default_value=a;q.inputs[2].default_value=b_;q.inputs[4].default_value=k;x=t.nodes.new('ShaderNodeMix');x.data_type='RGBA';t.links.new(q.outputs[0],x.inputs[0]);L_=b.inputs['Base Color'].links
    if L_:t.links.new(L_[0].from_socket,x.inputs[6])
    else:x.inputs[6].default_value=b.inputs['Base Color'].default_value
    x.inputs[7].default_value=col;t.links.new(x.outputs[2],b.inputs['Base Color'])
stain(cloth,(.62,.10,.07,1),.42,.72,1.6,.55);stain(cloth,(.10,.012,.012,1),.55,.75,2.7,.7)
fr_=lambda u,v:.03+.035*math.sin(u*7.5+.6)*(.6+.4*v)+.03*math.sin(u*3+v*2)
TR=-3;tag=sheet('tag',rx,ry,3.35,.92,.21,cloth,TR,fr_,110,30);tag.modifiers['s'].thickness=.035
def onT(u,v):
    X,Y=(u-.5)*3.35,(v-.5)*.92;a=math.radians(TR);return V((rx+X*math.cos(a)-Y*math.sin(a),ry+X*math.sin(a)+Y*math.cos(a),.21+fr_(u,v)))
th=mat('thread',col=(.82,.78,.7,1),ro=.7)
def stitch(p,q):
    c=bpy.data.curves.new('st','CURVE');c.dimensions='3D';c.bevel_depth=.011;s=c.splines.new('POLY');s.points.add(1);s.points[0].co=(*p,1);s.points[1].co=(*q,1);o=bpy.data.objects.new('st',c);L.link(o);c.materials.append(th)
z=V((0,0,.012));n=44
for e in(.09,.91):
    for k in range(n):u=.03+.94*k/n;stitch(onT(u,e)+z,onT(u+.013,e)+z)
for e in(.03,.97):
    for k in range(12):v=.09+.82*k/12;stitch(onT(e,v)+z,onT(e,v+.045)+z)
brass=mat('brass',col=(.78,.55,.22,1),ro=.28,me=1);g=onT(.085,.5)
bpy.ops.mesh.primitive_torus_add(location=g+V((0,0,.03)),major_radius=.105,minor_radius=.034,major_segments=48,minor_segments=16);bpy.context.object.data.materials.append(brass);[setattr(p,'use_smooth',True) for p in bpy.context.object.data.polygons]
bpy.ops.mesh.primitive_cylinder_add(location=g+V((0,0,.02)),radius=.09,depth=.012);bpy.context.object.data.materials.append(mat('hole',col=(.02,.015,.01,1)))
# light: one warm lamp low from upper left, blue city from the right
def area(loc,to,size,e,col):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler();L.link(o)
area((-3.5,3.2,7.5),(4.5,-5,0),1.5,1500,(1,.84,.64));area((13.5,-8,6),(5,-6,0),4,300,(.55,.72,1));area((4.5,-5,16),(4.5,-5,0),10,300,(1,.95,.88))
wo=bpy.data.worlds.new('w');sc.world=wo;wo.use_nodes=True;wo.node_tree.nodes['Background'].inputs[0].default_value=(.05,.06,.09,1);wo.node_tree.nodes['Background'].inputs[1].default_value=1
c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=10.2;o=bpy.data.objects.new('c',c);o.location=(4.53,-5.1,20);L.link(o);sc.camera=o
r=sc.render;r.engine='CYCLES';sc.cycles.samples=sm;sc.cycles.use_denoising=True;sc.cycles.denoiser='OPENIMAGEDENOISE';sc.cycles.max_bounces=5;r.film_transparent=True;r.resolution_y=px;r.resolution_x=int(px*9.06/10.2);r.threads_mode='FIXED';r.threads=2
sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Medium High Contrast';sc.view_settings.exposure=float(sys.argv[4]) if len(sys.argv)>4 else .3
r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.filepath=sys.argv[3];bpy.ops.render.render(write_still=True)
