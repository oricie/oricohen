import sys;sys.path.insert(0,sys.argv[1]);import numpy as np,json,time,bpy;from lib import *;from mathutils.bvhtree import BVHTree;from mathutils import Vector
A=dict(np.load('glove.npz'));P=A['P'];JP=A['jp'];N=A['N'];nm=[str(x) for x in A['nm']];par=A['par'].tolist();jo=A['jo'].copy();w=A['w'];dg=np.pi/180;PW=.6
ix=lambda s,n:nm.index(s+'_'+n)
for s in 'LR':jo[jo==ix(s,'arm')]=ix(s,'elbow')
unit=lambda v:v/np.linalg.norm(v)
def rot(a,t):
    x,y,z=a;c,s=np.cos(t),np.sin(t);K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]);return np.eye(3)+s*K+(1-c)*(K@K)
FN=['point','middle','ring','pink']
def frame(s):
    j=lambda n:JP[ix(s,n)];f=unit(j('middle1')-j('wrist'));c=j('point1')-j('pink1');c=unit(c-f*(c@f));n=np.cross(f,c)
    if (j('middle4')-j('middle1'))@n<0:n=-n
    return f,c,n
AX={}
for s in 'LR':
    f,c,n=frame(s);j=lambda q:JP[ix(s,q)]
    for F in FN:
        a=np.cross(j(F+'2')-j(F+'1'),j(F+'3')-j(F+'2'))+np.cross(j(F+'3')-j(F+'2'),j(F+'4')-j(F+'3'));b=unit(np.cross(f,n));a=unit(a) if np.linalg.norm(a)>1e-9 else b
        a=unit(a*np.sign(a@b)*.5+b*.5);AX[s,F]=a
    d=unit(j('thumb3')-j('thumb2'));a=np.cross(j('thumb3')-j('thumb2'),j('thumb4')-j('thumb3'));a=unit(a);tp=-c  # the thumb folds across the palm, towards the little finger
    b=unit(np.cross(d,unit(tp*.6+n*.4)));AX[s,'t']=b;AX[s,'t2']=unit(np.cross(b,d));AX[s,'d']=d
    print(s,'rest curl',{F:[round(float(np.degrees(np.arccos(np.clip(unit(j(F+str(k+1))-j(F+str(k)))@unit(j(F+str(k))-(j(F+str(k-1)) if k>1 else j('wrist'))),-1,1))))) for k in(1,2,3)] for F in FN})
def local(s,x):
    f,c,n=frame(s);R={}
    a,b,t,u,v=x[6:11]*dg;R[ix(s,'thumb1')]=rot(AX[s,'t2'],b)@rot(AX[s,'t'],a)@rot(AX[s,'d'],t);R[ix(s,'thumb2')]=rot(AX[s,'t'],u);R[ix(s,'thumb3')]=rot(AX[s,'t'],v)
    for k,F in enumerate(FN):
        q=x[11+4*k:15+4*k]*dg;R[ix(s,F+'1')]=rot(n,q[0])@rot(AX[s,F],q[1]);R[ix(s,F+'2')]=rot(AX[s,F],q[2]);R[ix(s,F+'3')]=rot(AX[s,F],q[3])
    return R
def fk(s,x,base,fd=None):
    """base=(f,c,n targets, middle knuckle target); returns affine per bone"""
    f,c,n=frame(s);B0=np.stack([f,c,n],1);B1=np.stack(base[:3],1);Rw=rot([1,0,0],x[0]*dg)@rot([0,1,0],x[1]*dg)@rot([0,0,1],x[2]*dg)@B1@B0.T
    M=np.tile(np.eye(4),(len(nm),1,1));mk=base[3]+x[3:6]*.001;iw=ix(s,'wrist');G={iw:(Rw,mk+Rw@(JP[iw]-JP[ix(s,'middle1')]))};L=local(s,x)
    for k in range(len(nm)):
        if nm[k][0]!=s or k<=iw or nm[k].startswith('_'):continue
        pR,pt=G[par[k]];G[k]=(pR@L.get(k,np.eye(3)),pt+pR@(JP[k]-JP[par[k]]))
    ie=ix(s,'elbow');
    if fd is not None:
        d0=Rw@unit(JP[ie]-JP[iw]);d1=unit(np.array(fd,float));a=np.cross(d0,d1);sn=np.linalg.norm(a);Re=rot(a/sn,np.arctan2(sn,d0@d1))@Rw if sn>1e-6 else Rw;G[ie]=(Re,G[iw][1]-Re@(JP[iw]-JP[ie]))
    else:G[ie]=G[iw][0],G[iw][1]-Rw@(JP[iw]-JP[ie])
    G[ix(s,'arm')]=G[ie][0],G[ie][1]-G[ie][0]@(JP[ie]-JP[ix(s,'arm')])
    for k,(R,t) in G.items():M[k,:3,:3]=R;M[k,:3,3]=t-R@JP[k]
    return M,G
