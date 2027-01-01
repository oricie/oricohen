# Studio portrait of one crewman: python por.py <glb> <out.png> <samples> <size> [azimuth] [glasses|-] [army]
import os,bpy,sys,math,mathutils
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
        b.inputs['Specular IOR Level'].default_value=.34;b.inputs['Subsurface Weight'].default_value=.16;b.inputs['Subsurface Radius'].default_value=(.012,.005,.003);b.inputs['Subsurface Scale'].default_value=1.
        N=m.node_tree;co=N.nodes.new('ShaderNodeTexCoord').outputs['Object'];K=N.links.new
        def noise(sc,det=4):n=N.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=det;K(co,n.inputs['Vector']);return n.outputs[0]
        def rng(x,a,c,lo,hi):n=N.nodes.new('ShaderNodeMapRange');K(x,n.inputs[0]);[setattr(n.inputs[i+1],'default_value',v) for i,v in enumerate((a,c,lo,hi))];return n.outputs[0]
        for l in list(b.inputs['Roughness'].links):N.links.remove(l)
        K(rng(noise(38),.3,.7,.52,.74),b.inputs['Roughness'])                       # shiny brow, dry cheek
        ph=N.nodes.new('ShaderNodeTexVoronoi');ph.inputs['Scale'].default_value=780;K(co,ph.inputs['Vector']);ad=N.nodes.new('ShaderNodeMath');K(ph.outputs[0],ad.inputs[0]);wr=noise(210,6);K(wr,ad.inputs[1]);bu=N.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.62;bu.inputs['Distance'].default_value=.0013;K(ad.outputs[0],bu.inputs['Height'])
        if b.inputs['Normal'].links:K(b.inputs['Normal'].links[0].from_socket,bu.inputs['Normal'])
        K(bu.outputs[0],b.inputs['Normal'])
        src=b.inputs['Base Color'].links[0].from_socket;mu_=N.nodes.new('ShaderNodeMix');mu_.data_type='RGBA';mu_.blend_type='MULTIPLY';mu_.inputs[0].default_value=1;K(src,mu_.inputs[6]);q=N.nodes.new('ShaderNodeCombineColor');bl=rng(noise(26,8),.32,.68,.74,1.12);fk=rng(noise(330,2),.60,.72,1.,.72);mm=N.nodes.new('ShaderNodeMath');mm.operation='MULTIPLY';K(bl,mm.inputs[0]);K(fk,mm.inputs[1]);[K(mm.outputs[0],q.inputs[i]) for i in range(3)];K(q.outputs[0],mu_.inputs[7]);K(mu_.outputs[2],b.inputs['Base Color'])   # blotches and freckles
for m in bpy.data.materials:
    b=m.use_nodes and m.name.startswith('Eyes') and next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if b:
        N=m.node_tree;b.inputs['Specular IOR Level'].default_value=.30;[N.links.remove(l) for l in list(b.inputs['Roughness'].links)];b.inputs['Roughness'].default_value=.10
        x=N.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[7].default_value=(.33,.31,.29,1);L_=b.inputs['Base Color'].links
        if L_:N.links.new(L_[0].from_socket,x.inputs[6])
        else:x.inputs[6].default_value=b.inputs['Base Color'].default_value
        N.links.new(x.outputs[2],b.inputs['Base Color'])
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
        w=SS(C.z-.215,C.z-.15,V_[i].z)*(1 if k_=='Shirt and tie' else .8);d2=min(d,.003+.13*d if k_=='Shirt and tie' else .009+.34*d);o.data.vertices[i].co=V_[i].lerp(q+(V_[i]-q)*(d2/d)+mathutils.Vector((0,0,-.012*w)),w)
