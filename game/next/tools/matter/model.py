# The common part of road.py and twigs.py: nothing photographed. Things are modelled in their true size and rendered straight from above in Cycles,
# once each for colour with its own shade, slope, roughness. A mesh carries the float vector attribute C: colour (linear), and the attribute Q: roughness, leaf (back of light), 0
import bpy,os,numpy as np
from mathutils import Matrix
def start(samples=48,threads=4):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;r=s.render;r.engine='CYCLES';r.threads_mode='FIXED';r.threads=threads;s.cycles.samples=samples;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=False;s.cycles.pixel_filter_type='BLACKMAN_HARRIS';r.film_transparent=True;s.view_settings.view_transform='Raw';s.render.image_settings.file_format='PNG';s.render.image_settings.color_depth='16';s.render.image_settings.color_mode='RGBA';r.use_persistent_data=True;w=bpy.data.worlds.new('w');s.world=w;return s
def material(ao=.03,low=.0):
    m=bpy.data.materials.new('m');m.use_nodes=True;t=m.node_tree;N=t.nodes;N.clear();L=t.links.new;o=N.new('ShaderNodeOutputMaterial');e=N.new('ShaderNodeEmission');L(e.outputs[0],o.inputs[0]);c=N.new('ShaderNodeAttribute');c.attribute_name='C';q=N.new('ShaderNodeAttribute');q.attribute_name='Q'
    a=N.new('ShaderNodeAmbientOcclusion');a.inputs['Distance'].default_value=ao;a.samples=8;f=N.new('ShaderNodeMapRange');f.inputs['To Min'].default_value=low;L(a.outputs['AO'],f.inputs[0]);k=N.new('ShaderNodeVectorMath');k.operation='SCALE';L(c.outputs['Vector'],k.inputs[0]);L(f.outputs[0],k.inputs['Scale'])
    g=N.new('ShaderNodeNewGeometry');n=N.new('ShaderNodeVectorTransform');n.vector_type='NORMAL';n.convert_from='WORLD';n.convert_to='CAMERA';L(g.outputs['Normal'],n.inputs[0]);h=N.new('ShaderNodeVectorMath');h.operation='MULTIPLY_ADD';L(n.outputs[0],h.inputs[0]);h.inputs[1].default_value=(.5,.5,-.5);h.inputs[2].default_value=(.5,.5,.5)
    return m,{'c':(t,k.outputs[0],e.inputs[0]),'n':(t,h.outputs[0],e.inputs[0]),'q':(t,q.outputs['Vector'],e.inputs[0])}
def mesh(name,v,f,c,q,m,smooth=False):
    v=np.asarray(v,'f4');f=np.asarray(f,'i4');me=bpy.data.meshes.new(name);me.vertices.add(len(v));me.vertices.foreach_set('co',v.ravel());k=f.shape[1];me.loops.add(f.size);me.loops.foreach_set('vertex_index',f.ravel());me.polygons.add(len(f));me.polygons.foreach_set('loop_start',np.arange(0,f.size,k,dtype='i4'));me.polygons.foreach_set('loop_total',np.full(len(f),k,'i4'))
    for n,a in(('C',c),('Q',q)):me.attributes.new(n,'FLOAT_VECTOR','POINT').data.foreach_set('vector',np.broadcast_to(np.asarray(a,'f4'),(len(v),3)).ravel().copy())
    me.update(calc_edges=True);me.polygons.foreach_set('use_smooth',np.full(len(f),smooth));me.materials.append(m);o=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(o);return o
def grid(h,L):   # a height field as quads, rows from the top of the picture down
    n=h.shape[0];x=(np.arange(n)+.5)/n*L-L/2;X,Y=np.meshgrid(x,-x);v=np.stack([X,Y,h],-1).reshape(-1,3);i=np.arange(n*n).reshape(n,n);f=np.stack([i[:-1,:-1],i[1:,:-1],i[1:,1:],i[:-1,1:]],-1).reshape(-1,4);return v,f
def shoot(M,size,px,tmp,keys='cnq',at=(0,0)):
    s=bpy.context.scene;cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=size;cam.clip_start=.001;cam.clip_end=100;o=bpy.data.objects.new('c',cam);s.collection.objects.link(o);o.location=(at[0],at[1],5);s.camera=o;s.render.resolution_x=s.render.resolution_y=px;R={}
    for k in keys:
        for m in M:t,a,b=m[k];t.links.new(a,b)
        s.render.filepath=f'{tmp}-{k}.png';bpy.ops.render.render(write_still=True);im=bpy.data.images.load(s.render.filepath);im.colorspace_settings.name='Non-Color';im.alpha_mode='CHANNEL_PACKED';R[k]=np.array(im.pixels[:],'f4').reshape(px,px,4)[::-1].copy();bpy.data.images.remove(im)
    bpy.data.objects.remove(o);return R
