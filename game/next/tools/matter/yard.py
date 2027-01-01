# The ground and the hoarding of DUSTY's yard, no photographs.   python yard.py fill <dir> ; yard.py sheet <dir> ; yard.py plan <dir> ; then yard.py pack <dir> <assets dir>
# fill: 2.6 m of trodden fill after a house was pulled down, modelled in true size and rendered in Cycles: loam and cement dust, broken concrete, brick, roof tile, splinters, a nail, half sunk, closes on itself
# sheet: six steel hoarding sheets (ban-no kohan, 0.54 x 3 m) laid flat: chalked ivory paint, scratches to the zinc, rust that runs from the hook bolts, mud thrown up from the ground
# plan: the whole yard 84 x 24 m, 4 cm a point: where water stands, pale and dark ground, slope of the ruts the lorries left
import sys,os,math,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from PIL import Image,ImageDraw
import importlib.util
def noise(n,lo,hi,r,p=1.,m=None):
    m=m or n;k=np.hypot(*np.meshgrid(np.fft.fftfreq(n)*n,np.fft.rfftfreq(m)*m*(n/m),indexing='ij'));a=np.where((k>=lo)&(k<=hi),1/np.maximum(k,1)**p,0);z=np.fft.irfft2(a*np.exp(2j*np.pi*r.random(k.shape)),(n,m));return z/z.std()
