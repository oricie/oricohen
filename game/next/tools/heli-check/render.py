import bpy,json,struct,numpy as np,sys,re,math
import os
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/';out=sys.argv[1]
MATS=json.loads(re.search(r'MATS=(\[.*?\])',open(R+'src/heli-mats.js').read()).group(1));HUB=json.loads(re.search(r'HUB=(\[.*?\])',open(R+'src/heli-mats.js').read()).group(1))
bpy.ops.wm.read_factory_settings(use_empty=True)
col={'olive':(.09,.095,.06),'olive2':(.08,.085,.055),'iron':(.05,.05,.05),'brass':(.12,.05,.02),'lens':(.02,.03,.08)}
def mat(n,g=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*col.get(n,(.02,.02,.02)),1);b.inputs['Roughness'].default_value=.45
    if g:b.inputs['Transmission Weight'].default_value=0;b.inputs['Alpha'].default_value=.35;b.inputs['Roughness'].default_value=.05;b.inputs['Base Color'].default_value=(.02,.03,.03,1)
    return m
b=open(R+'assets/heli.bin','rb').read();n=struct.unpack('<I',b[:4])[0];o=4+n
for m in json.loads(b[4:o]):
    if m['k'] not in('body','glass','rotor'):continue
    N=m['n'];rd=lambda t,c,i:np.frombuffer(b,t,c,o+m['o'][i]);p=rd('<i2',N*3,0).reshape(-1,3)/2048.;nr=rd('i1',N*3,1).reshape(-1,3)/127.;mt=rd('u1',N,3);ix=rd('<u4' if m['w']==4 else '<u2',m['i'],6).reshape(-1,3).astype(int)
    if m['k']=='rotor':p=p+np.array(HUB)
    q=np.stack([p[:,0],-p[:,2],p[:,1]],1);nq=np.stack([nr[:,0],-nr[:,2],nr[:,1]],1);nq/=np.maximum(np.linalg.norm(nq,axis=1,keepdims=True),1e-6)
    me=bpy.data.meshes.new('m');me.from_pydata(q.tolist(),[],ix.tolist());f=mt[ix[:,0]];ids=sorted(set(f.tolist()));me.polygons.foreach_set('material_index',np.array([ids.index(v) for v in f],dtype=np.int32));me.polygons.foreach_set('use_smooth',np.ones(len(ix),bool))
    for i in ids:me.materials.append(mat(MATS[i],m['k']=='glass'))
    me.normals_split_custom_set_from_vertices(nq.tolist());x=bpy.data.objects.new('o',me);bpy.context.collection.objects.link(x)
w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.5,.7,1);w.node_tree.nodes['Background'].inputs[1].default_value=.9
l=bpy.data.lights.new('s','SUN');l.energy=4;l.angle=.02;lo=bpy.data.objects.new('s',l);bpy.context.collection.objects.link(lo);lo.rotation_euler=(.7,-.5,.6)
from mathutils import Matrix
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=20;s.cycles.use_denoising=True;s.view_settings.view_transform='Standard'
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(co);s.camera=co
# Cameras solved from the photographs (fit.py -> cams.json), so each picture lies on its photo. Blender axes: x right, y = 5.25-z, height 0 = GY
C=json.load(open(R+'tools/heli-check/cams.json'))
for k in sys.argv[2:] or C:
    q=C[k];W,H=q['size'];co.matrix_world=Matrix([[*q['m'][i],q['pos'][i]] for i in range(3)]+[[0,0,0,1]]);c.sensor_fit='HORIZONTAL';c.clip_end=500
    c.type='ORTHO' if 'ortho' in q else 'PERSP';c.shift_x,c.shift_y=q.get('shift',(0,0))
    if 'ortho' in q:c.ortho_scale=q['ortho']
    else:c.sensor_width=36;c.lens=36*q['f']/W
    s.render.resolution_x=W;s.render.resolution_y=H;s.render.filepath=f'{out}_{k}.png';bpy.ops.render.render(write_still=True)
