# bv/bin/python -I scan.py <item> <model.glb> <out dir>: a real thing (scan or true model, free licence, see CREDITS) made ready for the game:
# set level, turned along its length, true size in metres, floor of the scan cut away, two meshes (near, far), three pictures: colour, slope (tangent space), and shade + roughness + metal -> <item>.npz, <item>.png, <item>-n.png, <item>-m.png
import bpy,sys,math,os,re
import numpy as np
from mathutils import Vector,Matrix
item,src,out=sys.argv[1:4];os.makedirs(out,exist_ok=True)
#        true size (axis, metres)  triangles near, far   picture  drop objects by material  floor
IT={'digger':dict(size=('z',2.72),tri=(60000,5000),px=2048,floor=1),
    'cub':dict(size=('len',1.80),tri=(52000,3000),px=2048),
    'van':dict(size=('len',3.195),tri=(46000,3000),px=1024,drop=('Zemin',)),
    'drum':dict(size=('z',.90),tri=(9000,700),px=1024,only=r'^(barrel|lid|lid clip|valve)\.002_'),
    'drum2':dict(size=('z',.90),tri=(9000,700),px=1024,only=r'^(barrel|lid|lid clip|valve)_'),
    'signal':dict(size=('z',6.99),tri=(9000,900),px=1024),'pole':dict(size=('z',11.6),tri=(16000,1100),px=1024,drop_name=('Nurbs',))}[item]
UP=('drum','drum2','signal','pole')   # stand upright already
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src);bpy.context.view_layer.update();s=bpy.context.scene
M=[o for o in s.objects if o.type=='MESH']
for o in list(M):
    m=o.material_slots[0].material.name if o.material_slots and o.material_slots[0].material else ''
    if any(k in o.name for k in IT.get('drop_name',())) or any(k in m for k in IT.get('drop',())) or (IT.get('only') and not re.match(IT['only'],o.name)) or len(o.data.polygons)==0:M.remove(o);bpy.data.objects.remove(o)
if item=='pole':   # the model has no pictures: spun concrete, galvanised steel, painted steel, porcelain, each with its own weather
    def mk(n,col,ro,me,spread,scale,streak=0,bump=0):
        m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;N=t.nodes;b=N['Principled BSDF'];L=t.links.new;tc=N.new('ShaderNodeNewGeometry');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(1,1,.06) if streak else (1,1,1);L(tc.outputs['Position'],mp.inputs[0])
        a=N.new('ShaderNodeTexNoise');a.inputs['Scale'].default_value=scale;a.inputs['Detail'].default_value=9;L(mp.outputs[0],a.inputs['Vector']);f=N.new('ShaderNodeTexNoise');f.inputs['Scale'].default_value=scale*9;f.inputs['Detail'].default_value=6;L(tc.outputs['Position'],f.inputs['Vector'])
        ad=N.new('ShaderNodeMath');ad.operation='MULTIPLY_ADD';L(a.outputs[0],ad.inputs[0]);ad.inputs[1].default_value=.65;hf=N.new('ShaderNodeMath');hf.operation='MULTIPLY';L(f.outputs[0],hf.inputs[0]);hf.inputs[1].default_value=.35;L(hf.outputs[0],ad.inputs[2])
        for k,(v0,v1) in dict(c=(tuple(x*(1-spread) for x in col),tuple(min(1,x*(1+spread)) for x in col)),r=((min(1,ro+.16),)*3,(max(0,ro-.14),)*3)).items():
            e=N.new('ShaderNodeValToRGB');e.color_ramp.elements[0].position=.34;e.color_ramp.elements[1].position=.66;e.color_ramp.elements[0].color=(*v0,1);e.color_ramp.elements[1].color=(*v1,1);L(ad.outputs[0],e.inputs[0]);L(e.outputs[0],b.inputs['Base Color' if k=='c' else 'Roughness'])
        b.inputs['Metallic'].default_value=me
        if bump:u=N.new('ShaderNodeBump');u.inputs['Strength'].default_value=bump;u.inputs['Distance'].default_value=.004;L(f.outputs[0],u.inputs['Height']);L(u.outputs[0],b.inputs['Normal'])
        return m
    con=mk('con',(.30,.29,.265),.86,0,.42,5,1,.55);gal=mk('gal',(.40,.41,.41),.50,.85,.30,11,0,.12);trf=mk('trf',(.36,.38,.37),.50,0,.24,7,1,.10);por=mk('por',(.62,.60,.55),.20,0,.18,9);brn=mk('brn',(.16,.07,.04),.22,0,.25,9);sw=mk('sw',(.22,.24,.24),.48,0,.25,7,1,.1)
    for o in M:
        n=o.name;o.data=o.data.copy();o.data.materials.clear();o.data.materials.append(con if n=='Circle__0' else por if n.startswith(('CERAMIC','Circle.014','Circle.027')) else trf if n.startswith('Circle.002') else sw if n.startswith('Plane.003') else brn if n.startswith(('Plane.008','Plane.014','Circle.009')) else gal)