def skin(M,ids,W=w,J=jo):
    A_=np.einsum('vk,vkij->vij',W[ids],M[J[ids]][:,:,:3]);return np.einsum('vij,vj->vi',A_[:,:,:3],P[ids])+A_[:,:,3]
class SD:
    def __init__(s,D,lo,h):s.D,s.lo,s.h=D,lo,h
    def __call__(s,p):
        q=(p-s.lo)/s.h;n=np.array(s.D.shape);o=np.clip(q,0,n-1.001);e=np.linalg.norm(q-o,axis=1)*s.h;i=o.astype(int);f=o-i;r=0
        for c in range(8):
            b=np.array([c&1,c>>1&1,c>>2&1]);r=r+np.prod(np.where(b,f,1-f),axis=1)*s.D[i[:,0]+b[0],i[:,1]+b[1],i[:,2]+b[2]]
        return r+e
dom=jo[np.arange(len(P)),w.argmax(1)]
def sets(s):
    f,c,n=frame(s);S={};H=np.array([nm[d][0]==s and not nm[d].endswith(('arm','elbow')) for d in dom]);rng=np.random.default_rng(1);S['all']=rng.permutation(np.where(H)[0])[:1700]
    for F in FN:
        for k in(1,2,3):
            d=unit(JP[ix(s,F+str(k+1))]-JP[ix(s,F+str(k))]);pd=unit(np.cross(AX[s,F],d));S[F,k]=np.where((dom==ix(s,F+str(k)))&(N@pd>.75))[0]
        e=JP[ix(s,F+'4')];d=unit(e-JP[ix(s,F+'3')]);pd=unit(np.cross(AX[s,F],d));S[F,'tip']=np.where((dom>=ix(s,F+'3'))&(dom<=ix(s,F+'4'))&(N@pd>.6)&(((P-e)@d)>-.008))[0]
    e=JP[ix(s,'thumb4')];d=unit(e-JP[ix(s,'thumb3')]);S['ttip']=np.where((dom>=ix(s,'thumb3'))&(dom<=ix(s,'thumb4'))&(((P-e)@d)>-.012))[0]
    for k in(2,3):
        d=unit(JP[ix(s,'thumb'+str(k+1))]-JP[ix(s,'thumb'+str(k))]);pd=unit(np.cross(AX[s,'t'],d));S['thumb',k]=np.where((dom==ix(s,'thumb'+str(k)))&(N@pd>.6))[0]
    m=(JP[ix(s,'thumb2')]+JP[ix(s,'point1')])/2;q=np.linalg.norm(P-m,axis=1);S['web']=np.where(H&(q<max(.016,np.sort(q[H])[25])))[0]
    pal=(P-JP[ix(s,'middle1')]);S['palm']=np.where(H&(N@n>.75)&((pal@f)<-.004)&((pal@f)>-.085))[0];return S
