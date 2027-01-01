# python twigs.py <cell 0..7> <dir>, then  twigs.py pack <dir> <assets>. Twigs full of leaves and two barks, modelled in true size and rendered (model.py); no photographs.
# tree-c.webp colour and alpha, tree-n.webp slope (roughness in blue): 4 x 2 cells of 512. Upper row: ginkgo a, b, zelkova a, b. Lower: evergreen oak a, b, bark with furrows (ginkgo, oak), bark of zelkova
import sys,os,math,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));Z=512;CELL=.62
def noise(n,lo,hi,r,p=1.,sy=1.):   # closes on itself; sy > 1: drawn out upwards, < 1 to the side
    k=np.hypot(*np.meshgrid(np.fft.fftfreq(n)*n*sy,np.fft.rfftfreq(n)*n,indexing='ij'));a=np.where((k>=lo)&(k<=hi),1/np.maximum(k,1)**p,0);z=np.fft.irfft2(a*np.exp(2j*np.pi*r.random(k.shape)),(n,n));return z/z.std()
mix=lambda a,b,t:a+(b-a)*np.asarray(t)[...,None]
def leaf(kind,r):   # length 1 along y, foot at 0, face to z. -> points, quads, colour, roughness
    if kind=='ginkgo':
        nr,na=18,61;R,A=np.meshgrid(np.linspace(0,1,nr),np.linspace(-1,1,na),indexing='ij');w=r.uniform(.78,1.08);a=A*w;no=r.uniform(.05,.42)*(r.random()<.75);edge=.72+.030*np.sin(a*8+r.uniform(0,6))+.018*np.sin(a*21+r.uniform(0,6))-no*np.exp(-(a/.06)**2)-.07*A**4;rad=.02+R*edge;rib=np.sin(a*74);f=r.uniform(-.35,.35);z=.008*rib*R+.10*R*R*np.sin(a*2.4+r.uniform(0,6))*r.uniform(.3,1)+f*rad*np.abs(np.sin(a))-.10*R**3
        x,y=rad*np.sin(a),.28+rad*np.cos(a);k=r.random();base=mix(np.array([.62,.40,.025]),np.array([.80,.50,.018]),k);c=mix(np.array([.46,.42,.05]),base,np.clip(R*1.7-.1+.5*(k-.5),0,1));c=c*(1+.07*rib[...,None])*r.uniform(.84,1.1);c=mix(c,np.array([.33,.17,.03]),np.clip((R-.93)*14,0,1)*r.uniform(0,.6));q=np.full(R.shape,.62);stalk=.28
    else:
        oak=kind=='oak';nt,nu=46,23;t,u=np.meshgrid(np.linspace(0,1,nt),np.linspace(-1,1,nu),indexing='ij');V=11 if oak else 9
        if oak:wd=.150*np.sin(math.pi*t**.86)**.80*(1-.25*t);tooth=.045*np.clip(t-.45,0,1)*2
        else:wd=.235*np.sin(math.pi*t**.66)**.88*(1-.30*t);tooth=np.full(t.shape,.11)
        ph=(t*V-np.abs(u)*1.15)%1;wd=wd*(1+tooth*(((t*V)%1)-.5)*2);side=np.exp(-((ph-.5)/.10)**2);rib=np.exp(-(u/.07)**2);fold=r.uniform(.05,.45)*(.6 if oak else 1);curl=r.uniform(-.35,.15);x=u*wd;y=.10+.90*t;z=fold*np.abs(x)+curl*t*t*.5+.012*np.sin(math.pi*ph)*(1-np.abs(u))*(1.3 if not oak else .8)-.010*side-.014*rib+.02*np.sin(t*9+r.uniform(0,6))*u*(0.6 if oak else 1.3);z=z+r.uniform(-.25,.25)*x
        if oak:
            o=r.random();b=mix(np.array([.040,.082,.022]),np.array([.085,.140,.034]),o**2);c=np.broadcast_to(b,t.shape+(3,)).copy();c=mix(c,np.array([.19,.24,.085]),np.clip(rib*.75+side*.28,0,1));c*=(1+.16*np.sin(ph*6.28)[...,None]);q=np.full(t.shape,.12)
            if r.random()<.06:c=mix(c,np.array([.30,.20,.05]),np.full(t.shape,.7))
        else:
            o=r.random();P=np.array([[.34,.115,.030],[.42,.19,.040],[.24,.075,.030],[.20,.16,.045]]);b=P[r.choice(4,p=[.42,.27,.19,.12])]*r.uniform(.8,1.15);c=np.broadcast_to(b,t.shape+(3,)).copy();c=mix(c,b*np.array([1.5,1.7,1.5]),np.clip(rib*.7+side*.35,0,1));c=mix(c,b*np.array([.55,.50,.6]),np.clip(np.abs(u)**4*r.uniform(0,1)+.0,0,1));c*=(1+.14*np.sin(t*23+u*7+r.uniform(0,6))[...,None]);q=np.full(t.shape,.80)
        stalk=.10
    n,m=x.shape;i=np.arange(n*m).reshape(n,m);f=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4);v=np.stack([x,y,z],-1).reshape(-1,3);c=c.reshape(-1,3);q=q.reshape(-1)
    # the stalk: a thin four sided rod
    T=np.linspace(0,stalk*1.05,5);o=len(v);w=.011;S=np.array([[dx*w,y_,dz*w] for y_ in T for dx,dz in((-1,0),(0,-1),(1,0),(0,1))]);g=[[o+a*4+b,o+a*4+(b+1)%4,o+a*4+4+(b+1)%4,o+a*4+4+b] for a in range(4) for b in range(4)]
    sc={'ginkgo':(.44,.38,.07),'oak':(.16,.17,.06),'zelkova':(.16,.08,.03)}[kind];return np.concatenate([v,S]),np.concatenate([f,np.array(g)]),np.concatenate([c,np.tile(sc,(len(S),1))]),np.concatenate([q,np.full(len(S),.8)])
