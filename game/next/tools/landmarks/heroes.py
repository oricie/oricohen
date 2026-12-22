# The famous fronts of 1989, modelled in code and lit in Blender: occlusion and floodlight (with shadows) are traced through Blender's ray tree and kept per corner.
#   <blender python> tools/landmarks/heroes.py      writes assets/landmarks.bin  (read by src/lm-heroes.js)
# Local frame: x to the right for somebody standing before the front, y up, z towards that person. Metres. Materials are the ids of lm-kit.js.
import bpy,zlib,json,math,os,struct,subprocess,sys,random
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
D=os.path.dirname(os.path.abspath(__file__));W=os.path.join(D,'..','..')
UV=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import('%s/src/lm-signs.js').then(m=>{const r={};for(const k in m.RECT)if(k!=='end')r[k]=m.signUV(k);console.log(JSON.stringify(r));})"%os.path.abspath(W)]))
PLAIN,BRICK,CONC,TILE,OFFICE,LAMP,ROAD,SHOP,GRASS,GRAVEL,CURTAIN,STONE,SIGN,GRANITE=0,1,2,3,4,5,7,8,9,10,11,12,13,14
LIT={PLAIN,BRICK,CONC,TILE,STONE,GRANITE,GRAVEL}
R=random.Random(89)
class Mesh:
    def __init__(s):s.f=[];s.lights=[];s.sub=4.
    def poly(s,p,c=(.5,.5,.5),m=PLAIN,l=None,e=None,uv=None,n=None,ao=1.):
        p=[tuple(map(float,q)) for q in p];a=np.array(p);N=np.zeros(3)
        for i in range(len(p)):N+=np.cross(a[i],a[(i+1)%len(p)])
        L=np.linalg.norm(N)
        if L<1e-6:return
        N=N/L
        if uv is None:uv=[(q[0],q[2]) if abs(N[1])>.7 else (-q[0]*-N[2]+q[2]*-N[0],q[1]) for q in p]
        s.f.append((p,c,m,l or (0,0,0),e,uv,[tuple(N)]*len(p) if n is None else n,ao))
    def quad(s,a,b,c,d,**k):s.poly([a,b,c,d],**k)
    def box(s,x,y,z,w,h,d,skip='b',**k):
        X0,X1,Y0,Y1,Z0,Z1=x-w/2,x+w/2,y,y+h,z-d/2,z+d/2
        F={'s':[(X0,Y0,Z1),(X1,Y0,Z1),(X1,Y1,Z1),(X0,Y1,Z1)],'n':[(X1,Y0,Z0),(X0,Y0,Z0),(X0,Y1,Z0),(X1,Y1,Z0)],'e':[(X1,Y0,Z1),(X1,Y0,Z0),(X1,Y1,Z0),(X1,Y1,Z1)],'w':[(X0,Y0,Z0),(X0,Y0,Z1),(X0,Y1,Z1),(X0,Y1,Z0)],'t':[(X0,Y1,Z1),(X1,Y1,Z1),(X1,Y1,Z0),(X0,Y1,Z0)],'b':[(X0,Y0,Z0),(X1,Y0,Z0),(X1,Y0,Z1),(X0,Y0,Z1)]}
        for q in F:
            if q not in skip:s.poly(F[q],**k)
    def wall(s,x0,z0,x1,z1,y0,y1,bay=3.,fl=3.6,k0=0,**k): # seen from the side where (x0,z0) is on the left
        L=math.hypot(x1-x0,z1-z0);n=max(1,round(L/bay));f=max(1,round((y1-y0)/fl));k0+=R.randrange(60)
        s.poly([(x0,y0,z0),(x1,y0,z1),(x1,y1,z1),(x0,y1,z0)],uv=[(k0,0),(k0+n,0),(k0+n,f),(k0,f)],**k)
    def block(s,x,z,w,d,y0,y1,top=None,**k): # a block with windows
        X0,X1,Z0,Z1=x-w/2,x+w/2,z-d/2,z+d/2
        s.wall(X0,Z1,X1,Z1,y0,y1,**k);s.wall(X1,Z1,X1,Z0,y0,y1,**k);s.wall(X1,Z0,X0,Z0,y0,y1,**k);s.wall(X0,Z0,X0,Z1,y0,y1,**k)
        s.poly([(X0,y1,Z1),(X1,y1,Z1),(X1,y1,Z0),(X0,y1,Z0)],c=top or (.12,.12,.12),m=CONC)
    def ring(s,x,z,rs,n,smooth=True,a0=0,a1=2*math.pi,uvs=None,**k): # turned shape, rs=[(r,y)...] upwards
        for j in range(len(rs)-1):
            (r0,y0),(r1,y1)=rs[j],rs[j+1]
            sl=math.atan2(r0-r1,max(1e-6,y1-y0)) if abs(y1-y0)>1e-6 else (math.pi/2 if r0>r1 else -math.pi/2)
            for i in range(n):
                a=a0+(a1-a0)*i/n;b=a0+(a1-a0)*(i+1)/n
                q=[(x+math.sin(a)*r0,y0,z+math.cos(a)*r0),(x+math.sin(b)*r0,y0,z+math.cos(b)*r0),(x+math.sin(b)*r1,y1,z+math.cos(b)*r1),(x+math.sin(a)*r1,y1,z+math.cos(a)*r1)]
                N=[(math.sin(t)*math.cos(sl),math.sin(sl),math.cos(t)*math.cos(sl)) for t in(a,b,b,a)] if smooth else None
                if r1<1e-3:q=q[:3];N=N and N[:3]
                if r0<1e-3:q=[q[0],q[2],q[3]];N=N and [N[0],N[2],N[3]]
                kk=dict(k)
                if uvs and len(q)==4:u0,u1=i*uvs,(i+1)*uvs;kk['uv']=[(u0,y0),(u1,y0),(u1,y1),(u0,y1)]
                s.poly(q,n=N,**kk)
    def sign(s,key,x0,y0,z0,x1,y1,z1,b=.2,flip=False):s.poly([(x0,y0,z0),(x1,y0,z1),(x1,y1,z1),(x0,y1,z0)],c=(1,1,1),m=SIGN,e=(b,0,0),uv=UV[key])
    def light(s,p,c,r=60.):s.lights.append((Vector(p),c,r))
