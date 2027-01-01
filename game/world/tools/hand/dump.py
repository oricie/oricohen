import bpy,glob,numpy as np
from PIL import Image
for k,f in(('arm',glob.glob('glb/8416*')[0]),('gun',glob.glob('gg/glb/67a0*')[0])):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=f);bpy.context.view_layer.update()
    for i in bpy.data.images:
        if i.size[0]>1:
            i.filepath_raw=f'tx/{k}_{i.name}.png';i.file_format='PNG';i.save();print('IMG',i.filepath_raw,tuple(i.size))
    for m in bpy.data.materials:
        if m.node_tree:
            for l in m.node_tree.links:
                print('LNK',m.name,l.from_node.name,l.from_node.type=='TEX_IMAGE' and l.from_node.image.name,l.from_socket.name,l.to_node.name,l.to_socket.name)
    for o in bpy.context.scene.objects:
        if o.type=='MESH':
            P=np.array([o.matrix_world@v.co for v in o.data.vertices]);uv=np.array([l.uv for l in o.data.uv_layers[0].data]) if o.data.uv_layers else np.zeros((1,2));print('OBJ',o.name,len(P),len(o.data.polygons),P.min(0).round(3),P.max(0).round(3),'uv',uv.min(0).round(2),uv.max(0).round(2))
W=Image.new('RGB',(2048,1100))
import os
for i,p in enumerate(sorted(glob.glob('tx/*.png'))[:8]):W.paste(Image.open(p).convert('RGB').resize((510,510)),(512*(i%4),550*(i//4)));print('T',i,p)
W.save('tx.jpg')
