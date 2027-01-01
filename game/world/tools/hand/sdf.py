import sys;sys.path.insert(0,sys.argv[1]);import numpy as np,bpy;from lib import *;from mathutils.bvhtree import BVHTree;from mathutils import Vector
g=G(glob.glob('gg/glb/67a0*')[0]);W=g.world();s=.217/847.4;OFF=np.array([.0572,.0058,0]);out={}
k=0
for i,n in enumerate(g.j['nodes']):
    if 'mesh' in n:
        nm=n.get('name');p=g.j['meshes'][n['mesh']]['primitives'][0];a=p['attributes'];M=W[i];c=lambda q:np.stack([-q[:,2],q[:,1],q[:,0]],1)
        P=g.acc(a['POSITION']).astype(float)@M[:3,:3].T+M[:3,3];N=g.acc(a['NORMAL']).astype(float)@np.linalg.inv(M[:3,:3]);N/=np.linalg.norm(N,axis=1,keepdims=True);I=g.acc(p['indices']).reshape(-1,3).astype(int)
        P=c(P)*s+OFF;N=c(N);f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]);print(k,nm,g.j['meshes'][n['mesh']].get('name'),len(P),len(I),P.min(0).round(4),P.max(0).round(4),'wind',(f*N[I[:,0]]).sum(1).mean()>0)
        for q,v in(('p',P),('n',N),('u',g.acc(a['TEXCOORD_0'])),('i',I)):out[f'{q}{k}']=v
        k+=1
np.savez('gun.npz',**out)
# frame + slide + hammer + magazine in the gun, as one closed thing
V=[];F=[];o=0
for q in range(k):
    P=out[f'p{q}']
    if P[:,1].min()<-.08:continue
    print('solid',q);V+=P.tolist();F+=(out[f'i{q}']+o).tolist();o+=len(P)
# fill the trigger opening partly: nothing
me=bpy.data.meshes.new('g');me.from_pydata(V,[],F);ob=bpy.data.objects.new('g',me);bpy.context.scene.collection.objects.link(ob);m=ob.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=.0009
me=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();P=np.array([v.co for v in me.vertices]);me.calc_loop_triangles();T=np.array([t.vertices for t in me.loop_triangles])
# keep only outer skin: sign by nearest normal
print('remesh',len(P),len(T));b=BVHTree.FromPolygons(P.tolist(),T.tolist());lo=np.array([-.075,-.09,-.045]);h=.0015;n=np.array([190,125,61]);D=np.zeros(n,'f4')
for x in range(n[0]):
    for y in range(n[1]):
        for z in range(n[2]):
            c=Vector(lo+h*np.array([x,y,z]));q,nn,_,d=b.find_nearest(c);D[x,y,z]=d if (c-q).dot(nn)>0 else -d
np.savez('sdf.npz',D=D,lo=lo,h=h)
for y in np.arange(-.06,.06,.008):
    j=int(round((y-lo[1])/h));r=D[:,j,30]<0;xs=lo[0]+h*np.where(r)[0];w=(D[:,j,:]<0).any(0);print('y',round(y,3),'x',xs.min().round(3),xs.max().round(3),'runs',(lo[0]+h*np.where(np.diff(r.astype(int)))[0]).round(3),'z',(lo[2]+h*np.where((D[30:52,j,:]<0).any(0))[0])[[0,-1]].round(3) if (D[30:52,j,:]<0).any() else '')