# ---- a hipped and gabled temple roof with hanging curve and lifted corners. W,D half sizes at the eaves; tg where the gable starts
def irimoya(M,x,z,W,D,y,h,tg=.5,up=.9,col=(.085,.088,.095),wood=(.10,.05,.03),fas=(.55,.5,.42),swap=False,gold=None,under=None,n=14):
    T=lambda p:(x+p[2],p[1],z-p[0]) if swap else (x+p[0],p[1],z+p[2])
    f=lambda t:h*(.52*t+.48*t*t);g=W-D*tg
    H=lambda u,t:up*abs(u)**4*(1-min(1,t/tg))**1.5
    ts=[0,.12,.25,tg*.75,tg,tg+(1-tg)*.35,tg+(1-tg)*.7,1.];hw=lambda t:W-D*t if t<=tg else g
    P=lambda u,t,s:T((u*hw(t)+(0 if t<=tg else u*.0),y+f(t)+H(u,t),s*D*(1-t)))
    for s in(1,-1):
        for i in range(len(ts)-1):
            for j in range(n):
                u0,u1=-1+2*j/n,-1+2*(j+1)/n
                if s<0:u0,u1=u1,u0
                a,b=ts[i],ts[i+1];q=[P(u0,a,s),P(u1,a,s),P(u1,b,s),P(u0,b,s)]
                M.poly(q,c=col,m=TILE,uv=[(u0*hw(a),a*D*1.15),(u1*hw(a),a*D*1.15),(u1*hw(b),b*D*1.15),(u0*hw(b),b*D*1.15)])
    S=lambda u,t,s:T((s*(W-D*t),y+f(t)+H(u,t),u*D*(1-t)))
    k=[t for t in ts if t<=tg+1e-6];m=max(6,n*2//3)
    for s in(1,-1):
        for i in range(len(k)-1):
            for j in range(m):
                u0,u1=1-2*j/m,1-2*(j+1)/m
                if s<0:u0,u1=u1,u0
                a,b=k[i],k[i+1];M.poly([S(u0,a,s),S(u1,a,s),S(u1,b,s),S(u0,b,s)],c=col,m=TILE,uv=[(u0*D*(1-a),a*D*1.15),(u1*D*(1-a),a*D*1.15),(u1*D*(1-b),b*D*1.15),(u0*D*(1-b),b*D*1.15)])
        # the gable: set back plaster and timber
        t2=[tg+(1-tg)*i/6 for i in range(7)];gx=s*(g-1.0)
        L=[T((gx,y+f(t)-.35,D*(1-t)-.1)) for t in t2]+[T((gx,y+f(t)-.35,-D*(1-t)+.1)) for t in t2[::-1][1:]]
        M.poly(L if s>0 else L[::-1],c=fas,l=under and tuple(v*.35 for v in under))
        for i in range(6):
            for e in(1,-1):
                a,b=t2[i],t2[i+1];q=[T((s*g,y+f(a)-.75,e*D*(1-a))),T((s*g,y+f(b)-.75,e*D*(1-b))),T((s*g,y+f(b)+.12,e*D*(1-b))),T((s*g,y+f(a)+.12,e*D*(1-a)))]
                M.poly(q if s*e>0 else q[::-1],c=wood);r=[T((s*g,y+f(a)-.75,e*D*(1-a))),T((s*g,y+f(b)-.75,e*D*(1-b))),T((s*(g-1),y+f(b)-.75,e*D*(1-b))),T((s*(g-1),y+f(a)-.75,e*D*(1-a)))];M.poly(r[::-1] if s*e>0 else r,c=wood)
        M.poly([T((s*(g+.06),y+h-1.9,.35)),T((s*(g+.06),y+h-1.9,-.35)),T((s*(g+.06),y+h-.4,-.3)),T((s*(g+.06),y+h-.4,.3))][::1 if s>0 else -1],c=gold or (.4,.3,.1))
    # eaves: edge of the tiles, then the boards underneath
    E=[]
    for j in range(n):E.append((P(-1+2*j/n,0,1),P(-1+2*(j+1)/n,0,1)))
    for j in range(m):E.append((S(1-2*j/m,0,1),S(1-2*(j+1)/m,0,1)))
    for j in range(n):E.append((P(1-2*j/n,0,-1),P(1-2*(j+1)/n,0,-1)))
    for j in range(m):E.append((S(-1+2*j/m,0,-1),S(-1+2*(j+1)/m,0,-1)))
    ins=lambda p,d:(p[0]+(x-p[0])*d,p[1]-.45+(y-.1-p[1]+.45)*min(1,d*2.4)+min(d,.3)*2.2,p[2]+(z-p[2])*d)
    for a,b in E:
        lo=lambda p:(p[0],p[1]-.42,p[2]);M.poly([lo(a),lo(b),b,a],c=(.16,.16,.17),m=PLAIN)
        for d0,d1 in((0,.14),(.14,.30),(.30,.8)):M.poly([ins(a,d0),ins(a,d1),ins(b,d1),ins(b,d0)],c=wood,l=under)
    # ridge with its end tiles
    a,b=T((-g-.2,0,0)),T((g+.2,0,0));cx,cz=(a[0]+b[0])/2,(a[2]+b[2])/2;w,d=abs(a[0]-b[0]) or .9,abs(a[2]-b[2]) or .9
    M.box(cx,y+h-.25,cz,w,1.15,d,c=(.13,.13,.14),m=PLAIN);M.box(cx,y+h+.9,cz,w+.2 if w>1 else 1.2,.22,d+.2 if d>1 else 1.2,c=(.09,.09,.10),m=PLAIN)
    for s in(-1,1):
        q=T((s*(g+.1),0,0));M.box(q[0],y+h-.2,q[2],.9,2.1,.9,c=gold or (.12,.12,.13));M.ring(q[0],q[2],[(.42,y+h+1.9),(.3,y+h+2.5),(0,y+h+3.1)],6,c=gold or (.12,.12,.13))
def gable(M,x,z,w,d,y,h,over=.8,col=(.085,.088,.095),wood=(.1,.05,.03),fill=(.6,.57,.5),curve=.35,gold=(.55,.38,.1),l=None,n=6): # roof whose gable looks to the front (+z), d deep
    P=lambda t:(w/2*t,y+h*((1-t)*(1-curve)+curve*(1-t)**2));ts=[i/n for i in range(n+1)]
    for s in(1,-1):
        for i in range(n):
            (a,ya),(b,yb)=P(ts[i]),P(ts[i+1]);q=[(x+s*b,yb,z+over),(x+s*b,yb,z-d),(x+s*a,ya,z-d),(x+s*a,ya,z+over)];M.poly(q if s>0 else q[::-1],c=col,m=TILE,uv=[(v[2],abs(v[0]-x)) for v in(q if s>0 else q[::-1])])
            q=[(x+s*b,yb-.7,z+over),(x+s*b,yb+.1,z+over),(x+s*a,ya+.1,z+over),(x+s*a,ya-.7,z+over)];M.poly(q if s>0 else q[::-1],c=wood,l=l)
            q=[(x+s*b,yb-.7,z+over),(x+s*a,ya-.7,z+over),(x+s*a,ya-.7,z-.2),(x+s*b,yb-.7,z-.2)];M.poly(q if s>0 else q[::-1],c=wood,l=l)
    k=int(w/1.1)
    for i in range(1,k): # lattice in the gable
        u=-1+2*i/k;top=P(abs(u))[1]-.75
        if top-y>.4:M.box(x+u*w/2,y-.5,z+.07,.16,top-y+.5,.14,c=wood,l=l and tuple(v*.6 for v in l))
    for q in(.22,.5):M.box(x,y+h*q-.2,z+.12,w*(1-q)*.80,.3,.24,c=wood,l=l and tuple(v*.6 for v in l),skip='')
    L=[(x+P(t)[0],P(t)[1]-.6,z) for t in ts[::-1]]+[(x-P(t)[0],P(t)[1]-.6,z) for t in ts[1:]];M.poly(L,c=fill,l=l)
    M.box(x,y+h-.2,z-(d-over)/2,.8,.9,d+over,c=(.12,.12,.13));M.box(x,y+h-1.9,z+over+.05,.9,1.5,.25,c=gold,l=l);M.box(x,y+h+.3,z+over,1.1,1.3,.5,c=(.12,.12,.13))
def steps(M,x,z0,w,y,n,run=.42,c=(.36,.35,.32),m=GRANITE):
    for i in range(n):M.box(x,0,z0+(n-i)*run-run/2,w,y*(i+1)/(n+1),run,c=c,m=m)
WARM=(1.,.62,.28);WHT=(1.,.86,.64)
# ======== Zozoji, the great hall (1974) under the tower
def zozoji():
    M=Mesh();gr=(.34,.33,.30);wood=(.075,.042,.028);wh=(.72,.69,.61)
    M.box(0,0,0,54,1.1,51,c=gr,m=GRANITE);M.box(0,1.1,0,48,1.2,45,c=gr,m=GRANITE);steps(M,0,25.5,22,1.1,4);steps(M,0,22.5,20,2.3,8)
    for x in(-10.8,10.8):M.box(x,0,26,.7,2.9,7,c=gr)
    X,Z,y0,y1=18.6,16.8,2.3,12.6
    for k in range(9):
        x=-X+k*X/4
        for z in(Z,-Z):M.ring(x,z,[(.52,y0),(.48,y1)],8,c=wood)
    for k in range(1,8):
        z=-Z+k*Z/4
        for x in(X,-X):M.ring(x,z,[(.52,y0),(.48,y1)],8,c=wood)
    for k in range(8):
        x=-X+(k+.5)*X/4;w=X/4-.9;mid=k in(2,3,4,5)
        for s in(1,-1):
            z=s*(Z-.35);q=lambda a,b,u,v,**kw:M.poly([(x-s*w/2*u,a,z+s*v),(x+s*w/2*u,a,z+s*v),(x+s*w/2*u,b,z+s*v),(x-s*w/2*u,b,z+s*v)],**kw)
            q(y0,y1,1.12,0,c=wh);q(y0+.2,7.4,1,.08,c=(.09,.05,.03))
            if s>0:
                for j in range(4):
                    xx=x-w/2+(j+.5)*w/4;M.poly([(xx-w/8+.07,3.1 if not mid else 2.5,z+.13),(xx+w/8-.07,3.1 if not mid else 2.5,z+.13),(xx+w/8-.07,7.1,z+.13),(xx-w/8+.07,7.1,z+.13)],c=(1.,.60,.26),m=LAMP,e=(.36 if mid else .26,0,0))
                    for h in(3.6,4.5,5.4,6.3):M.box(xx,h,z+.15,w/4,.10,.06,c=wood)
                    M.box(xx,2.5,z+.16,.09,4.7,.06,c=wood)
        for s in(1,-1):
            zz=-Z+(k+.5)*Z/4;w2=Z/4-.9;xx=s*(X-.35);M.poly([(xx,y0,zz+s*w2/2*1.12),(xx,y0,zz-s*w2/2*1.12),(xx,y1,zz-s*w2/2*1.12),(xx,y1,zz+s*w2/2*1.12)],c=wh);M.poly([(xx+s*.08,y0,zz+s*w2/2),(xx+s*.08,y0,zz-s*w2/2),(xx+s*.08,6.6,zz-s*w2/2),(xx+s*.08,6.6,zz+s*w2/2)],c=(.09,.05,.03))
    for y in(7.6,9.4,10.9):
        for s in(1,-1):M.box(0,y,s*Z,X*2+1,.42,.75,c=wood,skip='');M.box(s*X,y,0,.75,.42,Z*2,c=wood,skip='')
    for k in range(17): # bracket sets
        x=-X+k*X/8
        for s in(1,-1):M.box(x,10.2,s*(Z+.9),.8,1.3,1.8,c=(.62,.58,.5) if k%2 else wood,skip='')
        if k<16:
            z=-Z+k*Z/8
            for s in(1,-1):M.box(s*(X+.9),10.2,z,1.8,1.3,.8,c=wood,skip='')
    irimoya(M,0,0,26.5,24.8,11.9,14.2,tg=.52,up=1.2,under=(.95,.52,.2),gold=(.75,.5,.12),n=18)
    # the porch roof before the doors
    for x in(-8.4,-2.9,2.9,8.4):M.box(x,2.3,22.3,.75,6.4,.75,c=wood)
    M.box(0,8.3,22.3,18.6,.6,.7,c=wood,skip='')
    for i in range(6):
        z0,z1=26.6-i*1.5,25.1-i*1.5;f=lambda z:8.7+(26.6-z)*.40+((26.6-z)/9)**2*.5
        M.poly([(-10.6,f(z0),z0),(10.6,f(z0),z0),(10.6,f(z1),z1),(-10.6,f(z1),z1)],c=(.085,.088,.095),m=TILE);M.poly([(-10.6,f(z1)-.4,z1),(10.6,f(z1)-.4,z1),(10.6,f(z0)-.4,z0),(-10.6,f(z0)-.4,z0)],c=wood,l=(1.2,.65,.25))
    M.box(0,8.3,26.6,21.2,.42,.12,c=(.16,.16,.17));M.sign('gate',-.9,5.7,22.8,.9,8.2,22.8,.12)
    for x in(-6,6):
        M.ring(x,22.4,[(.25,5.9),(.62,6.1),(.70,6.8),(.62,7.5),(.25,7.7)],10,c=(1.,.50,.17),m=LAMP,e=(.42,0,0));M.light((x,6.5,24.5),tuple(v*22 for v in WARM))
    for x in(-24,24):M.light((x,1.4,30),tuple(v*75 for v in WHT),90);M.light((x*1.4,2,4),tuple(v*60 for v in WHT),80)
    M.light((0,6,21),tuple(v*40 for v in WARM));return M
# ======== Sangedatsumon, 1622, red lacquer
def gate():
    M=Mesh();red=(.40,.055,.022);dk=(.22,.035,.02);wh=(.62,.56,.45);st=(.30,.29,.27);u=(.95,.36,.14)
    M.box(0,0,0,23,.7,13.5,c=st,m=GRANITE);X=9.6;Z=4.4;xs=[-9.6,-5.9,-2.6,2.6,5.9,9.6]
    for x in xs:
        for z in(Z,0,-Z):M.ring(x,z,[(.46,.7),(.44,7.6)],8,c=red)
    for y in(4.9,6.9):
        for z in(Z,0,-Z):M.box(0,y,z,X*2+1,.42,.5,c=red,skip='')
        for x in(-X,X):M.box(x,y,0,.5,.42,Z*2,c=red,skip='')
    for x in(-7.75,7.75):
        for z in(0,):M.box(x,.7,z,3.7,6.2,.25,c=red)
        for z in(Z,-Z):M.box(x,.7,z,3.7,1.1,.2,c=dk)
    for s in(-1,1):M.box(s*4.25,.7,-.4,.28,6,3.2,c=dk);M.box(s*X,.7,0,.22,6.2,Z*2-.8,c=red)
    M.box(0,7.3,0,X*2+1.6,.5,Z*2+1.6,c=dk,l=(.8,.35,.13),skip='')
    for k in range(13):
        x=-X+k*X/6
        for z in(Z+.9,-Z-.9):M.box(x,7.3,z,.6,1.0,1.7,c=red if k%2 else wh,skip='')
    def skirt(W,D0,wi,di,y,h):
        n=12;up=lambda t:.7*abs(t)**4
        for s in(1,-1):
            for j in range(n):
                a,b=-1+2*j/n,-1+2*(j+1)/n
                q=[(s*a*W,y+up(a),s*D0),(s*b*W,y+up(b),s*D0),(s*b*wi,y+h,s*di),(s*a*wi,y+h,s*di)];M.poly(q,c=(.085,.088,.095),m=TILE,uv=[(a*W,0),(b*W,0),(b*wi,3),(a*wi,3)])
                M.poly([(p[0],p[1]-.4,p[2]) for p in(q[0],q[3],q[2],q[1])],c=dk,l=u);M.poly([(q[0][0],q[0][1]-.4,q[0][2]),(q[1][0],q[1][1]-.4,q[1][2]),q[1],q[0]],c=(.16,.16,.17))
                q=[(s*W,y+up(a),-s*a*D0),(s*W,y+up(b),-s*b*D0),(s*wi,y+h,-s*b*di),(s*wi,y+h,-s*a*di)];M.poly(q,c=(.085,.088,.095),m=TILE,uv=[(a*D0,0),(b*D0,0),(b*di,3),(a*di,3)])
                M.poly([(p[0],p[1]-.4,p[2]) for p in(q[0],q[3],q[2],q[1])],c=dk,l=u);M.poly([(q[0][0],q[0][1]-.4,q[0][2]),(q[1][0],q[1][1]-.4,q[1][2]),q[1],q[0]],c=(.16,.16,.17))
    skirt(13.4,8.3,9.8,4.7,8.5,1.9);X2,Z2=9.0,4.0
    M.box(0,10.3,0,X2*2+3.2,.4,Z2*2+3.2,c=dk,skip='')
    for y in(10.9,11.4,11.8):
        for s in(1,-1):M.box(0,y,s*(Z2+1.5),X2*2+3.2,.12,.12,c=red,skip='');M.box(s*(X2+1.5),y,0,.12,.12,Z2*2+3.1,c=red,skip='')
    M.box(0,10.7,0,X2*2,6.4,Z2*2,c=wh)
    for x in[-9,-5.6,-2.5,2.5,5.6,9]:
        for z in(Z2,-Z2):M.ring(x,z,[(.40,10.7),(.40,15.3)],8,c=red)
    for k in range(5):
        a=[-9,-5.6,-2.5,2.5,5.6,9];x=(a[k]+a[k+1])/2;w=a[k+1]-a[k]-1.1
        for s in(1,-1):M.box(x,10.9,s*(Z2+.02),w,3,.2,c=red if k in(1,2,3) else dk,skip='');M.box(x,14.4,s*(Z2+.05),a[k+1]-a[k],.4,.4,c=red,skip='')
    for k in range(13):
        x=-X2+k*X2/6
        for s in(1,-1):M.box(x,15,s*(Z2+.9),.55,1.1,1.8,c=red if k%2 else wh,skip='')
    irimoya(M,0,0,13.2,8.4,16.2,6.4,tg=.45,up=.95,wood=dk,fas=red,under=u,n=14)
    for s in(-1,1): # stair houses
        M.box(s*13.6,0,0,4.4,5.4,4.6,c=wh);M.box(s*13.6,0,0,4.6,1.2,4.8,c=st);
        for z in(2.5,-2.5):M.box(s*13.6,5.0,z*.98,4.6,.4,.3,c=red)
        for e in(1,-1):M.poly([(s*13.6-2.9,5.3,e*3.4),(s*13.6+2.9,5.3,e*3.4),(s*13.6+2.9,7.4,0),(s*13.6-2.9,7.4,0)][::e],c=(.085,.088,.095),m=TILE)
        M.light((s*9,.6,15),tuple(v*105 for v in WHT),60);M.light((s*4,1.2,1.5),tuple(v*9 for v in WARM))
        M.light((s*9,.6,-15),tuple(v*50 for v in WHT),60)
    M.light((0,8.8,9.6),tuple(v*6 for v in WARM));return M
# ======== the Diet, 1936, granite
def diet():
    M=Mesh();g=(.40,.375,.33);E=lambda a:dict(c=g,m=OFFICE,e=(.40,.70,a));M.sub=5.
    def slab(x,z,w,d,y,h=.9,o=.7):M.box(x,y,z,w+o*2,h,d+o*2,c=g,m=GRANITE,skip='')
    for s in(1,-1):
        M.block(s*62,0,72,52,0,18.6,bay=3.6,fl=5.6,**E(.34));slab(s*62,0,72,52,18.2,1.1)
        M.block(s*95,0,17,66,0,20.4,bay=3.6,fl=5.6,**E(.3));slab(s*95,0,17,66,20,1.2)
        M.box(s*62,0,26.4,72,4.2,.9,c=g,m=GRANITE);M.box(s*95,0,33.4,17,4.2,.9,c=g,m=GRANITE)
        for k in range(20):M.box(s*(27.6+k*3.6),4.2,26.5,.9,14,.8,c=g,m=GRANITE)
        for k in range(5):M.box(s*(88.4+k*3.3),4.2,33.5,.9,15.6,.8,c=g,m=GRANITE)
        M.block(s*52,-6,26,30,18.6,26,bay=3.6,fl=4,**E(.12));slab(s*52,-6,26,30,25.4,.9)   # the two chambers
    M.block(0,2,52,62,0,22.4,bay=3.8,fl=5.6,**E(.4));slab(0,2,52,62,22,1.3)
    # the porch
    M.box(0,0,38,30,1.8,12,c=g,m=GRANITE);steps(M,0,44,22,1.8,5)
    for x in(-12.4,-7.6,-2.8,2.8,7.6,12.4):M.box(x,1.8,42.4,2,15,2,c=g,m=GRANITE)
    M.box(0,16.8,38,29,4.4,11.5,c=g,m=GRANITE,skip='');M.box(0,21.2,38,30.4,1.1,12.8,c=g,m=GRANITE,skip='')
    for x in(-10,-5.2,0,5.2,10):M.box(x,2.2,33.3,2.9,13,.2,c=(1.,.72,.42),m=LAMP,e=(.22,0,0))
    # tower
    M.box(0,23.3,2,34,9.5,34,c=g,m=GRANITE);slab(0,2,34,34,32.4,1.0)
    for s in(1,-1):
        for k in range(8):
            u=-12.25+k*3.5;M.box(u,24.5,2+s*17.1,1.5,7.8,.7,c=g,m=GRANITE);M.box(s*17.1,24.5,2+u,.7,7.8,1.5,c=g,m=GRANITE)
    M.box(0,33.4,2,27,11,27,c=g,m=GRANITE)
    for s in(1,-1):
        for k in range(7):
            u=-9.9+k*3.3
            if k<6:M.box(u+1.65,35,2+s*13.55,1.5,7.5,.12,c=(1.,.74,.45),m=LAMP,e=(.17,0,0));M.box(s*13.55,35,2+u+1.65,.12,7.5,1.5,c=(1.,.74,.45),m=LAMP,e=(.17,0,0))
            M.box(u,34.2,2+s*13.9,1.2,9.2,1.1,c=g,m=GRANITE);M.box(s*13.9,34.2,2+u,1.1,9.2,1.2,c=g,m=GRANITE)
    slab(0,2,27,27,43.6,1.3,1.1)
    w,y=26.,44.9
    for k in range(11):M.box(0,y,2,w,1.12,w,c=g,m=GRANITE);y+=1.12;w-=1.65
    M.box(0,y,2,7.4,3.4,7.4,c=g,m=GRANITE)
    for a in(-1,1):
        for b in(-1,1):M.box(a*3,y,2+b*3,1.2,3.6,1.2,c=g,m=GRANITE)
    y+=3.4
    for k in range(5):M.box(0,y,2,7.6-k*1.45,.62,7.6-k*1.45,c=g,m=GRANITE);y+=.62
    M.ring(0,2,[(.3,y),(.05,y+2.6)],6,c=(.5,.45,.3))
    for s in(1,-1):
        for d in(1,-1):M.light((s*24,23.6,2+d*26),tuple(v*260 for v in WHT),110)
        M.light((s*16,1,66),tuple(v*330 for v in WHT),120);M.light((s*70,1,62),tuple(v*420 for v in WHT),120);M.light((s*8,44.9,20),tuple(v*50 for v in WHT),60)
    return M
# ======== the Kabukiza of 1951
def kabuki():
    M=Mesh();wh=(.70,.66,.57);wood=(.13,.05,.03);red=(.45,.05,.025);u=(.75,.47,.25);gold=(.62,.42,.11)
    M.box(0,0,-40,58,19,66,c=(.40,.38,.34),m=CONC);M.box(0,19,-52,34,9,30,c=(.36,.34,.31),m=CONC)
    M.box(0,0,-3,59,11.5,10,c=wh)
    M.box(0,0,3.2,58,.5,3.4,c=(.3,.3,.28),m=GRANITE)
    for k in range(15): # ground floor: posters and doors under a long roof
        x=-28+k*4
        M.box(x,0,2.2,.5,11.4,.5,c=wood)
        if k<14:
            X=x+2
            if 5<=k<=8:M.poly([(X-1.75,.5,2.05),(X+1.75,.5,2.05),(X+1.75,4.4,2.05),(X-1.75,4.4,2.05)],c=(1.,.74,.40),m=LAMP,e=(.30,0,0));M.box(X,.5,2.12,.12,3.9,.08,c=wood)
            else:M.sign('kabuki' if k%2 else 'kabuki2',X-1.55,1.1,2.12,X+1.55,3.3,2.12,.17);M.box(X,.5,2.05,3.5,3.7,.1,c=(.10,.05,.03),l=(.5,.3,.14))
    for i in range(3): # purple curtain with white crests over the entrance
        z=5.25
    for k in range(16):
        x=-8+k;M.poly([(x,3.55,5.2+.12*(k%2)),(x+1,3.55,5.2+.12*((k+1)%2)),(x+1,5.3,5.2),(x,5.3,5.2)],c=(.13,.03,.24),l=(2.4,2.,2.))
        if k%4==1:
            c=(x+1,4.4,5.36);M.poly([(c[0]+.55*math.cos(t*math.pi/6),c[1]+.55*math.sin(t*math.pi/6),c[2]) for t in range(12)],c=(.8,.78,.75),l=(1.6,1.4,1.1))
    for i in range(3):
        z0,z1=6.2-i*1.6,4.6-i*1.6;f=lambda z:5.3+(6.2-z)*.33;M.poly([(-29.8,f(z0),z0),(29.8,f(z0),z0),(29.8,f(z1),z1),(-29.8,f(z1),z1)],c=(.085,.088,.095),m=TILE);M.poly([(-29.8,f(z1)-.35,z1),(29.8,f(z1)-.35,z1),(29.8,f(z0)-.35,z0),(-29.8,f(z0)-.35,z0)],c=wood,l=u)
    M.box(0,4.95,6.2,59.6,.4,.1,c=(.16,.16,.17))
    for k in range(29): # a row of paper lanterns
        x=-28+k*2
        if abs(x)<8.5:continue
        M.ring(x,5.9,[(.14,3.75),(.36,3.9),(.42,4.3),(.36,4.7),(.14,4.85)],8,c=(1.,.80,.50) if k%2 else (1.,.16,.06),m=LAMP,e=(.42 if k%2 else .40,0,0))
    M.box(0,7.1,2.6,58,.35,1.6,c=red,skip='') # balcony
    for k in range(59):M.box(-29+k,7.4,3.35,.12,.95,.12,c=red)
    M.box(0,8.3,3.35,58,.14,.16,c=red,skip='')
    for k in range(14):
        X=-26+k*4;M.poly([(X-1.5,7.6,2.05),(X+1.5,7.6,2.05),(X+1.5,10.4,2.05),(X-1.5,10.4,2.05)],c=(1.,.74,.42),m=LAMP,e=(.17,0,0))
        for j in range(4):M.box(X-1.2+j*.8,7.6,2.1,.08,2.8,.07,c=wood)
    # centre: curved porch gable, and the big gable behind and above it
    def kara(x,z,w,d,y,h): # the bow shaped karahafu
        n=16;P=lambda t:(x+w/2*t,y+h*(.5+.5*math.cos(math.pi*abs(t)**1.15))+.35*max(0,abs(t)-.8)*5*h*.18)
        for i in range(n):
            a,b=P(-1+2*i/n),P(-1+2*(i+1)/n)
            M.poly([(a[0],a[1],z),(b[0],b[1],z),(b[0],b[1],z-d),(a[0],a[1],z-d)],c=(.10,.14,.12),m=PLAIN);M.poly([(a[0],a[1]-.75,z+.02),(b[0],b[1]-.75,z+.02),(b[0],b[1],z+.02),(a[0],a[1],z+.02)],c=(.16,.05,.03),l=u);M.poly([(a[0],a[1]-.2,z+.05),(b[0],b[1]-.2,z+.05),(b[0],b[1],z+.05),(a[0],a[1],z+.05)],c=gold,l=u)
            M.poly([(a[0],a[1]-.75,z-d),(b[0],b[1]-.75,z-d),(b[0],b[1]-.75,z),(a[0],a[1]-.75,z)],c=wood,l=u);M.poly([(a[0],y-1.2,z-.9),(b[0],y-1.2,z-.9),(b[0],b[1]-.7,z-.9),(a[0],a[1]-.7,z-.9)],c=(.62,.50,.30),l=u)
        M.box(x,y+h-1.7,z+.15,1.2,1.3,.3,c=gold,l=u);M.box(x,y+h-.1,z-d/2,.9,.8,d,c=(.12,.14,.13))
    M.box(-8.6,0,6.6,.8,6.4,.8,c=wood);M.box(8.6,0,6.6,.8,6.4,.8,c=wood);M.box(0,5.9,6.6,18,.7,.8,c=wood,skip='');kara(0,8.6,19.5,7,7.3,3.4)
    M.box(0,11.5,-4,59,3.2,9,c=wh);M.box(0,11.4,1.0,59,.4,1.4,c=wood,skip='');M.box(0,14.3,.9,59,.5,1.5,c=wood,skip='')
    for k in range(30):M.box(-29+k*2,12.9,.9,.6,1.4,1.2,c=wood if k%2 else red,skip='')
    irimoya(M,0,-8,31.5,11,15,6.2,tg=.5,up=.9,under=u,gold=gold,n=20)
    gable(M,0,3.2,25,13,15.4,8.6,over=1.2,fill=wh,l=(.42,.27,.14),gold=gold)
    for s in(1,-1): # side pavilions
        M.box(s*22.5,11.5,-1,13,5.2,8,c=wh);M.box(s*22.5,13.4,3.05,13.4,.35,.3,c=wood);M.box(s*22.5,16.2,3.05,13.4,.5,.4,c=wood);gable(M,s*22.5,3.6,17,10,16.8,5.8,over=1.1,fill=wh,l=(.42,.27,.14),gold=gold)
        M.poly([(s*22.5-3,12,3.06),(s*22.5+3,12,3.06),(s*22.5+3,15.6,3.06),(s*22.5-3,15.6,3.06)],c=(1.,.74,.42),m=LAMP,e=(.15,0,0))
        for j in range(8):M.box(s*22.5-2.8+j*.8,12,3.12,.1,3.6,.08,c=wood)
        M.light((s*14,7.6,9),tuple(v*46 for v in WHT),40);M.light((s*26,7.2,10),tuple(v*46 for v in WHT),40);M.light((s*10,1.5,20),tuple(v*110 for v in WHT),60)
    M.ring(-27.5,8.2,[(.3,0),(.25,9)],6,c=wood);M.ring(-27.5,8.2,[(.35,5.6),(1.0,5.9),(1.15,7.2),(1.0,8.5),(.35,8.8)],12,c=(1.,.22,.07),m=LAMP,e=(.5,0,0))
    return M
# ======== Nakagin Capsule Tower, 1972
def nakagin():
    M=Mesh();wh=(.50,.485,.445);M.sub=99.
    for (cx,cz,n) in((-7.3,.8,13),(7.3,-.8,11)):
        M.block(cx,cz,13.6,12.6,0,3.4,bay=2.2,fl=3.4,c=(.22,.21,.2),m=OFFICE,e=(.86,.8,.9));M.block(cx,cz,12.6,11.6,3.4,7.2,bay=2.1,fl=3.6,c=(.24,.23,.215),m=OFFICE,e=(.8,.5,.6));M.box(cx,7.2,cz,13.4,.5,12.4,c=(.26,.25,.23),m=CONC,skip='')
        top=8+n*2.68;M.box(cx,7.6,cz,5.4,top-6.4,5.2,c=(.20,.155,.125),m=CONC)
        M.poly([(cx-2.7,top+1.2,cz+2.6),(cx+2.7,top+1.2,cz+2.6),(cx+2.7,top+5.6,cz-2.6),(cx-2.7,top+5.6,cz-2.6)],c=(.24,.18,.15),m=CONC)
        for s in(1,-1):M.poly([(cx+s*2.7,top+1.2,cz+s*2.6),(cx+s*2.7,top+1.2,cz-s*2.6),(cx+s*2.7,top+(5.6 if s>0 else 1.2),cz-s*2.6),(cx+s*2.7,top+(1.2 if s>0 else 5.6),cz+s*2.6)],c=(.2,.155,.125),m=CONC)
        M.poly([(cx+2.7,top+1.2,cz-2.6),(cx-2.7,top+1.2,cz-2.6),(cx-2.7,top+5.6,cz-2.6),(cx+2.7,top+5.6,cz-2.6)],c=(.2,.155,.125),m=CONC)
        for f in range(n):
            y=8+f*2.68
            for (dx,dz,ax) in((-4.5,4.35,'s'),(-1.6,4.75,'s'),(1.7,4.35,'s'),(4.75,1.3,'e'),(4.75,-1.7,'e'),(4.5,-4.45,'n'),(1.4,-4.75,'n'),(-1.7,-4.45,'n'),(-4.75,-1.2,'w'),(-4.75,1.4,'w')):
                if R.random()<.035 or (f>n-3 and R.random()<.3):continue
                jy=y+(.45 if ax in'ew' else 0);w,d=(2.5,3.8) if ax in'sn' else(3.8,2.5);sx={'e':1,'w':-1}.get(ax,0);sz={'s':1,'n':-1}.get(ax,0);x,z=cx+dx+sx*.4,cz+dz+sz*.3+R.uniform(-.06,.06);k=R.uniform(.72,1.05);c=tuple(v*k for v in wh)
                M.box(x,jy,z,w,2.36,d,c=c,skip='')
                X,Z=x+sx*(w/2+.02),z+sz*(d/2+.02);T=lambda r,a,o:(X+(sz*r*math.cos(a) if sz else 0)+sx*o,jy+1.22+r*math.sin(a),Z+(-sx*r*math.cos(a) if sx else 0)+sz*o)
                N=12;A=[i*2*math.pi/N for i in range(N)];on=R.random()
                for i in range(N):M.poly([T(.82,A[i],0),T(.82,A[(i+1)%N],0),T(.64,A[(i+1)%N],.10),T(.64,A[i],.10)],c=(.36,.35,.33))
                M.poly([T(.65,a,.02) for a in A],**(dict(c=(1.,.70,.38) if on<.28 else (.85,1.,.92),m=LAMP,e=(.20 if on<.28 else .17,0,0)) if on<.42 else dict(c=(.02,.025,.03),m=PLAIN)))
    return M
# ======== Tsukiji Hongwanji, 1934: Indian stone by Chuta Ito
def honganji():
    M=Mesh();s0=(.46,.43,.37);s1=(.40,.37,.32);cop=(.16,.27,.23)
    M.box(0,0,-22,88,2.6,50,c=s1,m=GRANITE);M.box(0,2.6,-24,84,9.4,42,c=s0,m=GRANITE);M.box(0,12,-24,86,1.1,44,c=s0,m=GRANITE,skip='')
    M.box(0,0,2,30,2.6,12,c=s1,m=GRANITE);steps(M,0,8,24,2.6,9,run=.5)
    M.box(0,13,-24,62,3.4,34,c=s0,m=GRANITE)
    M.box(0,2.6,-16,30,17.4,34,c=s0,m=GRANITE);M.box(0,19.6,-16,32,1.1,36,c=s0,m=GRANITE,skip='')
    def ogee(t,w,h): # outline of the bodhi leaf arch, t -1..1
        a=abs(t);r=math.cos(a*math.pi/2);y=h*(.80*math.sin((1-a)*math.pi/2)**.8+.20*max(0,1-a*3.2)**1.6);return(w/2*math.sin(t*math.pi/2)*(1+.10*math.sin((1-a)*math.pi)),y)
    def arch(x,z,w,y0,y1,h,lamp,fr=.5,d=.35):
        n=14;P=[ogee(-1+2*i/n,w,h) for i in range(n+1)];I=[(x+p[0],y1+p[1]) for p in P]
        M.poly([(x-w/2,y0,z),(x+w/2,y0,z)]+[(q[0],q[1],z) for q in I[::-1]],c=(1.,.66,.32),m=LAMP,e=(lamp,0,0))
        for u in(-.25,.0,.25):M.box(x+u*w,y0,z+.04,.12,y1-y0+h*(.86-abs(u)*1.1),.08,c=(.10,.06,.04))
        for v in(.35,.98):M.box(x,y0+(y1-y0)*v,z+.04,w,.14,.08,c=(.10,.06,.04),skip='')
        O=[(x+p[0]*(1+2*fr/w),y1+p[1]*(1+fr/h)) for p in P]
        for i in range(n):
            M.poly([(I[i][0],I[i][1],z+d),(O[i][0],O[i][1],z+d),(O[i+1][0],O[i+1][1],z+d),(I[i+1][0],I[i+1][1],z+d)][::-1],c=s0,m=GRANITE);M.poly([(I[i][0],I[i][1],z),(I[i][0],I[i][1],z+d),(I[i+1][0],I[i+1][1],z+d),(I[i+1][0],I[i+1][1],z)][::-1],c=s1);M.poly([(O[i][0],O[i][1],z+d),(O[i][0],O[i][1],z-.2),(O[i+1][0],O[i+1][1],z-.2),(O[i+1][0],O[i+1][1],z+d)][::-1],c=s0)
        for s in(1,-1):M.box(x+s*(w/2+fr/2),y0,z+d/2,fr,y1-y0+.1,d,c=s0,m=GRANITE)
    # barrel roof of the centre with the great leaf gable
    n=20;P=[ogee(-1+2*i/n,29,11.6) for i in range(n+1)]
    for i in range(n):
        a,b=P[i],P[i+1];M.poly([(a[0],20.7+a[1],1),(b[0],20.7+b[1],1),(b[0],20.7+b[1],-32),(a[0],20.7+a[1],-32)],c=cop,m=PLAIN,uv=[(i*1.4,0),(i*1.4+1.4,0),(i*1.4+1.4,33),(i*1.4,33)])
        for (o,z,c) in((1.,1.3,s0),(.86,1.5,s1)):
            q=lambda p,k:(p[0]*k,20.7+p[1]*k);k2=o-.11;A,B_,C,D_=q(a,o),q(b,o),q(b,k2),q(a,k2);M.poly([(D_[0],D_[1],z),(C[0],C[1],z),(B_[0],B_[1],z),(A[0],A[1],z)],c=c,m=PLAIN);M.poly([(A[0],A[1],z),(B_[0],B_[1],z),(B_[0],B_[1],z-1),(A[0],A[1],z-1)],c=c)
    M.poly([(p[0]*.76,20.7+p[1]*.76,1.05) for p in P[::-1]],c=(.34,.30,.24),l=(.9,.6,.28))
    M.ring(0,1.4,[(0,22.2),(2.6,22.21)],20,c=(.52,.47,.37));  # wheel window
    for k in range(12):
        a=k*math.pi/6;M.box(2.3*math.cos(a),24.6+2.3*math.sin(a),1.45,.5,.5,.3,c=(1.,.72,.38),m=LAMP,e=(.3,0,0),skip='')
    M.ring(0,1.0,[(.9,32.3),(.9,33.2),(.5,33.8),(.18,34.4),(.05,36.4)],8,c=(.45,.40,.28))
    # porch: six columns and three doors
    for x in(-12.6,-7.6,-2.9,2.9,7.6,12.6):M.ring(x,6.3,[(.95,2.6),(.72,3.3),(.66,11),(1.0,11.6),(1.0,12)],10,c=s0)
    M.box(0,12,4,29.6,2.2,7.4,c=s0,m=GRANITE,skip='');M.box(0,14.2,4,31,.7,8.6,c=s0,m=GRANITE,skip='')
    for x in(-9.6,0,9.6):arch(x,1.05,5.2,2.6,7.8,2.6,.17)
    for x in(-10,-5,0,5,10):arch(x,1.05,2.7,15.2,17.2,1.7,.12,fr=.3)
    for s in(1,-1):
        for k in range(5):arch(s*(19.2+k*4.7),-2.95,2.5,4.2,8.2,1.8,.13 if (k*7+s)%3 else .07,fr=.35)
        for k in range(6):M.box(s*(16.8+k*4.7),2.6,-2.7,.9,9.4,.6,c=s0,m=GRANITE)
        # drum tower and bell tower with their domes
        X=s*36.5;M.box(X,12.9,-9.5,10.5,4.4,10.5,c=s0,m=GRANITE);M.box(X,17.3,-9.5,11.6,.8,11.6,c=s0,m=GRANITE,skip='')
        for a in(-1,1):
            for b in(-1,1):M.ring(X+a*3.6,-9.5+b*3.6,[(.55,18.1),(.5,21.4)],8,c=s0)
        M.box(X,18.1,-9.5,3,3,3,c=(1.,.6,.28),m=LAMP,e=(.17,0,0));M.box(X,21.4,-9.5,9.6,.8,9.6,c=s0,m=GRANITE,skip='')
        M.ring(X,-9.5,[(4.2,22.2),(4.7,23.3),(4.6,24.6),(3.8,26.),(2.2,27.2),(1.1,27.7),(1.3,28.3),(.7,28.8),(.45,30.4),(.05,32.6)],14,c=cop)
        for z in(-22,-32,-40):arch(s*36,-100,1,0,1,1,0) if 0 else None
        M.light((s*30,1,16),tuple(v*170 for v in WHT),90);M.light((s*10,.8,24),tuple(v*170 for v in WHT),90);M.light((s*20,14.2,2),tuple(v*42 for v in WHT),60);M.light((X-s*8,14,1),tuple(v*30 for v in WHT),50)
        for z in(8.8,):M.ring(s*13.8,z,[(.9,2.6),(1.1,3.4),(.7,4.4),(1.0,5.2),(.3,5.9)],8,c=s0) # guardian beasts, roughly
    M.light((0,15.2,7),tuple(v*46 for v in WHT),50);M.light((0,7,4),tuple(v*26 for v in WARM),30);return M
# ======== the clock corner of Ginza 4-chome, 1932. Built on its true outline; origin (926,-826)
def outline(P,ox,oz):
    p=[(x-ox,z-oz) for x,z in P];A=sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p)));return p if A<0 else p[::-1]   # counter clockwise seen from above with z to the viewer
