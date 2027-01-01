# The pictures of glove and sleeve (o_d colour, o_n slope, o_r shade+roughness), 2048 over both, .19 mm a pixel on the glove: the matter rendered by matter.py laid on in true size,
# and on it what the tailor and the wearer did: seams with their thread, creases over the joints, the elastic behind the hand, folds, wear. Nothing photographed, nothing of the pictures that came with the model.
# python bake.py <this folder> <matter dir> ; the pistol's pictures come from bake_gun.py
import sys;sys.path.insert(0,sys.argv[1]);import numpy as np;from PIL import Image,ImageDraw
M=sys.argv[2];R=2048;G=np.load('glove.npz');Z=np.load('sleeve.npz');nm=[str(x) for x in G['nm']];JP=G['jp'];P,N,U,I,jo,w=(G[k] for k in('P','N','U','I','jo','w'));ix=lambda s,n:nm.index(s+'_'+n);unit=lambda v:v/np.linalg.norm(v)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));dom=jo[np.arange(len(P)),w.argmax(1)]
pr=list(range(len(P)))
def fd(x):
    while pr[x]!=x:pr[x]=pr[pr[x]];x=pr[x]
    return x
for t in I:
    a=fd(t[0])
    for q in t[1:]:pr[fd(q)]=a
root=np.array([fd(i) for i in range(len(P))]);s='R';j=lambda q:JP[ix(s,q)];f=unit(j('middle1')-j('wrist'));c=j('point1')-j('pink1');c=unit(c-f*(c@f));n=np.cross(f,c);n=-n if (j('middle4')-j('middle1'))@n<0 else n;ax=unit(j('elbow')-j('wrist'))
mine=np.array([nm[d][0]=='R' for d in dom]);FN=['point','middle','ring','pink'];kind=np.zeros(len(P),int);A=np.zeros((len(P),8))   # A: leather, along the finger (phalanges), mm along, mm around, cuff h mm, palm f mm, palm c mm, side of the finger
for r in np.unique(root[mine]):
    v=np.where(root==r)[0];k=nm[np.bincount(dom[v],minlength=len(nm)).argmax()][2:];F=next((x for x in FN+['thumb'] if k.startswith(x)),None);span=np.ptp(U[v],0).max()
    if F and span<.28:
        kind[v]=3+(FN+['thumb']).index(F);a=np.array([j(F+str(q)) for q in(1,2,3,4)]);L=np.linalg.norm(a[1:]-a[:-1],axis=1);best=np.full(len(v),1e9);sk=np.zeros(len(v));u=np.zeros((len(v),3));ct=np.zeros((len(v),3))
        for q in range(3):
            d=(a[q+1]-a[q])/L[q];t=(P[v]-a[q])@d/L[q];tc=np.clip(t,-.6 if q==0 else 0,1.6 if q==2 else 1);p=a[q]+tc[:,None]*d*L[q];e=np.linalg.norm(P[v]-p,axis=1);o=e<best;best[o]=e[o];sk[o]=q+tc[o];u[o]=d;ct[o]=p[o]
        axf=unit(np.cross(a[1]-a[0],a[2]-a[1])) if F=='thumb' else None;pd=np.cross(axf,u) if F=='thumb' else n-u*(u@n)[:,None];pd/=np.linalg.norm(pd,axis=1)[:,None];pd*=np.sign((pd*(n-.0*c)).sum(1)+ (pd@(-c)*.6 if F=='thumb' else 0)+1e-9)[:,None] if F=='thumb' else 1
        rr=P[v]-ct;rr-=u*(rr*u).sum(1)[:,None];sdv=np.cross(u,pd);an=np.arctan2((rr*sdv).sum(1),(rr*pd).sum(1));cum=np.r_[0,np.cumsum(L)]*1000
        A[v,0]=(np.cos(an)+.20)*.5+.5;A[v,1]=sk;A[v,2]=np.interp(sk,[0,1,2,3,4],[0,cum[1],cum[2],cum[3],cum[3]+L[2]*1000]);A[v,3]=an*9.5;A[v,7]=np.sin(an)
    else:kind[v]=1 if (N[v]@n).mean()>0 else 2   # 1 palm, 2 back
    A[v,4]=(P[v]-j('wrist'))@ax*1000;A[v,5]=(P[v]-j('wrist'))@f*1000;A[v,6]=(P[v]-j('wrist'))@c*1000
    print(k,len(v),'kind',kind[v][0])
