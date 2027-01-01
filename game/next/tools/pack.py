# Packs ambientCG CC0 facade scans into 1024-wide vertical strips, one square layer per facade type (stored bottom-up for WebGL).
from PIL import Image,ImageFilter;import numpy as np,json,sys
rng=np.random.default_rng(1989);S=1024
def L(p,mode='RGB',sz=None):
    im=Image.open(p).convert(mode)
    if sz and im.size!=(sz,sz):im=im.resize((sz,sz),Image.LANCZOS)
    return np.asarray(im,float)
def P(f,k,mode='RGB',sz=None):return L(f'dl/fac/Facade{f}/Facade{f}_1K-JPG_{k}.jpg',mode,sz)
lin=lambda a:np.power(a/255,2.2); srgb=lambda a:np.power(np.clip(a,0,1),1/2.2)*255
lum=lambda a:a@np.array([.2126,.7152,.0722])
# id, colour variant, mask variants, cols, rows, emission: list of variants, or ('cells',2K source,cols,rows), or ('strip',)
T=[('006','006',['006'],14,8,('strip',)),
   ('018','018A',['018A','018B','018C'],6,6,('cells','022B',12,12)),
   ('019','019A',['019A','019B','019C'],6,6,('cells','025B',12,12)),
   ('020','020A',['020A','020B','020C'],6,6,('cells','024B',8,12)),
   ('021','021C',['021A','021B','021C'],16,12,['021B','021C']),
   ('023','023A',['023A','023B','023C'],16,8,['023B','023C']),
   ('024','024C',['024A','024B','024C'],8,12,['024B','024C']),
   ('025','025A',['025A','025B','025C'],12,12,['025B','025C']),
   ('017','017',['017'],12,12,('cells','025B',12,12)),
   ('001','001',['001'],16,10,('strip',))]
def sources(f,c,r):   # lit cells of a 2K emission scan, cropped to the window
    e=L(f'dl2/{f}/Facade{f}_2K-JPG_Emission.jpg');ro=L(f'dl2/{f}/Facade{f}_2K-JPG_Roughness.jpg','L')<30;h,w=2048/r,2048/c;out=[]
    for y in range(r):
        for x in range(c):
            s=(slice(int(y*h),int((y+1)*h)),slice(int(x*w),int((x+1)*w)));m=ro[s];ys,xs=np.where(m.any(1))[0],np.where(m.any(0))[0]
            if len(ys)<20 or len(xs)<20:continue
            t=e[s][ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]
            if lum(t).mean()>55:out.append(t)
    return out
def strips():         # lit runs of the ribbon-office scan (16 rows, 64 px panes at 2K)
    e=L('dl2/009/Facade009_2K-JPG_Emission.jpg');out=[]
    for y in range(16):
        b=e[int(y*128):int((y+1)*128)];l=lum(b);rows=np.where(l.max(1)>40)[0]
        if len(rows)<40:continue
        b=b[rows[0]:rows[-1]+1];l=lum(b);on=[l[:,k*64:(k+1)*64].mean()>38 for k in range(32)]
        k=0
        while k<32:
            j=k
            while j<32 and on[j]:j+=1
            if j-k>=2:out.append(b[:,k*64:j*64])
            k=j+1
    return out