def cma(E,x0,s0,it=500,lam=22,seed=0,lo=None,hi=None):
    r=np.random.default_rng(seed);n=len(x0);m=x0.copy();C=np.eye(n);ps=np.zeros(n);pc=np.zeros(n);sg=1.;mu=lam//2;W=np.log(mu+.5)-np.log(np.arange(1,mu+1));W/=W.sum();me=1/(W**2).sum();cs=(me+2)/(n+me+5);ds=1+cs;cc=4/(n+4);c1=2/((n+1.3)**2+me);cm=min(1-c1,2*(me-2+1/me)/((n+2)**2+me));ch=np.sqrt(n);best=(1e9,x0)
    for g in range(it):
        if g%6==0:d,B=np.linalg.eigh((C+C.T)/2);d=np.sqrt(np.maximum(d,1e-12));iC=B@np.diag(1/d)@B.T
        Z=(r.standard_normal((lam,n))*d)@B.T;X=np.clip(m+sg*Z*s0,lo,hi);Y=(X-m)/s0/sg;e=np.array([E(x) for x in X]);o=e.argsort()
        if e[o[0]]<best[0]:best=(e[o[0]],X[o[0]])
        y=W@Y[o[:mu]];m=m+sg*y*s0;ps=(1-cs)*ps+np.sqrt(cs*(2-cs)*me)*iC@y;pc=(1-cc)*pc+np.sqrt(cc*(2-cc)*me)*y;C=(1-c1-cm)*C+c1*np.outer(pc,pc)+cm*(Y[o[:mu]].T*W)@Y[o[:mu]];sg=min(3,sg*np.exp(cs/ds*(np.linalg.norm(ps)/ch-1)))
    return best
def bounds(s,fr=1):
    lo=[-35]*3+[-40]*3+[-75,-75,-60,-35,-30];hi=[35]*3+[40]*3+[75,75,60,50,60]
    for F in FN:lo+=[-14,-35,-30,-25];hi+=[14,75,85,60]
    return np.array(lo,float),np.array(hi,float)
def energy(s,base,sdf,tg,x0,S,wt,top=.05,rw=0):
    f,c,n=frame(s);lo,hi=bounds(s);al=S['all'];cat=[];sl={};o=0;keys=[k for k in S if k!='all'];ids=np.concatenate([al]+[S[k] for k in keys]);o=len(al)
    for k in keys:sl[k]=slice(o,o+len(S[k]));o+=len(S[k])
    iw=w[ids];ij=jo[ids];pp=P[ids]
    sd_=np.array([18]*3+[18]*3+[25]*5+[6,30,35,30]*4)
    th=np.array([nm[d][2:].startswith('thumb') for d in dom[al]]);hg=[(~th,top,2.),(th,top+.014,2.)]
    def E(x,full=False):
        M,G=fk(s,x,base);A_=np.einsum('vk,vkij->vij',iw,M[ij][:,:,:3]);q=np.einsum('vij,vj->vi',A_[:,:,:3],pp)+A_[:,:,3];d=sdf(q)*1000;T={}
        T['pen']=3.*(np.clip(-d[:len(al)]-.8,0,20)**2).mean()+.25*np.clip(-d[:len(al)]-.8,0,20).max()
        for k,v in wt.items():T[k]=v*np.clip(np.abs(d[sl[k]]+.5),0,25).mean()
        for k,(p,v) in tg.items():T['to',k]=v*np.linalg.norm(q[sl[k]].mean(0)*1000-np.array(p)*1000)
        jg=lambda F,k:G[ix(s,F+str(k))][1]
        t=0
        for a,b in zip(FN[:-1],FN[1:]):
            for k in(2,3,4):
                u=np.linalg.norm(jg(a,k)-jg(b,k))*1000;t+=max(0,16.5-u)**2*.05+(max(0,u-27)**2*.02 if (s=='L' or a!='point') else 0)
        T['side']=t
        T['top']=sum(v*(np.clip(q[:len(al)][msk,1]-y,0,.05)*1000).mean() for msk,y,v in hg);T['rot']=.02*rw*(x[:3]**2).mean();T['prior']=PW*(((x-x0)/sd_)**2).mean()+.02*abs(x[14+4*np.arange(4)]-.6*x[13+4*np.arange(4)]).mean()
        return T if full else sum(T.values())
    return E,lo,hi
def remesh_sdf(M,ids_ok,sd):
    q=skin(M,np.arange(len(P)));T=A['I'][ids_ok[A['I']].all(1)];me=bpy.data.meshes.new('h');me.from_pydata(q.tolist(),[],T.tolist());b=BVHTree.FromPolygons(q.tolist(),T.tolist());D=np.full(sd.D.shape,1.,'f4');lo,hi=q[ids_ok].min(0)-.02,q[ids_ok].max(0)+.02
    # the glove is a closed sheet apart from the sleeve end, the nearest normal gives the side
    for x in range(D.shape[0]):
        X=sd.lo[0]+x*sd.h
        if not lo[0]<X<hi[0]:continue
        for y in range(0,D.shape[1]):
            Y=sd.lo[1]+y*sd.h
            if not lo[1]<Y<hi[1]:continue
            for z in range(0,D.shape[2]):
                c=Vector((X,Y,sd.lo[2]+z*sd.h));p_,nn,_,d=b.find_nearest(c,.03)
                if p_ is not None:D[x,y,z]=d if (c-p_).dot(nn)>0 else -d
    return D