def blur(a,sy,sx=None):
    n,m=a.shape;ky,kx=np.meshgrid(np.fft.fftfreq(n),np.fft.rfftfreq(m),indexing='ij');sx=sy if sx is None else sx;return np.fft.irfft2(np.fft.rfft2(a)*np.exp(-2*np.pi**2*((ky*sy)**2+(kx*sx)**2)),(n,m))
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
L=2.6;Z=1536
def fill(d):
    import bpy,bmesh,model as M
    M.start(40);r=np.random.default_rng(89);m,sw=M.material(ao=.035,low=.10);n=1536
    big=noise(n,1,5,r,1.2);mid=noise(n,6,60,r,1.25);fine=noise(n,70,700,r,.75);crumb=np.abs(noise(n,40,260,r,.6))
    h=big*.006+mid*.0034+fine*.0009+np.clip(crumb-1.1,0,2)*.0022
    # the crust has cracked where it dried, and is smeared smooth where a boot or a tyre turned
    dry=ss(.0,1.1,noise(n,2,9,r,1.1));pts=[((i+r.random())*n/16,(j+r.random())*n/16) for i in range(16) for j in range(16)];Q=np.array([(x+a*n,y+b*n) for a in(-1,0,1) for b in(-1,0,1) for x,y in pts]);wx,wy=noise(n,4,60,r,1.)*9,noise(n,4,60,r,1.)*9;X,Y=np.meshgrid(np.arange(n),np.arange(n));d1=np.full((n,n),1e9);d2=d1.copy()
    for x,y in Q:
        if min(x,y)<-200 or max(x,y)>n+200:continue
        D=np.hypot(X+wx-x,Y+wy-y);u=D<d1;d2=np.where(u,d1,np.minimum(d2,D));d1=np.where(u,D,d1)
    ck=np.clip(1.6-(d2-d1)/2.6,0,1)*dry;h-=blur(ck,.8)*.006
    dust=ss(-.9,1.5,noise(n,2,26,r,1.1)+mid*.35);loam=np.array([.092,.066,.046]);cem=np.array([.235,.215,.185]);c=loam*(1-dust[...,None]*.62)+cem*dust[...,None]*.62;c=c*(1+.10*fine+.10*mid)[...,None]*(1-.55*np.clip(ck*1.3,0,1))[...,None];q=.90-.05*(1-dust)+.02*fine
    v,f=M.grid(h,L);M.mesh('soil',v,f,np.clip(c,.01,.9).reshape(-1,3),np.stack([q,q,q],-1).reshape(-1,3),m,True)
    hat=lambda x,y:h[int((.5-y/L)*n)%n,int((x/L+.5)*n)%n]
    def hull(pts,cuts=2):
        bm=bmesh.new();[bm.verts.new(p) for p in pts];bmesh.ops.convex_hull(bm,input=bm.verts);bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bmesh.ops.triangulate(bm,faces=bm.faces[:]);bmesh.ops.subdivide_edges(bm,edges=bm.edges[:],cuts=cuts,use_grid_fill=True) if cuts else None;bmesh.ops.triangulate(bm,faces=bm.faces[:]);bm.verts.index_update();bm.verts.ensure_lookup_table();a=np.array([v.co for v in bm.verts],'f4'),np.array([[v.index for v in f.verts] for f in bm.faces],'i4');bm.free();return a
    conc=[];brick=[];tile=[];small=[]   # small: the same stones without extra corners, for what is under a fingertip
    for i in range(46):
        p=r.normal(size=(16,3));p/=np.abs(p).max(1,keepdims=True)**.6*np.linalg.norm(p,axis=1,keepdims=True)**.4;p*=np.array([1,r.uniform(.55,.95),r.uniform(.45,.8)])*r.uniform(.8,1.05,(16,1));a,b=hull(p);a+=r.normal(0,.018,a.shape)*(np.abs(a)>.02);conc.append((a,b));p_=hull(p,0);small.append(p_)
    for i in range(18):
        k=np.array([1,.55,.34]);p=(r.random((18,3))*2-1);ax=r.integers(0,3,18);p[np.arange(18),ax]=np.sign(p[np.arange(18),ax]);a,b=hull(p*k);a+=r.normal(0,.016,a.shape);brick.append((a,b))
    for i in range(14):
        p2=r.normal(size=(7,2));p2/=np.linalg.norm(p2,axis=1,keepdims=True);p2*=r.uniform(.6,1,(7,1));p=np.concatenate([np.c_[p2,np.full(7,.09)],np.c_[p2,np.full(7,-.09)]]);a,b=hull(p);a[:,2]+=.18*a[:,0]**2;tile.append((a,b))
    V,F,C,QQ=[],[],[],[];nv=0;cnt=0
    def put(shape,s,x,y,sink,col,spot,rough,flat=.3,sc=(1,1,1)):
        nonlocal nv,cnt
        v,f=shape;v=v*np.array(sc)*s/2;t=r.normal(0,flat,2);a=r.uniform(0,6.283);ca,sa=math.cos(a),math.sin(a);v=v@np.array([[1,0,t[0]],[0,1,t[1]],[-t[0],-t[1],1]])@np.array([[ca,sa,0],[-sa,ca,0],[0,0,1]]);hh=v[:,2].max()-v[:,2].min();v[:,2]+=hat(x,y)-v[:,2].min()-hh*sink
        # dust lies on the tops, wet loam clings to the foot
        up=np.clip((v[:,2]-hat(x,y))/max(hh*(1-sink),1e-4),0,1)[:,None];nz=r.normal(0,1,(len(v),1));cc=np.array(col)*(1+spot*nz);cc=cc*(.45+.55*up)+loam*(.55*(1-up))+cem*.10*up;cnt+=1
        for ox in(-L,0,L):
            for oy in(-L,0,L):
                if abs(x+ox)<L/2+s and abs(y+oy)<L/2+s:V.append(v+np.array([x+ox,y+oy,0]));F.append(f+nv);C.append(np.clip(cc,.01,.9));QQ.append(np.repeat(np.full((len(v),1),rough),3,1));nv+=len(v)
    clump=noise(256,1,10,r,1.);cl=lambda x,y:clump[int((y/L+.5)*256)%256,int((x/L+.5)*256)%256]
    for lo,hi,N in((.060,.125,16),(.032,.06,90),(.016,.032,520),(.008,.016,2600),(.004,.008,7000)):
        k=0
        while k<N:
            x,y=r.uniform(-L/2,L/2,2)
            if r.random()>.25+.75*ss(-.8,1.2,cl(x,y)):continue
            k+=1;s=r.uniform(lo,hi);u=r.random();g=r.normal(.27,.05)
            if s<.016:put(small[r.integers(46)],s,x,y,r.uniform(.3,.72),np.array([g*1.04,g,g*.91]) if u<.72 else np.array([.22,.085,.05])*r.uniform(.7,1.2) if u<.80 else np.array([.15,.135,.115])*r.uniform(.5,1.3),.05,.86)
            elif u<.70:put(conc[r.integers(46)],s,x,y,r.uniform(.35,.78),[g*1.04,g,g*.91],.07,.86)
            elif u<.80:put(brick[r.integers(18)],s*1.1,x,y,r.uniform(.3,.7),np.array([.22,.085,.05])*r.uniform(.7,1.2),.10,.90)
            elif u<.86:put(tile[r.integers(14)],s*1.25,x,y,r.uniform(.2,.6),np.array([.055,.062,.070])*r.uniform(.8,1.5),.08,.38,.12)
            else:put(conc[r.integers(46)],s,x,y,r.uniform(.3,.7),np.array([.15,.135,.115])*r.uniform(.5,1.3),.10,.72)
    for i in range(46):   # splinters of battens, nails, a little wire
        x,y=r.uniform(-L/2,L/2,2);l=r.uniform(.03,.20);put(brick[r.integers(18)],l,x,y,r.uniform(.1,.5),np.array([.25,.17,.095])*r.uniform(.4,1.1),.12,.85,.05,(1,r.uniform(.12,.3),.14))
    for i in range(14):
        x,y=r.uniform(-L/2,L/2,2);put(brick[3],r.uniform(.05,.09),x,y,.1,[.13,.055,.028],.2,.7,.03,(1,.09,.13))
    M.mesh('rubble',np.concatenate(V),np.concatenate(F),np.concatenate(C),np.concatenate(QQ),m);print('pieces',cnt,'faces',sum(len(f) for f in F),flush=True);V=F=C=QQ=None
    R=M.shoot([sw],L,Z,f'{d}/fill');np.savez_compressed(f'{d}/fill.npz',c=R['c'][...,:3],n=R['n'][...,:2],q=R['q'][...,0])
