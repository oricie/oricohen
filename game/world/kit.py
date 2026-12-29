# The kit every street of the city is built from. A street is a recipe (streets/*.py) that calls these parts; the parts know how a real back street is put together.
# A part is placed by its side of the street (-1 left, +1 right), u = metres along the street, d = metres out from the wall into the street, z = height.
import bpy,bmesh,math,random,os,json
from mathutils import Vector as V,Matrix as X
from math import sin,cos,pi,tau
# name: texture, metres per tile, tint, roughness x, metal, bump. art:<file> is a printed picture with its own uv; em is light given off (W/m2 in Blender, x in the game)
M={
 'asphalt':dict(t='asphalt_02',s=1.6,c=(.42,.42,.45),r=.80,b=1.4),'kerb':dict(t='concrete_pavement',s=1.3,c=(.62,.62,.63),r=.85),'side':dict(t='concrete_floor_damaged_01',s=2.2,c=(.45,.43,.42),r=.80,b=1.3),
 'slab':dict(t='concrete_pavement',s=.9,c=(.8,.79,.78),r=.7),'iron':dict(t='rusted_shutter',s=1.2,c=(.22,.21,.2),r=.6,m=.8),
 'dark':dict(t='dark_wooden_planks',s=1.5,c=(.34,.28,.25),r=.75),'post':dict(t='dark_wooden_planks',s=1.1,c=(.17,.13,.12),r=.62),'cedar':dict(t='japanese_cedar_planks',s=1.6,c=(.62,.42,.28),r=.75),'wall':dict(t='japanese_wooden_wall',s=2.0,c=(.38,.30,.26),r=.85),
 'tin':dict(t='corrugated_iron',s=1.8,c=(.34,.34,.36),r=.9,m=.5),'rust':dict(t='rusted_shutter',s=1.5,c=(.6,.5,.45),r=.9,m=.3),'cream':dict(c=(.50,.44,.35),r=.42),'plaster':dict(t='damaged_plaster',s=2.4,c=(.50,.47,.45),r=1.),
 'black':dict(c=(.012,.011,.011),r=.42),'cable':dict(c=(.010,.010,.011),r=.5),'grey':dict(c=(.30,.31,.31),r=.45),'steel':dict(c=(.52,.52,.53),r=.32,m=1.),'red':dict(c=(.30,.018,.014),r=.35),'blue':dict(c=(.02,.09,.30),r=.4),'cream2':dict(c=(.55,.47,.33),r=.6),
 'glass':dict(c=(.75,.8,.8),r=.06,glass=1),'vinyl':dict(c=(.78,.68,.50),r=.22,thin=.62),'maple':dict(c=(.62,.07,.02),r=.5,thin=.4),'blossom':dict(c=(.85,.62,.62),r=.6,thin=.4),'twig':dict(c=(.05,.03,.02),r=.8),
 'gold':dict(c=(.62,.42,.14),r=.32,m=1.),'white_glaze':dict(c=(.72,.72,.68),r=.18),'flower_red':dict(c=(.55,.03,.04),r=.6,thin=.4),'lacquer':dict(c=(.016,.007,.006),r=.10),'lacquer_red':dict(c=(.20,.010,.008),r=.12),'coal':dict(c=(1,.16,.03),em=14),'flame':dict(c=(1,.62,.22),em=60),'leaf':dict(c=(.035,.10,.03),r=.5,thin=.3),'glass_d':dict(c=(.10,.12,.12),r=.08),'copper':dict(c=(.40,.17,.08),r=.35,m=1.),
 'bulb':dict(c=(1,.62,.28),em=60),'tube':dict(c=(.95,.97,1.),em=16),'room':dict(t='japanese_cedar_planks',s=1.5,c=(.95,.62,.36),r=.8)}