o.data.update()
STY=dict(dusty=(.010,.020,(.105,.065,.030)),sparks=(.010,.021,(.012,.009,.007)),bull=(.006,.012,(.085,.040,.020)),rosie=(.008,.018,(.009,.007,.006)),doc=(.011,.023,(.040,.026,.015)))   # length at the sides, on top, colour
def grow():                                                 # hair as hair: 40000 strands from the skin, a soft hairline, some that will not lie down
    import numpy as np
    me=o.data;nm=os.path.basename(glb)[:-4];ls_,lt,col=STY[nm];rg=np.random.default_rng(len(nm)*7+ord(nm[0]));Vc=np.array([v.co[:] for v in me.vertices]);c=np.array(C);S=[]
    T_=[tuple(p.vertices) for p in me.polygons if mn.get(p.material_index)=='Skin' and p.center.z>C.z-.09];T_=np.array([t for q in T_ for t in ((q[0],q[1],q[2]),)+(((q[0],q[2],q[3]),) if len(q)>3 else ())]);A,B_,D_=Vc[T_[:,0]],Vc[T_[:,1]],Vc[T_[:,2]];nn=np.cross(B_-A,D_-A);ar=np.linalg.norm(nn,axis=1);nn/=ar[:,None]+1e-12
    k=rg.choice(len(T_),260000,p=ar/ar.sum());u,v=rg.random(260000),rg.random(260000);f=u+v>1;u[f],v[f]=1-u[f],1-v[f];P_=A[k]+(B_-A)[k]*u[:,None]+(D_-A)[k]*v[:,None];N_=nn[k];q=P_-c;ax=c+np.array([0,.085,0]);d=P_-ax;ph=np.degrees(np.abs(np.arctan2(d[:,0],-d[:,1])));N_[(N_*(P_-ax)).sum(1)<0]*=-1
    line=np.interp(ph,[0,22,38,50,62,74,84,96,108,125,180],[.060,.060,.050,.052,.026,.004,-.004,.020,-.006,-.036,-.052] if nm!='bull' else [.072,.070,.058,.056,.030,.004,-.004,.020,-.006,-.036,-.052])
    e=q[:,2]-line+rg.normal(0,.0022,len(q))+.0018*np.sin(d[:,0]*420);ear=(np.abs(q[:,0])>.074)&(ph>72)&(ph<118)&(q[:,2]<.030);ok=(e>0)&~ear&(rg.random(len(q))<np.clip(.25+e/.012,0,1));ix=np.flatnonzero(ok)[:42000];top=np.clip((q[:,2]-.045)/.045,0,1)
    for i in ix:
        w=np.linspace(0,1,7)[:,None];n_=N_[i];t=top[i];L_=(ls_*.45+(ls_*.55)*min(1,e[i]/.03))*(1-t)+lt*t;L_*=rg.uniform(.7,1.12);fly=rg.random()<.022
        if nm=='rosie':a=rg.uniform(0,6.28);h=rg.uniform(.0011,.0021);tn=np.cross(n_,[.3,.2,1]);tn/=np.linalg.norm(tn);bt=np.cross(n_,tn);w=np.linspace(0,1,11)[:,None];pt=P_[i]+n_*L_*w+(tn*np.cos(a+w*11)+bt*np.sin(a+w*11))*h*w**.5+rg.normal(0,.0005,(11,3))*w
        else:
            pa=(d[i,0]+.034+.0025*np.sin(d[i,1]*160)+rg.normal(0,.0035))/.007;comb=np.array([.78*np.tanh(pa)+(.35 if abs(pa)<1 else 0),-.35,.05])*t+np.array([0,.25,-1.])*(1-t);comb=comb-n_*(comb@n_);comb/=np.linalg.norm(comb)+1e-6;dr=comb*(1-.25*t)+n_*((.55*t+.09+.25*np.exp(-pa*pa)*t)*(1.7 if fly else 1))+rg.normal(0,.13+.2*fly,3);dr/=np.linalg.norm(dr);pt=P_[i]+dr*L_*w+comb*L_*.35*w**2-n_*L_*.14*w**2*t
        S.append((pt,rg.uniform(.8,1.25)*.000085,rg.uniform(.65,1.5)))
    M_=[p for p in me.polygons if mn.get(p.material_index)=='Skin details' and p.center.z<C.z-.03 and bv.find_nearest(p.center)[3]>.0022] if nm in('sparks','bull') else []
    if M_:
        cc=np.array([p.center[:] for p in M_]);
        for i in rg.integers(0,len(cc),9000):
            p0=cc[i]+rg.normal(0,.0010,3);sx=np.sign(p0[0]-C.x) or 1;dr=np.array([sx*(.25+abs(p0[0]-C.x)*22),-.30,-1.])+rg.normal(0,.16,3);dr/=np.linalg.norm(dr);w=np.linspace(0,1,5)[:,None];L_=rg.uniform(.0035,.0065);S.append((p0+dr*L_*w+np.array([0,.4,0])*L_*w**2,.000085,rg.uniform(.6,1.5)))
    E_=np.array([p.center[:] for p in me.polygons if mn.get(p.material_index)=='Eyebrows'])
    if len(E_):
        for i in rg.integers(0,len(E_),1500):
            p0=E_[i]+rg.normal(0,(.0012,.0004,.0009));sx=np.sign(p0[0]-C.x) or 1;u_=np.clip((abs(p0[0]-C.x)-.015)/.035,0,1);dr=np.array([sx*(.55+.5*u_),-.25,.75-1.0*u_])+rg.normal(0,.2,3);dr/=np.linalg.norm(dr);w=np.linspace(0,1,5)[:,None];L_=rg.uniform(.0035,.0070);S.append((p0-dr*L_*.4+dr*L_*w+np.array([0,.2,0])*L_*w**2,.00006,rg.uniform(.5,1.2)))
    cu=bpy.data.hair_curves.new('h');cu.add_curves([len(x[0]) for x in S]);cu.points.foreach_set('position',np.concatenate([x[0] for x in S]).astype('f').ravel());at=cu.attributes.get('radius') or cu.attributes.new('radius','FLOAT','POINT');at.data.foreach_set('value',np.concatenate([np.linspace(1,.35,len(x[0]))*x[1] for x in S]).astype('f'));at=cu.attributes.new('c','FLOAT','CURVE');at.data.foreach_set('value',np.array([x[2] for x in S],'f'))
    m=bpy.data.materials.new('strand');m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.42;b.inputs['Specular IOR Level'].default_value=.45;a=t.nodes.new('ShaderNodeAttribute');a.attribute_name='c';x=t.nodes.new('ShaderNodeVectorMath');x.operation='SCALE';x.inputs[0].default_value=col;t.links.new(a.outputs['Fac'],x.inputs['Scale']);t.links.new(x.outputs[0],b.inputs['Base Color']);cu.materials.append(m);sc.collection.objects.link(bpy.data.objects.new('h',cu))
    import bmesh                                            # the modelled cap goes
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.delete(bm,geom=[f for f in bm.faces if mn.get(f.material_index) in('Hair','Short hair','Eyebrows') or (mn.get(f.material_index)=='Skin details' and f.calc_center_median().z>C.z+.03)],context='FACES');bm.to_mesh(me);bm.free();print('STRANDS',len(S))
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
    grow()
    for m in o.data.materials:
        if m and m.name.startswith('Shirt and tie'):cloth(m,(.50,.55,.49))      # AG 415, the grey-green shirt of the green uniform
        if m and m.name.startswith('Suit jacket'):cloth(m,(.62,.64,.60))
    bvj=BVHTree.FromPolygons([v.co for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons if mn.get(p.material_index)=='Suit jacket']);br=bpy.data.materials.new('brass');br.use_nodes=True;b=br.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.42,.31,.13,1);b.inputs['Metallic'].default_value=1;b.inputs['Roughness'].default_value=.5
    for sx in(-1,1):                                        # collar discs, 1 inch
        H_=[bvj.ray_cast(mathutils.Vector((C.x+sx*.083+.011*math.cos(a),-1,C.z-.215+.011*math.sin(a))),mathutils.Vector((0,1,0)))[0] for a in(0,1,2,3,4,5)];H_=[h.y for h in H_ if h]
        if not H_:continue
        n_=mathutils.Vector((sx*.22,-1,.20)).normalized();q_=n_.to_track_quat('Z','Y').to_euler();p_=mathutils.Vector((C.x+sx*.083,min(H_)-.003,C.z-.215))
        bpy.ops.mesh.primitive_cylinder_add(radius=.0115,depth=.003,vertices=48,location=p_,rotation=q_);bpy.context.object.data.materials.append(br);bpy.ops.mesh.primitive_torus_add(major_radius=.0112,minor_radius=.0012,location=p_+n_*.0018,rotation=q_);bpy.context.object.data.materials.append(br)
    h=BVHTree.FromPolygons([v.co for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons if mn.get(p.material_index)=='Shirt and tie']).ray_cast(mathutils.Vector((C.x,-1,C.z-.236)),mathutils.Vector((0,1,0)))[0]
    if h:                                                   # the model ties no knot
        tm=bpy.data.materials.new('knot');tm.use_nodes=True;b=tm.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.012,.012,.013,1);b.inputs['Roughness'].default_value=.8
        def slab(rows,y):
            V=[];n=len(rows)
            for z,w in rows:V+=[(C.x+w*math.sin(a),y-.010*math.cos(a)*(w/.02)**.5,C.z+z) for a in [(-1+2*i/12)*1.45 for i in range(13)]]
            me=bpy.data.meshes.new('k');me.from_pydata(V,[],[(r_*13+i,r_*13+i+1,r_*13+i+14,r_*13+i+13) for r_ in range(n-1) for i in range(12)]);me.materials.append(tm);k=bpy.data.objects.new('k',me);sc.collection.objects.link(k)
            for p in me.polygons:p.use_smooth=True
            k.modifiers.new('s','SUBSURF').render_levels=2
        slab([(-.1690,.0150),(-.1705,.0168),(-.184,.0160),(-.198,.0122),(-.2045,.0104),(-.2055,.0090)],h.y-.002)