def sheet(d):   # 6 sheets across 3.24 m, 3 m high; 1024 x 948
    W,H=1024,948;r=np.random.default_rng(7);N=1024;cr=lambda a:a[:H,:W];y=np.linspace(3,0,H)[:,None]*np.ones((1,W));x=np.linspace(0,3.24,W,endpoint=False)[None]*np.ones((H,1));k=np.floor(x/.54).astype(int);u=(x/.54)%1;px=W/3.24
    base=np.array([[.50,.49,.43],[.46,.46,.41],[.53,.51,.44],[.35,.40,.41],[.49,.48,.42],[.42,.43,.39]])[k];tone=r.uniform(.84,1.04,6)[k];c=base*tone[...,None]*(1+.035*cr(noise(N,2,20,r,1.))+.03*cr(noise(N,60,500,r,.3)))[...,None];q=.58+.05*cr(noise(N,3,60,r,.8))
    im=Image.new('L',(W*2,H*2));g=ImageDraw.Draw(im)
    for i in range(150):
        a=r.normal(0,.5) if r.random()<.6 else r.normal(1.57,.25);l=r.exponential(90)+12;X,Y=r.uniform(0,W*2),H*2*(1-r.beta(1.3,2.0));P=[(X,Y)]
        for j in range(6):a+=r.normal(0,.05);X+=math.cos(a)*l/6;Y+=math.sin(a)*l/6;P.append((X,Y))
        g.line(P,fill=int(r.uniform(70,255)),width=int(r.choice([1,1,2,3])))
    sc=np.asarray(im.resize((W,H),Image.BOX)).astype('f4')/255
    zn=np.array([.36,.37,.37]);c=c*(1-sc[...,None]*.75)+zn*sc[...,None]*.75;q-=.12*sc
    rust=np.zeros((H,W));src=np.zeros((H,W))   # rust: from the foot, the cut edges, the bolts at two rails, then it runs
    for s in range(6):
        for yy in(.62,1.75,2.72):
            for uu in(.18,.84):
                X=int((s+uu)*.54*px);Y=int((3-yy)*px*H/(3*px)) if 0 else int((3-yy)/3*H);a=r.uniform(.2,1.);yyv,xx=np.ogrid[:H,:W];D=np.hypot(yyv-Y,xx-X);src=np.maximum(src,a*(D<3.6));bolt=D<2.6;c[bolt]=[.20,.12,.07]
                ln=int(r.exponential(150)*a)+10;w=r.uniform(1.,3.2)
                for t in range(min(ln,H-Y-1)):
                    wob=X+1.6*math.sin(t*.05+s);rust[Y+t]+=np.exp(-((np.arange(W)-wob)/w)**2)*.55*a*(1-t/ln)**1.3
    edge=np.exp(-np.minimum(u,1-u)*.54/.006)*ss(.2,1.4,cr(noise(N,3,50,r,.8)));foot=np.exp(-y/.10)*(.55+.45*cr(noise(N,8,90,r,.7)));blot=ss(2.0,2.9,cr(noise(N,10,120,r,.9)));R=np.clip(rust+src+edge*.55+foot*.8+blot*.9,0,1);R=np.clip(R*(1+.3*cr(noise(N,60,420,r,.4))),0,1)
    rc=np.array([.17,.075,.032])*(1+.25*cr(noise(N,20,300,r,.6)))[...,None];c=c*(1-R[...,None]*.88)+rc*R[...,None]*.88;q=q*(1-R)+.90*R
    m=np.clip(np.exp(-(y-.02)/.22)*1.0+ss(1.2,2.6,cr(noise(N,30,300,r,.7)))*np.exp(-y/.45)*1.2,0,1);c=c*(1-m[...,None]*.8)+np.array([.13,.10,.072])*m[...,None]*.8;q=q*(1-m)+.93*m   # mud
    dirt=np.exp(-(3-y)/.35)*.25+.16*np.clip(cr(noise(N,1,200,r,.2))*0+blur(np.repeat(r.normal(0,1,(1,W)),H,0),0.1,2.),0,2);c*=(1-np.clip(dirt,0,.45))[...,None]
    w=(u*.54)%.09;c*=(1-.16*(w<.030)-.42*np.exp(-((w-.037)/.006)**2)-.34*np.exp(-((w-.083)/.006)**2)+.10*np.exp(-((w-.060)/.010)**2))[...,None]*.62   # the ribs: shade gathers in the flanks, the crest is rubbed bright
    h=sc*-.25+cr(noise(N,3,9,r,1.))*3.2;gy,gx=np.gradient(h);np.savez_compressed(f'{d}/sheet.npz',c=np.clip(c,0,1),q=np.clip(q,0,1),nx=np.clip(.5-gx*.9,0,1),ny=np.clip(.5+gy*.9,0,1))
