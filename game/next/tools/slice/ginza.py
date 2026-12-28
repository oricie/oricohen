# What stands on this stretch: nine houses on their true plots, their shops, signs, lamps, kerbs.
from street import *
def lay(f,W,units):                                                                             # units: (share, fn(f,s0,s1)); narrow piers between
    t=sum(u[0] for u in units);s=.25;w=(W-.25)/t
    for k,fn in units:fn(f,s,s+k*w-.25);s+=k*w
def front(sp,units,post=None):
    def g(f,W,gf):
        wall=(sp.get('base',sp['wall']),sp.get('baset',sp['tint']));t=sum(u[0] for u in units);w=(W-.25)/t;s=0
        for k,_ in units:f.box(s,s+.25,0,gf,-.4,sp.get('pd',0)+.02,*wall,'frl');s+=k*w
        f.box(W-.25,W,0,gf,-.4,sp.get('pd',0)+.02,*wall,'frl');f.box(0,W,gf-.35,gf,-.4,.04,*wall,'ftb')
        lay(f,W,units);post and post(f,W,gf)
    return g
S=lambda typ,i,h=3.0,e=2.6:(lambda f,a,b:(shop(f,a,b,h,typ,art('h',i),e=e),f.box(a,b,h+1.05,4.0,-.2,-.05,*DARK,'f')))
ST=lambda f,a,b:(stairway(f,a,b,3.0),tenants(f,a+.08,3.1,min(.62,b-a-.1),4),f.box(a,b,3.0,4.0,-.2,-.02,CONC,(.5,.5,.48),'f'))
SH=lambda f,a,b:(shutter(f,a,b,3.2),f.box(a,b,3.2,4.0,-.2,-.02,CONC,(.4,.4,.4),'f'))
SPEC={
 9096:(dict(seed=3,wall=TILE_W,tint=(.80,.80,.76),bay=2.0,fh=3.1,sill=.95,pier=.5,recess=.26,ac=.45,rooms='bar',lit=.75,frame=ALU),[(2.6,S('bar',4)),(1,ST)],lambda f,W,g:(blade(f,W-.45,4.4,28.5,1.05),blade(f,.4,8,19,.8,neonp=.6))),
 9097:(dict(seed=8,wall=MOSAIC,tint=(.60,.63,.66),bay=2.45,fh=3.25,sill=.85,pier=.7,recess=.34,ac=.22,lit=.65,group=5,ledge=.05),[(3,S('drug',9)),(3,S('books',22)),(1,ST)],lambda f,W,g:(blade(f,W-.5,4.5,27,1.15),board(f,1.5,10.6,H0+.8,H0+5.2,-.6,art('big',3)['r'],3.6,neon=9))),
 9100:(dict(seed=5,wall=METAL,tint=(.20,.155,.11),bay=1.55,fh=3.75,sill=.75,pier=.16,pd=.16,sd=.0,head=.35,recess=.12,sec=(GRANITE,(.30,.26,.24)),frame=BRONZE,win='fixed',lit=.7,group=10,dirt=.15,gf=4.6,base=GRANITE,baset=(.42,.40,.40),sillm=BRONZE,cap=BRONZE,clutter=5),[(4,S('jewel',45,3.3,1.8)),(2.2,S('jewel',47,3.3,1.8)),(4,S('cafe',17,3.3))],lambda f,W,g:(board(f,2.5,12.5,14.2,19.2,.55,art('w',3)['r'],1.5,truss=False),)),
 9065:(dict(seed=11,wall=TILE_G,tint=(.86,.90,.90),bay=5.4,fh=3.3,sill=1.0,pier=.45,recess=.42,head=.5,win='grid',frame=ALU,lit=.55,group=1,ac=.0,sd=.06),[(3.4,S('electric',11)),(1,ST),(2.6,S('boutique',28))],lambda f,W,g:(blade(f,.5,4.6,26,1.1),aircon(f,W-1.2,g+.3,.06),board(f,1.0,9.8,H0+.6,H0+5.4,-.7,art('w',0)['r'],1.5,truss=True))),
 9066:(dict(seed=14,wall=CONC,tint=(.95,.94,.90),bay=3.2,fh=3.9,sill=1.1,pier=1.15,pd=.30,sd=.08,recess=.45,win='hopper',frame=DARK,lit=.5,group=2,ledge=.10,base=GRANITE,baset=(.52,.50,.48),dirt=1.),[(4,S('boutique',29)),(4,S('cafe',18))],lambda f,W,g:(sign_box(f,3.2,9.4,g+.25,g+1.5,.30,.52,art('big',4)['r'],3.2,7,DARK),)),
 9064:(dict(seed=21,wall=TILE_W,tint=(.66,.68,.68),bay=2.1,fh=3.0,sill=.9,pier=.42,recess=.24,ac=.6,rooms='bar',lit=.8,group=2),[(2.4,S('grocer',26)),(1,ST)],lambda f,W,g:(blade(f,W-.45,4.4,30,1.0,neonp=.5),blade(f,.45,4.6,24,.95))),
 9063:(dict(seed=26,wall=TILE_G,tint=(.60,.62,.66),bay=3.0,fh=3.2,sill=.8,pier=.6,recess=.36,ac=.3,lit=.7,rooms='bar',group=3),[(3,S('electric',10)),(1,ST)],lambda f,W,g:(blade(f,.55,4.6,27.5,1.2),sign_box(f,3.2,7.6,g+.7,g+3.0,.05,.4,art('big',1)['r'],3.4,5))),
 9041:(dict(seed=30,wall=CONC,tint=(.80,.80,.80),bay=2.9,fh=3.5,sill=.9,pier=.5,pd=.42,sd=.0,recess=.30,win='grid',lit=.6,group=4,sec=(PLASTER,(.62,.62,.60)),dirt=.9),[(3,S('books',21)),(3,S('drug',7)),(1,ST),(2,SH)],lambda f,W,g:(blade(f,W-.6,4.8,29,1.2,neonp=.3),board(f,1.4,11,H0+.8,H0+5.0,-.6,art('big',6)['r'],3.4,neon=3))),
 9125:(dict(seed=33,wall=MARBLE,tint=(.86,.85,.82),bay=4.75,fh=4.2,sill=1.6,pier=2.2,pd=.34,sd=.0,recess=.40,win='grid',frame=BRONZE,lit=.55,rooms='shop',group=20,gf=5.0,base=GRANITE,baset=(.46,.45,.45),head=.9,clutter=8,dirt=.4),[(1,(lambda k:lambda f,a,b:(shop(f,a,b,3.4,('boutique','jewel','boutique')[k%3],None,2.6),f.box(a,b,3.4,4.7,-.2,-.05,MARBLE,(.7,.7,.68),'f')))(k)) for k in range(12)],
   lambda f,W,g:([sign_box(f,s,s+1.7,9,18,.34,.42,art('sale',k)['r'],.5,0,WHITEM) for k,s in enumerate((9.2,W-20.3))],f.box(0,W,g-1.2,g-.9,0,1.9,METAL,(.5,.42,.3),'frltb'),[f.lamp(s-.1,s+.1,g-1.21,g-1.2,.8,1.0,(1,.86,.66),30,'b') for s in np.arange(1.2,W,2.4)],sign_box(f,W/2-7,W/2+7,24.0,27.6,.34,.7,art('big',14)['r'],3.6,11,BRONZE),
     [aircon(f,s,g+.1,.36) for s in ()])),
}
H0=0
def ground():
    P=lambda u,v:tuple(O+U*u+N*v);U0,U1=-36.,52.
    def slab(u0,u1,v0,v1,y,layer,t,kind=SOLID,a=0):
        A,B,C,D=[P(*q) for q in((u0,v1),(u1,v1),(u1,v0),(u0,v0))];Q.quad([(x,y,z) for x,z in(A,B,C,D)],[(u0,-v1),(u1,-v1),(u1,-v0),(u0,-v0)],layer,t,kind,a,0,((u1-u0),(v1-v0)))
    for k in range(4):slab(U0+22*k,U0+22*k+22,-HALF,HALF,0,ASPHALT,(1,1,1),ROAD)
    for v0,v1 in((-14.7,-HALF-.18),(HALF+.18,13.3)):
        for k in range(4):slab(U0+22*k,U0+22*k+22,v0,v1,.12,PAVE,(.62,.61,.60),ROAD,1)
    for sg in(-1,1):
        f=Face(P(U0 if sg<0 else U1,sg*(HALF+.18)),(-N*sg),88);u=0
        while u<88:f.box(u+.006,u+.994,0,.135+rr(-.004,.004),0,.18,GRANITE,(.62,.62,.62),'ftrl');u+=1
        for u in np.arange(5,88,21.5):                                                               # street lamps
            f.box(u-.17,u+.17,.12,.9,-.62,-.28,*GREY,'frltk');f.box(u-.07,u+.07,.9,8.2,-.52,-.38,*GREY,'frlk');f.box(u-.05,u+.05,8.0,8.12,-.5,1.5,*GREY,'rltb')
            f.box(u-.16,u+.16,8.02,8.2,.9,1.8,*GREY,'frlt');f.lamp(u-.13,u+.13,8.0,8.02,.95,1.75,(1,.80,.55),46,'b')
            f.box(u-.16,u+.16,4.6,4.75,-1.3,-.4,*GREY,'frlt');f.lamp(u-.12,u+.12,4.57,4.6,-1.25,-.75,(1,.84,.62),30,'b')
            for q in(-1,1):f.box(u+q*.42-.3,u+q*.42+.3,5.0,6.9,-.47,-.43,PLASTER,(.75,.12,.08) if q<0 else (.9,.88,.8),'fk')
    for u,v,n in((-31,-10.9,3),(-12,-11.0,5),(14.5,-11.1,4),(30.,-11,6),(-20,11,4),(9,11.1,6),(27,11,3),(41,11.0,5)):          # what the shops put out at the kerb
        for k in range(n):
            x,z=P(u+rr(-.8,.8),v+rr(-.25,.25));props.append((pick(['trashbag','trashbag','trashbag','cardboard_box_01','plastic_crate_01','plastic_crate_02']),(x,.12+(.3*(k==5)),z),rr(0,6.3),rr(.85,1.15)))
