import sys;sys.path.insert(0,sys.argv[1]);import numpy as np;from lib import *;from PIL import Image,ImageFilter,ImageDraw
import solve as Q

def box(a,r):
    for ax in(0,1):
        b=np.concatenate([np.zeros_like(a.take([0],ax)),np.cumsum(np.pad(a,[(r,r) if k==ax else (0,0) for k in(0,1)],'edge').astype('f8'),ax)],ax);n=a.shape[ax];a=(b.take(range(2*r+1,2*r+1+n),ax)-b.take(range(n),ax))/(2*r+1)
    return a
R=2048;A=Q.A;P=Q.P;N=Q.N;U=A['U'];I=A['I'];nm=Q.nm;dom=Q.dom
par=np.arange(len(P))
def fd(x):
    while par[x]!=x:par[x]=par[par[x]];x=par[x]
    return x
for t in I:
    a=fd(t[0])
    for q in t[1:]:par[fd(q)]=a
root=np.array([fd(i) for i in range(len(P))]);att=np.zeros((len(P),4))  # leather, sleeve, cuff, side
for r in np.unique(root):
    v=np.where(root==r)[0];k=np.bincount(dom[v],minlength=len(nm)).argmax();c=(U[v].min(0)+U[v].max(0))/2;s=nm[k][0]
    kind='sleeve' if c[1]>.3 and c[1]<.9 and c[0]<.6 and len(v)>700 else 'cuff' if c[1]>.88 and c[0]<.7 else 'finger' if np.ptp(U[v],0).max()<.28 else 'palm' if c[1]>.55 else 'back'
    print(len(v),nm[k],U[v].min(0).round(2),U[v].max(0).round(2),kind)
    if s not in'LR':continue
    f,cc,n=Q.frame(s)
    if kind=='sleeve':att[v,1]=1
    elif kind=='cuff':att[v,2]=1
    elif kind=='palm':att[v,0]=1
    elif kind=='finger':
        for i in v:
            b=nm[dom[i]];F=b[2:-1]
            if F in Q.FN:
                h=b[-1];h='3' if h=='4' else h;d=Q.unit(Q.JP[nm.index(s+'_'+F+str(int(h)+1))]-Q.JP[nm.index(s+'_'+F+h)]);pd=Q.unit(np.cross(Q.AX[s,F],d))
            elif F=='thumb':
                h=b[-1];h='3' if h=='4' else h;d=Q.unit(Q.JP[nm.index(s+'_thumb'+str(int(h)+1))]-Q.JP[nm.index(s+'_thumb'+h)]);pd=Q.unit(np.cross(Q.AX[s,'t'],d))
            else:pd=n
            att[i,0]=.5+.5*np.clip((N[i]@pd+.12)*3,-1,1)
# the attributes over the texture
buf=np.zeros((R,R,4),'f4');cov=np.zeros((R,R),bool);T=U[I]*R
for t,i in zip(T,I):
    lo=np.maximum(np.floor(t.min(0)).astype(int)-2,0);hi=np.minimum(np.ceil(t.max(0)).astype(int)+2,R-1)
    if (hi<=lo).any():continue
    x,y=np.meshgrid(np.arange(lo[0],hi[0]+1)+.5,np.arange(lo[1],hi[1]+1)+.5);a,b,c=t;d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
    if abs(d)<1e-9:continue
    l0=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d;l1=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d;l2=1-l0-l1;e=-2/np.sqrt(abs(d));ok=(l0>=e)&(l1>=e)&(l2>=e)
    yy,xx=np.where(ok);v=np.clip(np.stack([l0[ok],l1[ok],l2[ok]],1),0,1)@att[i];yy+=lo[1];xx+=lo[0];buf[yy,xx]=v;cov[yy,xx]=True
# outside the islands: nearest neighbour spread
for k in range(5):
    im=[box(buf[:,:,c]*cov,3) for c in range(4)];w=box(cov*1.,3);m=(~cov)&(w>1e-3)
    for c in range(4):buf[:,:,c][m]=(im[c]/np.maximum(w,1e-6))[m]
    cov=cov|m