class Kit:
    def __init__(k,name,ph,art,seed=1):
        k.name=name;k.ph=ph;k.art=art;k.R=random.Random(seed);k.g={};k.mats={};k.lights=[];k.props=[];k.src={};k.W=1.5
        bpy.ops.wm.read_factory_settings(use_empty=True);k.sc=bpy.context.scene
    # ---- making surfaces ----
    def P(k,s,u,d,z):return V((s*(k.W-d),u,z))
    def bag(k,m):return k.g.setdefault(m,([],[],[]))
    def quad(k,m,p,uv=None,to=None):
        a,b,c=k.bag(m);p=[V(q) for q in p];uv=uv or [None]*len(p)
        if len(p)<3:return
        n=(p[1]-p[0]).cross(p[2]-p[0]);o=sum(p,V())/len(p);w=(o-to) if to is not None else V((-o.x,0,1.4-o.z))
        if n.dot(w)<0:p=p[::-1];uv=uv[::-1]
        i=len(a);a.extend(p);b.append(tuple(range(i,i+len(p))));c.append(uv)
    def grid(k,m,fn,nu,nv,uv=lambda u,v:(u,v),to=None):
        a,b,c=k.bag(m);i=len(a)
        for y in range(nv+1):
            for x in range(nu+1):a.append(V(fn(x/nu,y/nv)))
        def dirn(o):return V((0,0,1)) if to=='up' else (o-V((to.x,to.y,o.z))) if to is not None else V((-o.x,0,1.4-o.z))
        sg=0
        for y in range(nv):
            for x in range(nu):
                q=[a[i+j*(nu+1)+h] for h,j in((x,y),(x+1,y),(x+1,y+1),(x,y+1))];sg+=(q[2]-q[0]).cross(q[3]-q[1]).dot(dirn(sum(q,V())/4))
        for y in range(nv):
            for x in range(nu):
                f=(i+y*(nu+1)+x,i+y*(nu+1)+x+1,i+(y+1)*(nu+1)+x+1,i+(y+1)*(nu+1)+x);g=[uv(x/nu,y/nv),uv((x+1)/nu,y/nv),uv((x+1)/nu,(y+1)/nv),uv(x/nu,(y+1)/nv)]
                b.append(f if sg>=0 else f[::-1]);c.append(g if sg>=0 else g[::-1])
    def box(k,m,s,u0,u1,d0,d1,z0,z1,b=.004,grain='z',j=.0):
        """a real board or block: edges are broken, so they catch the light. grain: the way the wood runs"""
        R=k.R;b=min(b,(u1-u0)*.3,(d1-d0)*.3,(z1-z0)*.3);j3=lambda:(R.uniform(-j,j),R.uniform(-j,j),R.uniform(-j,j));o=(R.random()*3,R.random()*3) if m in M and 't' in M[m] else (0,0);tl=M.get(m,{}).get('s',1.);L=[(u0,u1),(d0,d1),(z0,z1)];J=j3()
        def pt(q):return k.P(s,q[0]+J[0],q[1]+J[1],q[2]+J[2])
        def uvf(q,ax):
            e=[i for i in range(3) if i!=ax];g={'u':0,'d':1,'z':2}[grain]
            if g in e:h=[i for i in e if i!=g][0];return((q[h]+o[0])/tl,(q[g]+o[1])/tl)
            return((q[e[0]]+o[0])/tl,(q[e[1]]+o[1])/tl)
        ctr=pt([sum(l)/2 for l in L]);fine=min(u1-u0,d1-d0,z1-z0)>.012
        if not fine:b=0
        for ax in range(3):
            e=[i for i in range(3) if i!=ax]
            for sd in(0,1):
                Q=[]
                for A,B in((0,0),(1,0),(1,1),(0,1)):
                    q=[0,0,0];q[ax]=L[ax][sd];q[e[0]]=L[e[0]][A]+(b if A==0 else -b);q[e[1]]=L[e[1]][B]+(b if B==0 else -b);Q.append(q)
                k.quad(m,[pt(q) for q in Q],[uvf(q,ax) for q in Q],ctr)
            for A in(0,1) if fine else():
                for B in(0,1):   # the broken edge
                    a,c=e;Q=[]
                    for en in(0,1):
                        for w in(0,1):
                            q=[0,0,0];q[ax]=L[ax][en]+(b if en==0 else -b);q[a]=L[a][A]+((b if A==0 else -b) if w==0 else 0);q[c]=L[c][B]+((b if B==0 else -b) if w==1 else 0);Q.append(q)
                    Q=[Q[0],Q[1],Q[3],Q[2]];k.quad(m,[pt(q) for q in Q],[uvf(q,a) for q in Q],ctr)
    def tube(k,m,pts,r,n=8):
        pts=[V(p) for p in pts];a,b,c=k.bag(m);i=len(a);t=0;ref=V((0,0,1))
        for q,p in enumerate(pts):
            d=(pts[min(q+1,len(pts)-1)]-pts[max(q-1,0)]).normalized();x=d.cross(ref if abs(d.z)<.95 else V((1,0,0))).normalized();y=d.cross(x)
            for h in range(n):a.append(p+(x*cos(h/n*tau)+y*sin(h/n*tau))*r)
        for q in range(len(pts)-1):
            mid=(pts[q]+pts[q+1])/2
            for h in range(n):
                f=(i+q*n+h,i+q*n+(h+1)%n,i+(q+1)*n+(h+1)%n,i+(q+1)*n+h);g=[(h/n,q),((h+1)/n,q),((h+1)/n,q+1),(h/n,q+1)];z=[a[j] for j in f]
                if (z[2]-z[0]).cross(z[3]-z[1]).dot(sum(z,V())/4-mid)<0:f=f[::-1];g=g[::-1]
                b.append(f);c.append(g)
    def rope(k,m,a,b,sag,r=.006,n=14):
        a,b=V(a),V(b);k.tube(m,[a.lerp(b,i/n)-V((0,0,sag*4*(i/n)*(1-i/n))) for i in range(n+1)],r,6)
    def turn(k,m,c,prof,n=36,uv=False,sq=1.):
        """a body of revolution round c; prof = [(radius, height)]"""
        c=V(c);N=len(prof)-1;z0=prof[0][1];z1=prof[-1][1];k.grid(m,lambda u,v:c+V((cos(u*tau)*prof[round(v*N)][0],sin(u*tau)*prof[round(v*N)][0]*sq,prof[round(v*N)][1])),n,N,lambda u,v:(u,(prof[round(v*N)][1]-z0)/((z1-z0) or 1)),to=c)
    def light(k,p,col,w,r=.05):k.lights.append(dict(p=[*p],c=col,w=w,r=r))
    def prop(k,n,p,rot=0,sc=1.,part=None,tilt=(0,0),tint=None):k.props.append((n,V(p),rot,sc,part,tilt,tint))
    # ---- the ground ----
    def ground(k,u0,u1,road=.66,seed=0):
        R=k.R;W=k.W;kw=.13;nz=lambda x,y:.004*sin(x*7+y*3.1)+.003*sin(y*5.3-x*4)+.005*sin(y*1.3+1)
        k.grid('asphalt',lambda u,v:(-road+2*road*u,u0+(u1-u0)*v,.022*(1-(2*u-1)**2)+nz(u*2,u0+(u1-u0)*v)*(1-(2*u-1)**4)),18,int((u1-u0)*9),lambda u,v:(2*road*u/1.6,(u0+(u1-u0)*v)/1.6),to='up')
        for s in(-1,1):
            d1=W-road;u=u0
            while u<u1-.01:
                l=min(R.choice([.6,.6,.6,.45]),u1-u);h=.012+R.uniform(-.004,.005);k.box('kerb',s,u+.004,u+l-.004,d1-kw,d1,-.06,h,.006,'u',.0015);u+=l
            k.grid('side',lambda a,v:k.P(s,u0+(u1-u0)*v,-.25+(d1-kw+.25)*a,.012*(1-a)+.8*nz(a*3+s,u0+(u1-u0)*v)),12,int((u1-u0)*9),lambda a,v:((a*(d1-kw+.25)+s)/2.2,(u0+(u1-u0)*v)/2.2),to='up')
    def slabs(k,s,u,n,d=.18,m=2):
        R=k.R
        for i in range(n):
            for j in range(m):
                if R.random()<.8:k.box('slab',s,u+i*.31,u+i*.31+.3,d+j*.31,d+j*.31+.3,-.03,.018+R.uniform(-.004,.010),.005,'u',.004)
    def drain(k,u,road=.66):
        for s in(-1,1):k.box('iron',1,u+(.085 if s>0 else -.095),u+(.095 if s>0 else -.085),k.W-road,k.W+road,-.03,.030,.002,'d')
        n=int(2*road/.028)
        for i in range(n):k.box('iron',1,u-.085,u+.085,k.W-road+i*.028+.004,k.W-road+i*.028+.013,-.02,.0285,.001)
        k.quad('black',[V((-road,u-.09,-.02)),V((road,u-.09,-.02)),V((road,u+.09,-.02)),V((-road,u+.09,-.02))],None,V((0,u,-1)))
    # ---- shop fronts ----
    def timber(k,s,u0,w,open_=0,lamp=1.,doors=None,H=2.42):
        """an old timber front: posts, a low boarded panel, sliding glazed doors, a transom, and a real lit room behind the glass"""
        R=k.R;u1=u0+w
        for u in(u0,u1-.09):k.box('post',s,u,u+.09,-.05,.055,0,H,.005)
        k.box('post',s,u0+.09,u1-.09,-.06,.03,0,.07,.005,'u');k.box('post',s,u0+.09,u1-.09,-.06,.045,1.96,2.06,.005,'u');k.box('post',s,u0,u1,-.06,.05,H-.10,H,.005,'u')
        n=doors or max(2,round(w/.62));dw=(w-.18)/n
        for i in range(n):
            a=u0+.09+i*dw;dd=-.045 if i%2 else -.012
            if open_ and i==open_:continue
            for q in(a,a+dw-.045):k.box('dark',s,q,q+.045,dd-.028,dd,.07,1.96,.003)
            for z0,z1 in((.07,.17),(.66,.74),(1.88,1.96)):k.box('dark',s,a+.045,a+dw-.045,dd-.028,dd,z0,z1,.003,'u')
            nb=max(3,int((dw-.09)/.085));bw=(dw-.09)/nb
            for j in range(nb):k.box('cedar',s,a+.045+j*bw,a+.045+(j+1)*bw-.003,dd-.022,dd-.010+R.uniform(-.001,.001),.17,.66,.002)
            k.box('dark',s,a+dw/2-.009,a+dw/2+.009,dd-.022,dd-.004,.74,1.88,.002)
            for z in(1.12,1.50):k.box('dark',s,a+.045,a+dw-.045,dd-.022,dd-.004,z-.009,z+.009,.002,'u')
            k.quad('glass',[k.P(s,a+.04,dd-.014,.72),k.P(s,a+dw-.04,dd-.014,.72),k.P(s,a+dw-.04,dd-.014,1.9),k.P(s,a+.04,dd-.014,1.9)])
        nb=max(4,int(w/.14))
        for j in range(1,nb):k.box('dark',s,u0+j*w/nb-.008,u0+j*w/nb+.008,-.03,.0,2.06,H-.10,.002)
        k.quad('glass',[k.P(s,u0+.09,-.02,2.06),k.P(s,u1-.09,-.02,2.06),k.P(s,u1-.09,-.02,H-.1),k.P(s,u0+.09,-.02,H-.1)]);k.room(s,u0,u1,lamp)
    def room(k,s,u0,u1,lamp=1.,D=1.7,H=2.42):
        R=k.R;k.box('room',s,u0,u1,-D-.05,-D,0,H,.002);k.box('room',s,u0-.03,u0+.02,-D,-.06,0,H,.002,'d');k.box('room',s,u1-.02,u1+.03,-D,-.06,0,H,.002,'d');k.box('dark',s,u0,u1,-D,-.06,-.04,.01,.002,'d');k.box('dark',s,u0,u1,-D,-.06,H,H+.05,.002,'d')
        k.box('cedar',s,u0+.02,u1-.02,-1.02,-.58,.98,1.03,.006,'u');k.box('dark',s,u0+.02,u1-.02,-.98,-.92,0,.98,.003)
        for z in(1.35,1.72):
            k.box('dark',s,u0+.05,u1-.05,-D,-D+.2,z-.02,z,.003,'u');u=u0+.1
            while u<u1-.12:k.bottle(k.P(s,u,-D+.10+R.uniform(-.03,.03),z),R);u+=R.uniform(.075,.14)
        k.pic('menu_c',s,u0+.12,u1-.12,-D+.012,1.92,2.24);k.quad('bulb',[]) if 0 else None
        n=max(1,round((u1-u0)/1.0))
        for i in range(n):
            c=k.P(s,u0+(i+.5)*(u1-u0)/n,-.80,1.93);k.turn('black',c,[(.02,.16),(.03,.15),(.11,.02),(.115,0),(.105,.004),(.02,.13)],20);k.turn('bulb',c,[(.001,-.005),(.03,.005),(.036,.03),(.02,.07),(.001,.09)],12);k.rope('cable',c+V((0,0,.15)),c+V((0,0,.5)),0,.004,2);k.light(c+V((0,0,-.03)),(1,.60,.27),26*lamp,.04)
        for i in range(n):
            c=k.P(s,u0+(i+.35)*(u1-u0)/n,-.72,1.03);k.turn('cream2',c,[(.03,0),(.055,.05),(.06,.055),(.052,.05),(.001,.012)],16);k.bottle(c+V((0,.13,0)),R,.8)
    def bottle(k,p,R,q=1.):
        h=R.uniform(.24,.33)*q;r=R.uniform(.030,.042)*q;m=R.choice(['btl_g','btl_b','btl_c','btl_g']);k.turn(m,p,[(.001,0),(r,.002),(r,h*.62),(r*.35,h*.78),(r*.32,h),(.001,h)],12);k.turn('label',p,[(r+.0008,h*.16),(r+.0008,h*.48)],12)
    def shutter(k,s,u0,w,H=2.30,up=0.,m='cream'):
        """a roller shutter: real slats, guides, the box above"""
        u1=u0+w
        for u in(u0,u1-.06):k.box('grey',s,u,u+.06,-.05,.03,0,H,.003)
        z=.03+up;p=.075;n=int((H-z)/p);prof=[]
        for i in range(n):prof+=[(z+i*p,-.020),(z+i*p+.010,-.006),(z+i*p+.030,.000),(z+i*p+.052,-.002),(z+i*p+.066,-.013)]
        k.grid(m,lambda u,v:k.P(s,u0+.055+(w-.11)*u,prof[round(v*(len(prof)-1))][1]+.0015*sin(u*9+v*40),prof[round(v*(len(prof)-1))][0]),10,len(prof)-1,lambda u,v:(u*w/3.1,v*H/3.1));k.box('grey',s,u0+.05,u1-.05,-.035,.012,up,.05+up,.004)
        k.box(m,s,u0-.02,u1+.02,-.05,.26,H,H+.34,.010,'u');k.box('dark',s,u0,u1,-.3,-.06,0,H+.3)
    def pic(k,n,s,u0,u1,d,z0,z1,em=0,off=0):
        """a printed picture flat on something"""
        m='art:'+n+(':%g'%em if em else '');q=[(u0,z0,0,0),(u1,z0,1,0),(u1,z1,1,1),(u0,z1,0,1)];p=[k.P(s,a,d,z) for a,z,_,_ in q];uv=[((x if s>0 else 1-x),y) for _,_,x,y in q];uv=[(1-x,y) for x,y in uv] if 1 else uv
        k.quad(m,p,uv) if s<0 else k.quad(m,p[::-1],uv[::-1])
    def posters(k,s,u0,w,z0=.35,z1=2.25):
        k.box('grey',s,u0,u0+w,-.06,.0,0,2.75,.004);n=max(1,round(w/1.3))
        for i in range(n):k.grid('art:posters::1',lambda u,v,i=i:k.P(s,u0+.03+(i+(1-u if s>0 else u))*(w-.06)/n,.006+.004*sin(u*17+v*9+i)*sin(v*13),z0+(z1-z0)*v),16,24)
    def eaves(k,s,u0,u1,z=2.55,out=.62,m='tin'):
        """a tin roof over the front, sloped to the street, with its rafters and gutter"""
        w=u1-u0;n=max(8,int(w/.076))*4;f=lambda u,v:k.P(s,u0+w*u,-.05+(out+.05)*v,z+.20*(1-v)+.009*cos(u*n/4*tau));k.grid(m,f,n,3,lambda u,v:(u*w/1.8,v*out/1.8));k.grid('dark',lambda u,v:f(1-u,v)-V((0,0,.028)),2,1,lambda u,v:(u*w,v))
        for i in range(int(w/.45)+1):
            u=min(u0+i*.45,u1-.05);k.quad('post',[]) if 0 else None;a=k.P(s,u+.02,-.02,z+.13);b=k.P(s,u+.02,out-.03,z-.045);k.tube('post',[a,b],.022,4)
        k.tube('iron',[k.P(s,u0,out+.03,z-.03),k.P(s,u1,out+.03,z-.045)],.038,10)
    def upper(k,s,u0,u1,z0=2.72,z1=6.0,m='wall',win=1,lit=0.):
        R=k.R;w=u1-u0;k.quad(m,[k.P(s,a,-.03,z) for a,z in(((u0,z0),(u1,z0),(u1,z1),(u0,z1)) if s<0 else ((u1,z0),(u0,z0),(u0,z1),(u1,z1)))],[((a)/M[m]['s'],z/M[m]['s']) for a,z in(((u0,z0),(u1,z0),(u1,z1),(u0,z1)) if s<0 else ((u1,z0),(u0,z0),(u0,z1),(u1,z1)))])
        for i in range(win):
            c=u0+(i+.5)*w/win;ww=min(.62,w/win*.36);z=3.55
            for a,b,e,g in((c-ww-.05,c-ww,z,z+1.0),(c+ww,c+ww+.05,z,z+1.0),(c-ww-.05,c+ww+.05,z-.06,z),(c-ww-.05,c+ww+.05,z+1.0,z+1.05),(c-.02,c+.02,z,z+1.0)):k.box('grey',s,a,b,-.05,.03,e,g,.003)
            k.quad('win_lit' if R.random()<lit else 'win_dark',[k.P(s,a,-.012,q) for a,q in((c-ww,z),(c+ww,z),(c+ww,z+1),(c-ww,z+1))])
            for j in range(9):k.box('iron',s,c-ww+j*2*ww/8-.006,c-ww+j*2*ww/8+.006,.17,.182,z-.05,z+.42,.001)
            for q in(z-.05,z+.42):k.box('iron',s,c-ww-.05,c+ww+.05,.165,.19,q,q+.015,.002,'u')
    # ---- light ----
    def lantern(k,p,art,r=.17,h=.46,em=9.,shape='long',w=None,rot=0.):
        """a paper lantern: bamboo ribs under the paper, black rings, a cord and a tassel"""
        p=V(p);n=int(h/.028)*2;pr=[]
        for i in range(n+1):
            t=i/n;q=(1-abs(2*t-1)**(3.2 if shape=='long' else 2.1))**(.42 if shape=='long' else .5);pr.append((max(.60*r if shape=='long' else .42*r,r*q)+(.0022 if i%2 else -.0012),-h+h*t))
        m=f'art:{art}:{em:g}:2';N=len(pr)-1;k.grid(m,lambda u,v:p+V((cos((u+rot)*tau)*pr[round(v*N)][0],sin((u+rot)*tau)*pr[round(v*N)][0],pr[round(v*N)][1])),32,N,lambda u,v:(u,v),to=p)
        rt=pr[0][0]*1.03
        for z in(-h-.022,-.006):k.turn('black',p+V((0,0,z)),[(.001,0),(rt,0),(rt,.028),(.001,.028)],28)
        k.tube('cable',[p+V((0,0,.02)),p+V((0,0,.16))],.004,5);k.light(p-V((0,0,h/2)),(1,.50,.22) if 'teppan' not in art and 'oden' not in art else (1,.13,.06),w if w else 7*r/.17,r*.9)
    def lightbox(k,s,u,d,w=.46,h=.78,z=.06,yaw=0.,art='box_pink',em=5.):
        """the standing light box: a tin case, a lit face to each way"""
        c=k.P(s,u,d,z);A=X.Rotation(yaw,3,'Z');t=.075
        def q(x,y,zz):return c+A@V((x,y,zz))
        for sd in(-1,1):
            f=[q(-w/2*-sd,sd*t,.03),q(w/2*-sd,sd*t,.03),q(w/2*-sd,sd*t,h-.03),q(-w/2*-sd,sd*t,h-.03)];k.quad(f'art:{art}:{em:g}',f[::-1],[(0,1),(1,1),(1,0),(0,0)],c+V((0,0,h/2)))
            k.light(q(0,sd*(t+.03),h/2),(1,.30,.42),5,.2)
        for x0,x1,z0,z1 in((-w/2-.02,-w/2,0,h),(w/2,w/2+.02,0,h),(-w/2,w/2,0,.03),(-w/2,w/2,h-.03,h)):
            P8=[q(x,y,zz) for x in(x0,x1) for y in(-t-.012,t+.012) for zz in(z0,z1)]
            for a in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)):k.quad('black',[P8[i] for i in a],None,sum(P8,V())/8)
    def board(k,s,u,z,art,w,h,em=0.,out=.05,t=.09,across=True):
        """a sign: across the street on a bracket, or flat on the wall"""
        if across:
            for sd in(-1,1):
                y=u+sd*t/2;a,b=k.P(s,y,out,0).x,k.P(s,y,out+w,0).x;x0,x1=min(a,b),max(a,b);f=[V((x0,y,z)),V((x1,y,z)),V((x1,y,z+h)),V((x0,y,z+h))];uv=[(0,0),(1,0),(1,1),(0,1)]
                k.quad(f'art:{art}:{em:g}' if em else f'art:{art}',f if sd<0 else f[::-1],uv if sd<0 else [(1-a_,b_) for a_,b_ in uv[::-1]],V((x0+w/2,u,z+h/2)))
            for a,b,e,g in((out-.015,out,z-.015,z+h+.015),(out+w,out+w+.015,z-.015,z+h+.015),(out,out+w,z-.015,z),(out,out+w,z+h,z+h+.015)):k.box('black',s,u-t/2-.006,u+t/2+.006,a,b,e,g,.003)
            for q in(z+h*.2,z+h*.8):k.box('iron',s,u-.012,u+.012,-.03,out,q,q+.02,.002,'d')
            if em:k.light(k.P(s,u-t,out+w/2,z+h/2),(1,.85,.7),4*w*h*em/2,.15)
        else:k.box('dark',s,u-w/2-.03,u+w/2+.03,0,.03,z-.03,z+h+.03,.004,'u');k.pic(art,s,u-w/2,u+w/2,.033,z,z+h,em)
    def end(k,u,face=-1,m='wall'):
        """a house that closes the lane: a wall across it, with a lit front"""
        W=k.W+.4;f=u+face*.0
        k.quad(m,[V((-W,u,0)),V((W,u,0)),V((W,u,6)),V((-W,u,6))],[(-W/2,0),(W/2,0),(W/2,3),(-W/2,3)],V((0,u-face,3)))
    # ---- cloth, leaves, wires ----
    def curtain(k,s,u,d,z0=.10,z1=2.35,w=.42,tie=1.05,seed=0,m='vinyl',ax='u'):
        """a heavy clear curtain, drawn to one side and tied with a cord"""
        R=random.Random(seed);ph=[R.uniform(0,6) for _ in range(5)];nf=R.choice([7,8,9])
        def wd(z):t=(z-tie);return w*(.30+.70*min(1,abs(t)/(.95 if t>0 else .75))**.75)
        def f(a,v):
            z=z0+(z1-z0)*v;q=wd(z);x=(a-.5)*q+.05*(1-v)*(1 if ax=='u' else -1);y=(.050+.016*sin(z*3+ph[2]))*sin(a*nf*tau+ph[0]+.6*sin(z*2.2+ph[1]))*(.45+.55*q/w)+.012*sin(a*23+z*9+ph[3]);return k.P(s,u+(x if ax=='u' else y),d+(y if ax=='u' else x),z)
        k.grid(m,f,60,34,lambda a,v:(a,v*4));r=w*.30*.5+.02;k.grid('cream2',lambda a,v:k.P(s,u+cos(a*tau)*(r if ax=='u' else .062)+.02,d+sin(a*tau)*(.062 if ax=='u' else r),tie-.02+.045*v),24,2)
        k.tube('steel',[k.P(s,u-(w if ax=='u' else 0),d-(0 if ax=='u' else w*.6),z1+.02),k.P(s,u+(w if ax=='u' else 0),d+(0 if ax=='u' else w*.6),z1+.02)],.011,8)
    def noren(k,s,u0,u1,z1=2.02,h=.42,art='noren_navy',d=.07):
        n=max(3,round((u1-u0)/.32));w=(u1-u0)/n;k.tube('cedar',[k.P(s,u0-.05,d,z1),k.P(s,u1+.05,d,z1)],.013,8)
        for i in range(n):
            ph=k.R.uniform(0,6);fr=(lambda a:(i+a)/n) ;k.grid('art:'+art+'::1',lambda a,v,i=i,ph=ph:k.P(s,u0+(i+.02+.96*a)*w,d+.004+(1-v)*(.020*sin(a*7+ph)+.012*sin(ph)),z1-h*(1-v)),8,8,(lambda a,v,i=i:((i+a)/n,v)) if s<0 else (lambda a,v,i=i:(1-(i+a)/n,v)))
    def branch(k,a,b,m='maple',n=170,r=.24,ls=.052):
        a,b=V(a),V(b);R=k.R;k.rope('twig',a,b,-.05,.008,8);G=[]
        for i in range(16):
            t=R.uniform(.1,1);p=a.lerp(b,t);q=p+V((R.uniform(-1,1),R.uniform(-1,1),R.uniform(-.7,.8))).normalized()*R.uniform(.12,r*1.5);k.rope('twig',p,q,.02,.0035,4);G.append((p,q))
        for i in range(n):
            p,q=R.choice(G);c=p.lerp(q,R.uniform(.3,1.1))+V((R.gauss(0,.03),R.gauss(0,.03),R.gauss(0,.03)));A=X.Rotation(R.uniform(0,tau),3,'Z')@X.Rotation(R.uniform(-1.1,1.1),3,'X')@X.Rotation(R.uniform(0,tau),3,'Z');L=ls*R.uniform(.7,1.25);N=5
            for j in range(N):
                w=(j-(N-1)/2)*.72 if m=='maple' else j*tau/5;l=L*(1-.16*abs(j-2)) if m=='maple' else L*.42;e=A@V((sin(w)*l,cos(w)*l,.10*L));o=A@V((cos(w)*l*.17,-sin(w)*l*.17,0));mid=A@V((sin(w)*l*.45,cos(w)*l*.45,.02*L));k.quad(m,[c,c+mid+o,c+e,c+mid-o],None,c-V((0,0,1)))
    def wires(k,s,u0,u1,z,n=6,seed=0,d=.04):
        """what has been nailed along a wall for forty years"""
        R=random.Random(seed)
        for i in range(n):
            q=z+R.uniform(-.10,.10);dd=d+R.uniform(0,.05);u=u0;last=k.P(s,u,dd,q)
            while u<u1:
                v=min(u1,u+R.uniform(.5,1.3));nx=k.P(s,v,dd+R.uniform(-.01,.02),q+R.uniform(-.03,.03));k.rope('cable',last,nx,R.uniform(.01,.07),R.choice([.004,.006,.009,.011]),8);last=nx;u=v
    def pipe(k,s,u,z0,z1,d=.06,r=.028,m='grey'):
        k.tube(m,[k.P(s,u,d,z0),k.P(s,u,d,z1)],r,12);z=z0+.25
        while z<z1:k.tube('iron',[k.P(s,u,d,z),k.P(s,u,d,z+.03)],r+.005,12);z+=.9
    def person(k,*a):pass
    # ---- into Blender ----
    def mat(k,n):   # name#7: a part of its own in the game (it can be moved or taken away)
        if n in k.mats:return k.mats[n]
        m=k.mats[n]=bpy.data.materials.new(n);n=n.split('#')[0];m.use_nodes=True;nt=m.node_tree;N=nt.nodes;b=N['Principled BSDF'];L=nt.links.new
        def img(p,cs='sRGB'):
            i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(p,check_existing=True);i.image.colorspace_settings.name=cs;return i
        if n.startswith('art:'):
            q=(n+':::').split(':');i=img(f'{k.art}/{q[1]}.jpg');L(i.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.22 if q[1]=='posters' else .55
            if q[2]:L(i.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=float(q[2])
            if q[3]=='2':   # paper with a bulb in it: hotter in the middle, seen through ribs
                g=N.new('ShaderNodeGamma');g.inputs[1].default_value=1.35;L(i.outputs[0],g.inputs[0]);L(g.outputs[0],b.inputs['Emission Color']);w=N.new('ShaderNodeLayerWeight');w.inputs[0].default_value=.35;r=N.new('ShaderNodeMapRange');L(w.outputs[1],r.inputs[0]);r.inputs[3].default_value=float(q[2])*1.25;r.inputs[4].default_value=float(q[2])*.22;L(r.outputs[0],b.inputs['Emission Strength'])
            return m
        E={'btl_g':dict(c=(.02,.09,.035),r=.08),'btl_b':dict(c=(.10,.035,.01),r=.08),'btl_c':dict(c=(.45,.50,.50),r=.08),'label':dict(c=(.75,.70,.58),r=.6),'win_dark':dict(c=(.015,.02,.028),r=.10),'win_lit':dict(c=(1,.66,.34),em=1.1)};d={**M,**E}[n]
        c=(*d['c'],1);b.inputs['Base Color'].default_value=c;b.inputs['Roughness'].default_value=d.get('r',.5);b.inputs['Metallic'].default_value=d.get('m',0)
        if 't' in d:
            i=img(f"{k.ph}/{d['t']}_d.jpg");x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;L(i.outputs[0],x.inputs[6]);x.inputs[7].default_value=c;L(x.outputs[2],b.inputs['Base Color'])
            r=img(f"{k.ph}/{d['t']}_r.jpg",'Non-Color');q=N.new('ShaderNodeMath');q.operation='MULTIPLY';q.inputs[1].default_value=d.get('r',1);L(r.outputs[0],q.inputs[0]);L(q.outputs[0],b.inputs['Roughness'])
            nn=img(f"{k.ph}/{d['t']}_n.jpg",'Non-Color');o=N.new('ShaderNodeNormalMap');o.inputs[0].default_value=d.get('b',1);L(nn.outputs[0],o.inputs[1]);L(o.outputs[0],b.inputs['Normal'])
        if 'em' in d:b.inputs['Emission Color'].default_value=c;b.inputs['Emission Strength'].default_value=d['em']
        if d.get('glass'):
            t=N.new('ShaderNodeBsdfTransparent');g=N.new('ShaderNodeBsdfGlossy');g.inputs['Roughness'].default_value=.05;w=N.new('ShaderNodeMixShader');f=N.new('ShaderNodeFresnel');f.inputs[0].default_value=1.5;t.inputs[0].default_value=(.82,.84,.82,1);L(f.outputs[0],w.inputs[0]);L(t.outputs[0],w.inputs[1]);L(g.outputs[0],w.inputs[2]);L(w.outputs[0],N['Material Output'].inputs[0])
        if d.get('thin'):
            t=N.new('ShaderNodeBsdfTranslucent');t.inputs[0].default_value=c;w=N.new('ShaderNodeMixShader');w.inputs[0].default_value=d['thin'];L(b.outputs[0],w.inputs[1]);L(t.outputs[0],w.inputs[2]);L(w.outputs[0],N['Material Output'].inputs[0])
        return m
    def build(k):
        for n,(v,f,uv) in k.g.items():
            if not f:continue
            me=bpy.data.meshes.new(n);me.from_pydata([tuple(p) for p in v],[],f);l=me.uv_layers.new(name='UV');i=0
            for q in uv:
                for t in q:l.data[i].uv=t or (0,0);i+=1
            smooth=n in('asphalt','side','vinyl','cream','cable','grey','black','cream2','bulb','steel','btl_g','btl_b','btl_c','label','tin') or n.startswith('art:lan') or '::1' in n;me.polygons.foreach_set('use_smooth',[smooth]*len(f));me.materials.append(k.mat(n));o=bpy.data.objects.new(n,me);k.sc.collection.objects.link(o)
            if smooth and n not in('vinyl','asphalt','side'):
                bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.shade_smooth_by_angle(angle=.7);o.select_set(False)
        for n,p,rot,sc,part,tilt,tint in k.props:
            if n not in k.src:
                was=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'{k.ph}/../m/{n}/{n}.gltf');k.src[n]=[o for o in bpy.data.objects if o not in was]
                for o in k.src[n]:o['src']=n;o.hide_render=True;o['dim']=1
            L=[o for o in k.src[n] if o.type=='MESH' and (part is None and 'rust' not in o.name and 'graffiti' not in o.name or part is not None and o.name.startswith(n+part))]
            for o in L:
                c=o.copy();c.hide_render=False;k.sc.collection.objects.link(c);c.parent=None;base=o.matrix_world.copy()
                if part is not None:base.translation=(0,0,0)
                c.matrix_world=X.Translation(p)@X.Rotation(rot,4,'Z')@X.Rotation(tilt[0],4,'X')@X.Rotation(tilt[1],4,'Y')@X.Scale(sc,4)@base
        for q in k.lights:
            l=bpy.data.lights.new('l','POINT');l.energy=q['w'];l.color=q['c'];l.shadow_soft_size=q['r'];o=bpy.data.objects.new('l',l);o.location=q['p'];k.sc.collection.objects.link(o)
        w=bpy.data.worlds.new('w');k.sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.10,.17,.36,1);w.node_tree.nodes['Background'].inputs[1].default_value=.075
    def shot(k,out,p,to,mm=32,size=(900,900),spp=48,exp=0.):
        s=k.sc;c=bpy.data.cameras.new('c');c.lens=mm;c.sensor_width=36;c.sensor_fit='HORIZONTAL';o=bpy.data.objects.new('c',c);o.location=p;o.rotation_euler=(V(to)-V(p)).to_track_quat('-Z','Y').to_euler();s.collection.objects.link(o);s.camera=o
        s.render.engine='CYCLES';y=s.cycles;y.samples=spp;y.use_denoising=True;y.max_bounces=6;y.diffuse_bounces=3;y.glossy_bounces=3;y.transparent_max_bounces=12;y.sample_clamp_indirect=4;y.caustics_reflective=y.caustics_refractive=False;s.render.resolution_x,s.render.resolution_y=size;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=exp;s.render.filepath=out;s.render.image_settings.file_format='JPEG';bpy.ops.render.render(write_still=True)
