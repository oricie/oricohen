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
# only what the eye can see: the upper arm goes
I=A['I'];ua=np.zeros(len(P),bool)
for s in 'LR':
    k=ix(s,'arm');e=A['jo']==k;wa=(A['w']*e).sum(1);ua|=wa>.97
T=I[~ua[I].all(1)];use=np.unique(T);rm=np.full(len(P),-1);rm[use]=np.arange(len(use));T=rm[T];print('hands',len(use),len(T))
J4=np.vectorize(lambda k:mp.get(k,0))(jo[use]).astype('u1');W4=np.round(w[use]*255).astype(int);W4[np.arange(len(use)),W4.argmax(1)]+=255-W4.sum(1)
buf=b'';hd={'sc':32767/.6}
def add(a,t):
    global buf
    a=np.ascontiguousarray(a.astype(t));o=len(buf);buf+=a.tobytes();buf+=b'\0'*(-len(buf)%4);return[o,a.size]
i8=lambda n:np.clip(np.round(n*127),-127,127)
mx=np.abs(P[use]).max();sc=32000/mx;hd['h']=dict(sc=sc,p=add(np.round(P[use]*sc),'<i2'),n=add(i8(N[use]),'i1'),u=add(np.round(A['U'][use]*65535),'<u2'),j=add(J4,'u1'),w=add(W4,'u1'),i=add(T,'<u2'))
hd['b']=[dict(n=nm[k],p=[round(float(v),5) for v in JP[k]],q=mp.get(par[k],-1) if not nm[k].endswith(('elbow','wrist')) else -1) for k in keep];hd['pose']=PO;hd['off']=[float(v) for v in H['off']];hd['g']=[]
for k in(4,3,2,1):hd['g'].append(dict(sc=150000,p=add(np.round(g[f'p{k}']*150000),'<i2'),n=add(i8(g[f'n{k}']),'i1'),u=add(np.round(np.clip(g[f'u{k}'],0,1)*65535),'<u2'),i=add(g[f'i{k}'],'<u2')))
h=json.dumps(hd,separators=(',',':')).encode();h+=b' '*(-len(h)%4);b=gzip.compress(len(h).to_bytes(4,'little')+h+buf,9);open(OUT,'wb').write(b);print('bytes',len(b))
