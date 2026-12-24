# What time and hands do to paper, ink and plastic, as pictures: scanned surfaces (ambientCG, CC0), a typewriter that strikes key by key, engraved strokes, rubber stamps.
# Every function works on float arrays 0..1; s is the number of pixels to one unit of the sheet.
import os,glob,math,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
TX=''                                                        # folder with the scans, one folder each
def scan(n,k,W,H,px=1024,at=(0,0),rot=False,sharp=True):     # a scan laid over W x H, px pixels to one repeat
    f=sorted(glob.glob(f'{TX}/{n}/*_{k}.*'))[0];i=Image.open(f).convert('L')
    if rot:i=i.rotate(90,expand=True)
    i=i.resize((int(px),int(px*i.height/i.width)),Image.LANCZOS);a=np.asarray(i,float)/255;y=(np.arange(H)+at[1])%a.shape[0];x=(np.arange(W)+at[0])%a.shape[1];return a[y][:,x]
def relief(n,W,H,px=1024,k='Color',**q):a=scan(n,k,W,H,px,**q);return a/a.mean()-1
def blur(a,r):
    from scipy.ndimage import gaussian_filter
    return gaussian_filter(np.asarray(a,'float32'),r).astype(float)
def cloud(rng,W,H,cell,oct_=4,rough=.55):                    # soft noise, mean 0, about -1..1
    a=np.zeros((H,W));k=1.;t=0
    for _ in range(oct_):
        n=rng.normal(0,.5,(int(H/cell)+4,int(W/cell)+4)).astype('float32');b=np.asarray(Image.fromarray(n).resize((int(n.shape[1]*cell),int(n.shape[0]*cell)),Image.BICUBIC),float);oy,ox=rng.integers(0,max(1,int(cell))),rng.integers(0,max(1,int(cell)));a+=b[oy:oy+H,ox:ox+W]*k;t+=k*k;k*=rough;cell=max(1.5,cell/2.1)
    return a/math.sqrt(t)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
grid=lambda W,H:np.mgrid[0:H,0:W].astype(float)
def tint(base,a,col):                                        # a transparent stain: multiplies
    return base*(1-a[...,None]*(1-np.array(col)))
def cover(base,a,col):return base*(1-a[...,None])+np.array(col)*a[...,None]
def paper(rng,W,H,s,col,scanname='Paper001',px=900,fib=.5,fox=10,edge=1.,grease=6,folds=(),keep=None):
    """aged sheet. keep: boxes (x0,y0,x1,y1) in units where words will stand; dirt is thinned out there."""
    yy,xx=grid(W,H);xx/=s;yy/=s;w,h=W/s,H/s;b=np.ones((H,W,3))*np.array(col);b*=(1+relief(scanname,W,H,px)*fib)[...,None]
    d=np.minimum(np.minimum(xx,w-xx),np.minimum(yy,h-yy));u=min(w,h);clean=np.ones((H,W))
    for x0,y0,x1,y1 in keep or []:
        q=np.maximum(np.maximum(x0-xx,xx-x1),np.maximum(y0-yy,yy-y1));clean=np.minimum(clean,.22+.78*ss(-.01*u,.05*u,q))
    # light and air yellow the rim; hands darken it where it is held
    r=ss(0,1,1-d/(u*(.09+.05*cloud(rng,W,H,u*s*.35,3))));b=tint(b,r*.34*edge*clean,(.86,.74,.52));r=np.exp(-d/(u*.011));b=tint(b,np.clip(r*(.55+.6*cloud(rng,W,H,u*s*.07,3)),0,1)*.42*edge,(.62,.50,.34))
    b=tint(b,np.clip(cloud(rng,W,H,u*s*.6,4),0,1)*.13*clean,(.86,.76,.58));b=tint(b,np.clip(cloud(rng,W,H,u*s*.12,4)-.25,0,1)*.11*clean,(.78,.70,.56))
    # fibres: short hairs in the pulp, lighter and darker
    n=int(w*h*(300/u)**2/45);im=Image.new('L',(W,H),128);g=ImageDraw.Draw(im)
    for _ in range(min(n,2600)):
        x,y=rng.uniform(0,W),rng.uniform(0,H);a=rng.uniform(0,6.28);l=rng.uniform(.006,.022)*u*s;c=rng.uniform(-1.2,1.2);P=[(x+math.cos(a+c*t)*l*t,y+math.sin(a+c*t)*l*t) for t in np.linspace(0,1,5)];g.line(P,fill=int(128+rng.choice([-26,-15,16,22])),width=1)
    b*=(1+(np.asarray(im,float)-128)/128*.32)[...,None]
    for _ in range(fox):                                      # foxing: rust brown freckles in families
        x,y=rng.uniform(0,w),rng.uniform(0,h)
        for _ in range(rng.integers(1,7)):
            q=rng.uniform(.0015,.0075)*u;X,Y=x+rng.normal(0,.05*u),y+rng.normal(0,.05*u);R=q*7;w_=np.s_[max(0,int((Y-R)*s)):max(1,int((Y+R)*s)),max(0,int((X-R)*s)):max(1,int((X+R)*s))];e=np.hypot(xx[w_]-X,(yy[w_]-Y)*rng.uniform(.8,1.25));b[w_]=tint(b[w_],(ss(1.5,.4,e/q)*.55+np.exp(-(e/q/2.4)**2)*.25)*rng.uniform(.25,.8)*clean[w_],(.66,.42,.22))
    fp=scan('Fingerprints002','Opacity',W,H,int(u*s*1.5)) if grease else 0
    for _ in range(grease):                                   # greasy thumbs at the rim
        side=rng.integers(0,4);x,y=((rng.uniform(0,w),rng.uniform(0,.06*h)),(rng.uniform(0,w),h-rng.uniform(0,.06*h)),(rng.uniform(0,.05*w),rng.uniform(0,h)),(w-rng.uniform(0,.05*w),rng.uniform(0,h)))[side];q=rng.uniform(.05,.10)*u;b=tint(b,np.exp(-((xx-x)/q)**2-((yy-y)/q/1.3)**2)*(.25+.75*fp)*rng.uniform(.25,.6)*clean,(.58,.50,.38))
    for F in folds:b=fold(rng,b,s,*F)
    return np.clip(b,0,1)