def offset(p,d):
    n=len(p);o=[]
    for i in range(n):
        a,b,c=p[i-1],p[i],p[(i+1)%n];u=(b[0]-a[0],b[1]-a[1]);v=(c[0]-b[0],c[1]-b[1]);lu,lv=math.hypot(*u),math.hypot(*v);n1=(-u[1]/lu,u[0]/lu);n2=(-v[1]/lv,v[0]/lv);k=1+n1[0]*n2[0]+n1[1]*n2[1];o.append((b[0]+(n1[0]+n2[0])/k*d,b[1]+(n1[1]+n2[1])/k*d))
    return o
def band(M,p,d,y0,y1,**k):
    q=offset(p,d);n=len(p)
    for i in range(n):
        a,b,A,B=q[i],q[(i+1)%n],p[i],p[(i+1)%n];M.poly([(a[0],y0,a[1]),(b[0],y0,b[1]),(b[0],y1,b[1]),(a[0],y1,a[1])],**k);M.poly([(a[0],y1,a[1]),(b[0],y1,b[1]),(B[0],y1,B[1]),(A[0],y1,A[1])],**k);M.poly([(A[0],y0,A[1]),(B[0],y0,B[1]),(b[0],y0,b[1]),(a[0],y0,a[1])],**k)
def walls(M,p,y0,y1,**k):
    for i in range(len(p)):a,b=p[i],p[(i+1)%len(p)];M.wall(a[0],a[1],b[0],b[1],y0,y1,**k)
