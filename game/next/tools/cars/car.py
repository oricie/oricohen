# One true car model made ready for the street: python -I car.py <item> <file.glb> <out dir> [n: only the shape, no maps]
# wheel and corolla come from the same file (2b30faa6...), crown from a0feb719..., carry from 5c0007c0... (Objaverse uids); order: car.py for each, then pack.py, then look at it with look.js
# The half with the driver (left and right share it), two weights, two maps: colour, and normal with shade. Blender: front -y, up z.
import bpy,bmesh,sys,os,re,math,random,numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
item,src,out=sys.argv[1:4];os.makedirs(out,exist_ok=True);SHAPE=len(sys.argv)>4
# classes: 0 paint, 1 paint over the side moulding, 2 matt, 3 chrome, 4 gloss trim, 5 front lamp, 6 rear lamp, 12 glass, 20 inside a lamp (seen in the maps only)
C={'crown':dict(L=4.69,W=1.745,H=1.41,rz0=.155,wb=(-1.13,.93),near=11500,far=640,body='main_body',split='moulding',keep=lambda p:p[2]>.155,
    map=[('main_body_colour',0),('^crome$',3),('kaca',3),('GLASSS',12),('glass_lamp',99),('glass_refl|brake|sign|reflektor|Material(\\.00[0-5])?$',20),('radiator|Material.008',2)]),
 'corolla':dict(L=4.135,W=1.635,H=1.385,near=10000,far=640,body='^body$',map=[('^body$',0),('black_glossy',2),('chrome',3),('mirror',3),('^glass$',12),('headlights',99),('sign|stoplamp|bohlam',20),('underbody',2)]),
 'carry':dict(L=3.195,W=1.395,H=1.78,near=12000,far=640,body='S_Boya',map=[('S_Boya',0),('^Black|13_|Gray',2),('Chrome|mirror',3),('Material_326',12),('Lights',5),('Signal|10_',5),('Stop',6)]),
 'wheel':dict(wheel='velg|^material$',near=1500,far=90,map=[('velg',3),('^material$',2)]),
 'wheelc':dict(wheel='Tires|Rims',near=1500,far=90,map=[('Tires',2),('Rims',3)])}[item]
COL={0:(1,1,1),1:(1,1,1),2:(.035,.036,.038),3:(.78,.79,.80),4:(.02,.02,.022),12:(.02,.022,.025)}
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;bpy.ops.import_scene.gltf(filepath=src);bpy.context.view_layer.update()
# ---- everything into one list of triangles
V=[];T=[];K=[];MN=[];UVs=[];n0=0;mats=[]
for o in s.objects:
    if o.type!='MESH':continue
    me=o.data;me.calc_loop_triangles();nv=len(me.vertices);co=np.empty(nv*3,'f');me.vertices.foreach_get('co',co);M=np.array(o.matrix_world);co=co.reshape(-1,3)@M[:3,:3].T+M[:3,3]
    nt=len(me.loop_triangles);t=np.empty(nt*3,'i');me.loop_triangles.foreach_get('vertices',t);mi=np.empty(nt,'i');me.loop_triangles.foreach_get('material_index',mi);tl=np.empty(nt*3,'i');me.loop_triangles.foreach_get('loops',tl)
    if np.linalg.det(M[:3,:3])<0:t=t.reshape(-1,3)[:,::-1].ravel();tl=tl.reshape(-1,3)[:,::-1].ravel()
    u=np.zeros((len(me.loops),2),'f')
    if me.uv_layers:a=np.empty(len(me.loops)*2,'f');me.uv_layers[0].uv.foreach_get('vector',a);u=a.reshape(-1,2)
    for m in me.materials:
        if m and m.name not in mats:mats.append(m.name)
    g=np.array([mats.index(m.name) if m else -1 for m in me.materials] or [-1]);V.append(co);T.append(t.reshape(-1,3)+n0);MN.append(g[mi]);UVs.append(u[tl].reshape(-1,3,2));n0+=nv
V=np.concatenate(V).astype('d');T=np.concatenate(T);MN=np.concatenate(MN);UV=np.concatenate(UVs)
cls=np.full(len(T),-1)
for i,m in enumerate(mats):
    for r,k in C['map']:
        if re.search(r,m):cls[MN==i]=k;break
