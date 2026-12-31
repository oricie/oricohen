# bv/bin/python -I sheet.py <glb dir> <out dir> <k> <n>: renders every n-th model, three quarter view, and prints its size
import bpy,sys,glob,os,math
from mathutils import Vector
d,o,k,n=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);os.makedirs(o,exist_ok=True)
for f in sorted(glob.glob(d+'/*.glb'))[k::n]:
    u=os.path.basename(f)[:-4]
    if os.path.exists(o+'/'+u+'.png'):continue
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene
    try:bpy.ops.import_scene.gltf(filepath=f)
    except Exception as e:print(u,'FAIL',str(e)[:80]);continue
    bpy.context.view_layer.update();lo=Vector((1e9,)*3);hi=-lo;t=0
    for m in s.objects:
        if m.type=='MESH':
            t+=len(m.data.polygons)
            for c in m.bound_box:
                w=m.matrix_world@Vector(c);lo=Vector(map(min,lo,w));hi=Vector(map(max,hi,w))
    c=(lo+hi)/2;z=hi-lo;R=z.length/2;print(u,'size',[round(v,2) for v in z],'tris',t,'mats',len(bpy.data.materials),'img',len(bpy.data.images),flush=True)
    cam=bpy.data.objects.new('c',bpy.data.cameras.new('c'));s.collection.objects.link(cam);s.camera=cam;v=Vector((-.75,-1,.38)).normalized();cam.location=c+v*R*3.1;cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler();cam.data.angle=.62;cam.data.clip_end=R*20;cam.data.clip_start=R*.01
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.75,.8,.9,1);L=bpy.data.objects.new('l',bpy.data.lights.new('l','SUN'));L.data.energy=3;L.rotation_euler=(.7,-.5,.2);s.collection.objects.link(L)
    r=s.render;r.engine='CYCLES';s.cycles.samples=12;s.cycles.use_denoising=True;s.cycles.max_bounces=3;r.resolution_x=480;r.resolution_y=360;r.threads_mode='FIXED';r.threads=2;r.filepath=o+'/'+u+'.png';s.view_settings.view_transform='Standard';bpy.ops.render.render(write_still=True)