A[kind==1,0]=1
def raster(U,I,att,R=R):
    K=att.shape[1];buf=np.zeros((R,R,K),'f4');cov=np.zeros((R,R),bool)
    for t,i in zip(U[I]*R,I):
        lo=np.maximum(np.floor(t.min(0)).astype(int)-2,0);hi=np.minimum(np.ceil(t.max(0)).astype(int)+2,R-1)
        if (hi<=lo).any():continue
        x,y=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5);a,b,c_=t;d=(b[1]-c_[1])*(a[0]-c_[0])+(c_[0]-b[0])*(a[1]-c_[1])
        if abs(d)<1e-9:continue
        l0=((b[1]-c_[1])*(x-c_[0])+(c_[0]-b[0])*(y-c_[1]))/d;l1=((c_[1]-a[1])*(x-c_[0])+(a[0]-c_[0])*(y-c_[1]))/d;l2=1-l0-l1;e=-1.2/np.sqrt(abs(d));ok=(l0>=e)&(l1>=e)&(l2>=e);yy,xx=np.where(ok);buf[yy+lo[1],xx+lo[0]]=np.stack([l0[ok],l1[ok],l2[ok]],1)@att[i];cov[yy+lo[1],xx+lo[0]]=True
    return buf,cov
def box(a,r):
    for x in(0,1):
        b=np.concatenate([np.zeros_like(a.take([0],x)),np.cumsum(np.pad(a,[(r,r) if k==x else (0,0) for k in(0,1)],'edge').astype('f8'),x)],x);m=a.shape[x];a=(b.take(range(2*r+1,2*r+1+m),x)-b.take(range(m),x))/(2*r+1)
    return a
