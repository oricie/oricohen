# Poly Haven models (CC0) thinned out for the game: slice-p.bin (triangles, places) and slice-p.webp (colour, one picture each).   MDL=.. python props.py <bakedir> <assets>
import bpy,sys,os,json,struct,gzip,numpy as np
from PIL import Image
B,A=sys.argv[1:3];N={'exterior_aircon_unit':2600,'trashbag':900,'cardboard_box_01':500,'plastic_crate_01':1500,'plastic_crate_02':1500};R=json.load(open(B+'/rest.json'));pics=[];V=[];cnt=[]
for name,T in N.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with bpy.data.libraries.load(f"{os.environ['MDL']}/{name}/{name}.blend") as (a,b):b.objects=list(a.objects)
    L=[o for o in b.objects if o and o.type=='MESH'];L=L[:1] if name!='exterior_aircon_unit' else L
    for o in L:bpy.context.scene.collection.objects.link(o)
    n=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in L);im=None
    for m in L[0].data.materials:
        for t in m.node_tree.nodes:
            if t.type=='TEX_IMAGE' and t.image and any(k in t.image.name.lower() for k in('diff','col')):im=bpy.path.abspath(t.image.filepath)
    pics.append(Image.open(im).convert('RGB').resize((512,512),Image.LANCZOS));P=[]
    for o in L:
        d=o.modifiers.new('d','DECIMATE');d.ratio=min(1,T/n);bpy.context.view_layer.update();e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());m=e.to_mesh();m.calc_loop_triangles();u=m.uv_layers.active.data;M=np.array(o.matrix_world);C=m.corner_normals
        if o is L[0]:c0=M[:3,3].copy() if name!='exterior_aircon_unit' else np.zeros(3)
        for t in m.loop_triangles:
            for l,v in zip(t.loops,t.vertices):p=(M@np.array([*m.vertices[v].co,1]))[:3]-c0;q=M[:3,:3]@np.array(C[l].vector);q/=np.linalg.norm(q);P.append([p[0],p[2],-p[1],q[0],q[2],-q[1],*u[l].uv])
    P=np.array(P,np.float32);P[:,1]-=P[:,1].min();V.append(P);cnt.append(len(P));print(name,n,'->',len(P)//3,'size',P[:,:3].max(0)-P[:,:3].min(0))
I=[[*p[1],p[2],p[3],list(N).index(p[0])] for p in R['props'] if p[0] in N];I.sort(key=lambda q:q[5]);b=struct.pack('<I',len(N))+struct.pack(f'<{len(N)}I',*cnt)+struct.pack('<I',len(I))+np.concatenate(V).astype('<f4').tobytes()+np.array(I,'<f4').tobytes()
open(A+'/slice-p.bin','wb').write(b);s=Image.new('RGB',(512*len(pics),512));[s.paste(p,(k*512,0)) for k,p in enumerate(pics)];s.save(A+'/slice-p.webp',quality=82);print(len(b)//1024,'KB gz',len(gzip.compress(b))//1024)
