# The glove of a helicopter pilot (GS/FRP-2, Nomex and thin sheepskin) out of the hand of the model: slimmer, true finger widths and lengths, one finer skin from the wrist to the tips, and the long snug cuff.
# python glove.py <this folder> -> glove.npz (rest pose, metres): everything solve.py, sleeve.py and exp.py need
import sys;sys.path.insert(0,sys.argv[1]);import numpy as np,bpy;from lib import *
SC=.75;A=arm();P=A['P']*SC;JP=A['jp']*SC;nm=A['nm'];par=A['par'];jo=A['jo'].copy();w=A['w'];U=A['U'];I=A['I'];unit=lambda v:v/np.linalg.norm(v);ix=lambda s,n:nm.index(s+'_'+n)
FN=['point','middle','ring','pink'];ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
for s in 'LR':jo[jo==ix(s,'arm')]=ix(s,'elbow')
dom=jo[np.arange(len(P)),w.argmax(1)]
pr=list(range(len(P)))
def fd(x):
    while pr[x]!=x:pr[x]=pr[pr[x]];x=pr[x]
    return x
for t in I:
    a=fd(t[0])
    for q in t[1:]:pr[fd(q)]=a
root=np.array([fd(i) for i in range(len(P))]);keep=np.ones(len(P),bool)
for r in np.unique(root):
    v=root==r;k=nm[np.bincount(dom[v],minlength=len(nm)).argmax()]
    if k.endswith('elbow') or v.sum()<10:keep[v]=False          # the old sleeve goes, a new one is sewn by sleeve.py
def frame(s,JP=JP):
    j=lambda n:JP[ix(s,n)];f=unit(j('middle1')-j('wrist'));c=j('point1')-j('pink1');c=unit(c-f*(c@f));n=np.cross(f,c)
    if (j('middle4')-j('middle1'))@n<0:n=-n
    return f,c,n