def build(k,d):
    import model as M
    M.start(32,2);r=np.random.default_rng(90+k);m,sw=M.material(ao=.05 if k<6 else .03,low=.22)
    if k<6:
        kind=['ginkgo','ginkgo','zelkova','zelkova','oak','oak'][k];n,size,bunch,sway=[(50,.072,3,.10),(40,.068,3,.35),(118,.066,2,.2),(96,.062,2,.5),(92,.100,2,.15),(74,.095,2,.4)][k];wood=[(.16,.125,.085),(.085,.060,.042),(.060,.062,.034)][k//2];B=[leaf(kind,r) for _ in range(28)];VV,FF,CC,QQ,nv=[],[],[],[],0
        def add(v,f,c,q):
            nonlocal nv;VV.append(v);FF.append(f+nv);CC.append(np.broadcast_to(c,(len(v),3)));QQ.append(np.broadcast_to(q,(len(v),)));nv+=len(v)
        def rod(P,w0,w1):
            P=np.array(P);N=len(P);v=[]
            for i,p in enumerate(P):
                t=P[min(N-1,i+1)]-P[max(0,i-1)];t/=np.linalg.norm(t);a=np.cross(t,[0,0,1.]);a/=np.linalg.norm(a)+1e-9;b=np.cross(t,a);w=w0+(w1-w0)*i/(N-1);v+=[p+w*(a*math.cos(e)+b*math.sin(e)) for e in np.arange(6)*math.pi/3]
            add(np.array(v),np.array([[a*6+b,a*6+(b+1)%6,a*6+6+(b+1)%6,a*6+6+b] for a in range(N-1) for b in range(6)]),np.array(wood)*r.uniform(.85,1.15),.85)
        P=[];x,y,a,z=0.,-CELL/2+.001,0.,0.
        for i in range(24):P.append((x,y,z));a+=r.normal(0,.05);x+=math.sin(a)*CELL*.033;y+=math.cos(a)*CELL*.033;z+=r.normal(0,.002)
        side=[]
        for i in range(3,22,3):
            for sg in(-1,1):
                b=sg*(.75+.3*r.random());l=CELL*(.30-.008*i)*r.uniform(.6,1.1);q=[P[i]];dz=r.uniform(-.5,.5)
                for j in range(8):b-=sg*.03;q.append((q[-1][0]+math.sin(b)*l/8,q[-1][1]+math.cos(b)*l/8*(1-sway*.4),q[-1][2]+dz*l/8))
                side.append(q)
        for q in side:rod(q,.0016,.0007)
        rod(P,.0036,.0012)
        at=[(q[j],math.atan2(q[j][0]-q[j-1][0],q[j][1]-q[j-1][1])) for q in side+[P] for j in range(2 if q is not P else 6,len(q))];r.shuffle(at)
        for p,b in at[:n]:
            for j in range(bunch):
                v,f,c,q=B[r.integers(28)];s=size*r.uniform(.72,1.12);an=b+r.uniform(-1.25,1.25);an+=sway*(math.pi-abs(an))*.25*np.sign(an+1e-3);lift=r.uniform(-.55,.75);roll=r.normal(0,.55);v=v*s
                cr,sr=math.cos(roll),math.sin(roll);v=np.stack([v[:,0]*cr+v[:,2]*sr,v[:,1],-v[:,0]*sr+v[:,2]*cr],1);cl,sl=math.cos(lift),math.sin(lift);v=np.stack([v[:,0],v[:,1]*cl-v[:,2]*sl,v[:,1]*sl+v[:,2]*cl],1);ca,sa=math.cos(an),math.sin(an);v=np.stack([v[:,0]*ca+v[:,1]*sa,-v[:,0]*sa+v[:,1]*ca,v[:,2]],1)+np.array([p[0],p[1],p[2]+r.uniform(-.012,.03)]);add(v,f,c*r.uniform(.86,1.1),q)
        q=np.concatenate(QQ);M.mesh('twig',np.concatenate(VV),np.concatenate(FF),np.concatenate(CC),np.stack([q,q,q],1),m,True);R=M.shoot([sw],CELL,Z,f'{d}/t{k}')
    else:
        n=900;L=.55;cr=lambda a:np.clip(1-np.abs(a)*1.0,0,1)
        if k==6:   # corky plates, long furrows that split and close again
            a=noise(n,5,26,r,.8,4.);b=noise(n,16,70,r,.8,3.);e=noise(n,60,420,r,.7,1.6);f=cr(a*1.5)**1.5;f=np.maximum(f,.75*cr(b*1.7)**2);h=-.016*f+.0022*b+.0011*e;c=mix(np.array([.205,.178,.140]),np.array([.055,.044,.034]),np.clip(f*1.1,0,1));c=c*(1+.10*e+.09*noise(n,2,9,r,1.))[...,None];q=.9+0*h
        else:      # smooth and grey, rows of pores, old bark falling in scales with warm new bark under it
            a=noise(n,3,22,r,1.1,1.1);e=noise(n,70,430,r,.6);p=np.clip(noise(n,26,120,r,.5,.38)-1.55,0,1);s=np.clip((a-1.45)*9,0,1);h=.0016*noise(n,2,10,r,1.2)+.0005*e+.0022*p-.0030*s;c=mix(np.array([.215,.200,.178]),np.array([.265,.175,.115]),s);c=mix(c,np.array([.10,.085,.07]),np.clip(p*1.3,0,1)*.7);c=c*(1+.08*e+.10*noise(n,3,14,r,1.))[...,None];q=.8+0*h
        v,f=M.grid(h,L);M.mesh('bark',v,f,np.clip(c,.01,.9).reshape(-1,3),np.repeat(q.reshape(-1,1),3,1),m,True);R=M.shoot([sw],L,Z,f'{d}/t{k}')
    np.savez_compressed(f'{d}/t{k}.npz',**R);print('done',k)
def pack(d,o):
    from PIL import Image
    C=np.zeros((Z*2,Z*4,4),'f4');N=np.zeros((Z*2,Z*4,3),'f4')
    for k in range(8):
        R=np.load(f'{d}/t{k}.npz');S=(slice(k//4*Z,k//4*Z+Z),slice(k%4*Z,k%4*Z+Z));a=R['c'][...,3:4];c=R['c'][...,:3].clip(0,1);n=np.concatenate([R['n'][...,:2],R['q'][...,:1]],2)
        def fill(x):   # colour runs on under what is clear, so that no dark rim shows from afar
            w=a[...,0].copy();p=x*w[...,None];y=x.copy();done=w>.6
            for s in(2,6,18,60):
                B=lambda z:np.fft.irfft2(np.fft.rfft2(z)*np.exp(-2*(np.pi*s*.6*np.hypot(*np.meshgrid(np.fft.fftfreq(Z),np.fft.rfftfreq(Z),indexing='ij')))**2),(Z,Z));g=B(w);h=np.stack([B(p[...,i]) for i in range(x.shape[2])],-1);t=(~done)&(g>.02);y[t]=(h/np.maximum(g,1e-4)[...,None])[t];done|=t
            y[~done]=p.sum((0,1))/w.sum();return y
        if k<6:c,n=fill(c),fill(n);a=a.copy();a[:,:4]=0;a[:,-4:]=0;a[:4]=0
        else:a=np.ones_like(a);n[...,2]=.9
        C[S]=np.concatenate([c**(1/2.2),a],2);N[S]=n;print(k,'cover',a.mean().round(2),'colour',c.mean((0,1)).round(3))
    Image.fromarray((C.clip(0,1)*255).round().astype('u1')).save(o+'/tree-c.webp',quality=84,alpha_quality=80,method=6,exact=True);Image.fromarray((N.clip(0,1)*255).round().astype('u1')).save(o+'/tree-n.webp',quality=76,method=6)
    V=Image.new('RGB',(Z*4,Z*2),(40,44,60));m=Image.fromarray((C.clip(0,1)*255).astype('u1'));V.paste(m,(0,0),m);V.save(d+'/atlas.jpg',quality=86)
if sys.argv[1]=='pack':pack(*sys.argv[2:4])
else:build(int(sys.argv[1]),sys.argv[2])