colr=np.array([COL.get(k,(.5,.5,.5)) for k in cls]);imgs={m.name:next((n.image for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image),None) for m in bpy.data.materials if m.node_tree}
base={m.name:(next((list(n.inputs['Base Color'].default_value)[:3] for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),(.5,.5,.5)) if m.node_tree else (.5,.5,.5)) for m in bpy.data.materials}
for i,m in enumerate(mats):
    q=MN==i
    if not q.any():continue
    k=cls[q][0];im=imgs.get(m)
    if k in(20,5,6):colr[q]=base[m]
    if im and k in(5,6) or im and m=='Tires':
        w,h=im.size;p=np.array(im.pixels[:],'f').reshape(h,w,-1)[...,:3]**2.2;c=UV[q].mean(1);colr[q]=p[(c[:,1]%1*h).astype(int)%h,(c[:,0]%1*w).astype(int)%w]
ok=cls>=0
WH='wheel' in C
# ---- level it, front to -y, true size
if 'wheel' in C:
    if item=='wheelc':
        w=V[np.unique(T[ok])][:,:2];best=(1e18,0)   # the car stands turned
        for a in np.arange(-60,60,.25):
            r=math.radians(a);e=w@np.array([[math.cos(r),-math.sin(r)],[math.sin(r),math.cos(r)]]).T;d=e.max(0)-e.min(0);best=min(best,(d[0]*d[1],a))
        r=math.radians(best[1]);V=V@np.array([[math.cos(r),-math.sin(r),0],[math.sin(r),math.cos(r),0],[0,0,1]]).T
    P=V[T[ok]].reshape(-1,3);c=(P.min(0)+P.max(0))/2;print('wheels',np.round(P.min(0),2),np.round(P.max(0),2))
    q=V[T].mean(1);ok&=(q[:,0]<c[0])&(q[:,1]>c[1]);P=V[T[ok]].reshape(-1,3);c=(P.min(0)+P.max(0))/2;k=.60/(P[:,2].max()-P[:,2].min());V=(V-c)*k;P=V[T[ok]].reshape(-1,3);print('wheel size',np.round(P.max(0)-P.min(0),3))
else:
    P=V[np.unique(T[cls==0])];xy=P[:,:2];best=(1e18,0)
    for a in np.arange(-45,45,.25):
        r=math.radians(a);R=np.array([[math.cos(r),-math.sin(r)],[math.sin(r),math.cos(r)]]);e=xy@R.T;d=e.max(0)-e.min(0);best=min(best,(d[0]*d[1],a))
    a=best[1] if item=='carry' else 0
    def rot(a):
        r=math.radians(a);return np.array([[math.cos(r),-math.sin(r),0],[math.sin(r),math.cos(r),0],[0,0,1]])
    V=V@rot(a).T;P=V[np.unique(T[cls==0])];d=P.max(0)-P.min(0)
    if d[0]>d[1]:V=V@rot(90).T
    if item=='carry':
        f=V[T[np.array([mats[i]=='Lights' if i>=0 else False for i in MN])]].reshape(-1,3).mean(0);m=V[np.unique(T[cls==0])].mean(0)
        if f[1]>m[1]:V=V@rot(180).T
    B=V[np.unique(T[np.isin(cls,(0,2))])];A=V[np.unique(T[cls==0])];cx=(A[:,0].min()+A[:,0].max())/2;L=B[:,1].max()-B[:,1].min();k=C['L']/L
    cy=(B[:,1].max()+B[:,1].min())/2;V=(V-[cx,cy,0])*k
    wv=[i for i,m in enumerate(mats) if re.search('black_rubber|^material$|Tires',m)]
    w=V[np.unique(T[np.isin(MN,wv)])];g=w[:,2].min();f=w[w[:,1]<0];r=w[w[:,1]>0];print('AXLES',round((f[:,1].min()+f[:,1].max())/2,3),round((r[:,1].min()+r[:,1].max())/2,3),'wheel r',round((r[:,2].max()-g)/2,3),'scale',round(k,4))
    V[:,2]-=g;A=V[np.unique(T[cls==0])];print('SIZE before',np.round(A.max(0)-A.min(0),3),'top',round(A[:,2].max(),3),'low',round(A[:,2].min(),3))
    if item=='crown':V[:,2]+=.055
    sx=C['W']/(A[:,0].max()-A[:,0].min())
    if item in('corolla','carry'):V[:,0]*=sx
    top=V[np.unique(T[cls==0])][:,2].max();V[:,2]*=C['H']/top;print('stretch',round(sx,3),round(C['H']/top,3))
