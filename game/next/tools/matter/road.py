# python road.py <layer 0..3> <dir>, then  road.py pack <dir> <out.webp>. Asphalt of our own, no photographs: crushed stone by the sieve curve of a Japanese dense mix (13 mm), pressed into bitumen,
# its tops worn flat by wheels; cracks that grow and branch, saw-cut service trenches with their sealed edges, bitumen poured into cracks. Every picture closes on itself.
# Sheet: 4 x 4 grey pictures of 1024; a row is a layer (0 stones 1.25 m, 1 old and cracked 1.85 m, 2 and 3 mended carriageway 8 m), a column a channel: brightness around .5, slope x, slope z, roughness
import sys,os,math,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));Z=1024
from PIL import Image,ImageDraw,ImageFilter
def noise(n,lo,hi,r,p=1.):   # noise that closes on itself: waves between lo and hi to the side
    k=np.hypot(*np.meshgrid(np.fft.fftfreq(n)*n,np.fft.rfftfreq(n)*n,indexing='ij'));a=np.where((k>=lo)&(k<=hi),1/np.maximum(k,1)**p,0);z=np.fft.irfft2(a*np.exp(2j*np.pi*r.random(k.shape)),(n,n));return z/z.std()
def blur(a,s):
    n=a.shape[0];k=np.hypot(*np.meshgrid(np.fft.fftfreq(n),np.fft.rfftfreq(n),indexing='ij'));return np.fft.irfft2(np.fft.rfft2(a)*np.exp(-2*(np.pi*s*k)**2),(n,n))
class Pen:   # lines on a closed sheet
    def __init__(s,n):s.n=n;s.im=Image.new('L',(n*2,n*2));s.g=ImageDraw.Draw(s.im)
    def line(s,a,b,w):
        N=s.n*2
        for i in(-N,0,N):
            for j in(-N,0,N):
                q=[a[0]*2+i,a[1]*2+j,b[0]*2+i,b[1]*2+j]
                if max(q[0],q[2])>-60 and min(q[0],q[2])<N+60 and max(q[1],q[3])>-60 and min(q[1],q[3])<N+60:s.g.line(q,fill=255,width=max(1,round(w*2)));e=w;s.g.ellipse([q[2]-e,q[3]-e,q[2]+e,q[3]+e],fill=255)
    def poly(s,P):
        N=s.n*2
        for i in(-N,0,N):
            for j in(-N,0,N):s.g.polygon([(x*2+i,y*2+j) for x,y in P],fill=255)
    def get(s):return np.asarray(s.im.resize((s.n,s.n),Image.BOX)).astype('f4')/255
def crack(pen,r,x,y,a,L,w,wob=.35,br=.03,lv=0,rec=None):
    a0=a;t=0
    while t<L:
        d=r.uniform(3,9);a+=r.normal(0,wob);a+=(a0-a)*.22;X,Y=x+math.cos(a)*d,y+math.sin(a)*d;q=w*(.55+.45*math.sin(math.pi*min(1,t/L+.12)))*r.uniform(.6,1.35);pen.line((x,y),(X,Y),q)
        if rec is not None:rec.append(((x,y),(X,Y)))
        x,y=X,Y;t+=d
        if lv<2 and r.random()<br:crack(pen,r,x,y,a+r.choice((-1,1))*r.uniform(.7,1.4),(L-t)*r.uniform(.15,.5),w*.7,wob,br,lv+1,rec)
def cells(n,c,r,pen,w,keep):   # crocodile skin: edges of cells round points, only where keep says so
    P=[((i+r.uniform(.1,.9))*n/c,(j+r.uniform(.1,.9))*n/c) for i in range(c) for j in range(c)];Q=np.array([(x+i*n,y+j*n) for i in(-1,0,1) for j in(-1,0,1) for x,y in P]);m=n//2;X,Y=np.meshgrid(np.arange(m)*2+1,np.arange(m)*2+1);d1=np.full((m,m),1e9);d2=d1.copy()
    wx,wy=noise(m,3,40,r,1.)*5,noise(m,3,40,r,1.)*5
    for x,y in Q:
        if x<-2*n/c or y<-2*n/c or x>n+2*n/c or y>n+2*n/c:continue
        d=np.hypot(X+wx-x,Y+wy-y);u=d<d1;d2=np.where(u,d1,np.minimum(d2,d));d1=np.where(u,d,d1)
    e=np.clip(1.4-(d2-d1)/w,0,1);e=np.asarray(Image.fromarray((e*255).astype('u1')).resize((n,n),Image.BICUBIC))/255.;return e*keep