def plan(d):
    W,H=2048,584;r=np.random.default_rng(12);s=np.linspace(-42,42,W)[None]*np.ones((H,1));o=np.linspace(8,32,H)[:,None]*np.ones((1,W));N=2048;f=lambda a,b,p=1.:noise(N,a,b,r,p)[:H]
    big=f(5,26,1.3);mid=f(26,140,1.1);h=big*.030+mid*.008;rut=np.zeros((H,W));im=Image.new('F',(W,H));g=ImageDraw.Draw(im);X=lambda a:(a+42)/84*W;Y=lambda a:(a-8)/24*H
    def track(P,depth):   # a lorry: twin lines 1.9 m apart, pushed up at the sides
        nonlocal h
        P=np.array(P,float);t=np.linspace(0,len(P)-1,90);ps=np.interp(t,range(len(P)),P[:,0]);po=np.interp(t,range(len(P)),P[:,1]);ps=np.convolve(np.pad(ps,8,'edge'),np.ones(17)/17,'valid');po=np.convolve(np.pad(po,8,'edge'),np.ones(17)/17,'valid');ds,do=np.gradient(ps),np.gradient(po);l=np.hypot(ds,do)+1e-6
        for e in(-.95,.95):
            im=Image.new('L',(W*2,H*2));ImageDraw.Draw(im).line([(X(a-dd/ll*e)*2,Y(b+da/ll*e)*2) for a,b,da,dd,ll in zip(ps,po,ds,do,l)],fill=255,width=20);k=np.asarray(im.resize((W,H),Image.BOX)).astype('f4')/255;k1=blur(k,1.6);h=h-k1*depth+(blur(k,5)-k1*.75).clip(0)*depth*1.1;rut[:]=np.maximum(rut,k1)
    for P,e in(([(0,6),(0,14),(-4,19),(-12,16),(-18,13)],.05),([(0,6),(1,15),(8,19),(20,22),(32,24)],.07),([(1,6),(2,13),(10,15),(24,14),(38,15)],.06),([(-1,6),(-3,15),(-9,23),(-16,26),(-30,27)],.05),([(-16,10),(-26,14),(-34,13)],.035),([(36,24),(26,19),(14,24),(2,26),(-7,24)],.045)):track(P,e)
    # where she sets down the ground has been raked level, and the washed path to the lane is trodden
    flat=ss(8.5,5.5,np.hypot(s+26,o-20.6));path=ss(1.1,.35,np.abs(o-20.6-.5*np.sin(s*.5)))*(s<-26)*(s>-41.5);h=h*(1-.72*flat)+.012*flat;h=h*(1-.5*path)-.006*path
    lvl=h-blur(h,70)*.6;water=ss(-.020,-.046,lvl);damp=ss(.022,-.034,lvl+mid*.004);tone=np.clip(.5+.22*big+.10*mid-.28*rut-.14*path+.10*f(3,12,1.),0,1)
    gy,gx=np.gradient(h,24/H,84/W);print('water',(water>.5).mean().round(3),'damp',damp.mean().round(3));np.savez_compressed(f'{d}/plan.npz',w=.5*damp+.5*water,t=tone,gx=gx*(1-water),gy=gy*(1-water))