SR=strips();print('strips',len(SR))
A,M,E,N,meta=[],[],[],[],[]
for id_,cv,mv,c,r,em in T:
    col=P(cv,'Color');ro=np.min([P(v,'Roughness','L') for v in mv],0)
    m=(ro<30).astype(float) if id_!='017' else (P('017','Roughness','L')<30).astype(float)
    m=np.asarray(Image.fromarray((m*255).astype('uint8')).filter(ImageFilter.MedianFilter(3)),float)/255
    nr=P(cv,'NormalGL')
    cw,ch=S/c,S/r
    # phase: put the gap between windows on the cell edge
    px,py=m.mean(0),m.mean(1);fx=np.array([px[(np.arange(c)*cw+o).astype(int)%S].mean() for o in range(int(cw))]);fy=np.array([py[(np.arange(r)*ch+o).astype(int)%S].mean() for o in range(int(ch))])
    def gap(f):       # centre of the widest run below 25% of peak, circular
        lo=f<.25*f.max();n=len(f);best=(0,0);
        for s in range(n):
            k=0
            while k<n and lo[(s+k)%n]:k+=1
            if k>best[0]:best=(k,s)
        return (best[1]+best[0]/2)%n
    gx,gy=gap(fx),gap(fy);roll=lambda a:np.roll(np.roll(a,-int(round(gx)),1),-int(round(gy)),0)
    col,m,nr=roll(col),roll(m),roll(nr)
    prof=lambda f,g:np.roll(f,-int(round(g)));fx,fy=prof(fx,gx),prof(fy,gy)
    ex=lambda f:(np.where(f>.25*f.max())[0][0]/len(f),(np.where(f>.25*f.max())[0][-1]+1)/len(f))
    x0,x1=ex(fx);y0,y1=ex(fy)
    # interiors: every window lit; the shader decides which are on
    if em[0] in('strip','cells'):
        e=np.zeros((S,S,3))
        src=sources(*em[1:]) if em[0]=='cells' else None
        for y in range(r):
            Y0,Y1=int(round((y+y0)*ch)),int(round((y+y1)*ch))
            if src is None:
                x=0
                while x<S:
                    t=SR[rng.integers(len(SR))];g=112/max(60,lum(t).mean());w=int(t.shape[1]*(Y1-Y0)/t.shape[0]);t=np.asarray(Image.fromarray(np.clip(t*g,0,255).astype('uint8')).resize((w,Y1-Y0),Image.LANCZOS),float)
                    n=min(w,S-x);e[Y0:Y1,x:x+n]=t[:,:n];x+=n
            else:
                for x in range(c):
                    X0,X1=int(round((x+x0)*cw)),int(round((x+x1)*cw));t=src[rng.integers(len(src))]
                    if rng.random()<.5:t=t[:,::-1]
                    t=t*(118/max(60,lum(t).mean()));e[Y0:Y1,X0:X1]=np.asarray(Image.fromarray(np.clip(t,0,255).astype('uint8')).resize((X1-X0,Y1-Y0),Image.LANCZOS),float)
    else:
        e=roll(np.max([P(v,'Emission') for v in em],0));cells=[]
        cell=lambda x,y:(slice(int(round(y*ch)),int(round(y*ch))+int(ch)),slice(int(round(x*cw)),int(round(x*cw))+int(cw)))
        q={(x,y):lum(e[cell(x,y)])[m[cell(x,y)]>.5].mean() for x in range(c) for y in range(r)};good=[k for k,v in q.items() if v>60]
        print(id_,'lit cells',len(good),'of',c*r)
        for k,v in q.items():
            if v<=60:e[cell(*k)]=e[cell(*good[rng.integers(len(good))])]
        for k in q:
            s=cell(*k);v=lum(e[s])[m[s]>.5].mean();e[s]*=min(2.2,112/max(v,40))
    e=np.clip(e,0,255);g=lum(e)[...,None];e=g+(e-g)*.45                            # the shader owns the colour of the light
    # wall tone: normalised to a 0.40 linear mean with a third of its own hue, so one scan makes many buildings
    cl=lin(col);y_=lum(cl);w=m<.05;wm=y_[w].mean();wall=cl/wm*.40;yy=(y_/wm*.40)[...,None];wall=yy+(wall-yy)*(.3 if id_ in('018','020') else .4)
    gl=lum(cl)[...,None];gl=gl+(cl-gl)*.5
    if id_=='017':gl=gl*.12+.012
    o=srgb(wall*(1-m[...,None])+gl*m[...,None])
    A.append(o);M.append(m*255);E.append(e);N.append(nr)
    meta.append([id_,c,r]+[round(float(v),4) for v in(x0,1-y1,x1,1-y0)]);print(meta[-1],'wall mean',round(float(wm),3))
def flat(f):   # plain concrete layer, normalised the same way
    cl=lin(L(f'dl/fac/{f}/{f}_1K-JPG_Color.jpg'));y=lum(cl)
    lo=np.asarray(Image.fromarray((np.clip(y/y.mean()*110,0,255)).astype('uint8')).filter(ImageFilter.GaussianBlur(160)),float)/110
    return srgb(cl/y.mean()*.40/np.clip(lo,.6,1.6)[...,None]),L(f'dl/fac/{f}/{f}_1K-JPG_NormalGL.jpg')
c,n=flat('Concrete034');c=np.concatenate([c]*(S//c.shape[0]),0);c2,n2=flat('Concrete046');k=.55;c=c*(1-k)+c2*k;c=lum(c)[...,None]*.7+c*.3
A.append(c);M.append(np.zeros((S,S)));E.append(np.zeros((S,S,3)));N.append(n2)
up=lambda a:np.concatenate([x[::-1] for x in a],0).clip(0,255).astype('uint8')
out=sys.argv[1]
Image.fromarray(up(A)).save(out+'/facade-color.webp',quality=int(sys.argv[2]),method=6)
Image.fromarray(up(M)).save(out+'/facade-mask.webp',quality=70,method=6)
Image.fromarray(up(E)).save(out+'/facade-rooms.webp',quality=int(sys.argv[2])-4,method=6)
nn=Image.fromarray(up(N));nn.resize((512,nn.size[1]//2),Image.LANCZOS).save(out+'/facade-normal.webp',quality=82,method=6)
Image.fromarray(np.concatenate([np.concatenate([a,e],1) for a,e in zip(A[:10],E)],0).clip(0,255).astype('uint8')).resize((1024,5120)).save('v/pack.jpg')
json.dump(meta,open('v/meta.json','w'))