# half widths and half thicknesses (mm) of a large male hand in a thin glove: at the web, the middle joint, between, the last joint, the pad
W={'point':[11.0,10.3,9.5,9.0,7.9],'middle':[11.2,10.5,9.7,9.1,8.0],'ring':[10.6,9.9,9.1,8.5,7.5],'pink':[9.6,8.7,8.0,7.5,6.7],'thumb':[14.5,11.8,11.2,11.4,9.6]};LEN=1.07
Q=P.copy();J2=JP.copy();OUT={}
for s in 'RL':
    sd=np.array([nm[d][0]==s for d in dom]);f,c,n=frame(s);wr=JP[ix(s,'wrist')];K=JP[ix(s,'middle1')];g=lambda X:np.stack([(X-wr)@f,(X-wr)@c,(X-wr)@n],-1)
    hl=(K-wr)@f;X=g(P);JX=g(JP);hand=sd&keep;m=hand&(X[:,0]>.02)&(X[:,0]<hl*.95)&np.array([not nm[d][2:].startswith('thumb') for d in dom]);lo,hi=np.percentile(X[m],[3,97],0);print(s,'palm f',round(hl,3),'c',lo[1].round(3),hi[1].round(3),'n',lo[2].round(3),hi[2].round(3))
    cm=(JX[ix(s,'point1'),1]+JX[ix(s,'pink1'),1])/2;zp=hi[2]
    def body(Y):   # breadth and thickness of the palm; the palm side stays where it was, the back comes down
        Y=Y.copy();Y[:,1]=cm+(Y[:,1]-cm)*.94;Y[:,2]=zp+(Y[:,2]-zp)*.84;return Y
    B=body(X);JB=body(JX);sg=np.array([nm[k][0]==s for k in range(len(nm))]);JN=JB.copy()
    for F in ['thumb']+FN:
        ids=[ix(s,F+str(k)) for k in(1,2,3,4)];a=JB[ids];b=[a[0]]
        for k in range(3):b.append(b[-1]+(a[k+1]-a[k])*(LEN if F!='thumb' else 1.0))
        b=np.array(b);JN[ids]=b;v=np.where(hand&np.isin(dom,ids))[0];Y=B[v];n_=np.array([0,0,1.]);
        # nearest place on the line of joints, a little beyond its end
        best=np.full(len(v),1e9);sk=np.zeros(len(v));t_=np.zeros(len(v));kk=np.zeros(len(v),int)
        for k in range(3):
            d=a[k+1]-a[k];l=np.linalg.norm(d);t=(Y-a[k])@d/l/l;tc=np.clip(t,-.6 if k==0 else 0,1.6 if k==2 else 1);e=np.linalg.norm(Y-(a[k]+tc[:,None]*d),axis=1);o=e<best;best[o]=e[o];t_[o]=tc[o];kk[o]=k
        s_=kk+t_;d=(a[1:]-a[:-1])[kk];l=np.linalg.norm(d,axis=1);ctr=a[kk]+t_[:,None]*d;u=d/l[:,None];r=Y-ctr;pd=n_-u*(u@n_)[:,None];pd/=np.linalg.norm(pd,axis=1)[:,None]
        if F=='thumb':
            ax=np.cross(a[1]-a[0],a[2]-a[1]);ax=unit(ax);pd=np.cross(ax,u);pd*=np.sign(pd@np.array([0,-1*0,1])+1e-9)[:,None]
        ac=u*(r*u).sum(1)[:,None];r=r-ac;R=np.linalg.norm(r,axis=1)
        # present mean radius along the finger, smoothed, and the one it should have
        gx=np.linspace(-.3,3.2,29);cur=np.array([np.average(R,weights=np.exp(-((s_-x)/.16)**2)+1e-9) for x in gx]);R0=np.interp(s_,gx,cur);z=W[F];R1=np.interp(s_,[.2,1,1.5,2,2.6,3.2],[z[0],z[1],z[2],z[3],z[4],z[4]*.96])*.001
        k_=np.where(s_>2.5,1-(1-R1/R0)*1.0,R1/R0);k_=np.minimum(k_,1.04);wg=ss(.15,.75,s_) if F!='thumb' else ss(.35,1.0,s_);k_=1+(k_-1)*wg
        dd=(b[1:]-b[:-1])[kk];c2=b[kk]+t_[:,None]*dd
        pal=np.clip((r*pd).sum(1),0,None);sh=pd*((1-k_)*R0)[:,None]*(.85 if F!='thumb' else .5);B[v]=c2+ac+r*k_[:,None]+sh
    # wrist and cuff: an oval, drawn in by an elastic right behind the hand, a little wider where it runs up the arm
    e=JX[ix(s,'elbow')];ax=unit(e-JX[ix(s,'wrist')]);v=np.where(hand&(X[:,0]<.045))[0];h=(X[v]-JX[ix(s,'wrist')])@ax;oo=(B[v]-JB[ix(s,'wrist')]);ad=oo@ax;r=oo-np.outer(ad,ax);ad=ad+1.6*np.clip(ad+.004,0,None);h=h+1.6*np.clip(h+.004,0,None);an=np.arctan2(r@np.array([0,0,1.]),r@np.array([0,1.,0]));Rn=np.linalg.norm(r,axis=1)
    md=np.mean(r[np.abs(h-.02)<.02],0);aa=np.interp(h,[-.03,0,.02,.05,.09],[.034,.0305,.0300,.0330,.036]);bb=np.interp(h,[-.03,0,.02,.05,.09],[.0265,.0235,.0235,.027,.031]);q=r-md;a2=np.arctan2(q[:,2]/.0235,q[:,1]/.030);tr=np.zeros_like(r);tr[:,1]=aa*np.cos(a2);tr[:,2]=bb*np.sin(a2);tr-=np.outer(tr@ax,ax);kw=ss(-.045,.0,h)[:,None];B[v]=JB[ix(s,'wrist')]+np.outer(ad,ax)+(r*(1-kw)+(tr+md*.4)*kw)
    E=np.stack([f,c,n],1);Q[sd]=(wr+B@E.T)[sd];J2[sg]=(wr+JN@E.T)[sg];J2[[ix(s,x) for x in('wrist','elbow','arm')]]=JP[[ix(s,x) for x in('wrist','elbow','arm')]]