def noise(s,q):
    g=np.random.default_rng(q).random((R//s+3,R//s+3)).astype('f4');return np.asarray(Image.fromarray(g).resize((R,R),Image.BICUBIC))
Tm=I[mine[I].all(1)];B,cov=raster(U,Tm,np.c_[A,P*1000]);KD=np.zeros((R,R),int)
for k in range(1,8):
    T=Tm[(kind[Tm]==k).all(1)]
    if len(T):_,cv=raster(U,T,np.zeros((len(P),1)));KD[cv]=k
SB,scov=raster(Z['U'],Z['IR'][(Z['g'][Z['IR']]==0).all(1)],np.c_[Z['U'],Z['PR']*1000,Z['cv']]);tb,tcov=raster(Z['U'],Z['IR'][(Z['g'][Z['IR']]==1).all(1)],Z['U'])
lea,sk,al,ar,ch,pf,pc,side=[B[:,:,k] for k in range(8)];pos=B[:,:,8:11];fing=KD>=3;back=KD==2;palm=KD==1;thumb=KD==7
# the edge palm/back as a line in the picture, and how far every pixel is from it
W=Image.new('L',(R,R),0);D=ImageDraw.Draw(W);key=np.round(P*2e5).astype(int);_,iv=np.unique(key,axis=0,return_inverse=True);iv=iv.ravel();K1=set(iv[(kind==1)&mine]);K2=set(iv[(kind==2)&mine]);KF=set(iv[(kind==7)&mine]);ed={}
for t in Tm:
    for a,b in((0,1),(1,2),(2,0)):ed.setdefault(tuple(sorted((t[a],t[b]))),[]).append(0)
for(a,b),q in ed.items():
    if len(q)==1 and kind[a] in(1,2) and iv[a] in (K2 if kind[a]==1 else K1) and iv[b] in (K2 if kind[a]==1 else K1):D.line([tuple(U[a]*R),tuple(U[b]*R)],fill=255,width=2)
def dist(m,n=26):   # chamfer, in pixels
    d=np.where(m,0,99.).astype('f4')
    for _ in range(n):
        for dy,dx,c_ in((0,1,1),(1,0,1),(1,1,1.414),(1,-1,1.414)):
            for s_ in(1,-1):d=np.minimum(d,np.roll(d,(s_*dy,s_*dx),(0,1))+c_)
    return d
mm=.194;edge=dist(np.asarray(W)>0)*mm
# distance to the seam down the sides of the fingers, from the mask itself: leather on the front, knit on the back
g0,g1=np.gradient(box(lea,2));gl=np.hypot(g0,g1)/mm+1e-4;ds=np.where(fing,(lea-.5)/np.maximum(gl,.02),9);ds=np.clip(ds,-9,9)
wl=8+5*np.sin(pc*.11)   # where the leather of the palm ends at the heel of the hand, in mm before the wrist
pe=np.where(palm,-ch-wl,9);L_=np.where(fing,ss(-.25,.25,ds),np.where(palm,ss(-.25,.25,pe),0));kn=cov*(1-L_)
H=np.zeros((R,R),'f4');col=np.ones((R,R),'f4');thr=np.zeros((R,R),'f4')
def stitch(d,t,at,len_=2.9,gap=.8,r=.33):   # thread in and out of the leather, lying along the seam
    global H,thr
    q=np.mod(t,len_+gap)-(len_+gap)/2;e=np.hypot(d-at,np.maximum(abs(q)-len_/2+r,0));k=np.clip(1-(e/r)**2,0,1)**.5;dip=np.exp(-((abs(q)-(len_+gap)/2)/.35)**2)*np.exp(-((d-at)/.45)**2);H+=(.20*k-.16*dip-.10*np.exp(-((d-at)/.7)**2)*(1-k))*cov;thr=np.maximum(thr,(k>.15)*1.)
sm=np.where(fing,al,pf)
for d,t,m in((ds,al,fing),(pe,pc,palm)):
    H+=m*(.42*ss(-.10,.28,d)-.32*np.exp(-((d+.05)/.30)**2)+.10*np.exp(-((d-.9)/.7)**2));keep=H.copy();k0=thr.copy();stitch(np.where(m,d,9),t,1.55)
e_=np.where(palm|back,edge,9);H-=.45*np.exp(-(e_/.45)**2);H+=.16*np.exp(-((e_-1.1)/.6)**2);stitch(np.where(palm&(pe>1),edge,9),pf,1.7)
# creases across the joints: deep on the leather inside, shallow in the knit outside
rg=np.random.default_rng(12);wob=(noise(40,31)-.5)*1.6+(noise(14,32)-.5)*.5
for J,ng in((1.,4),(2.,3),(.12,2)):
    i0=np.interp(J,[0,1,2,3],[0,1,2,3]);d=(sk-J)*np.where(thumb,26,23)+wob
    for q in range(ng):
        o=(q-(ng-1)/2)*2.3+rg.normal(0,.4);w_=.42+.2*rg.random();cr=np.exp(-((d-o+.35*np.sin(ar*.35+q))/w_)**2);H-=fing*cr*(.34*L_*np.clip(1.15-abs(ar)/16,0,1)+.17*(1-L_))
    H+=fing*(1-L_)*.22*np.exp(-((d)/4.2)**2)
def line(P0,P1,bow,dep,wd):   # a crease of the palm between two places (f,c in mm)
    global H
    a=np.array(P0,float);b=np.array(P1,float);l=np.linalg.norm(b-a);u=(b-a)/l;x=(pf-a[0])*u[0]+(pc-a[1])*u[1];y=-(pf-a[0])*u[1]+(pc-a[1])*u[0]-bow*4*(x/l)*(1-x/l)+wob*.5;H-=palm*dep*np.exp(-(y/wd)**2)*ss(-6,4,x)*ss(-6,4,l-x)
line((96,-44),(92,26),-7,.5,.8);line((84,32),(74,-40),8,.45,.8);line((80,33),(14,2),-14,.55,.9);line((60,12),(30,-26),5,.28,.7);line((40,30),(66,14),3,.3,.7);line((34,34),(56,20),3,.25,.7)
# soft folds of thin stuff over bone: slanting, gone where the hand is round
rd=lambda s,q,p:np.clip(1-abs(noise(s,q)-.5)*p,0,1)**2
H+=(back|palm)*(rd(70,41,6)*.42+rd(34,42,6)*.20)*(.5+.5*back);H+=fing*rd(44,43,6)*.20;H+=L_*rd(16,44,6)*.10
# the elastic: five drawn threads, the knit puckers between them
an=np.arctan2((pos-j('wrist')*1000)@n*1.,(pos-j('wrist')*1000)@c)*29;el=ss(-9,-3,ch)*ss(17,11,ch)*(.45+1.1*noise(46,54))*(palm*ss(.5,-1.5,pe)+back);ro=ch/4.6;pk=abs(np.sin(np.pi*ro));jt=(noise(26,51)-.5)*6+(noise(11,55)-.5)*2
H+=el*(.20*pk*np.cos(2*np.pi*(an+jt)/2.5)+.30*pk-.25*np.exp(-((ro-np.round(ro))*4.6/.5)**2));H+=(palm|back)*ss(18,26,ch)*rd(30,52,5)*.3
# ---- the sleeve: hem, rows of sewing, the long seam; the tab with its border of thread
u_=(SB[:,:,0]-.002)/.554;v_=(SB[:,:,1]-.452)/.546;hm=v_*300;cm=u_*300;HS=np.zeros((R,R),'f4')
def st2(d,t,at):
    global HS,thr
    q=np.mod(t,3.0)-1.5;e=np.hypot(d-at,np.maximum(abs(q)-.95,0));k=np.clip(1-(e/.30)**2,0,1)**.5;HS=HS+.30*k-.20*np.exp(-((d-at)/.9)**2)*(1-k);thr=np.maximum(thr,(k>.15)*scov)
HS+=.5*ss(24.6,24.0,hm);
for a in(1.9,22.4):st2(hm,cm,a)
sd_=np.minimum(abs(cm-92),9);HS+=.5*ss(.0,.5,cm-92)*ss(9.5,8.7,cm-92)*ss(24,25,hm);st2(cm-92,hm,1.6);st2(cm-92,hm,7.4);HS*=scov;HS+=scov*(rd(60,61,5)*.35+rd(24,62,5)*.14)
tu=(tb[:,:,0]-.566)/.060*24;tv=(tb[:,:,1]-.462)/.160*66;bd=np.minimum(np.minimum(tu,24-tu),np.minimum(tv,66-tv));HT=np.zeros((R,R),'f4');q=np.mod(np.where(np.minimum(tu,24-tu)<np.minimum(tv,66-tv),tv,tu),3.)-1.5;e=np.hypot(bd-2.4,np.maximum(abs(q)-.95,0));k=np.clip(1-(e/.3)**2,0,1)**.5;HT+=tcov*(.22*k-.2*np.exp(-((bd-2.4)/.9)**2)*(1-k));thr=np.maximum(thr,(k>.15)*tcov)
# ---- matter, laid in the grain of each piece
def tile(nme,L,sc,ang=0,x=None,y=None):   # colour, slope, roughness at pixel resolution
    o=[];px=max(8,int(round(L/sc)));yy,xx=np.mgrid[0:R,0:R].astype('f4')
    if x is None:x,y=xx,yy
    else:x,y=x/sc,y/sc
    a=np.cos(ang);b=np.sin(ang);X=(x*a+y*b)%px;Y=(-x*b+y*a)%px;i=X.astype(int);jj=Y.astype(int);fx,fy=(X-i)[...,None],(Y-jj)[...,None];i%=px;jj%=px;i2,j2=(i+1)%px,(jj+1)%px
    for k in 'cnq':
        t=np.load(f'{M}/{nme}-{k}.npy');n_=t.shape[0];s_=np.cumsum(np.cumsum(np.pad(np.tile(t,(1,1,1)),((1,0),(1,0),(0,0))).astype('f8'),0),1);ed_=np.round(np.linspace(0,n_,px+1)).astype(int);ar_=np.diff(ed_);t=((s_[ed_[1:]][:,ed_[1:]]-s_[ed_[:-1]][:,ed_[1:]]-s_[ed_[1:]][:,ed_[:-1]]+s_[ed_[:-1]][:,ed_[:-1]])/(ar_[:,None]*ar_[None])[...,None]).astype('f4')
        o.append((t[jj,i]*(1-fx)+t[jj,i2]*fx)*(1-fy)+(t[j2,i]*(1-fx)+t[j2,i2]*fx)*fy)
    nn=o[1]*2-1;gx=nn[...,0]*a+nn[...,1]*b;gy=-(nn[...,1]*a-nn[...,0]*b);nz=np.maximum(nn[...,2],.3)   # slopes along the picture, down counted positive
    gx=nn[...,0]*a+(-nn[...,1])*-b;gy=nn[...,0]*b+(-nn[...,1])*a;return o[0],np.stack([gx/nz,gy/nz],2),o[2][...,0]
def grain(m):   # direction of the finger in the picture for one piece
    gy,gx=np.gradient(np.where(m,al if (KD[m]>=3).all() else pf,0));q=m&(box(m*1.,3)>.999);return np.arctan2(np.median(gx[q]),np.median(gy[q]))
Cc=np.zeros((R,R,3),'f4');S=np.zeros((R,R,2),'f4');Ro=np.full((R,R),.8,'f4')
for k in range(1,8):
    m=KD==k
    if not m.any():continue
    an_=-grain(m);ck,sk_,qk=tile('knit',16.,mm,an_);cl_,sl_,ql=tile('skin',24.,mm,an_);l=L_[...,None];m3=m[...,None];cl_=(cl_*.45+np.array([.215,.218,.181])*.55)*np.array([.93,1.,.97]);Cc=np.where(m3,ck*(1-l)+cl_*l,Cc);S=np.where(m3,sk_*(1-l)*.85+sl_*l*1.25,S);Ro=np.where(m,qk*(1-L_)+ql*L_,Ro);print('piece',k,round(float(np.degrees(an_))))
cw,sw,qw=tile('weave',12.,.29,0);mw=scov|tcov;cw=np.where(mw[...,None],cw,0);Cc=np.where(mw[...,None],cw,Cc);S=np.where(mw[...,None],sw*.8,S);Ro=np.where(mw,qw,Ro)
# ---- colour of use: paler on what rubs, darker in the creases and where fingers sweat
Hs=np.where(mw,HS+HT,H);cav=np.clip((box(Hs,7)-Hs)*1.9,-.35,.75);rub=np.clip(-cav*2,0,1);sdk=np.maximum(np.where(fing,np.exp(-((ds+.05)/.45)**2),0),np.maximum(np.where(palm,np.exp(-((pe+.05)/.45)**2),0),np.exp(-(e_/.5)**2)));C1=Cc*(1-.55*sdk)[...,None]*(1+.085*np.where(scov,SB[:,:,5],0))[...,None]*(1-np.clip(cav,0,1)*.50)[...,None]*(1+.28*rub)[...,None]
blot=noise(150,71)*.5+noise(52,72)*.3+noise(17,73)*.2;C1*=(.90+.17*(blot-.5)+.05*(noise(5,74)-.5))[...,None];sweat=L_*ss(1.9,2.9,sk)*fing*.30+L_*palm*ss(.45,.75,noise(120,75))*.10;C1*=(1-sweat)[...,None]
tc=np.where(mw[...,None],np.array([.17,.19,.12]),np.array([.30,.32,.235]));C1=C1*(1-thr[...,None]*.8)+tc*thr[...,None]*.8
Ro=np.clip(Ro-.10*rub*L_-.16*sweat+.10*np.clip(cav,0,1),.3,.95)
gy,gx=np.gradient(Hs);sc=np.where(mw,.29,mm);nx=S[...,0]-gx/sc;ny=S[...,1]-gy/sc;nz=np.ones_like(nx);l=np.sqrt(nx*nx+ny*ny+1);Nn=np.stack([nx/l,ny/l,nz/l],2);full=cov|mw
ao=np.clip(1-np.clip(box(Hs,5)-Hs,0,1)*.9,.3,1)
def spread(a,c,n=14):
    c=c.copy();a=a.copy();a[~c]=0
    for _ in range(n//2):
        w_=box(c*1.,2);b=np.stack([box(a[...,k]*c,2) for k in range(a.shape[2])],2);m=(~c)&(w_>1e-3);a[m]=b[m]/w_[m][:,None];c|=m
    a[~c]=a[c].mean(0);return a
srgb=lambda x:np.where(x<.0031308,x*12.92,1.055*np.clip(x,1e-6,1)**(1/2.4)-.055)
Image.fromarray((np.clip(srgb(spread(C1,full)),0,1)*255+.5).astype('u1')).save('o_d.webp',quality=86,method=6)
Image.fromarray((np.clip(spread(Nn*.5+.5,full),0,1)*255+.5).astype('u1')).save('o_n.webp',quality=84,method=6)
Image.fromarray((np.clip(spread(np.stack([ao,Ro,0*Ro],2),full),0,1)*255+.5).astype('u1')).resize((1024,1024),Image.BOX).save('o_r.webp',quality=86,method=6)
print('mean colour glove',C1[cov].mean(0).round(3),'sleeve',C1[mw].mean(0).round(3))