def side(p):# make sure that walls look outwards
    c=(sum(q[0] for q in p)/len(p),sum(q[1] for q in p)/len(p));a,b=p[0],p[1];return p
def rounded(P,i0,i1,ctr,n=9): # replace points i0..i1 by an arc
    a,b=P[i0],P[i1];o=[]
    for k in range(n+1):
        t=k/n;q=((1-t)**2*a[0]+2*t*(1-t)*ctr[0]+t*t*b[0],(1-t)**2*a[1]+2*t*(1-t)*ctr[1]+t*t*b[1]);o.append(q)
    return P[:i0]+o+P[i1+1:]
def wako():
    M=Mesh();g=(.47,.44,.385);P=[(903,-826),(919,-812),(935,-813),(946,-825),(922,-847)];P=rounded(P,1,2,(928,-804.5),10);p=outline(P,926,-826);M.sub=5.
    def plate(q,y,c=g):M.poly([(a[0],y,a[1]) for a in q],c=c,m=CONC)
    walls(M,p,0,5.2,bay=3.4,fl=5.2,c=(.1,.09,.08),m=OFFICE,e=(.86,.80,1.));band(M,p,.35,0,.7,c=g,m=GRANITE);band(M,p,.7,5.0,6.0,c=g,m=GRANITE)
    walls(M,p,6,9.8,bay=1.7,fl=3.8,c=g,m=OFFICE,e=(.52,.66,.85));band(M,p,.45,9.6,10.2,c=g,m=GRANITE)
    walls(M,p,10.2,21.4,bay=1.7,fl=3.75,c=g,m=OFFICE,e=(.52,.62,.55));band(M,p,.55,21.2,21.9,c=g,m=GRANITE)
    walls(M,p,21.9,25.6,bay=1.7,fl=3.7,c=g,m=OFFICE,e=(.5,.6,.45));band(M,p,1.15,25.4,26.5,c=g,m=GRANITE);band(M,p,.2,26.5,27.8,c=g,m=GRANITE);plate(offset(p,0),26.6,(.2,.2,.19))
    n=len(p) # pilasters
    for i in range(n):
        a,b=p[i],p[(i+1)%n];L=math.hypot(b[0]-a[0],b[1]-a[1]);m=max(1,round(L/3.4))
        for k in range(m):
            t=k/m;x,z=a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t;nx,nz=-(b[1]-a[1])/L,(b[0]-a[0])/L
            q=[(x-(b[0]-a[0])/L*.34*s+nx*o,z-(b[1]-a[1])/L*.34*s+nz*o) for s,o in((1,0),(1,.4),(-1,.4),(-1,0))]
            for j in range(3):M.poly([(q[j][0],5.9,q[j][1]),(q[j+1][0],5.9,q[j+1][1]),(q[j+1][0],25.5,q[j+1][1]),(q[j][0],25.5,q[j][1])],c=g,m=GRANITE)
    # clock tower, turned to the crossing
    X,Z=1.3,5.6
    M.box(X,26.6,Z,9,1.6,9,c=g,m=GRANITE);M.box(X,28.2,Z,7.2,7.4,7.2,c=g,m=GRANITE)
    for a in(-1,1):
        for b in(-1,1):M.box(X+a*3.5,28.2,Z+b*3.5,1.3,7.6,1.3,c=g,m=GRANITE)
    M.box(X,35.6,Z,8.7,.8,8.7,c=g,m=GRANITE,skip='');M.box(X,36.4,Z,6.4,1.2,6.4,c=g,m=GRANITE);M.box(X,37.6,Z,5,1.4,5,c=g,m=GRANITE)
    M.ring(X,Z,[(2.3,39),(2.1,40.1),(1.3,41),(.4,41.5),(.14,42.),(.05,45)],10,c=(.16,.27,.23))
    for s in(1,-1):
        for (o,w) in((3.66,1.9),):
            y0,y1=30.1,33.9;M.poly([(X-s*w,y0,Z+s*o),(X+s*w,y0,Z+s*o),(X+s*w,y1,Z+s*o),(X-s*w,y1,Z+s*o)],c=(1,1,1),m=SIGN,e=(.17,0,0),uv=UV['clock']);M.poly([(X+s*o,y0,Z+s*w),(X+s*o,y0,Z-s*w),(X+s*o,y1,Z-s*w),(X+s*o,y1,Z+s*w)],c=(1,1,1),m=SIGN,e=(.17,0,0),uv=UV['clock'])
        for d in(1,-1):M.light((X+s*7.5,27.6,Z+d*7.5),tuple(v*42 for v in WHT),40)
    for (x,z) in((-16,14),(2,24),(22,12),(-4,20),(12,20)):M.light((x,6.5,z),tuple(v*75 for v in WHT),50)
    return M
