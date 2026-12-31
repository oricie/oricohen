# bv/bin/python -I scan.py <item> <model.glb> <out dir>: a real thing (scan or true model, free licence, see CREDITS) made ready for the game:
# set level, turned along its length, true size in metres, floor of the scan cut away, two meshes (near, far), one picture that holds its own colours -> <item>.npz, <item>.png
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
    'signal':dict(size=('z',6.99),tri=(9000,900),px=2048)}[item]
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=src);bpy.context.view_layer.update();s=bpy.context.scene
M=[o for o in s.objects if o.type=='MESH']
for o in list(M):
    m=o.material_slots[0].material.name if o.material_slots and o.material_slots[0].material else ''
    if any(k in m for k in IT.get('drop',())) or (IT.get('only') and not re.match(IT['only'],o.name)) or len(o.data.polygons)==0:M.remove(o);bpy.data.objects.remove(o)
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
b=min((np.ptp(v[:,:2]@np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]]),axis=0).prod(),a) for a in np.radians(np.arange(0,90,.5))) if item not in('drum','drum2','signal') else (0,0)
a=b[1];v[:,:2]=v[:,:2]@np.array([[math.cos(a),-math.sin(a)],[math.sin(a),math.cos(a)]])
if item not in('drum','drum2','signal') and np.ptp(v[:,0])>np.ptp(v[:,1]):v=np.stack([-v[:,1],v[:,0],v[:,2]],1)
z0=0 if IT.get('floor') else v[:,2].min();ax,L=IT['size'];k=L/((v[:,2].max()-z0) if ax=='z' else np.ptp(v[:,1]));v=(v-[0,0,z0])*k
if item!='signal':v[:,:2]-=(v[:,:2].min(0)+v[:,:2].max(0))/2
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
n0=sum(len(p.vertices)-2 for p in me.polygons);r=min(1,IT['tri'][0]/n0)
if r<1:m=o.modifiers.new('d','DECIMATE');m.ratio=r;m.use_collapse_triangulate=True;bpy.ops.object.modifier_apply(modifier='d')
# one picture: new flat layout, own colours burnt into it
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');me.uv_layers.new(name='B');me.uv_layers.active=me.uv_layers['B'];bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=.0015);bpy.ops.object.mode_set(mode='OBJECT')
im=bpy.data.images.new('B',IT['px'],IT['px'],alpha=False);im.generated_color=(.3,.3,.3,1)
for sl in o.material_slots:
    m=sl.material;t=m.node_tree;N=t.nodes;b=next((x for x in N if x.type=='BSDF_PRINCIPLED'),None);e=N.new('ShaderNodeEmission');out_=next(x for x in N if x.type=='OUTPUT_MATERIAL')
    if b:
        i=b.inputs['Base Color']
        if i.links:t.links.new(i.links[0].from_socket,e.inputs[0])
        else:e.inputs[0].default_value=i.default_value
    else:
        x=next((x for x in N if x.type=='TEX_IMAGE'),None)
        if x:t.links.new(x.outputs[0],e.inputs[0])
    for x in N:
        if x.type=='TEX_IMAGE' and not x.inputs[0].links:u=N.new('ShaderNodeUVMap');u.uv_map='U';t.links.new(u.outputs[0],x.inputs[0])
        if x.type=='UVMAP':x.uv_map='U'
    t.links.new(e.outputs[0],out_.inputs[0]);x=N.new('ShaderNodeTexImage');x.image=im;u=N.new('ShaderNodeUVMap');u.uv_map='B';t.links.new(u.outputs[0],x.inputs[0]);N.active=x
s.render.engine='CYCLES';s.cycles.samples=4;s.render.bake.margin=6;bpy.ops.object.bake(type='EMIT');im.filepath_raw=out+'/'+item+'.png';im.file_format='PNG';im.save()
def dump():
    me=o.data;me.calc_loop_triangles();l=len(me.loops);u=np.empty(l*2);me.uv_layers['B'].data.foreach_get('uv',u);vi=np.empty(l,int);me.loops.foreach_get('vertex_index',vi);no=np.empty(l*3);me.corner_normals.foreach_get('vector',no);t=np.empty(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('loops',t)
    A=np.concatenate([V()[vi],no.reshape(-1,3),u.reshape(-1,2)],1)[t];Q=np.round(A*[1000]*1) if 0 else np.round(A*np.array([1000,1000,1000,50,50,50,4096,4096]));_,i,j=np.unique(Q,axis=0,return_index=True,return_inverse=True);return A[i].astype('f4'),j.ravel().astype('u4')
me=o.data
for p in me.polygons:p.use_smooth=True
if item!='digger' and item!='cub':
    bpy.ops.object.shade_smooth_by_angle(angle=.6)
R=[dump()];m=o.modifiers.new('d','DECIMATE');m.ratio=IT['tri'][1]/max(1,len(R[0][1])/3);bpy.ops.object.modifier_apply(modifier='d');me=o.data;R.append(dump())
np.savez(out+'/'+item+'.npz',a=R[0][0],i=R[0][1],b=R[1][0],j=R[1][1]);v=R[0][0];print(item,'size',np.ptp(v[:,:3],axis=0).round(2),'verts',len(v),'tris',len(R[0][1])//3,'far',len(R[1][0]),len(R[1][1])//3)
