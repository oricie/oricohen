import sys;sys.path.insert(0,sys.argv[1]);import numpy as np,bpy;sys.argv=sys.argv[:1]+sys.argv[1:];from solve import *
from PIL import Image
from mathutils import Matrix
Z=np.load('pose.npz');g=np.load('gun.npz');s=bpy.context.scene
for o in list(s.objects):bpy.data.objects.remove(o)
M=np.tile(np.eye(4),(len(nm),1,1))
for h in 'RL':
    m,_=fk(h,Z[h],[*Z['b'+h]],Z['f'+h])
    for k in range(len(nm)):
        if nm[k][0]==h:M[k]=m[k]
V=skin(M,np.arange(len(P)))
def mat(k,T):
    m=bpy.data.materials.new(k);m.use_nodes=True;N=m.node_tree;b=N.nodes['Principled BSDF']
    def im(f,c):n=N.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(f);n.image.colorspace_settings.name=c;return n
    N.links.new(im(T[0],'sRGB').outputs[0],b.inputs['Base Color']);r=im(T[1],'Non-Color');sp=N.nodes.new('ShaderNodeSeparateColor');N.links.new(r.outputs[0],sp.inputs[0]);N.links.new(sp.outputs[1],b.inputs['Roughness'])
    if k=='gun':N.links.new(sp.outputs[2],b.inputs['Metallic'])
    n=N.nodes.new('ShaderNodeNormalMap');N.links.new(im(T[2],'Non-Color').outputs[0],n.inputs['Color']);N.links.new(n.outputs[0],b.inputs['Normal']);return m
import os
t=lambda k:[f'tx/{k}_Image_{i}.png' for i in range(3)]
def ob(n,p,u,i,m):
    me=bpy.data.meshes.new(n);me.from_pydata(np.stack([p[:,0],-p[:,2],p[:,1]],1).tolist(),[],i.tolist());L=np.zeros(len(me.loops),int);me.loops.foreach_get('vertex_index',L);q=u[L].copy();q[:,1]=1-q[:,1];me.uv_layers.new().data.foreach_set('uv',q.ravel());me.materials.append(m);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));o=bpy.data.objects.new(n,me);s.collection.objects.link(o);return o
am=mat('arm',sys.argv[3:6] if len(sys.argv)>5 else t('arm'));ob('arm',V,A['U'],A['I'],am);gm=mat('gun',sys.argv[6:9] if len(sys.argv)>8 else t('gun'))
for k in range(1,5):ob('g%d'%k,g[f'p{k}'],g[f'u{k}'],g[f'i{k}'],gm)
w_=bpy.data.worlds.new('w');s.world=w_;w_.use_nodes=True;w_.node_tree.nodes['Background'].inputs[0].default_value=(.35,.4,.45,1);L=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN'));L.data.energy=3.5;L.rotation_euler=(.6,-.5,.2);s.collection.objects.link(L)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));s.collection.objects.link(cam);s.camera=cam;cam.data.clip_start=.01;r=s.render;r.engine='CYCLES';s.cycles.samples=12;s.cycles.use_denoising=True;r.resolution_x=800;r.resolution_y=560;s.view_settings.view_transform='Standard'
c=Vector((-.01,0,.0));im=[]
for k,(v,d,fov,tt) in enumerate([((-1,.30,.36),.52,55,None),((0,1,.1),.6,35,c),((0,-1,.1),.6,35,c),((1,.25,.25),.5,35,c),((.1,-.2,-1),.5,38,c),((-.5,.7,.8),.5,35,c)]):
    if k==0:cam.location=(-.47,.118,.138);q=Vector((1,0,0))
    else:v=Vector(v).normalized();cam.location=c+v*d;q=-v
    cam.rotation_euler=q.to_track_quat('-Z','Y').to_euler();cam.data.angle=fov*dg;r.filepath=f'v{k}.png';bpy.ops.render.render(write_still=True);im.append(Image.open(f'v{k}.png').convert('RGB'))
W=Image.new('RGB',(1600,1680));[W.paste(i,(800*(k%2),560*(k//2))) for k,i in enumerate(im)];W.save(sys.argv[2],quality=85)