# ======== Marion at Yurakucho, 1984: two stores in one curved sheet of glass, the clock between them. Origin (717,-1040)
def marion():
    M=Mesh();P=[(768,-1061),(680,-1081),(669,-1031),(678,-1022),(684,-1018),(699,-1012),(711,-1008),(730,-1006),(737,-1006),(754,-1010),(760,-1023)];p=outline(P,717,-1040);M.sub=9.
    al=(.34,.35,.37);n=len(p);H=49.
    for i in range(n):
        a,b=p[i],p[(i+1)%n];front=a[1]>8 and b[1]>8;L=math.hypot(b[0]-a[0],b[1]-a[1])
        M.wall(a[0],a[1],b[0],b[1],0,6.2,bay=3.6,fl=6.2,c=(.12,.12,.13),m=OFFICE,e=(.92,.78,1.));M.wall(a[0],a[1],b[0],b[1],6.2,H,bay=1.5 if front else 3.2,fl=3.9,c=al if front else (.42,.42,.42),m=CURTAIN if front else OFFICE,e=(.93,.80,.62) if front else (.5,.35,.3))
    band(M,p,.5,5.7,6.6,c=al);band(M,p,.35,H-.3,H+1.4,c=al);M.poly([(a[0],H,a[1]) for a in p],c=(.13,.13,.13),m=CONC)
    M.box(-8,H,-14,34,5,20,c=(.3,.3,.31),m=CONC);M.box(24,H,-12,18,7,16,c=(.3,.3,.31),m=CONC)
    # the seam with the clock
    x,z=-1.,32.6;M.box(x,0,z,9.5,H+3,2.4,c=(.10,.10,.11));M.box(x,0,z+1.25,8,8,.12,c=(1.,.80,.52),m=LAMP,e=(.42,0,0))
    for k in range(15):
        for s in(1,-1):M.box(x+s*3.9,9+k*2.8,z+1.25,.35,1.9,.1,c=(.55,.85,1.),m=LAMP,e=(.55,0,0))
    M.box(x,12.4,z+1.3,6.4,6.4,.3,c=(.5,.4,.18),l=(1.6,1.2,.6));M.sign('clock2',x-2.9,12.7,z+1.5,x+2.9,18.5,z+1.5,.24)
    for k in range(5):M.box(x,20.5+k*1.6,z+1.3,4.6-k*.7,.5,.2,c=(1.,.78,.45),m=LAMP,e=(.45,0,0))
    for s in(1,-1):M.sign('depart',x+s*17-6,7.2,z-.2-(.6 if s>0 else 2.6),x+s*17+6,9.6,z-.2-(1.6 if s>0 else 0.),.22)
    return M