if item=='crown': # the tuner's parts go: wide arches, chrome on them, lip
    ctr=V[T].mean(1)
T,cls,colr,MNk=T[ok],cls[ok],colr[ok],MN[ok]
for o in list(s.objects):bpy.data.objects.remove(o)
me=bpy.data.meshes.new('hi');me.from_pydata(V.tolist(),[],T.tolist());bm=bmesh.new();bm.from_mesh(me);kl=bm.faces.layers.int.new('k');ml=bm.loops.layers.float_color.new('m');cl=bm.loops.layers.float_color.new('c');bm.faces.ensure_lookup_table()
for f in bm.faces:
    i=f.index;f[kl]=int(cls[i]);c=(*colr[i],1)
    k=f[kl];c2=(k in(0,1),k in(5,6,20,99),k==3,1)
    for l in f.loops:l[cl]=c;l[ml]=c2
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');e=.0004;bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=e);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
def islands(faces,same=False):
    seen=set();R=[]
    for f in faces:
        if f in seen:continue
        st=[f];seen.add(f);q=[]
        while st:
            a=st.pop();q.append(a)
            for ed in a.edges:
                for b in ed.link_faces:
                    if b not in seen and not(same and b[kl]!=a[kl]):seen.add(b);st.append(b)
        R.append(q)
    return R
dead=[]
if 'wheel' not in C:
    for q in islands(bm.faces,True):
        co=[v.co for f in q for v in f.verts];lo=[min(c[i] for c in co) for i in range(3)];hi=[max(c[i] for c in co) for i in range(3)];k=q[0][kl];X=max(abs(lo[0]),abs(hi[0]));one=lo[0]*hi[0]>0;yl=hi[1]-lo[1]
        if item=='crown':
            if one and X>.83 and hi[2]<.80 and yl<1.05 and lo[2]<.40:dead+=q   # the tuner's wide arches and the chrome on them
            elif one and X>.84 and lo[2]>.85 and k in(0,1,3):
                for f in q:f[kl]=11 if k!=3 else 10
            elif k in(0,2) and hi[1]<-1.9 and hi[2]<.80 and lo[2]>.50 and X<.5: # the grille's bars
                for f in q:
                    f[kl]=3
                    for l in f.loops:l[cl]=(.42,.43,.44,1);l[ml]=(0,0,1,1)
        if item=='carry':
            if one and hi[2]<.60 and min(abs(lo[1]+.762),abs(hi[1]+.762),abs(lo[1]-.893),abs(hi[1]-.893))<.33 and yl<.62 and lo[2]<.25 and hi[2]-lo[2]>.1:dead+=q   # wheels left over, and flaps
            elif lo[1]<-1.45 and hi[1]<-1.2 and .68<lo[2] and hi[2]<.98 and hi[0]-lo[0]<.16 and X<.46:dead+=q   # letters, they would be mirrored
            elif X>.74 and hi[2]<.95 or hi[2]<.36:dead+=q
    print('tuner parts',len(dead));bmesh.ops.delete(bm,geom=dead,context='FACES')
if item=='crown':bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,.262),plane_no=(0,0,1),clear_inner=True)
# ---- only what is seen from outside
def outer(bm,turn=False):
    tree=BVHTree.FromBMesh(bm);random.seed(3);D=[]
    for i in range(44):
        z=.02+.98*(i+.5)/44;a=i*2.39996;r=math.sqrt(1-z*z);D.append(Vector((r*math.cos(a),r*math.sin(a),z)))
    D+=[Vector((math.cos(a),math.sin(a),-.10)).normalized() for a in np.arange(0,6.28,.5)];dead=[]
    for f in bm.faces:
        c=f.calc_center_median();n=f.normal.copy();see=0
        for d in D:
            s=1 if d.dot(n)>0 else -1
            if abs(d.dot(n))<.04:continue
            o=c+n*(s*.0012)
            if d.z<0 and o.z<.25:continue
            if tree.ray_cast(o,d)[0] is None:
                see+=s
                if not turn or abs(see)>5:break
        if turn and see<0:f.normal_flip()
        if not see:dead.append(f)
    return dead
