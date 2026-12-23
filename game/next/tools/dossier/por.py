# Studio portrait of one crewman: python por.py <glb> <out.png> <samples> <size> [azimuth] [glasses|-] [army]
import bpy,sys,math,mathutils
glb,out,sm,sz=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=glb)
ms=[o for o in sc.objects if o.type=='MESH'];top=-9
for o in ms:
    print(o.name,[m.name for m in o.data.materials],len(o.data.vertices))
o=max(ms,key=lambda o:len(o.data.vertices));e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();k=[i for i,m in enumerate(o.data.materials) if m and m.name=='Eyes'][0]
P=[e.matrix_world@me.vertices[v].co for p in me.polygons if p.material_index==k for v in p.vertices];C=mathutils.Vector([(min(q[i] for q in P)+max(q[i] for q in P))/2 for i in range(3)]);print('eye',C)
for m in bpy.data.materials:
    if not m.use_nodes:continue
    b=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if not b:continue
    if m.name.startswith('Skin'):
        b.inputs['Subsurface Weight'].default_value=.22;b.inputs['Subsurface Radius'].default_value=(.012,.005,.003);b.inputs['Subsurface Scale'].default_value=1.
        N=m.node_tree;co=N.nodes.new('ShaderNodeTexCoord').outputs['Object'];K=N.links.new
        def noise(sc,det=4):n=N.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=det;K(co,n.inputs['Vector']);return n.outputs[0]
        def rng(x,a,c,lo,hi):n=N.nodes.new('ShaderNodeMapRange');K(x,n.inputs[0]);[setattr(n.inputs[i+1],'default_value',v) for i,v in enumerate((a,c,lo,hi))];return n.outputs[0]
        for l in list(b.inputs['Roughness'].links):N.links.remove(l)
        K(rng(noise(38),.3,.7,.40,.62),b.inputs['Roughness'])                       # shiny brow, dry cheek
        ph=N.nodes.new('ShaderNodeTexVoronoi');ph.inputs['Scale'].default_value=780;K(co,ph.inputs['Vector']);ad=N.nodes.new('ShaderNodeMath');K(ph.outputs[0],ad.inputs[0]);wr=noise(210,6);K(wr,ad.inputs[1]);bu=N.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.42;bu.inputs['Distance'].default_value=.0011;K(ad.outputs[0],bu.inputs['Height'])
        if b.inputs['Normal'].links:K(b.inputs['Normal'].links[0].from_socket,bu.inputs['Normal'])
        K(bu.outputs[0],b.inputs['Normal'])
        src=b.inputs['Base Color'].links[0].from_socket;mu_=N.nodes.new('ShaderNodeMix');mu_.data_type='RGBA';mu_.blend_type='MULTIPLY';mu_.inputs[0].default_value=1;K(src,mu_.inputs[6]);q=N.nodes.new('ShaderNodeCombineColor');bl=rng(noise(26,8),.32,.68,.74,1.12);fk=rng(noise(330,2),.60,.72,1.,.72);mm=N.nodes.new('ShaderNodeMath');mm.operation='MULTIPLY';K(bl,mm.inputs[0]);K(fk,mm.inputs[1]);[K(mm.outputs[0],q.inputs[i]) for i in range(3)];K(q.outputs[0],mu_.inputs[7]);K(mu_.outputs[2],b.inputs['Base Color'])   # blotches and freckles
army=len(sys.argv)>7 and sys.argv[7]=='army'
for o in ms:
    for p in o.data.polygons:p.use_smooth=True