def fixuv(M,n,f): # whole bays and floors for the last ring
    for i in range(n):
        p,c,m,l,e,uv,N,ao=M.f[-n+i];M.f[-n+i]=(p,c,m,l,e,[(uv[0][0]+f*37,f*3),(uv[1][0]+f*37,f*3),(uv[1][0]+f*37,f*3+1),(uv[0][0]+f*37,f*3+1)],N,ao)
# ======== the round glass corner building with its neon drum
def sanai():
    M=Mesh();M.sub=99.;r=6.5;gl=(.03,.04,.05)
    for f in range(9):
        y=3.9*f;M.ring(0,0,[(r,y),(r,y+3.3)],28,uvs=.5,c=(.3,.3,.3),m=OFFICE,e=(.98,.92,1.));fixuv(M,28,f);M.ring(0,0,[(r+.02,y+3.3),(r+.42,y+3.3),(r+.42,y+3.9),(r+.02,y+3.9)],28,c=(.62,.62,.60),l=(.55,.5,.42))
        for k in range(28):
            a=k*2*math.pi/28;M.box((r+.06)*math.sin(a),y,(r+.06)*math.cos(a),.13,3.3,.13,c=(.3,.3,.3))
        for k in range(15):
            a=R.uniform(0,6.28);w=R.uniform(.5,1.3);h=R.uniform(.7,1.9);x,z=math.sin(a),math.cos(a);rr=r+.03;M.poly([(x*rr-z*w/2,y+.05,z*rr+x*w/2),(x*rr+z*w/2,y+.05,z*rr-x*w/2),(x*rr+z*w/2,y+h,z*rr-x*w/2),(x*rr-z*w/2,y+h,z*rr+x*w/2)],c=(R.uniform(.02,.12),.04,.05))
    y0=35.1;M.ring(0,0,[(r+.4,y0),(r+.4,y0+.8),(4.9,y0+.8),(4.9,y0+13.4),(0,y0+13.4)],28,c=(.05,.05,.06))
    for k in range(14):
        y=y0+1.2+k*.86
        if 4<=k<=9:continue
        M.ring(0,0,[(5.06,y),(5.06,y+.2)],28,smooth=True,c=[(1.,.06,.10),(1.,.10,.42),(.20,.35,1.),(.05,.9,1.)][k%4 if k<4 else (13-k)%4],m=LAMP,e=(1.,0,0))
    u=UV['neon']
    for j in range(3):
        for i in range(7):
            a,b=(j+ (i)/7*.94)*2*math.pi/3,(j+(i+1)/7*.94)*2*math.pi/3;L=lambda t,v:(u[0][0]+(u[1][0]-u[0][0])*t,u[0][1]+(u[3][1]-u[0][1])*v);q=lambda t,y:(5.1*math.sin(t),y,5.1*math.cos(t))
            M.poly([q(a,y0+4.7),q(b,y0+4.7),q(b,y0+9.4),q(a,y0+9.4)],c=(1,1,1),m=SIGN,e=(.62,0,0),uv=[L(i/7,0),L((i+1)/7,0),L((i+1)/7,1),L(i/7,1)])
    return M
