import numpy as np,json,struct,glob
CT={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,f):
        b=open(f,'rb').read();l=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+l]);s.b=b[28+l:]
    def acc(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',t.itemsize*n)
        if st==t.itemsize*n:return np.frombuffer(s.b,t,a['count']*n,o).reshape(-1,n)
        return np.stack([np.frombuffer(s.b,t,n,o+k*st) for k in range(a['count'])])
    def world(s):
        N=s.j['nodes'];W={}
        def q2m(q):x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
        def go(i,P):
            n=N[i];M=np.eye(4)
            if 'matrix' in n:M=np.array(n['matrix']).reshape(4,4).T
            else:M[:3,:3]=q2m(n.get('rotation',[0,0,0,1]))*np.array(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0])
            W[i]=P@M
            for c in n.get('children',[]):go(c,W[i])
        for r in s.j['scenes'][0]['nodes']:go(r,np.eye(4))
        return W
def arm():
    g=G(glob.glob('glb/8416*')[0]);W=g.world();sk=g.j['skins'][0];J=sk['joints'];IB=g.acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);p=g.j['meshes'][0]['primitives'][0];a=p['attributes']
    P=g.acc(a['POSITION']).astype(float);N=g.acc(a['NORMAL']).astype(float);U=g.acc(a['TEXCOORD_0']).astype(float);jo=g.acc(a['JOINTS_0']).astype(int);w=g.acc(a['WEIGHTS_0']).astype(float);w/=w.sum(1,keepdims=True);I=g.acc(p['indices']).reshape(-1,3).astype(int)
    M=np.stack([W[J[k]]@IB[k] for k in range(len(J))]);A=np.einsum('vk,vkij->vij',w,M[jo]);P=np.einsum('vij,vj->vi',A[:,:3,:3],P)+A[:,:3,3];N=np.einsum('vij,vj->vi',A[:,:3,:3],N);N/=np.linalg.norm(N,axis=1,keepdims=True)
    nm=['_'.join(g.j['nodes'][i]['name'].split('_')[:2]) for i in J];jp=np.stack([W[i][:3,3] for i in J]);par={}
    for k,i in enumerate(J):
        for c in g.j['nodes'][i].get('children',[]):
            if c in J:par[J.index(c)]=k
    return dict(P=P,N=N,U=U,jo=jo,w=w,I=I,nm=nm,jp=jp,par=[par.get(k,-1) for k in range(len(J))])