def pack(d,out):
    u8=lambda a:(np.clip(a,0,1)*255).round().astype('u1');z=np.load(f'{d}/fill.npz');c=np.nan_to_num(z['c']);n=z['n']-.5;n-=n.mean((0,1));q=z['q'];print('fill mean',c.mean((0,1)).round(3))
    enc=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-6)**(1/2.4)-.055)
    Image.fromarray(u8(enc(c))).save(f'{out}/yard-c.webp',quality=84,method=6);Image.fromarray(u8(np.stack([.5+n[...,0],.5+n[...,1],q],-1))).save(f'{out}/yard-n.webp',quality=70,method=6)
    z=np.load(f'{d}/plan.npz');a=np.stack([z['w'],z['t'],z['t']*0],-1);b=np.stack([.5+z['gx']*1.6,.5+z['gy']*1.6,z['t']*0],-1);Image.fromarray(u8(np.concatenate([a,b]))).save(f'{out}/yard-p.webp',quality=80,method=6)
    z=np.load(f'{d}/sheet.npz');a=enc(z['c']);b=np.stack([z['nx'],z['ny'],z['q']],-1);Image.fromarray(u8(np.concatenate([a,b]))).save(f'{out}/hoard.webp',quality=90,method=6)
    for f in('yard-c','yard-n','yard-p','hoard'):print(f,os.path.getsize(f'{out}/{f}.webp')//1024,'KB')
if sys.argv[1]=='pack':pack(*sys.argv[2:4])
else:{'fill':fill,'sheet':sheet,'plan':plan}[sys.argv[1]](sys.argv[2])