# ======== three towers with their own window rhythm
def tower(w,d,h,c,bay,fl,e,crown):
    M=Mesh();M.sub=99.
    M.block(0,0,w+3,d+3,0,9,bay=5,fl=9,c=c,m=OFFICE,e=(.9,.84,1.));m=round(h*.5)
    M.block(0,0,w,d,9,m,bay=bay,fl=fl,c=c,m=OFFICE,e=e);M.box(0,m,0,w+.3,4.4,d+.3,c=tuple(v*.45 for v in c));M.block(0,0,w,d,m+4.4,h-crown,bay=bay,fl=fl,c=c,m=OFFICE,e=e)
    M.box(0,h-crown,0,w+.4,crown,d+.4,c=tuple(v*.6 for v in c));M.box(0,h,0,w*.55,5,d*.5,c=(.3,.3,.3),m=CONC)
    for a in(-1,1):
        for b in(-1,1):M.box(a*w/2,0,b*d/2,1.6,h,1.6,c=c)
    n=round(w/bay/2);k=round(d/bay/2)
    for s in(1,-1):
        for i in range(1,n):x=-w/2+i*w/n;M.box(x,9,s*(d/2+.12),.34,h-9-crown,.34,c=c)
        for i in range(1,k):z=-d/2+i*d/k;M.box(s*(w/2+.12),9,z,.34,h-9-crown,.34,c=c)
    M.box(w*.12,h+5,0,.5,16,.5,c=(.5,.1,.05));M.box(-w*.1,h+5,d*.1,3,3,.4,c=(.5,.5,.5));return M