def stand(u,v,q,k):                                                                             # a lit box on wheels before the door
    x=O+U*u+N*v;h=1.5;r=art('v',k)['r']
    for sg in(1,-1):
        n=U*sg;f=Face(x+n*.14,n,.5);f.A=x+n*.14-f.r*.25;f.box(0,.5,.22,.22+h,-.14,0,*(ALU if k%2 else DARK),'rltb');f.box(.04,.46,.26,.18+h,-.14,.006,0,(1,1,1),'f',kind=SIGN,a=2.1*40,uv=rect(r));f.box(.05,.45,.12,.22,-.12,-.02,*DARK,'frl')
def vend(f,s,d,k):                                                                              # drinks from a machine, the brightest thing at knee height
    c=(STUCCO,((.70,.08,.07),(.10,.18,.50),(.86,.86,.82))[k%3]);f.box(s,s+1.0,.12,1.95,d,d+.72,*c,'rlt');f.box(s,s+1.0,.12,.95,d+.6,d+.72,*c,'f');f.box(s,s+1.,1.80,1.95,d+.6,d+.72,*c,'fb');f.box(s,s+.05,.95,1.8,d+.6,d+.72,*c,'fr');f.box(s+.95,s+1.,.95,1.8,d+.6,d+.72,*c,'fl')
    f.box(s+.05,s+.95,.95,1.8,d+.58,d+.60,STUCCO,(.9,.9,.88),'f');f.lamp(s+.08,s+.92,1.74,1.78,d+.61,d+.68,(.86,1,.94),30,'fb');f.box(s+.12,s+.62,.30,.48,d+.6,d+.725,*DARK,'f');f.box(s+.72,s+.86,.6,.9,d+.6,d+.74,*ALU,'frlt')
    for a in range(3):
        for b in range(8):w=pick(GOODS);f.box(s+.09+b*.104,s+.155+b*.104,1.0+a*.25,1.13+a*.25,d+.6,d+.645,STUCCO,w,'frlt')