for o in s.objects:o.select_set(False)
for o in M:
    w=o.matrix_world.copy();o.parent=None;o.matrix_world=w;o.data=o.data.copy();o.data.transform(w);o.matrix_world=Matrix();o.select_set(True)
    if len(o.data.uv_layers)>1:
        for l in list(o.data.uv_layers)[1:]:o.data.uv_layers.remove(l)
    if o.data.uv_layers:o.data.uv_layers[0].name='U'
bpy.context.view_layer.objects.active=M[0]
if len(M)>1:bpy.ops.object.join()
o=bpy.context.view_layer.objects.active;me=o.data
def V():a=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',a);return a.reshape(-1,3)
def SV(a):me.vertices.foreach_set('co',a.ravel());me.update()
v=V()
if IT.get('floor'):
    # plane of the ground: the plane through three low points that has the most points on it
    rg=np.random.default_rng(1);lo=v[v[:,2]<np.quantile(v[:,2],.35)];best=(0,None);tol=np.ptp(v[:,2])*.012
    for _ in range(1500):
        p=lo[rg.integers(0,len(lo),3)];n=np.cross(p[1]-p[0],p[2]-p[0]);l=np.linalg.norm(n)
        if l<1e-9:continue
        n/=l;n*=np.sign(n[2]) or 1
        if n[2]<.9:continue
        c=(np.abs((lo-p[0])@n)<tol).sum()
        if c>best[0]:best=(c,(n,p[0]))
    n,p=best[1];q=Vector(n).rotation_difference(Vector((0,0,1))).to_matrix();v=(v-p)@np.array(q).T;SV(v)
# along its length: the turn with the smallest box
b=min((np.ptp(v[:,:2]@np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]]),axis=0).prod(),a) for a in np.radians(np.arange(0,90,.5))) if item not in UP else (0,0)
a=b[1];v[:,:2]=v[:,:2]@np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]])
if item not in UP and np.ptp(v[:,0])>np.ptp(v[:,1]):v=np.stack([-v[:,1],v[:,0],v[:,2]],1)
z0=0 if IT.get('floor') else v[:,2].min();ax,L=IT['size'];k=L/((v[:,2].max()-z0) if ax=='z' else np.ptp(v[:,1]));v=(v-[0,0,z0])*k
if item not in('signal','pole'):v[:,:2]-=(v[:,:2].min(0)+v[:,:2].max(0))/2
SV(v)
if IT.get('floor'):
    import bmesh;bm=bmesh.new();bm.from_mesh(me);bmesh.ops.delete(bm,geom=[x for x in bm.verts if x.co.z<.045],context='VERTS')
    # crumbs of ground left by themselves
    bm.verts.ensure_lookup_table();seen=set();kill=[]
    for x in bm.verts:
        if x.index in seen:continue
        st=[x];seen.add(x.index);c=[]
        while st:
            y=st.pop();c.append(y)
            for e in y.link_edges:
                w=e.other_vert(y)
                if w.index not in seen:seen.add(w.index);st.append(w)
        if len(c)<400 and max(y.co.z for y in c)<.45:kill+=c
    bmesh.ops.delete(bm,geom=kill,context='VERTS');bm.to_mesh(me);bm.free();v=V();v[:,2]-=.045;v[:,:2]-=(v[:,:2].min(0)+v[:,:2].max(0))/2;SV(v)
HI=o.copy();HI.data=o.data.copy();s.collection.objects.link(HI);HI.select_set(False)
for p_ in HI.data.polygons:p_.use_smooth=True
n0=sum(len(p.vertices)-2 for p in me.polygons);r=min(1,IT['tri'][0]/n0)
if r<1:m=o.modifiers.new('d','DECIMATE');m.ratio=r;m.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d')
# one picture: new flat layout, own colours burnt into it
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');me.uv_layers.new(name='B');me.uv_layers.active=me.uv_layers['B'];bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.0015);bpy.ops.object.mode_set(mode='OBJECT')
im=bpy.data.images.new('B',IT['px'],IT['px'],alpha=False);im.generated_color=(.3,.3,.3,1)
for p_ in me.polygons:p_.use_smooth=True
if item not in('digger','cub'):
    for q in(o,HI):
        for z_ in s.objects:z_.select_set(False)
        q.select_set(True);bpy.context.view_layer.objects.active=q;bpy.ops.object.shade_smooth_by_angle(angle=.6)