outer(bm,True);bm.normal_update()   # every skin faces the street
hi=bpy.data.meshes.new('hi2');bm.to_mesh(hi);HI=bpy.data.objects.new('HI',hi);s.collection.objects.link(HI)
lo=bm.copy();kl=lo.faces.layers.int['k']
d=outer(lo);print('hidden',len(d),'of',len(lo.faces));bmesh.ops.delete(lo,geom=d,context='FACES')
# small torn scraps
bmesh.ops.delete(lo,geom=[f for q in islands(lo.faces) if sum(f.calc_area() for f in q)<(4e-5 if 'wheel' in C else 1.2e-4) for f in q],context='FACES')
if 'wheel' not in C:bmesh.ops.bisect_plane(lo,geom=lo.verts[:]+lo.edges[:]+lo.faces[:],plane_co=(0,0,0),plane_no=(1,0,0),clear_outer=True,dist=1e-5)
if C.get('split'):bmesh.ops.bisect_plane(lo,geom=lo.verts[:]+lo.edges[:]+lo.faces[:],plane_co=(0,0,.578),plane_no=(0,0,1),dist=1e-4)
if item=='crown':
    g=[f for f in lo.faces if f.calc_center_median().y<-1.95 and .50<f.calc_center_median().z<.735 and f.calc_center_median().x>-.40 and f[kl] in(0,2,3)];print('grille',len(g),[round(min(v.co[i] for f in g for v in f.verts),3) for i in range(3)],[round(max(v.co[i] for f in g for v in f.verts),3) for i in range(3)])
for f in lo.faces:
    k=f[kl];y=f.calc_center_median().y
    if k in(99,20):f[kl]=5 if y<0 else 6
    if k==0 and C.get('split') and f.calc_center_median().z>.578:f[kl]=1
def put(bm,name):
    m=bpy.data.meshes.new(name);bm.to_mesh(m);o=bpy.data.objects.new(name,m);s.collection.objects.link(o)
    for k in range(13):m.materials.append(bpy.data.materials.get('k%d'%k) or bpy.data.materials.new('k%d'%k))
    a=np.empty(len(m.polygons),'i');m.attributes['k'].data.foreach_get('value',a);m.polygons.foreach_set('material_index',a.clip(0,12));return o
def act(o):bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
LO=put(lo,'LO');act(LO);m=LO.modifiers.new('t','TRIANGULATE');bpy.ops.object.modifier_apply(modifier='t')
def thin(o,n,w):
    act(o);k=len(o.data.polygons)
    if k<=n:return
    g=o.vertex_groups.new(name='w');a=o.data
    # edges between materials and the centre line are held
    bm=bmesh.new();bm.from_mesh(a);hold=[v.index for v in bm.verts if any(e.is_boundary for e in v.link_edges) or len({f.material_index for f in v.link_faces})>1];bm.free();g.add(hold,1,'REPLACE')
    m=o.modifiers.new('d','DECIMATE');m.ratio=n/k;m.use_collapse_triangulate=True;m.vertex_group='w';m.invert_vertex_group=True;m.vertex_group_factor=w;bpy.ops.object.modifier_apply(modifier='d')
    b=bmesh.new();b.from_mesh(a);bmesh.ops.dissolve_degenerate(b,edges=b.edges,dist=1e-5);bmesh.ops.triangulate(b,faces=b.faces);b.to_mesh(a);b.free()