def stones(L,r,lo,hi,cover,top,skip=None):   # crushed stone: many-sided hulls, laid without overlap from the big to the small; tops ground to one level
    import bpy,bmesh
    B=[]
    for i in range(40):
        bm=bmesh.new();p=r.normal(size=(15,3));p/=np.linalg.norm(p,axis=1,keepdims=True);p*=r.uniform(.82,1.08,(15,1))*np.array([1,r.uniform(.62,.95),r.uniform(.6,.9)])
        for q in p:bm.verts.new(q)
        bmesh.ops.convex_hull(bm,input=bm.verts);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.verts.index_update();B.append((np.array([v.co for v in bm.verts],'f4'),np.array([[v.index for v in f.verts] for f in bm.faces],'i4')));bm.free()
    G=1024;occ=np.zeros((G,G),bool);c=L/G;V,F,C,nv=[],[],[],0;want=cover*G*G;n=0
    for size in np.geomspace(hi,lo,9):
        goal=want*(1-math.sqrt(0))*(.19 if size>lo*1.6 else .10);done=0;tries=0;R=max(1,int(size/2/c+.5));yy,xx=np.mgrid[-R:R+1,-R:R+1];D=(yy**2+xx**2<=(size*.43/c)**2);dy,dx=yy[D],xx[D]
        K=int(goal/max(1,len(dy))*4);PX=r.integers(0,G,(K,2))
        for gx,gy in PX:
            if occ[gy,gx]:continue
            Y,X=(gy+dy)%G,(gx+dx)%G
            if occ[Y,X].mean()>.10 or(skip is not None and skip[int(gy*skip.shape[0]/G),int(gx*skip.shape[1]/G)]>.3):continue
            occ[Y,X]=1;done+=len(dy);n+=1;v,f=B[r.integers(40)];s=size/2*r.uniform(.86,1.16);a=r.uniform(0,6.283);ca,sa=math.cos(a),math.sin(a);t=r.normal(0,.35,2);v=v@np.array([[ca,sa,0],[-sa,ca,0],[0,0,1]])@np.array([[1,0,t[0]],[0,1,t[1]],[-t[0],-t[1],1]]);v=v*s;zt=top+r.normal(0,.00022);v[:,2]+=zt-s*r.uniform(.25,.62);v[:,2]=np.where(v[:,2]>zt,zt+(v[:,2]-zt)*.16,v[:,2])
            # the stone of the Kanto plain: grey hard sandstone and andesite, some dark, a few pale with quartz; bitumen still on the sides of many
            k=r.random();g=r.normal(.235,.05) if k<.74 else r.normal(.12,.03) if k<.9 else r.normal(.40,.07) if k<.985 else .62;g=max(.05,g);bare=np.clip(1-(zt-v[:,2])/(s*.55),0,1);film=r.uniform(.25,1.);col=g*(film*bare+.0)+.05*(1-film*bare);q=.60+.16*(1-bare)-.05*(k>.985)
            x0,y0=(gx+.5)*c-L/2,L/2-(gy+.5)*c
            for ox in(-L,0,L):
                for oy in(-L,0,L):
                    if abs(x0+ox)<L/2+hi and abs(y0+oy)<L/2+hi:V.append(v+np.array([x0+ox,y0+oy,0]));F.append(f+nv);C.append(np.stack([col,q],1));nv+=len(v)
            if done>goal:break
    print('stones',n,'of',round(size*1000,1),'mm up, cover',occ.mean().round(2),flush=True);return np.concatenate(V),np.concatenate(F),np.concatenate(C)