from mathutils.bvhtree import BVHTree                       # the shirt collar of the model stands off like a hood: draw it in to the neck
sl={i:m.name.split('.')[0] for i,m in enumerate(o.data.materials) if m};pv=[v.co.copy() for v in o.data.vertices] if 0 else None
o=max(ms,key=lambda q:len(q.data.vertices));mn={i:m.name.split('.')[0] for i,m in enumerate(o.data.materials) if m};V_=[v.co.copy() for v in o.data.vertices];bv=BVHTree.FromPolygons(V_,[tuple(p.vertices) for p in o.data.polygons if mn.get(p.material_index)=='Skin' and abs(p.center.x-C.x)<.2 and p.center.z>C.z-.4]);seen=set();SS=lambda a,b,x:(lambda t:t*t*(3-2*t))(max(0,min(1,(x-a)/(b-a))))
for p in o.data.polygons:
    k_=mn.get(p.material_index)
    if k_ not in('Shirt and tie','Suit jacket'):continue
    for i in p.vertices:
        if i in seen or V_[i].z<C.z-.23 or abs(V_[i].x-C.x)>.16:continue
        seen.add(i);q,nn,_,d=bv.find_nearest(V_[i])
        if q is None or d<1e-5:continue
        w=SS(C.z-.215,C.z-.15,V_[i].z)*(1 if k_=='Shirt and tie' else .8);d2=min(d,.004+.26*d if k_=='Shirt and tie' else .009+.34*d);o.data.vertices[i].co=V_[i].lerp(q+(V_[i]-q)*(d2/d)+mathutils.Vector((0,0,-.012*w)),w)
o.data.update()
def cloth(m,mul,ro=.9):
    N=m.node_tree;b=next(n for n in N.nodes if n.type=='BSDF_PRINCIPLED');b.inputs['Roughness'].default_value=ro;b.inputs['Sheen Weight'].default_value=.15
    if b.inputs['Base Color'].links:x=N.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[7].default_value=(*mul,1);N.links.new(b.inputs['Base Color'].links[0].from_socket,x.inputs[6]);N.links.new(x.outputs[2],b.inputs['Base Color'])
    else:c=b.inputs['Base Color'].default_value;b.inputs['Base Color'].default_value=(*[c[i]*mul[i] for i in range(3)],1)
for m in bpy.data.materials:                                 # hair: strands, not enamel
    b=m.use_nodes and next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if b and any(k in m.name for k in('Hair','hair','Crop','Buzz','Bob')):
        N=m.node_tree;K=N.links.new;[N.links.remove(l) for l in list(b.inputs['Roughness'].links)];b.inputs['Roughness'].default_value=.56;b.inputs['Specular IOR Level'].default_value=.35;co=N.nodes.new('ShaderNodeTexCoord').outputs['Object'];mp=N.nodes.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(420,420,26);K(co,mp.inputs[0]);n=N.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=1;n.inputs['Detail'].default_value=3;n.inputs['Distortion'].default_value=.6;K(mp.outputs[0],n.inputs['Vector']);bu=N.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.8;bu.inputs['Distance'].default_value=.002;K(n.outputs[0],bu.inputs['Height']);K(bu.outputs[0],b.inputs['Normal'])
        if b.inputs['Base Color'].links:mr=N.nodes.new('ShaderNodeMapRange');K(n.outputs[0],mr.inputs[0]);mr.inputs[1].default_value=.35;mr.inputs[2].default_value=.65;mr.inputs[3].default_value=.45;mr.inputs[4].default_value=1.35;x=N.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;K(b.inputs['Base Color'].links[0].from_socket,x.inputs[6]);K(mr.outputs[0],x.inputs[7]);K(x.outputs[2],b.inputs['Base Color'])
if army:
    for m in o.data.materials:
        if m and m.name.startswith('Shirt and tie'):cloth(m,(.50,.55,.49))      # AG 415, the grey-green shirt of the green uniform
        if m and m.name.startswith('Suit jacket'):cloth(m,(.62,.64,.60))
    bvj=BVHTree.FromPolygons([v.co for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons if mn.get(p.material_index)=='Suit jacket']);br=bpy.data.materials.new('brass');br.use_nodes=True;b=br.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.78,.60,.28,1);b.inputs['Metallic'].default_value=1;b.inputs['Roughness'].default_value=.3
    for sx in(-1,1):                                        # collar discs, 1 inch
        h=bvj.ray_cast(mathutils.Vector((C.x+sx*.083,-1,C.z-.215)),mathutils.Vector((0,1,0)))
        if h[0]:bpy.ops.mesh.primitive_cylinder_add(radius=.0115,depth=.003,vertices=48,location=h[0]+h[1]*.002,rotation=h[1].to_track_quat('Z','Y').to_euler());bpy.context.object.data.materials.append(br);bpy.ops.mesh.primitive_torus_add(major_radius=.0112,minor_radius=.0012,location=h[0]+h[1]*.0038,rotation=h[1].to_track_quat('Z','Y').to_euler());bpy.context.object.data.materials.append(br)