if __name__=='__main__':
    PW=6.
    Z=np.load('sdf.npz');gun=SD(Z['D'],Z['lo'],float(Z['h']));it=int(sys.argv[2])
    def on(f,c):f=unit(np.array(f,float));c=np.array(c,float);c=unit(c-f*(c@f));return f,c
    f,c=on((1,-.20,.34),(.25,1,0));base={}
    def nn(s,f,c):F,C,Nn=frame(s);h=np.sign(np.cross(F,C)@Nn);return np.cross(f,c)*h
    base['R']=(f,c,nn('R',f,c),np.array([.012,-.002,.036]));print('R palm',base['R'][2])
    x0=np.zeros(27);x0[6:11]=[0,0,0,5,5];x0[11:]=[0,0,25,10, 0,35,40,20, 0,38,42,22, 0,38,42,22]
    x0[:]=[1,-2,8,13,-3,-8,-2,17,-60,-11,-24,-5,-9,33,59,5,53,34,20,6,60,24,17,-4,30,48,27];S=sets('R');print({k:len(v) for k,v in S.items()});wt={(F,k):.10 for F in FN[1:] for k in(1,2,3)};wt.update({(F,'tip'):.2 for F in FN[1:]});wt['palm']=.35;wt['thumb',3]=.10;wt['thumb',2]=.08;wt['point',1]=.08
    tg={('point','tip'):((.0545,.0165,.001),.35),'web':((-.034,.022,.003),.4),'ttip':((.040,.049,-.027),.5)}
    E,lo,hi=energy('R',base['R'],gun,tg,x0,S,wt,.045,1);t=time.time();R=min((cma(E,x0,np.array([2]*3+[3]*3+[4]*5+[2,5,5,4]*4),it,26,k,lo,hi) for k in(0,1)),key=lambda r:r[0]);print('R',round(R[0],2),{str(k):round(float(v),2) for k,v in E(R[1],True).items()},R[1].round(0).tolist(),round(time.time()-t))
    fdR=(-1,-.42,.34);MR,GR=fk('R',R[1],base['R'],fdR);own=np.array([nm[d][0]=='R' for d in dom]);D2=remesh_sdf(MR,own,gun);both=SD(np.minimum(gun.D,D2),gun.lo,gun.h);print('sdf',round(time.time()-t))
    f,c=on((.88,-.36,.22),(.4,.9,0));base['L']=(f,c,nn('L',f,c),np.array([.030,-.016,-.040]));print('L palm',base['L'][2])
    y0=np.zeros(27);y0[6:11]=[0,0,0,0,0];y0[11:]=[0,35,30,15]*4
    y0[:]=[-11,-19,-1,39,-17,14,-32,-18,-51,13,-26,-3,53,6,-7,6,59,-18,3,-2,45,-20,-11,-2,13,1,4];S=sets('L');wt={(F,k):.10 for F in FN for k in(1,2,3)};wt.update({(F,'tip'):.22 for F in FN});wt['palm']=.35;wt['thumb',3]=.10;wt['thumb',2]=.08
    tg={'ttip':((.080,.034,-.027),.5),('point','tip'):((.045,-.012,.034),.10)}
    E,lo,hi=energy('L',base['L'],both,tg,y0,S,wt,.034,1);L=min((cma(E,y0,np.array([2]*3+[3]*3+[4]*5+[2,5,5,4]*4),it,26,k,lo,hi) for k in(0,1)),key=lambda r:r[0]);print('L',round(L[0],2),{str(k):round(float(v),2) for k,v in E(L[1],True).items()},L[1].round(0).tolist(),round(time.time()-t))
    np.savez('pose.npz',R=R[1],L=L[1],bR=np.array(base['R']),bL=np.array(base['L']),fR=np.array(fdR),fL=np.array((-1,-.62,-.50)))
