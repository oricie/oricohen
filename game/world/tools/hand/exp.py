# -> gunarms.bin.gz: header (json) + arrays. Hands: bind pose, 4 weights, poses as rotations of each bone; pistol: 4 parts
import sys;sys.path.insert(0,sys.argv[1]);from solve import *;import gzip
from mathutils import Matrix
Z=np.load('pose.npz');H=np.load('hold.npz');g=np.load('gun.npz');OUT=sys.argv[2]
keep=[k for k in range(len(nm)) if not(nm[k].startswith('_') or nm[k].endswith('_arm'))];mp={k:i for i,k in enumerate(keep)}
def q(R):x=Matrix(R.tolist()).to_quaternion();return [round(t,5) for t in(x.x,x.y,x.z,x.w)]
def pose(s,x,b,fd):
    M,G=fk(s,x,[*b],fd);o={}
    for k in keep:
        if nm[k][0]!=s:continue
        R,t=G[k]
        if nm[k].endswith(('elbow','wrist')):o[mp[k]]=q(R)+[round(float(v),5) for v in t]
        else:o[mp[k]]=q(G[par[k]][0].T@R)
    return o
PO={'R':pose('R',Z['R'],Z['bR'],Z['fR']),'L':pose('L',Z['L'],Z['bL'],Z['fL']),'H':pose('L',H['x'],H['b'],np.array((-.62,-.62,-.50)))}
xo=np.zeros(27);xo[6:11]=[-5,-8,0,-8,-5];xo[11:]=[3,-8,-5,0, 0,-3,0,0, -1,0,2,0, -4,3,4,0];PO['O']={k:v for k,v in pose('L',xo,Z['bL'],Z['fL']).items() if len(v)==4}
# glove and sleeve of both hands in one skin; the sleeve moves with the forearm
SL=np.load('sleeve.npz');n0=len(P);P=np.concatenate([P,SL['PR'],SL['PL']]);N=np.concatenate([N,SL['NR'],SL['NL']]);UV=np.concatenate([A['U'],SL['U'],SL['U']]);T=np.concatenate([A['I'],SL['IR']+n0,SL['IL']+n0+len(SL['U'])]);ns=len(SL['U']);e4=lambda k:np.tile([k,0,0,0],(ns,1))
jo=np.concatenate([jo,e4(ix('R','elbow')),e4(ix('L','elbow'))]);w=np.concatenate([w,np.tile([1.,0,0,0],(2*ns,1))]);print('hands',len(P),len(T))
J4=np.vectorize(lambda k:mp.get(k,0))(jo).astype('u1');W4=np.round(w*255).astype(int);W4[np.arange(len(P)),W4.argmax(1)]+=255-W4.sum(1)
# shade between the fingers, under the hands and against the pistol, in the grip; once with everything, once without the other hand
MM=np.tile(np.eye(4),(len(nm),1,1))
for s in 'RL':
    m_,_=fk(s,Z[s],[*Z['b'+s]],Z['f'+s])
    for k in range(len(nm)):
        if nm[k][0]==s:MM[k]=m_[k]
A_=np.einsum('vk,vkij->vij',w,MM[jo]);Q=np.einsum('vij,vj->vi',A_[:,:3,:3],P)+A_[:,:3,3];NQ=np.einsum('vij,vj->vi',A_[:,:3,:3],N);NQ/=np.linalg.norm(NQ,axis=1,keepdims=True)
right=np.array([nm[k][0]=='R' for k in jo[:,0]]);gp=[];gi=[];o_=0
for k in(1,2,3,4):gp.append(g[f'p{k}']);gi.append(g[f'i{k}']+o_);o_+=len(g[f'p{k}'])
gp=np.concatenate(gp);gi=np.concatenate(gi);tree=lambda *m:BVHTree.FromPolygons(np.concatenate([x for x,_ in m]).tolist(),np.concatenate([t+sum(len(y) for y,_ in m[:k]) for k,(_,t) in enumerate(m)]).tolist())
tr={True:T[right[T].all(1)],False:T[~right[T].any(1)]};full=tree((Q,T),(gp,gi));own={True:tree((Q,tr[True]),(gp,gi)),False:tree((Q,tr[False]))};rs=np.random.default_rng(2);K=28;u=(np.arange(K)+.5)/K;ph=np.arange(K)*2.39996;D0=np.stack([np.sqrt(u)*np.cos(ph),np.sqrt(u)*np.sin(ph),np.sqrt(1-u)],1);AO=np.zeros((len(P),2));_,f1,iv=np.unique(np.round(Q*5e4).astype(int),axis=0,return_index=True,return_inverse=True);iv=iv.ravel();val=np.zeros((len(f1),2))
for q_,i_ in enumerate(f1):
    n_=NQ[i_];t1=np.cross(n_,[0,1,0] if abs(n_[1])<.9 else [1,0,0]);t1/=np.linalg.norm(t1);B_=np.stack([t1,np.cross(n_,t1),n_]);o0=Vector(Q[i_]+n_*.0009);DD=D0@B_
    for c_,tt in((0,full),(1,own[bool(right[i_])])):
        if c_==1 and val[q_,0]==0:continue
        h_=0.
        for d_ in DD:
            x_=tt.ray_cast(o0,Vector(d_),.045)[3]
            if x_ is not None:h_+=(1-x_/.045)**.7
        val[q_,c_]=h_/K
AO=np.clip(1-val[iv]*1.05,0,1);
for _ in range(2):   # smooth over the skin
    a_=np.zeros_like(AO);c_=np.zeros(len(P))
    for x,y in((0,1),(1,2),(2,0),(1,0),(2,1),(0,2)):np.add.at(a_,T[:,x],AO[T[:,y]]);np.add.at(c_,T[:,x],1)
    AO=AO*.5+.5*a_/np.maximum(c_,1)[:,None]
print('shade',AO.mean(0).round(2),AO.min(0).round(2))
buf=b'';hd={'sc':32767/.6}
def add(a,t):
    global buf
    a=np.ascontiguousarray(a.astype(t));o=len(buf);buf+=a.tobytes();buf+=b'\0'*(-len(buf)%4);return[o,a.size]
i8=lambda n:np.clip(np.round(n*127),-127,127)
mx=np.abs(P).max();sc=32000/mx;hd['h']=dict(sc=sc,p=add(np.round(P*sc),'<i2'),n=add(i8(N),'i1'),u=add(np.round(UV*65535),'<u2'),o=add(np.round(AO*255),'u1'),j=add(J4,'u1'),w=add(W4,'u1'),i=add(T,'<u2'))
hd['b']=[dict(n=nm[k],p=[round(float(v),5) for v in JP[k]],q=mp.get(par[k],-1) if not nm[k].endswith(('elbow','wrist')) else -1) for k in keep];hd['pose']=PO;hd['off']=[float(v) for v in H['off']];hd['g']=[]
for k in(4,3,2,1):hd['g'].append(dict(sc=150000,p=add(np.round(g[f'p{k}']*150000),'<i2'),n=add(i8(g[f'n{k}']),'i1'),u=add(np.round(np.clip(g[f'u{k}'],0,1)*65535),'<u2'),i=add(g[f'i{k}'],'<u2')))
h=json.dumps(hd,separators=(',',':')).encode();h+=b' '*(-len(h)%4);b=gzip.compress(len(h).to_bytes(4,'little')+h+buf,9);open(OUT,'wb').write(b);print('bytes',len(b))