def area(n,loc,size,e,col):
    l=bpy.data.lights.new(n,'AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new(n,l);o.location=C+mathutils.Vector(loc);o.rotation_euler=(C-o.location).to_track_quat('-Z','Y').to_euler();sc.collection.objects.link(o);o.visible_glossy=n in('key','rim')
if army:area('key',(-.55,-1.45,.42),.75,34,(1,.98,.95));area('fill',(.75,-1.5,.12),1.1,17,(1,1,1));area('low',(0,-1.2,-.75),.9,5,(1,1,1));area('rim',(.6,.9,.8),.5,11,(1,1,1))
else:area('key',(-.70,-1.2,.55),.55,34,(1,.96,.9));area('fill',(1.0,-1.3,.1),1.2,9,(1,1,1));area('rim',(.6,.9,.8),.4,14,(1,1,1))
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
c.dof.use_dof=True;c.dof.focus_distance=(C-co.location).length-.07;c.dof.aperture_fstop=16
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.02,.022,1)
r=sc.render;r.engine='CYCLES';sc.cycles.samples=sm;sc.cycles.use_denoising=True;sc.cycles.device='CPU';r.threads_mode='FIXED';r.threads=2;r.resolution_x=sz;r.resolution_y=int(sz*1.25);sc.view_settings.view_transform='AgX';r.filepath=out;bpy.ops.render.render(write_still=True)