print('shell',len(LO.data.polygons));thin(LO,C['near'],.6);print('NEAR',len(LO.data.polygons))
for p in LO.data.polygons:p.use_smooth=True
act(LO);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.003,area_weight=.3);bpy.ops.uv.pack_islands(margin=.0035,rotate=True,rotate_method='CARDINAL');bpy.ops.object.mode_set(mode='OBJECT')
bpy.ops.mesh.customdata_custom_splitnormals_clear() if LO.data.has_custom_normals else 0
try:bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
except Exception as x:print(x)
def dump(o,f):
    m=o.data;m.calc_loop_triangles();n=len(m.loop_triangles);P=np.empty(len(m.vertices)*3,'f');m.vertices.foreach_get('co',P);P=P.reshape(-1,3);N=np.empty(len(m.loops)*3,'f');m.corner_normals.foreach_get('vector',N);N=N.reshape(-1,3);U=np.empty(len(m.loops)*2,'f');m.uv_layers[0].uv.foreach_get('vector',U);U=U.reshape(-1,2)
    t=np.empty(n*3,'i');m.loop_triangles.foreach_get('vertices',t);l=np.empty(n*3,'i');m.loop_triangles.foreach_get('loops',l);k=np.empty(n,'i');m.loop_triangles.foreach_get('material_index',k);np.savez(f,p=P[t],n=N[l],u=U[l],k=np.repeat(k,3));print(f[-12:],n,'classes',dict(zip(*[a.tolist() for a in np.unique(k,return_counts=True)])))
dump(LO,out+f'/{item}0.npz')
def unwrap(o):
    act(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.006,area_weight=.3);bpy.ops.uv.pack_islands(margin=.008,rotate=True,rotate_method='CARDINAL');bpy.ops.object.mode_set(mode='OBJECT')
# far: one closed sheet, laid over the near one from a line along the middle; what each spot is made of stands in the map
if WH:
    c=[(0,.30,.0)];n=14;a=[(math.cos(i/n*2*math.pi),math.sin(i/n*2*math.pi)) for i in range(n)];w=.115;P=[(-w,0,0)]+[(-w*.9,.27*x,.27*y) for x,y in a]+[(-w*.75,.30*x,.30*y) for x,y in a]+[(w*.8,.30*x,.30*y) for x,y in a]
    F=[(0,1+(i+1)%n,1+i) for i in range(n)]+[(1+k*n+i,1+k*n+(i+1)%n,1+(k+1)*n+(i+1)%n,1+(k+1)*n+i) for k in range(2) for i in range(n)]
else:
    lb=bmesh.new();lb.from_mesh(LO.data);tr=BVHTree.FromBMesh(lb);y0=min(v.co.y for v in lb.verts);y1=max(v.co.y for v in lb.verts);zc=.56 if item!='carry' else .70;low=min(v.co.z for v in lb.verts if abs(v.co.y)<.3);NY,NA=220,56;th0=math.atan2(low-zc,C['W']/2);P=[];F=[]
    for i in range(NY+1):
        u=i/NY;y=y0+.006+(y1-y0-.012)*u;row=[]
        for j in range(NA+1):
            th=th0+(math.pi/2-th0)*j/NA;d=Vector((-math.cos(th),0,math.sin(th)));o=Vector((0,y,zc));h=tr.ray_cast(o+d*2.2,-d,2.2)[0];q=(h-o).length if h else 0;e=(C['W']/2-.035)/max(math.cos(th),.01)
            if d.z<.1 and y0+.30<y<y1-.30:q=max(q,min(e,C['W']/2*1.25))
            row.append(q)
        for j in range(1,NA):row[j]=min(row[j],max(row[j-1],row[j+1])+.004)
        for j,q in enumerate(row):
            th=th0+(math.pi/2-th0)*j/NA;P.append((-math.cos(th)*q if j<NA else 0,y,zc+math.sin(th)*q))
    w=NA+1;F=[(i*w+j,i*w+j+1,(i+1)*w+j+1,(i+1)*w+j) for i in range(NY) for j in range(NA)]
    for i,s_ in ((0,1),(NY,-1)):
        P.append((0,P[i*w][1],zc));c=len(P)-1;F+=[(c,i*w+j+1,i*w+j)[::s_] for j in range(NA)]
fm=bpy.data.meshes.new('FA');fm.from_pydata(P,[],F);b=bmesh.new();b.from_mesh(fm);bmesh.ops.remove_doubles(b,verts=b.verts,dist=.0005);b.to_mesh(fm);b.free();FA=bpy.data.objects.new('FA',fm);s.collection.objects.link(FA)
for k in range(13):fm.materials.append(bpy.data.materials['k%d'%k])
if not WH:
    act(FA);m=FA.modifiers.new('d','DECIMATE');m.ratio=C['far']/sum(len(p.vertices)-2 for p in fm.polygons);bpy.ops.object.modifier_apply(modifier='d')