def area(n,loc,size,e,col):
    l=bpy.data.lights.new(n,'AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new(n,l);o.location=C+mathutils.Vector(loc);o.rotation_euler=(C-o.location).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
area('key',(-.85,-.95,.7),.3,34,(1,.96,.9));area('fill',(1.1,-1.2,.1),1.2,3.2,(1,1,1));area('rim',(.6,.9,.8),.4,16,(1,1,1));area('bg',(0,.35,-.35),.5,0,(1,1,1))
bpy.ops.mesh.primitive_plane_add(size=6,location=C+mathutils.Vector((0,1.1,0)),rotation=(math.pi/2,0,0));bg=bpy.context.object;m=bpy.data.materials.new('bg');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.16,.16,.17,1);bg.data.materials.append(m)
l=bpy.data.lights.new('s','SPOT');l.energy=30;l.spot_size=1.0;l.spot_blend=1;o=bpy.data.objects.new('s',l);o.location=C+mathutils.Vector((0,.45,-.9));o.rotation_euler=(C+mathutils.Vector((0,1.1,-.05))-o.location).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o)
c=bpy.data.cameras.new('c');c.lens=100;c.sensor_width=36;co=bpy.data.objects.new('c',c);T=C+mathutils.Vector((0,0,-.075));co.location=T+mathutils.Vector((.10,-1.22,.03));co.rotation_euler=(T-co.location).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(co);sc.camera=co
az=float(sys.argv[5]) if len(sys.argv)>5 else 0
import mathutils as mu
co.location=T+mu.Matrix.Rotation(math.radians(az),3,'Z')@mu.Vector((0,-1.32,.02));co.rotation_euler=(T-co.location).to_track_quat('-Z','Y').to_euler()
if len(sys.argv)>6 and sys.argv[6]=='glasses':
    gm=bpy.data.materials.new('fr');gm.use_nodes=True;b=gm.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.012,.008,.006,1);b.inputs['Roughness'].default_value=.18
    xs=[q[0] for q in P];hw=(max(xs)-min(xs))/2-.012
    def wire(pts,cyc,r):
        cu=bpy.data.curves.new('g','CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=4;sp=cu.splines.new('NURBS');sp.points.add(len(pts)-1);sp.use_cyclic_u=cyc;sp.order_u=4
        if not cyc:sp.use_endpoint_u=True
        for a,p_ in zip(sp.points,pts):a.co=(*p_,1)
        cu.materials.append(gm);ob=bpy.data.objects.new('g',cu);sc.collection.objects.link(ob)
    y=min(q[1] for q in P)-.017
    for sx in(-1,1):
        c0=C.x+sx*hw;pts=[]
        for i in range(20):
            a=i/20*math.tau;ca,sa=math.cos(a),math.sin(a);e=.62;pts.append((c0+.0275*math.copysign(abs(ca)**e,ca),y+abs(c0+.0275*ca-C.x)**2*2.2,C.z-.004+.0215*math.copysign(abs(sa)**e,sa)))
        wire(pts,True,.0021);wire([(c0+sx*.027,y+.011,C.z+.006),(c0+sx*.036,y+.02,C.z+.006),(c0+sx*.043,y+.075,C.z+.004),(c0+sx*.045,y+.12,C.z)],False,.0018)
    wire([(C.x-hw+.027,y+.001,C.z+.004),(C.x-.004,y-.003,C.z+.008),(C.x+.004,y-.003,C.z+.008),(C.x+hw-.027,y+.001,C.z+.004)],False,.0019)
c.dof.use_dof=True;c.dof.focus_distance=(C-co.location).length-.07;c.dof.aperture_fstop=5.6
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.02,.022,1)
r=sc.render;r.engine='CYCLES';sc.cycles.samples=sm;sc.cycles.use_denoising=True;sc.cycles.device='CPU';r.threads_mode='FIXED';r.threads=2;r.resolution_x=sz;r.resolution_y=int(sz*1.25);sc.view_settings.view_transform='AgX';r.filepath=out;bpy.ops.render.render(write_still=True)