def build(only=None):
    global H0
    B={b['i']:b for b in json.load(open(__import__('os').environ['ATLAS']))['D']}
    for i,(sp,units,post) in SPEC.items():
        P=np.array(B[i]['p']).reshape(-1,2);best=None;sp['par']=sp.get('par',1.)
        for k,A,n,l in outline([tuple(q) for q in P]):
            v=(A-O)@N
            if abs(n@N)>.95 and -16.5<v<15 and l>4 and (n@N>0)==(v<0):best=k if best is None or l>best[1] else best[0];best=(best,l)
        H0=B[i]['h'];globals()['H0']=H0;house(B[i],{best[0]},sp,front(sp,units,post))
    ground()
    for k,(u,v) in enumerate(((-9.5,-13.2),(1.2,-13.3),(6.3,-13.2),(16.5,-13.3),(30.5,-13.2),(47.5,-13.2),(20.5,11.8),(26.5,11.9),(33.,11.8),(44.8,11.7))):stand(u,v,0,k*3+1)
    A=O+U*24.6+N*-14.5;f=Face(A,N,3);vend(f,0,.05,0);vend(f,1.06,.05,1);A=O+U*36.4+N*13.05;f=Face(A,-N,3);vend(f,0,.05,2);vend(f,1.06,.05,0)
    return Q,props,streaks,wires
if __name__=='__main__':
    q=build()[0];print(len(q.P),'quads',len(props),'props',len(streaks),'streaks');import collections;print(collections.Counter(m[4] for m in q.M))