b=bmesh.new();b.from_mesh(fm);bmesh.ops.recalc_face_normals(b,faces=b.faces)
if sum(f.calc_center_median().x*f.normal.x*f.calc_area() for f in b.faces)<0:bmesh.ops.reverse_faces(b,faces=b.faces)
b.to_mesh(fm);b.free()
def unwrap(o):
    act(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.006,area_weight=.3);bpy.ops.uv.pack_islands(margin=.008,rotate=True,rotate_method='CARDINAL');bpy.ops.object.mode_set(mode='OBJECT')
unwrap(FA);bpy.ops.object.shade_smooth_by_angle(angle=math.radians(50));dump(FA,out+f'/{item}1.npz')
FA.hide_render=True;s.render.engine='CYCLES';s.render.threads_mode='FIXED';s.render.threads=4
if not SHAPE:
    RES=384 if 'wheel' in C else 1344;SS=1
    def mat(mode):
        m=bpy.data.materials.new(mode);m.use_nodes=True;t=m.node_tree;N=t.nodes;N.clear();o=N.new('ShaderNodeOutputMaterial');e=N.new('ShaderNodeEmission');t.links.new(e.outputs[0],o.inputs[0])
        if mode in('col','msk'):a=N.new('ShaderNodeVertexColor');a.layer_name=mode[0];t.links.new(a.outputs[0],e.inputs[0])
        else:a=N.new('ShaderNodeAmbientOcclusion');a.samples=24;a.inputs['Distance'].default_value=.45;t.links.new(a.outputs['AO'],e.inputs[0])
        return m
    # lamps in the colour map: what stands behind the lens
    H2=HI.copy();H2.data=HI.data.copy();s.collection.objects.link(H2);b=bmesh.new();b.from_mesh(H2.data);k=b.faces.layers.int['k'];bmesh.ops.delete(b,geom=[f for f in b.faces if f[k]==99],context='FACES');b.to_mesh(H2.data);b.free()
    gp=bpy.data.meshes.new('g');gp.from_pydata([(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[],[(0,1,2,3)]);G=bpy.data.objects.new('G',gp);G.location.z=-9 if WH else 0;s.collection.objects.link(G)
    bpy.context.view_layer.update()
    for p in HI.data.polygons:p.use_smooth=True
    act(HI);bpy.ops.object.shade_smooth_by_angle(angle=math.radians(35))
    LOW=LO
    def bake(hi,kind,mode,cage,dist,smp,LO=LO,RES=RES):
        im=bpy.data.images.new(mode or kind,RES,RES,float_buffer=True,is_data=True)
        for m in LO.data.materials:
            m.use_nodes=True;t=m.node_tree;n=t.nodes.get('T') or t.nodes.new('ShaderNodeTexImage');n.name='T';n.image=im;t.nodes.active=n
        if mode:hi.data.materials.clear();hi.data.materials.append(mat(mode))
        LO.hide_render=False
        for q in(HI,H2,LOW,FA):on=q in(hi,LO);q.hide_render=not on;q.location.z=0 if on else -40;q.hide_set(False)
        bpy.context.view_layer.update();bpy.ops.object.select_all(action='DESELECT');hi.hide_set(False);hi.select_set(True);LO.select_set(True);bpy.context.view_layer.objects.active=LO;s.cycles.samples=smp
        bpy.ops.object.bake(type=kind,use_selected_to_active=True,cage_extrusion=cage,max_ray_distance=dist,margin=6,normal_space='TANGENT');a=np.array(im.pixels[:],'f').reshape(RES,RES,4);return a
    c=.004 if 'wheel' in C else .012
    N=bake(HI,'NORMAL',None,c,c*2.6,4);A=bake(HI,'EMIT','ao',c,c*2.6,10);K0=bake(H2,'EMIT','col',c,.0 if 'wheel' in C else .16,4)
    R1=128 if WH else 448;c,d=(.02,.05) if WH else (.05,.17);A1=bake(HI,'EMIT','ao',c,d,10,FA,R1);M1=bake(HI,'EMIT','msk',c,d,6,FA,R1);K1=bake(H2,'EMIT','col',c,d+(0 if WH else .1),6,FA,R1)
    np.savez_compressed(out+f'/{item}m1.npz',n=M1[...,:3].astype('f2'),a=A1[...,0].astype('f2'),c=K1[...,:3].astype('f2'),w=K1[...,3].astype('f2'))
    # shade once more from the light model itself: skins laid double are black in the full one
    im=bpy.data.images.new('self',RES,RES,float_buffer=True,is_data=True);
    for q in(HI,H2,FA):q.hide_render=True;q.location.z=-40
    LO.hide_render=False;LO.location.z=0
    for m in LO.data.materials:
        n=m.node_tree;n.nodes['T'].image=im;n.nodes.active=n.nodes['T'];o=next(x for x in n.nodes if x.type=='OUTPUT_MATERIAL');a=n.nodes.new('ShaderNodeAmbientOcclusion');a.samples=24;a.inputs['Distance'].default_value=.45;e=n.nodes.new('ShaderNodeEmission');n.links.new(a.outputs['AO'],e.inputs[0]);n.links.new(e.outputs[0],o.inputs[0])
    act(LO);s.cycles.samples=10;bpy.ops.object.bake(type='EMIT',use_selected_to_active=False,margin=6);Z=np.array(im.pixels[:],'f').reshape(RES,RES,4)[...,0];A[...,0]=np.where(A[...,0]<.12,Z,np.minimum(A[...,0],Z*1.15))
    for m in LO.data.materials:m.node_tree.links.new(next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED').outputs[0],next(x for x in m.node_tree.nodes if x.type=='OUTPUT_MATERIAL').inputs[0])
    np.savez_compressed(out+f'/{item}m.npz',n=N[...,:3].astype('f2'),a=A[...,0].astype('f2'),c=K0[...,:3].astype('f2'),w=K0[...,3].astype('f2'))
# ---- pictures to look at
for o in s.objects:o.hide_render=o.name not in('LO','FA')
LO.location=FA.location=(0,0,0);W=[]
for j,(o,x) in enumerate(((LO,0),(FA,0))):
    m=o.copy();m.scale=(-1,1,1);s.collection.objects.link(m);o.location.y=m.location.y=j*6 if 'wheel' not in C else j*.7;W.append(m)
TC={0:(.45,.02,.02),1:(.8,.75,.6),2:(.03,.03,.03),3:(.8,.8,.8),4:(.02,.02,.02),5:(.9,.9,.5),6:(.6,0,0),12:(.02,.03,.05)}
for k in range(13):
    m=bpy.data.materials['k%d'%k];m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF')
    if b:b.inputs['Base Color'].default_value=(*TC.get(k,(1,0,1)),1);b.inputs['Roughness'].default_value=.6 if k==2 else .15;b.inputs['Metallic'].default_value=k==3
w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.6,.7,.85,1);l=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN'));l.data.energy=3;l.rotation_euler=(.7,-.5,.2);s.collection.objects.link(l)
r=s.render;s.cycles.samples=14;s.cycles.use_denoising=True;s.cycles.max_bounces=3;r.resolution_x=640;r.resolution_y=400;s.view_settings.view_transform='Standard';cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));s.collection.objects.link(cam);s.camera=cam
q=.13 if 'wheel' in C else 1;ce=Vector(LO.data.vertices[0].co) if 'wheel' in C else Vector((0,0,.65))
for i,(v,t) in enumerate([((-4.2,-6,1.7),(0,0,0)),((4.2,6,1.9),(0,0,0)),((-5.5,.4,.6),(0,0,0)),((-4.2,-3.6,2.6),(0,6,0))]):
    p=ce+Vector(v)*q+Vector(t)*(q if 'wheel' in C else 1);cam.location=p;cam.rotation_euler=(ce+Vector(t)-p).to_track_quat('-Z','Y').to_euler();cam.data.angle=.62 if i<2 else .85;r.filepath=f'{out}/{item}_{i}.png';bpy.ops.render.render(write_still=True)