def fold(rng,b,s,x0,y0,x1,y1,k=1.):                          # a crease: one flank catches light, the ridge has lost its size and ink
    H,W=b.shape[:2];yy,xx=grid(W,H);xx/=s;yy/=s;L=math.hypot(x1-x0,y1-y0);nx,ny=-(y1-y0)/L,(x1-x0)/L;u=min(W,H)/s;d=(xx-x0)*nx+(yy-y0)*ny+cloud(rng,W,H,u*s*.05,3)*.0016*u
    b=b*(1+k*(.07*np.exp(-np.abs(d+.004*u)/(.012*u))*(d<0)-.10*np.exp(-np.abs(d)/(.016*u))*(d>=0)))[...,None];w=np.exp(-(d/(.0012*u))**2)*np.clip(.55+.8*cloud(rng,W,H,u*s*.02,3),0,1)*.6*k;return cover(b,w,np.clip(b.mean((0,1))*1.13,0,1))
def ring(rng,b,s,x,y,r,k=1.,gap=.4):                         # a mug: dark hairline outside, paler wash inside, broken where it did not touch
    H,W=b.shape[:2];yy,xx=grid(W,H);xx=xx/s-x;yy=yy/s-y;an=np.arctan2(yy,xx);n=cloud(rng,W,H,r*s*.25,4);d=np.hypot(xx,yy)*(1+.006*np.sin(an*3+1))-r;arc=np.clip(.55+gap*np.sin(an+rng.uniform(0,6))+.5*n,0,1)
    a=(np.exp(-(d/(.012*r))**2)*.9+np.exp(-np.abs(d+.03*r)/(.035*r))*(d<0)*.45+np.exp(-((d+.075*r)/(.01*r))**2)*.25*(n>0))*arc
    for _ in range(4):q=rng.uniform(0,6.28);e=np.hypot(xx-math.cos(q)*r*1.12,yy-math.sin(q)*r*1.12)/(rng.uniform(.012,.035)*r);a=a+np.exp(-((e-1)/.25)**2)*.5+(e<1)*.2
    return tint(b,np.clip(a*k,0,1),(.50,.33,.17))
# ---- ink
def press(rng,b,m,col,s,wear=.12,al=1.,gain=.35):            # offset print: solid, a hair of gain, thin where the stock is rough
    a=np.asarray(m.filter(ImageFilter.GaussianBlur(gain*s/2)),float)/255;return cover(b,np.clip(a*1.15-wear*np.clip(cloud(rng,m.width,m.height,2.2*s,3)+.2,0,1)*(a>0),0,1)*al,col)
