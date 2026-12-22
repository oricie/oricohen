# Studio portrait of one crewman: python por.py <glb> <out.png> <samples> <size>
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
        b.inputs['Roughness'].default_value=.47
        for l in list(b.inputs['Roughness'].links):m.node_tree.links.remove(l)
for o in ms:
    for p in o.data.polygons:p.use_smooth=True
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
r=sc.render;r.engine='CYCLES';sc.cycles.samples=sm;sc.cycles.use_denoising=True;sc.cycles.device='CPU';r.threads_mode='FIXED';r.threads=4;r.resolution_x=sz;r.resolution_y=int(sz*1.25);sc.view_settings.view_transform='AgX';r.filepath=out;bpy.ops.render.render(write_still=True)