IM={k:bpy.data.images.new('B'+k,IT['px'],IT['px'],alpha=False,is_data=k!='c') for k in 'cnma'}
# the whole model gives its colour, slope and roughness to the lighter one
s.render.engine='CYCLES';s.render.bake.margin=6;low=bpy.data.materials.new('low');low.use_nodes=True;lt=low.node_tree;ti=lt.nodes.new('ShaderNodeTexImage');lt.nodes.active=ti;o.data.materials.clear();o.data.materials.append(low)
for p_ in o.data.polygons:p_.material_index=0
OUT={}
for m in {x.material for x in HI.material_slots if x.material}:
    t=m.node_tree;N=t.nodes;b=next((x for x in N if x.type=='BSDF_PRINCIPLED'),None);out_=next(x for x in N if x.type=='OUTPUT_MATERIAL');old=out_.inputs[0].links[0].from_socket
    for x in list(N):
        if x.type=='TEX_IMAGE' and not x.inputs[0].links:u=N.new('ShaderNodeUVMap');u.uv_map='U';t.links.new(u.outputs[0],x.inputs[0])
        if x.type=='UVMAP':x.uv_map='U'
    e=N.new('ShaderNodeEmission');f=N.new('ShaderNodeEmission');cb=N.new('ShaderNodeCombineXYZ');cb.inputs[0].default_value=1;t.links.new(cb.outputs[0],f.inputs[0])
    def put(i,to):
        if i.links:t.links.new(i.links[0].from_socket,to)
        else:to.default_value=i.default_value
    if b:put(b.inputs['Base Color'],e.inputs[0]);put(b.inputs['Roughness'],cb.inputs[1]);put(b.inputs['Metallic'],cb.inputs[2])
    else:
        x=next((x for x in N if x.type=='TEX_IMAGE'),None);cb.inputs[1].default_value=.7
        if x:t.links.new(x.outputs[0],e.inputs[0])
    OUT[m]=(t,out_,old,e.outputs[0],f.outputs[0])
def bake(k,kind,src,**kw):
    for t,out_,*S in OUT.values():t.links.new(S[src],out_.inputs[0])
    ti.image=IM[k];lt.nodes.active=ti
    for z_ in s.objects:z_.select_set(False)
    if kind!='AO':HI.select_set(True)
    o.select_set(True);bpy.context.view_layer.objects.active=o;HI.hide_render=kind=='AO';bpy.ops.object.bake(type=kind,use_selected_to_active=kind!='AO',cage_extrusion=ext,max_ray_distance=ext*2,**kw)
ext=.02 if item in('digger','cub') else .006
s.cycles.samples=2;bake('c','EMIT',1);bake('m','EMIT',2);s.cycles.samples=1;bake('n','NORMAL',0);s.cycles.samples=8
if s.world is None:s.world=bpy.data.worlds.new('w')
s.world.light_settings.distance=.5;bake('a','AO',0)
px=lambda k:np.array(IM[k].pixels[:],'f4').reshape(IT['px'],IT['px'],4)[::-1,:,:3]
from PIL import Image
sv=lambda a,n:Image.fromarray((a.clip(0,1)*255).round().astype('u1')).save(out+'/'+item+n+'.png')
m_=px('m').copy();m_[...,0]=px('a')[...,0];IM['c'].filepath_raw=out+'/'+item+'.png';IM['c'].file_format='PNG';IM['c'].save();sv(px('n'),'-n');sv(m_,'-m');bpy.data.objects.remove(HI);o.select_set(True);bpy.context.view_layer.objects.active=o
def dump():
    me=o.data;me.calc_loop_triangles();l=len(me.loops);u=np.empty(l*2);me.uv_layers['B'].data.foreach_get('uv',u);vi=np.empty(l,int);me.loops.foreach_get('vertex_index',vi);no=np.empty(l*3);me.corner_normals.foreach_get('vector',no);t=np.empty(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('loops',t)
    A=np.concatenate([V()[vi],no.reshape(-1,3),u.reshape(-1,2)],1)[t];Q=np.round(A*[1000]*1) if 0 else np.round(A*np.array([1000,1000,1000,50,50,50,4096,4096]));_,i,j=np.unique(Q,axis=0,return_index=True,return_inverse=True);return A[i].astype('f4'),j.ravel().astype('u4')
me=o.data
R=[dump()];m=o.modifiers.new('e','DECIMATE');m.ratio=IT['tri'][1]/max(1,len(R[0][1])/3);bpy.ops.object.modifier_apply(modifier='e');me=o.data;R.append(dump())
np.savez(out+'/'+item+'.npz',a=R[0][0],i=R[0][1],b=R[1][0],j=R[1][1]);v=R[0][0];print(item,'size',np.ptp(v[:,:3],axis=0).round(2),'verts',len(v),'tris',len(R[0][1])//3,'far',len(R[1][0]),len(R[1][1])//3)