class Type:
    """A machine with faults of its own: each key has its own offset, tilt and dirt, so the same letter is wrong in the same way each time."""
    def __init__(t,rng,path,size,pitch,s,bold=False):
        t.r,t.f,t.s,t.p,t.sz,t.bold=rng,ImageFont.truetype(path,int(size*s)),s,pitch,size,bold;t.K={}
    def key(t,c):
        if c not in t.K:
            r=t.r;s=t.s;n=int(t.sz*s*1.9);im=Image.new('L',(n,n));ImageDraw.Draw(im).text((n/2,n*.62),c,font=t.f,fill=255,anchor='ms',stroke_width=max(1,int(.012*t.sz*s)) if t.bold else 0)
            if c in 'eoabdgq8096':                           # lint in the bowls
                a=np.asarray(im)>90;H=ImageDraw.floodfill;q=im.point(lambda v:255 if v>90 else 0);H(q,(0,0),128);hole=np.asarray(q)==0;k={'e':.85,'o':.45,'a':.7}.get(c,.4)*r.uniform(.6,1.1);im=Image.fromarray(np.where(hole,(255*k*np.clip(.65+cloud(r,n,n,n*.05,2),0,1)).astype('uint8'),np.asarray(im)))
            t.K[c]=(im,r.normal(0,.011)*t.sz*s,r.normal(0,.022)*t.sz*s,r.normal(0,.8),r.normal(0,.16),np.clip(r.normal(.94,.07),.76,1))
        return t.K[c]
    def line(t,out,x,y,text,force=1.):                       # y is the base line; out is a float array, darkest strike wins
        r=t.r;s=t.s
        for c in text:
            if c!=' ':
                im,dx,dy,rot,tilt,k=t.key(c);g=np.asarray(im.rotate(rot+r.normal(0,.25),resample=Image.BICUBIC),float)/255;n=g.shape[0];yy,xx=grid(n,n);xx=xx/n-.5;yy=yy/n-.5
                g=np.asarray(Image.fromarray((g*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.0075*t.sz*s)),float)/255
                weave=.5+.5*np.sin((xx*.9+yy*.12)*n*2*math.pi/max(2.2,.034*t.sz*s))*np.sin(yy*n*2*math.pi/max(2.2,.034*t.sz*s));p=np.clip(k*force*r.normal(1,.05),.86,1.12);side=1+(tilt*xx+r.normal(0,.07)*yy)*3
                # never less than two thirds of the ink: an uneven strike shows at the rim of the letter, on the side where the type did not reach
                rough=cloud(r,n,n,max(2,.035*t.sz*s),3);q=blur(g,.022*t.sz*s);rim=np.clip(1.25-q*1.35,0,1);core=g*np.clip(p-.10*weave*(1.12-p)*4*.5-rim*np.clip(.50-.9*(side-1)+.35*rough,0,.75)*.8-.10*np.clip(rough,0,1),.72,1.);halo=blur(g,.016*t.sz*s)*.13*p
                a=np.clip(np.maximum(core,halo),0,1);X=int(x*s+dx+t.p*s/2-n/2+r.normal(0,.004)*t.sz*s);Y=int(y*s+dy-n*.62+r.normal(0,.005)*t.sz*s);x0,y0=max(0,X),max(0,Y);x1,y1=min(out.shape[1],X+n),min(out.shape[0],Y+n)
                if x1>x0 and y1>y0:o=out[y0:y1,x0:x1];np.maximum(o,a[y0-Y:y1-Y,x0-X:x1-X],out=o)
            x+=t.p
        return x
    def width(t,x):return len(x)*t.p
def smear(rng,a,s,n=5,L=.6):                                 # the ribbon drags: pale tails to one side in a few places
    H,W=a.shape;a=a.copy()
    for _ in range(n):
        x,y=rng.integers(0,W),rng.integers(0,H);h=int(rng.uniform(.10,.2)*s);w=int(rng.uniform(.8,2.)*s);y0,y1,x0,x1=max(0,y-h),min(H,y+h),max(0,x-w),min(W,x+w);q=a[y0:y1,x0:x1].copy();k=max(1,int(L*s/24))
        for i in range(1,24):e=min(W,x1+i*k)-x0-i*k;o=a[y0:y1,x0+i*k:x0+i*k+max(0,e)];np.maximum(o,q[:,:max(0,e)]*(1-i/24)*.10,out=o)
    return a
def stamp(rng,a,s,cell=1.):                                  # rubber: fat dark rim, starved middle, speckle, one side pressed harder
    H,W=a.shape;i=blur(a,.02*s*cell);rim=np.clip(a-i,0,1)*1.5;g=(xx:=grid(W,H)[1])/W;n=cloud(rng,W,H,.35*s*cell,4);f=cloud(rng,W,H,max(2,.018*s*cell),2);k=.78+.16*n+.16*(g-.5);return np.clip(a*(k+rim*.6)-a*np.clip(f-.55-.35*n,0,1)*1.5,0,1)
def wax(rng,W,H,P,w,s,pap=None):                             # grease pencil: breaks up over the tooth of what it is drawn on
    im=Image.new('L',(W,H));g=ImageDraw.Draw(im);Q=[(x*s,y*s) for x,y in P];g.line(Q,fill=255,width=max(1,int(w*s)),joint='curve');a=np.asarray(im.filter(ImageFilter.GaussianBlur(w*s*.16)),float)/255;t=cloud(rng,W,H,max(2,w*s*.28),3);l=cloud(rng,W,H,w*s*3,2);return np.clip(a*1.3-.55*np.clip(t+.35*l+.25,0,1),0,1)
# ---- engraved gothic: single strokes with round ends, as a pantograph cuts them
_H=None
def strokes(t,h,font='futural',sp=1.):
    global _H
    from HersheyFonts import HersheyFonts
    if _H is None or _H[0]!=font:f=HersheyFonts();f.load_default_font(font);_H=(font,f)
    f=_H[1];O=[];x=0
    for c in t:
        g=list(f.glyphs_for_text(c))
        if not g:continue
        g=g[0];k=h/21.;P=[[(q[0]-g.left_offset,q[1]) for q in S] for S in g.strokes];O+=[[(x+a*k,b*k) for a,b in S] for S in P];x+=(g.char_width)*k*sp
    return O,x