def build(k,d):
    import model as M
    M.start(40 if k<2 else 24);r=np.random.default_rng(40+k);m,sw=M.material(ao=.006 if k<2 else .05,low=.12);n=1024 if k<2 else 1400;L=[1.25,1.85,8,8][k];px=n/L
    if k<2:
        h=noise(n,3,24,r,1.2)*.0005+noise(n,60,420,r,.6)*.00030;ck=np.zeros((n,n),'f4');q=np.full((n,n),.80)
        if k:
            p=Pen(n)
            for i in range(7):crack(p,r,*r.uniform(0,n,2),r.uniform(0,6.28),r.uniform(.5,1.1)*n,2.4,.5,.05)
            ck=np.maximum(p.get(),cells(n,9,r,p,3.2,np.clip(noise(n,1,3,r)*1.1+.35,0,1)))
        lost=np.clip((noise(n,8,60,r,.8)-1.9)*3,0,1)*(1 if k else .6)   # here and there a stone has gone
        h-=np.minimum(blur(ck,1.0)*1.5,1)*.006+lost*.0035;h+=.0;dust=noise(n,4,90,r,.9);c=.060*(1+.10*dust)+.05*np.clip(blur(ck,4)*1.2-.2,0,1)*(1+.3*dust);q=q+.03*dust
        v,f=M.grid(h,L);M.mesh('bitumen',v,f,np.repeat(c.reshape(-1,1),3,1),np.repeat(q.reshape(-1,1),3,1),m,True)
        v,f,c=stones(L,r,.0026 if k==0 else .0042,.0125,.80 if k==0 else .84,.0012,blur(ck,1.6)+lost);o=M.mesh('stones',v,f,np.repeat(c[:,:1],3,1),np.repeat(c[:,1:],3,1),m)
    else:
        big=noise(n,1,7,r,1.1);mid=noise(n,8,70,r,1.);fine=noise(n,120,690,r,.35);h=big*.004+mid*.0009+fine*.00075;c=.165*(1+.09*big+.07*mid+.16*fine);q=.74+.03*mid+.02*fine
        # service trenches: saw cut, filled with a younger darker mix that has settled, or stands proud; edges run with bitumen
        for i in range(9 if k==2 else 5):
            w,l=r.uniform(.5,1.5),r.uniform(1.,3.4)
            if r.random()<.5:w,l=l,w
            x,y=r.uniform(0,n,2);a=r.normal(0,.012);W,H=w*px/2,l*px/2;P=[(x+math.cos(a)*i_-math.sin(a)*j_,y+math.sin(a)*i_+math.cos(a)*j_) for i_,j_ in((-W,-H),(W,-H),(W,H),(-W,H))];p=Pen(n);p.poly(P);s=p.get();age=r.uniform(.62,1.12);up=r.normal(-.002,.005);s2=blur(s,2.2)
            h=h*(1-s)+s*(big*.002+noise(n,10,60,r,1.)*.0011+fine*.00085)+s2*up;c=c*(1-s)+s*.165*age*(1+.06*noise(n,4,50,r,1.)+.17*fine);q=q*(1-s)+s*(.70+.02*fine)
            e=Pen(n);we=r.uniform(1.6,4.2)
            for j in range(4):
                A,B=np.array(P[j]),np.array(P[(j+1)%4]);N=max(2,int(np.hypot(*(B-A))/7));o=r.normal(0,.9,(N+1,2));o[0]=o[-1]=0;T=[A+(B-A)*t/N+o[t] for t in range(N+1)]
                for t in range(N):
                    if r.random()<.94:e.line(tuple(T[t]),tuple(T[t+1]),we*r.uniform(.5,1.3))
            z=e.get();z1=blur(z,.9);h=h+z1*.0026;c=c*(1-z1)+z1*.042;q=q*(1-z1)+z1*.46
        p=Pen(n);seal=Pen(n);rec=[]
        for i in range(5 if k==2 else 11):
            a=r.choice((0,1.57))+r.normal(0,.2);R=[];crack(p,r,*r.uniform(0,n,2),a,r.uniform(.3,1.)*n,1.5 if k==2 else 2.0,.42,.035,0,R)
            if r.random()<(.5 if k==2 else .3):
                for A,B in R:seal.line(A,B,r.uniform(5,7.5))
        ck=p.get()
        if k==3:ck=np.maximum(ck,cells(n,30,r,p,1.9,np.clip(noise(n,1,4,r)*1.6-1.1,0,1)))
        b=blur(ck,.7);h-=np.minimum(b*1.4,1)*.008;dust=np.clip(blur(ck,5)*1.4,0,1);c=c*(1+.35*dust*(k==3))*(1-.72*np.minimum(b*1.5,1));q=q+.06*dust
        z=np.clip(blur(seal.get(),1.1)*(1+.12*mid),0,1);h=h*(1-z*.7)+z*.0028;c=c*(1-z)+z*.040;q=q*(1-z)+z*.44
        # oil and water have dried on it
        st=np.clip(noise(n,2,16,r,1.3)-1.25,0,1);c*=1-.34*st;q-=.12*st;ch=np.clip(noise(n,2,14,r,1.3)-1.5,0,1);c*=1+.28*ch
        v,f=M.grid(h,L);M.mesh('road',v,f,np.repeat(np.clip(c,.02,.9).reshape(-1,1),3,1),np.repeat(q.reshape(-1,1),3,1),m,True)
    R=M.shoot([sw],L,Z,f'{d}/r{k}');np.savez_compressed(f'{d}/r{k}.npz',c=R['c'][...,0],n=R['n'][...,:2],q=R['q'][...,0]);print('done',k)
def pack(d,out):
    W=np.zeros((Z*4,Z*4),'u1')
    for i,(sc,sl,rs) in enumerate([(.085,.083,.034),(.066,.068,.038),(.064,.046,.050),(.080,.060,.060)]):
        z=np.load(f'{d}/r{i}.npz');c=z['c'];c=np.where(np.isfinite(c),c,c.mean());l=np.sqrt(np.maximum(c,1e-4));l=l/l.mean()-1;l=np.clip(l*sc*2/l.std()*1.,-.9,1.2)
        n=(z['n']-.5);n-=n.mean((0,1));n=np.clip(n*sl/n.std(),-.45,.45);q=z['q'];q=.695+(q-q.mean())*rs/max(1e-4,q.std());print(i,'bright',c.mean().round(3),'rel spread',(c.std()/c.mean()).round(3))
        for j,a in enumerate([.5*(1+l),.5+n[...,0],.5+n[...,1],q]):W[i*Z:i*Z+Z,j*Z:j*Z+Z]=(a.clip(0,1)*255).round()
    Image.fromarray(W).save(out,quality=60,method=6)
if sys.argv[1]=='pack':pack(*sys.argv[2:4])
else:build(int(sys.argv[1]),sys.argv[2])