# ---------------- light and packing
def finish(M):
    F=[]
    for p,c,m,l,e,uv,n,ao in M.f:
        if len(p)==4 and M.sub<50 and m not in(OFFICE,LAMP,SIGN,CURTAIN,SHOP):
            P=[Vector(q) for q in p];a=max((P[1]-P[0]).length,(P[2]-P[3]).length);b=max((P[3]-P[0]).length,(P[2]-P[1]).length);A,B=min(12,max(1,math.ceil(a/M.sub))),min(12,max(1,math.ceil(b/M.sub)))
            if A*B>1:
                bl=lambda v,s,t:tuple((v[0][i]*(1-s)+v[1][i]*s)*(1-t)+(v[3][i]*(1-s)+v[2][i]*s)*t for i in range(len(v[0])))
                for i in range(A):
                    for j in range(B):
                        k=[(i/A,j/B),((i+1)/A,j/B),((i+1)/A,(j+1)/B),(i/A,(j+1)/B)];F.append(([bl(p,*q) for q in k],c,m,l,e,[bl(uv,*q) for q in k],[bl(n,*q) for q in k],ao))
                continue
        F.append((p,c,m,l,e,uv,n,ao))
    V=[];I=[]
    for f in M.f:b=len(V);V+=f[0];I.append(list(range(b,b+len(f[0]))))
    V+=[(-400,0,-400),(-400,0,400),(400,0,400),(400,0,-400)];I.append([len(V)-4,len(V)-3,len(V)-2,len(V)-1]);bv=BVHTree.FromPolygons([Vector(v) for v in V],I)
    S=[]
    for i in range(36):u=(i+.5)/36;t=i*2.39996;r=math.sqrt(u);S.append((r*math.cos(t),r*math.sin(t),math.sqrt(1-u)))
    out=[];cache={}
    for p,c,m,l,e,uv,n,ao in F:
        ce=Vector([sum(q[i] for q in p)/len(p) for i in range(3)]);g=Vector(n[0])
        for i,q in enumerate(p):
            Q=Vector(q);N=Vector(n[i]).normalized();o=Q+(ce-Q)*.06+N*.03;key=(round(o.x,1),round(o.y,1),round(o.z,1),round(N.x,1),round(N.y,1),round(N.z,1),m in LIT);h=cache.get(key)
            if h is None:
                a=1.
                if m not in(LAMP,SIGN):
                    t=N.orthogonal().normalized();b=N.cross(t);hit=0
                    for s in S:
                        r=bv.ray_cast(o,t*s[0]+b*s[1]+N*s[2],9.)
                        if r[0]is not None:hit+=1-(r[3]/9.)**.7*.75
                    a=max(.06,1-hit/len(S))
                L=[0,0,0]
                if m in LIT:
                    for P,k,rng in M.lights:
                        v=P-o;d=v.length
                        if d>rng:continue
                        v/=d;co=v.dot(N)
                        if co<=0:continue
                        r=bv.ray_cast(o,v,d-.05)
                        if r[0]is not None:continue
                        w=co/(d*d+4)*(1-(d/rng)**2)
                        for j in range(3):L[j]+=k[j]*w
                h=cache[key]=(a,L)
            out.append((q,N,uv[i],c,h[0]*ao,m,e if m not in LIT else [l[j]+h[1][j]*1.6 for j in range(3)] ))
        out.append(len(p))
    vs=[];ix=[];cn=[]
    for v in out:
        if isinstance(v,int):
            b=len(vs);vs+=cn
            for k in range(1,v-1):ix+=[b,b+k,b+k+1]
            cn=[]
        else:cn.append(v)
    # weld equal corners
    mp={};N=[];rm=[]
    for q,n,uv,c,a,m,e in vs:
        E=[max(0,min(255,round(math.sqrt(min(1,x/6))*255))) for x in e] if m in LIT else [max(0,min(255,round(x*255))) for x in(e or(0,0,0))]
        k=(tuple(round(x*100) for x in q),tuple(round(x*127) for x in n),tuple(round(x*(65535 if m==SIGN else 64)) for x in uv),tuple(round(math.sqrt(min(1,x))*255) for x in c)+(round(a*255),),tuple(E)+(m,))
        if k not in mp:mp[k]=len(N);N.append(k)
        rm.append(mp[k])
    return N,[rm[i] for i in ix]
# ---------------- 
G={'zozoji':zozoji,'gate':gate,'diet':diet,'kabuki':kabuki,'nakagin':nakagin,'honganji':honganji,'wako':wako,'marion':marion,'sanai':sanai,'kasumi':lambda:tower(83,43,147,(.30,.31,.33),2.6,3.85,(.80,.55,.62),6),'wtc':lambda:tower(45.5,48,152,(.36,.345,.32),2.9,3.7,(.72,.50,.55),8),'ark':lambda:tower(62,47.5,153,(.38,.37,.355),3.1,3.9,(.62,.52,.66),9)}
if __name__=='__main__':
    H={};B=b''
    for k in G:
        N,I=finish(G[k]());n=len(N);assert n<65536,(k,n);mx=max(abs(x) for q in N for x in q[0]);s=1 if mx<32767 else 2
        # columns, differences from corner to corner (indices from entry to entry), low bytes before high bytes: that deflates to a quarter
        df=lambda A:np.diff(np.asarray(A,'i8'),axis=0,prepend=0).astype('<u2');sp=lambda A:A.tobytes()[0::2]+A.tobytes()[1::2]
        b=b''.join([sp(df([x//s for x in(q[0][c] for q in N)])) for c in range(3)]+[sp(df([q[2][c]&65535 for q in N])) for c in range(2)]+[sp(df(I))]+[np.array([q[1][c] for q in N],'i1').tobytes() for c in range(3)]+[np.array([q[3][c] for q in N],'u1').tobytes() for c in range(4)]+[np.array([q[4][c] for q in N],'u1').tobytes() for c in range(4)])
        H[k]={'n':n,'i':len(I),'o':len(B),'s':s};B+=b;print(k,n,len(I)//3,len(b),flush=True)
    h=json.dumps(H).encode();h+=b' '*(-len(h)%4);open(os.path.join(W,'assets','landmarks.bin'),'wb').write(b'LMK1'+struct.pack('<I',len(h))+h+zlib.compress(B,9));print('raw',len(B),'file',os.path.getsize(os.path.join(W,'assets','landmarks.bin')))