# one skin: points at the same place are one, subdivided once, then a light ironing of the old sculpted bulges
T=I[keep[I].all(1)];key=np.round(P*2e5).astype(int);_,f1,inv=np.unique(key[T.ravel()],axis=0,return_index=True,return_inverse=True);inv=inv.ravel();src=T.ravel()[f1];F=inv.reshape(-1,3);okf=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]);F=F[okf];T=T[okf]
V=np.zeros((len(src),3));cn=np.zeros(len(src));np.add.at(V,inv,Q[I[keep[I].all(1)].ravel()]);np.add.at(cn,inv,1);V/=cn[:,None]
Wt=np.zeros((len(src),len(nm)))
for k in range(4):np.add.at(Wt,(np.arange(len(src)),jo[src,k]),w[src,k])
nb=[[] for _ in V]
for t in F:
    for a,b in((0,1),(1,2),(2,0)):nb[t[a]].append(t[b]);nb[t[b]].append(t[a])
for _ in range(3):
    M=np.array([V[n].mean(0) for n in nb]);V=V+(M-V)*.38;M=np.array([V[n].mean(0) for n in nb]);V=V-(M-V)*.36
# sharper weights would crease the joints like cardboard: soften them as leather does
for _ in range(2):Wt=Wt*.6+.4*np.array([Wt[n].mean(0) for n in nb])
me=bpy.data.meshes.new('g');me.from_pydata(V.tolist(),[],F.tolist());uv=me.uv_layers.new();uv.data.foreach_set('uv',U[T.ravel()].ravel());ob=bpy.data.objects.new('g',me);bpy.context.scene.collection.objects.link(ob)
for k in range(len(nm)):
    vg=ob.vertex_groups.new(name=str(k));z=Wt[:,k]
    for i in np.where(z>.004)[0]:vg.add([int(i)],float(z[i]),'REPLACE')
# keep the islands as they are: seams where the pictures meet
sub=ob.modifiers.new('s','SUBSURF');sub.levels=1;sub.uv_smooth='PRESERVE_BOUNDARIES';sub.boundary_smooth='ALL';m=ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(preserve_all_data_layers=True,depsgraph=bpy.context.evaluated_depsgraph_get());m.calc_loop_triangles()
n=len(m.vertices);V2=np.array([v.co for v in m.vertices]);N2=np.array([v.normal for v in m.vertices]);W2=np.zeros((n,len(nm)))
for v in m.vertices:
    for g_ in v.groups:W2[v.index,g_.group]=g_.weight
for s in 'LR':   # the cuff goes over from the hand to the arm before the sleeve begins
    o_=JP[ix(s,'wrist')];a_=unit(JP[ix(s,'elbow')]-o_);z=(V2-o_)@a_;own=W2[:,[k for k in range(len(nm)) if nm[k][0]==s]].sum(1)>.5;we=ss(-.012,.030,z)*own;m_=we>0;e_=ix(s,'elbow');W2[m_,e_]=0;W2[m_]/=W2[m_].sum(1,keepdims=True)+1e-9;W2[m_]*=(1-we[m_])[:,None];W2[m_,e_]=we[m_]
LT=np.array([t.loops for t in m.loop_triangles]);lv=np.array([l.vertex_index for l in m.loops]);LU=np.zeros(len(m.loops)*2);m.uv_layers[0].data.foreach_get('uv',LU);LU=LU.reshape(-1,2)
kk=np.c_[lv,np.round(LU*40000).astype(int)];_,f1,inv=np.unique(kk,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();vi=lv[f1]
# knuckles under the skin: four at the root of the fingers, a smaller one on each middle joint
for s in 'LR':
    _,_,n_=frame(s,J2);own=W2[:,[k for k in range(len(nm)) if nm[k][0]==s]].sum(1)>.5
    for F in FN:
        for k,a_,g_ in((1,.0021,.0085),(2,.0009,.0060)):
            d=V2-J2[ix(s,F+str(k))];q=d+n_*.006;V2+=N2*(own*a_*np.exp(-(q**2).sum(1)/2/g_**2)*np.clip(-(N2@n_),0,1)*3**.5*.9)[:,None]
Tn=inv[LT];o=np.argsort(-W2,1)[:,:4];w4=np.take_along_axis(W2,o,1);w4/=w4.sum(1,keepdims=True)
print('glove',len(vi),len(Tn));np.savez('glove.npz',P=V2[vi],N=N2[vi],U=LU[f1],I=Tn,jo=o[vi],w=w4[vi],jp=J2,nm=np.array(nm),par=np.array(par))