up=lambda i:np.asarray(Image.open(f'tx/arm_Image_{i}.png').convert('RGB').resize((R,R),Image.LANCZOS)).astype('f4')/255
C,O,Nm=up(0),up(1),up(2);bl=lambda a,r:box(box(a,r),r)
L=C.mean(2);det=L/np.maximum(bl(L,45),.02);rg=np.random.default_rng(3)
def noise(s,seed):
    g=np.random.default_rng(seed).random((R//s+3,R//s+3)).astype('f4');return np.asarray(Image.fromarray(g).resize((R,R),Image.BICUBIC))
lea,slv,cuf=buf[:,:,0],buf[:,:,1],buf[:,:,2];fab=np.clip(1-lea-slv,0,1)
y,x=np.mgrid[0:R,0:R].astype('f4')
tw=.5+.5*np.sin((x+y)*2*np.pi/5.2);tw=tw*(.75+.25*np.sin((x-y)*2*np.pi/5.2))            # twill of the suit
kn=(.5+.5*np.sin(x*2*np.pi/5))*(.6+.4*np.sin(y*2*np.pi/3.6+np.pi*(np.floor(x/5)%2)))       # knit back of the glove
gr=noise(4,1)*.55+noise(8,2)*.45;gr=np.clip(1.6*abs(gr-.5)*2,0,1)                          # leather grain
wear=np.clip((det-1.12)*2.4,0,1)*(.5+.5*noise(64,5));dirt=noise(190,6)*.5+noise(70,7)*.3+noise(22,8)*.2;dirt=np.clip((dirt-.42)*3,0,1)
lin=lambda c:(np.array(c)/255.)**2.2
base=lin([84,86,68])*slv[...,None]+lin([101,103,86])*fab[...,None]+lin([105,106,95])*lea[...,None]
d=np.clip(det,.35,1.9)**1.5;col=base*d[...,None]*(.86+.28*noise(300,9))[...,None]
fib=(1-.20*(1-tw))*slv+(1-.22*(1-kn))*fab+(1-.22*gr)*lea;col*=fib[...,None]
col=col*(1-wear[...,None]*.5)+(base*1.9+.02)*wear[...,None]*.5                              # rubbed creases and seams
oil=lea*np.clip(noise(120,11)*1.4-.35,0,1);col*=(1-.42*oil)[...,None];col*=(1-.38*dirt[...,None]*np.array([.9,1.,1.08]))
ao=O[:,:,0];col*=(.55+.45*np.clip(ao,0,1))[...,None]
Image.fromarray((np.clip(col,0,1)**(1/2.2)*255+.5).astype('u1')).save('o_d.webp',quality=82,method=6)
h=.55*tw*slv+.5*kn*fab+.5*gr*lea;gy,gx=np.gradient(h);n=Nm*2-1;k=(.80*slv+.72*fab+.95*lea);nx=n[:,:,0]*k-gx*.42;ny=n[:,:,1]*k+gy*.42;nz=np.maximum(n[:,:,2],.2);l=np.sqrt(nx*nx+ny*ny+nz*nz);n=np.stack([nx,ny,nz],2)/l[...,None]
Image.fromarray(((n*.5+.5)*255+.5).astype('u1')).save('o_n.webp',quality=80,method=6)
ro=slv*(.86-.10*wear)+fab*(.84-.10*wear)+lea*(.60-.20*wear+.12*gr-.16*oil)+(O[:,:,1]-bl(O[:,:,1],30))*.5+.05*(dirt-.5)
o=np.stack([ao,np.clip(ro,.2,1),np.zeros_like(ro)],2);Image.fromarray((o*255).astype('u1')).resize((1024,1024),Image.BOX).save('o_r.webp',quality=84,method=6)
# ---- the pistol: dark phosphate finish, bare steel on the corners that rub in a holster
g=np.load('gun.npz');S=1024;im=lambda i:np.asarray(Image.open(f'tx/gun_Image_{i}.png').convert('RGB')).astype('f4')/255;c,o,nn=im(0),im(1),im(2);E=Image.new('L',(S*2,S*2),0);D=ImageDraw.Draw(E)
for k in(1,2,3,4):
    p,u,ii=g[f'p{k}'],g[f'u{k}'],g[f'i{k}'];fn=np.cross(p[ii[:,1]]-p[ii[:,0]],p[ii[:,2]]-p[ii[:,0]]);fn/=np.linalg.norm(fn,axis=1,keepdims=True)+1e-12;ed={};ce=p[ii].mean(1);key=np.round(p*2e5).astype(int)
    for t,q in enumerate(ii):
        for a,b in((0,1),(1,2),(2,0)):ed.setdefault(tuple(sorted((tuple(key[q[a]]),tuple(key[q[b]])))),[]).append((t,q[a],q[b]))
    for v in ed.values():
        if len(v)!=2:continue
        a,b=v;ca=fn[a[0]]@fn[b[0]]
        if ca<.86 and (ce[b[0]]-ce[a[0]])@fn[a[0]]<-1e-6 and np.linalg.norm(p[a[1]]-p[a[2]])>.002:
            for e in v:D.line([tuple(u[e[1]]*S*2),tuple(u[e[2]]*S*2)],fill=255,width=7)
E=np.asarray(E.filter(ImageFilter.GaussianBlur(2.6)).resize((S,S),Image.BOX)).astype('f4')/255;nz=lambda s,q:np.asarray(Image.fromarray(np.random.default_rng(q).random((S//s+3,S//s+3)).astype('f4')).resize((S,S),Image.BICUBIC))
met=o[:,:,2]>.5;ew=np.clip(E*1.5*np.clip(nz(26,1)*1.5-.35+.5*(nz(5,2)-.5),0,1),0,1)*met;brass=(c[:,:,0]-c[:,:,2])>.15
l=c**2.2;m=np.where(met[...,None],np.clip(l*1.9+.012,0,.5)*np.array([.97,1.,1.04]),l*.9+.004);m=np.where(brass[...,None],l,m);m=m*(1-ew[...,None])+np.array([.42,.41,.39])*ew[...,None]
scr=np.clip(nz(3,4)*nz(40,5)*2.2-1.05,0,1)*met;m+=scr[...,None]*.10
Image.fromarray((np.clip(m,0,1)**(1/2.2)*255).astype('u1')).save('g_d.webp',quality=86,method=6)
ro=np.where(met,np.clip(.30+.45*o[:,:,1]*.8+.10*(nz(60,7)-.5),.28,.7),np.clip(o[:,:,1],.5,.8));ro=ro*(1-ew)+.27*ew
Image.fromarray((np.stack([np.ones_like(ro),ro,met*1.],2)*255).astype('u1')).save('g_r.webp',quality=86,method=6);Image.fromarray((nn*255).astype('u1')).save('g_n.webp',quality=86,method=6)
