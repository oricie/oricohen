# THE HOUSE UNDER THE COTTON TREE (地下木綿): a forecourt, three steps down, a hall full of smoke, and the back room where they keep BULL.  python streets/geisha_house.py <textures> <art> <what> <out>
# Same kit as the lane. x across, y forward (written from the front of the house, moved by Y0), z up; the hall lies under the street.
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..')
from kit import *
import figures as fg
Y0=3.;PIT=-.51;UP=-.15;CE=2.52
class House(Kit):
    def P(k,s,u,d,z):return V((s*(k.W-d),u+Y0,z))
    def b(k,m,x0,x1,y0,y1,z0,z1,g='z',b=.004,j=0):k.box(m,-1,y0,y1,x0,x1,z0,z1,b,g,j)
    def q(k,m,p,uv,to):k.quad(m,[V((x,y+Y0,z)) for x,y,z in p],uv,V((to[0],to[1]+Y0,to[2])))
    def wallx(k,m,x,y0,y1,z0,z1,face,s=2.,uv=None):   # a wall across x (it looks to face: +1 right, -1 left)
        k.q(m,[(x,y0,z0),(x,y1,z0),(x,y1,z1),(x,y0,z1)],uv or [(y0/s,z0/s),(y1/s,z0/s),(y1/s,z1/s),(y0/s,z1/s)],(x-face,(y0+y1)/2,(z0+z1)/2))
    def wally(k,m,y,x0,x1,z0,z1,face,s=2.,uv=None):
        k.q(m,[(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)],uv or [(x0/s,z0/s),(x1/s,z0/s),(x1/s,z1/s),(x0/s,z1/s)],((x0+x1)/2,y-face,(z0+z1)/2))
    def flat(k,m,x0,x1,y0,y1,z,up=1,s=2.,uv=None):k.q(m,[(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)],uv or [(x0/s,y0/s),(x1/s,y0/s),(x1/s,y1/s),(x0/s,y1/s)],((x0+x1)/2,(y0+y1)/2,z-up))
    def T(k,m,x,y,z,prof,n=28):k.turn(m,(x,y+Y0,z),prof,n)
    def L(k,x,y,z,c,w,r=.05):k.light((x,y+Y0,z),c,w,r)
    def boards(k,ax,at,a0,a1,z0,z1,face,m='dark',w=.17):
        """a wall of upright boards, each a little proud of the next"""
        n=max(1,round((a1-a0)/w));w=(a1-a0)/n
        for i in range(n):
            o=k.R.uniform(0,.007);a,b=a0+i*w+.002,a0+(i+1)*w-.002;lo,hi=(at-.03,at+o) if face>0 else (at-o,at+.03)
            if ax=='x':k.b(m,lo,hi,a,b,z0,z1,'z',.003)
            else:k.b(m,a,b,lo,hi,z0,z1,'z',.003)
    def shoji(k,ax,at,a0,a1,z0,face,h=1.80,em=1.0,n=None,skip=()):
        """paper doors lit from behind: posts, a low board, a fine lattice, paper"""
        n=n or max(1,round((a1-a0)/.88));w=(a1-a0)/n;B=(lambda m,a,b,d0,d1,e,f,g='z':k.b(m,*sorted((at+face*d0,at+face*d1)),a,b,e,f,g,.003)) if ax=='x' else (lambda m,a,b,d0,d1,e,f,g='z':k.b(m,a,b,*sorted((at+face*d0,at+face*d1)),e,f,g,.003))
        B('post',a0,a1,-.03,.07,z0,z0+.05,'u');B('post',a0,a1,-.03,.07,z0+h,z0+h+.09,'u')
        for i in range(n):
            if i in skip:continue
            a=a0+i*w;d=.045 if i%2 else .012
            for e in(a,a+w-.036):B('dark',e,e+.036,d-.016,d+.012,z0+.05,z0+h)
            for e,f in((z0+.05,z0+.09),(z0+.36,z0+.40),(z0+h-.05,z0+h)):B('dark',a+.036,a+w-.036,d-.014,d+.010,e,f,'u')
            B('cedar',a+.036,a+w-.036,d-.010,d,z0+.09,z0+.36,'u')
            for j in range(1,4):x=a+.036+j*(w-.072)/4;B('dark',x-.005,x+.005,d-.008,d+.003,z0+.40,z0+h-.05)
            m=8
            for j in range(1,m):z=z0+.40+j*(h-.45)/m;B('dark',a+.036,a+w-.036,d-.008,d+.002,z-.005,z+.005,'u')
            f=k.wallx if ax=='x' else k.wally;f(f'art:shoji:{em:g}',at+face*(d-.009),a+.03,a+w-.03,z0+.39,z0+h-.04,face,1,[(0,0),(1,0),(1,1.6),(0,1.6)])
    def tatami(k,x0,x1,y0,y1,z):
        """mats of 0.9 by 1.8, laid the lucky way"""
        a=.9;nx,ny=round((x1-x0)/a),round((y1-y0)/a);ax,ay=(x1-x0)/nx,(y1-y0)/ny;done=set()
        for j in range(ny):
            for i in range(nx):
                if (i,j) in done:continue
                hz=((i//2+j)%2==0)
                w,h=(2,1) if hz and i+1<nx and (i+1,j) not in done else (1,2) if j+1<ny else (1,1)
                if (w,h)==(1,1) and i+1<nx and (i+1,j) not in done:w=2
                for p in range(w):
                    for q in range(h):done.add((i+p,j+q))
                u=k.R.random();g=.003;X0,X1,Yb,Yt=x0+i*ax+g,x0+(i+w)*ax-g,y0+j*ay+g,y0+(j+h)*ay-g;zz=z+k.R.uniform(-.0015,.0015)
                uv=[(0,u),(0,u+.9),(1,u+.9),(1,u)] if w>h else [(0,u),(1,u),(1,u+.9),(0,u+.9)];k.flat('art:tatami',X0,X1,Yb,Yt,zz,1,1,uv)
        k.flat('dark',x0,x1,y0,y1,z-.01)
    def cushion(k,x,y,z,r=.30,rot=0,h=.09):
        def f(u,v):
            a=u*tau;t=v*pi;e=(abs(cos(a))**5+abs(sin(a))**5)**-.2;q=sin(t)**.45*r*e*(1-.03*abs(sin(a*2)));c,s=cos(a)*q,sin(a)*q;return V((x+c*cos(rot)-s*sin(rot),y+Y0+c*sin(rot)+s*cos(rot),z+h/2-cos(t)*h/2*(1-.25*(q/r)**4)))
        k.grid('art:cushion::1',f,36,10,lambda u,v:(.5+.5*cos(u*tau)*sin(v*pi),.5+.5*sin(u*tau)*sin(v*pi)),to=V((x,y+Y0,z+h/2)))
    def table(k,x,y,z,w,d,h=.33,m='lacquer',round_=False):
        if round_:k.T(m,x,y,z,[(.001,h-.035),(w/2-.01,h-.035),(w/2,h-.022),(w/2,h-.006),(w/2-.006,h),(.001,h)],48)
        else:k.b(m,x-w/2,x+w/2,y-d/2,y+d/2,z+h-.03,z+h,'u',.006);k.b(m,x-w/2+.05,x+w/2-.05,y-d/2+.05,y+d/2-.05,z+h-.07,z+h-.03,'u',.004)
        a,b=(w*.30,w*.30) if round_ else (w/2-.09,d/2-.09)
        for i in(-1,1):
            for j in(-1,1):k.tube(m,[(x+i*a,y+j*b+Y0,z+h-.03),(x+i*(a+.015),y+j*(b+.015)+Y0,z+h*.55),(x+i*a*.98,y+j*b*.98+Y0,z+.05),(x+i*(a+.03),y+j*(b+.03)+Y0,z)],.022,10)
    def flask(k,x,y,z,s=1.,m='white_glaze'):k.T(m,x,y,z,[(r*s,h*s) for r,h in((.001,0),(.026,0),(.034,.015),(.036,.05),(.027,.085),(.012,.108),(.011,.125),(.018,.14),(.013,.14),(.007,.12))],20)
    def cup(k,x,y,z,m='white_glaze',s=1.):k.T(m,x,y,z,[(r*s,h*s) for r,h in((.001,.0),(.013,0),(.014,.004),(.026,.028),(.0245,.028),(.012,.008),(.001,.007))],18)
    def bowl(k,x,y,z,s=1.,m='lacquer_red'):k.T(m,x,y,z,[(r*s,h*s) for r,h in((.001,0),(.03,0),(.032,.008),(.062,.045),(.059,.045),(.03,.012),(.001,.012))],24)
    def ash(k,x,y,z):k.T('glass_d',x,y,z,[(.001,0),(.05,0),(.055,.03),(.045,.03),(.04,.012),(.001,.012)],20);[k.tube('white_glaze',[(x+.03*cos(a),y+Y0+.03*sin(a),z+.02),(x+.055*cos(a),y+Y0+.055*sin(a),z+.034)],.0035,6) for a in(.4,2.,4.)]
    def andon(k,x,y,z,h=.44,w=.21,p=7.):
        """a paper lamp on the floor"""
        for i in(-1,1):
            for j in(-1,1):k.b('lacquer',x+i*w/2-.008,x+i*w/2+.008,y+j*w/2-.008,y+j*w/2+.008,z,z+h,'z',.002)
        for zz in(.05,h-.03):
            for i in(-1,1):k.b('lacquer',x-w/2,x+w/2,y+i*w/2-.005,y+i*w/2+.005,z+zz,z+zz+.012,'u',.002);k.b('lacquer',x+i*w/2-.005,x+i*w/2+.005,y-w/2,y+w/2,z+zz,z+zz+.012,'d',.002)
        uv=[(0,0),(1,0),(1,1),(0,1)]
        for i in(-1,1):k.wallx('art:shoji:4.5',x+i*(w/2-.007),y-w/2+.01,y+w/2-.01,z+.055,z+h-.02,i,1,uv);k.wally('art:shoji:4.5',y+i*(w/2-.007),x-w/2+.01,x+w/2-.01,z+.055,z+h-.02,i,1,uv)
        k.L(x,y,z+h+.03,(1,.60,.26),p,.10)
def house(ph,art):
    k=House('geisha_house',ph,art,7);k.W=0;b=k.b;R=k.R
    # ================= the forecourt =================
    nz=lambda x,y:.006*sin(x*5+y*3.1)+.005*sin(y*4.3-x*4)
    k.grid('asphalt',lambda u,v:(-2.7+5.4*u,-4.5+3.45*v+Y0,.004+nz(u*5,v*3.4)),34,24,lambda u,v:(5.4*u/1.6,3.45*v/1.6),to='up')
    x=-2.7
    while x<2.69:w=min(.6,2.7-x);b('kerb',x+.004,x+w-.004,-1.05,-.92,-.08,.018+R.uniform(-.003,.004),'u',.006);x+=w
    for i in range(9):
        for j in range(2):
            x0,y0=-2.7+i*.6,-.90+j*.45
            if -1.5<x0+.3<.15 and j==1:continue
            b('slab',x0+.003,x0+.597,y0+.002,y0+.447,-.05,.012+R.uniform(-.004,.005),'u',.005,.002)
    for i in range(int(5.4/.045)):b('iron',-2.7+i*.045,-2.7+i*.045+.022,-1.20,-1.06,-.03,.022,'d',0)
    # houses on both sides: white tile, wet concrete; and high over them the glass of the new town
    k.wallx('art:tiles',-2.7,-4.5,.6,0,5.5,1,1,[(0,0),(5.1/1.1,0),(5.1/1.1,5),(0,5)]);k.wallx('plaster',2.7,-4.5,.6,0,5.5,-1,2.4);k.wally('tin',-4.5,-2.7,2.7,0,3.2,1,1.8)
    b('grey',-2.72,-2.63,-3.3,-2.35,0,2.1,'z');b('steel',-2.64,-2.60,-3.2,-2.45,.05,2.0,'z');b('kerb',-2.7,-2.62,-4.5,.0,0,.22,'d',.008)
    for y,z,w,h in((-3.4,3.0,1.0,1.3),(-1.7,3.0,1.0,1.3),(-2.9,4.6,1.4,.8)):
        for s in(-1,1):k.wallx('win_lit' if (y==-1.7)==(s>0) else 'win_dark',s*2.69,y-w/2,y+w/2,z,z+h,-s,1);[b('grey',*sorted((s*2.70,s*2.65)),y+e*w/2-.03,y+e*w/2+.03,z,z+h) for e in(-1,0,1)];b('grey',*sorted((s*2.72,s*2.62)),y-w/2-.03,y+w/2+.03,z-.06,z,'d')
    for x0,x1,y,h in((-13,-3.5,15.4,24),(-1.5,9,15.2,19)):   # houses across the way: dark, a few small windows with their bars, most behind curtains
        k.wally('black#0',y,x0,x1,2.6,h,-1,2)
        for i in range(int((x1-x0)/1.9)):
            for j in range(int((h-4)/2.6)):
                if R.random()>.26:continue
                a,z=x0+.5+i*1.9,3.6+j*2.6;q=R.random()*.5
                k.wally('win_lit#0',y-.03,a,a+.9,z,z+1.05-q*.6,-1,1)
                for u in(.0,.44,.86):k.wally('black#0',y-.06,a+u-.02,a+u+.03,z,z+1.1,-1,1)
                k.wally('black#0',y-.06,a,a+.9,z+.5,z+.55,-1,1)
    # the street lamp on the left wall
    k.tube('iron',[(-2.68,-1.9+Y0,2.75),(-2.35,-1.9+Y0,2.86),(-2.1,-1.9+Y0,2.84)],.022,8);b('grey',-2.28,-1.98,-1.96,-1.84,2.79,2.86,'u',.01);k.flat('tube',-2.25,-2.0,-1.94,-1.86,2.785,-1,1);k.L(-2.1,-1.9,2.70,(.80,.92,1.),62,.10)
    # ================= the front of the house =================
    XL,XR=-1.45,.10   # the recess with the steps
    k.boards('y',0,XR+.12,2.7,.0,2.42,-1,'dark',.16);k.boards('y',0,-2.7,XL-.12,.0,2.42,-1,'dark',.16)
    for x in(XL-.12,XR,1.42,2.58,-2.7):b('post',x,x+.12,-.06,.07,-.05,2.42,'z',.006)
    b('post',-2.7,2.7,-.07,.08,2.30,2.46,'u',.008);[b('plaster',p,q,-.10,.02,-.02,.16,'u',.012) for p,q in((-2.7,XL),(XR,2.7))]
    k.boards('x',XL,.02,1.0,PIT,2.30,1,'cedar',.15);k.boards('x',XR,.02,1.0,PIT,2.30,-1,'cedar',.15);k.flat('dark',XL-.1,XR+.1,0,1.0,2.29,-1,1.5)
    b('plaster',-2.8,2.8,-.62,-.05,-.9,-.04,'u') if 0 else None;k.flat('black',-2.8,2.8,-1.2,.1,-.56,1);b('plaster',-2.7,XL-.14,-.9,.0,-.5,-.02);b('plaster',XR+.14,2.7,-.9,.0,-.5,-.02)
    # steps down, worn granite, a gutter of rust on the last
    for i,(y0,y1) in enumerate(((-.42,-.08),(-.08,.26),(.26,.98))):z=[-.17,-.34,PIT][i];b('slab',XL+.0,XR-.0,y0,y1+.02,z-.2,z,'u',.014,.002)
    b('slab',XL-.06,XR+.06,-.60,-.42,-.3,.02,'u',.014);[b('plaster',x,x+.14,-.62,.02,-.5,.06+.0,'d',.015) for x in(XL-.14,XR)]
    k.tube('iron',[(XR+.02,-.55+Y0,.0),(XR+.02,-.55+Y0,.82),(XR-.03,.9+Y0,.32)],.018,8)
    # the roof: a low tin lean-to with a deep eave
    n=88;f=lambda u,v:V((-2.75+5.5*u,-.72+1.6*v+Y0,2.50+.34*v+.010*cos(u*n/2*tau)));k.grid('tin',f,n*2,4,lambda u,v:(u*5.5/1.8,v*1.6/1.8),to=V((0,Y0,0)));k.flat('dark',-2.75,2.75,-.70,.0,2.475,-1,1.5)
    for i in range(12):b('post',-2.6+i*.47,-2.55+i*.47,-.68,0,2.40,2.475,'d',.004)
    b('post',-2.75,2.75,-.74,-.70,2.40,2.53,'u',.006);k.tube('copper',[(-2.75,-.79+Y0,2.44),(2.75,-.79+Y0,2.42)],.045,10);k.tube('copper',[(2.55,-.79+Y0,2.42),(2.55,-.10+Y0,2.2),(2.55,-.08+Y0,.05)],.030,10)
    # the door: a sliding door, half open; red cloth over it, warm light behind
    b('post',XL,XR,.93,1.05,1.52,1.66,'u',.006);k.boards('y',.98,XL,XR,1.66,2.30,-1,'dark',.15);[b('post',x,x+.09,.93,1.05,PIT,1.52) for x in(XL,XR-.09)];b('post',XL,XR,.93,1.05,PIT-.02,PIT+.035,'u',.004)
    dx0,dx1=XL+.09,-.70;b('cedar',dx0,dx1,.985,1.012,PIT+.04,1.52,'z',.004)
    for i in range(6):b('dark',dx0+.05+i*.105,dx0+.075+i*.105,.968,.985,PIT+.5,1.46)
    for z in(PIT+.04,PIT+.44,1.42):b('dark',dx0,dx1,.965,.985,z,z+.07,'u')
    k.tube('cedar',[(XL+.05,.90+Y0,1.43),(XR-.05,.90+Y0,1.43)],.014,8);N=4;w=(XR-XL-.16)/N
    for i in range(N):
        ph=R.uniform(0,6);k.grid('art:noren_hana::1#20',lambda a,v,i=i,ph=ph:V((XL+.08+(i+.015+.97*a)*w,.895+Y0-(1-v)*(.020*sin(a*7+ph)+.012*sin(ph)),1.44-.66*(1-v))),10,12,lambda a,v,i=i:((i+a)/N,v),to=V((XL+.7,2+Y0,1)))
    k.lantern((-.16,.42+Y0,2.02),'lan_momen',.155,.52,4,w=0);k.L(-.16,.30,1.72,(1,.12,.06),22,.14)
    # what hangs on the right-hand wall: the name, the gas meter, forty years of pipes
    k.wally('art:bd_chika',-.075,.42,.62,1.32,2.12,-1,1,[(0,0),(1,0),(1,1),(0,1)]);b('post',.40,.64,-.07,-.0,1.30,2.14);k.L(.52,-.30,2.20,(1,.80,.55),5,.04);k.L(1.7,-.75,2.32,(1,.70,.42),16,.10)
    b('grey',1.62,1.92,-.24,-.05,1.36,1.70,'u',.02);b('cream',1.66,1.88,-.27,-.23,1.52,1.66,'u',.008);b('black',1.69,1.85,-.275,-.268,1.55,1.61,'u',.002);k.T('grey',1.77,-.16,1.70,[(.05,0),(.05,.03),(.02,.05),(.001,.05)],14)
    p=lambda *a:[(x,y+Y0,z) for x,y,z in a]
    for a,r in((p((1.68,-.12,1.70),(1.68,-.12,2.0),(2.25,-.12,2.0),(2.25,-.12,.02)),.024),(p((1.86,-.12,1.70),(1.86,-.12,1.86),(2.12,-.12,1.86),(2.12,-.12,1.0),(1.3,-.12,1.0),(1.3,-.12,.55)),.020),(p((2.36,-.09,2.4),(2.36,-.09,.0)),.030),(p((1.0,-.08,.02),(1.0,-.08,.42)),.016)):
        k.tube('grey',a,r,10);[k.T('grey',q[0],q[1]-Y0,q[2]-r*1.4,[(.001,0),(r*1.45,0),(r*1.45,r*2.8),(.001,r*2.8)],12) for q in a[1:-1]]
    b('grey',1.22,1.38,-.17,-.05,.42,.56,'u',.012);k.wires(-1,.2,.21,2.2,1,1) if 0 else None
    for i in range(5):k.rope('cable',(2.69,-3.6+i*.5+Y0,3.0+i*.12),(-2.69,-2.6+i*.55+Y0,3.1+.1*i),.22+.05*i,.007,14)
    # things left outside: a cedar box, plants in tins, crates, a bicycle on its stand
    b('cedar',.62,1.06,-.52,-.16,.02,.32,'u',.006);b('cedar',.60,1.08,-.54,-.14,.32,.345,'u',.004);k.b('grey',1.30,1.95,-.60,-.22,.0,.24,'u',.01);k.b('blue',2.10,2.42,-.55,-.23,.0,.26,'u',.02)
    def plant(x,y,z,n,r,h,m='leaf'):
        for i in range(n):
            a=R.uniform(0,tau);q=r*R.random()**.5;t=R.uniform(.2,1);c=V((x+q*cos(a),y+Y0+q*sin(a),z+h*t));d=V((cos(a),sin(a),R.uniform(.2,1.4))).normalized();s=d.cross(V((0,0,1))).normalized()*.012;l=R.uniform(.05,.09);k.quad(m,[c,c+d*l*.5+s,c+d*l-V((0,0,.012)),c+d*l*.5-s],None,c-V((0,0,1)))
        for i in range(n//14):a=R.uniform(0,tau);k.tube('twig',[(x,y+Y0,z),(x+.7*r*cos(a),y+Y0+.7*r*sin(a),z+h*R.uniform(.5,1))],.004,5)
    plant(1.48,-.41,.22,260,.17,.36);plant(1.80,-.41,.22,240,.16,.42);plant(2.26,-.39,.24,320,.18,.40);plant(-2.45,-.45,.26,300,.18,.70);k.T('dark',-2.45,-.45,.02,[(.001,0),(.13,0),(.17,.28),(.15,.28),(.001,.24)],24)
    k.prop('plastic_crate_01',V((-2.35,-1.45+Y0,.01)),pi/2);k.prop('plastic_crate_01',V((-2.34,-1.45+Y0,.272)),pi/2+.1);k.prop('wooden_bucket_02',V((-1.85,-.50+Y0,.01)),0,.7);k.prop('small_lpg_tank',V((2.42,-1.05+Y0,.0)),0,.9);k.prop('small_lpg_tank',V((2.44,-1.42+Y0,.0)),2,.9);k.prop('exterior_aircon_unit',V((2.50,-2.6+Y0,.02)),-pi/2,.85);k.prop('water_manhole_cover',V((.7,-2.1+Y0,.014)),.4,.5)
    def bike(x,y,rot):
        A=X.Rotation(rot,3,'Z');o=V((x,y+Y0,0));q=lambda a,z,s=0:o+A@V((a,s,z))
        for c in(-.52,.52):
            k.tube('black',[q(c+.33*cos(i/28*tau),.34+.33*sin(i/28*tau)) for i in range(29)],.016,6);k.tube('steel',[q(c+.30*cos(i/28*tau),.34+.30*sin(i/28*tau)) for i in range(29)],.007,5)
            for i in range(14):a=i/14*tau;k.tube('steel',[q(c,.34),q(c+.30*cos(a),.34+.30*sin(a))],.0014,3)
        for a in((q(-.52,.34),q(-.12,.30),q(-.22,.80),q(-.52,.34)),(q(-.12,.30),q(.34,.74)),(q(-.20,.70),q(.32,.80)),(q(.32,.98),q(.36,.72),q(.52,.34)),(q(.30,1.0,-.27),q(.36,1.02),q(.30,1.0,.27)),(q(-.22,.8),q(-.24,.92))):k.tube('red' if len(a)==2 else 'steel',list(a),.013,8)
        k.turn('black',q(-.24,.92),[(.001,0),(.07,.01),(.09,.04),(.001,.06)],14,sq=.8);[k.tube('steel',[q(.36+i*.06,.80,-.17),q(.36+i*.06,1.0,-.17),q(.36+i*.06,1.0,.17),q(.36+i*.06,.80,.17)],.003,4) for i in range(6)];k.tube('steel',[q(-.52,.34,.06),q(-.60,.0,.12)],.008,5)
    bike(-2.28,-3.0,pi/2+.08)
    # ================= genkan: one takes one's shoes off =================
    G0,G1=1.05,2.5;gx0,gx1=-2.2,1.3
    for i in range(6):
        for j in range(3):b('slab',gx0+i*.585,gx0+i*.585+.58,G0-.05+j*.5,G0+j*.5+.445,PIT-.05,PIT+R.uniform(-.003,.004),'u',.006)
    k.boards('x',gx0,G0,G1,PIT,2.2,1,'dark',.16);k.boards('x',gx1,G0,G1,PIT,2.2,-1,'dark',.16);k.boards('y',1.06,gx0,XL,PIT,2.2,1,'dark');k.boards('y',1.06,XR,gx1,PIT,2.2,1,'dark');k.wally('dark',1.06,XL,XR,1.6,2.2,1,1.5);k.flat('dark',gx0,gx1,G0,G1,2.15,-1,1.5)
    b('post',gx0,gx1,G1-.10,G1+.10,PIT,UP+.012,'u',.010);b('cedar',gx0,gx1,G1-.42,G1-.10,PIT,PIT+.17,'u',.010)
    b('cedar',.72,1.28,1.25,2.05,PIT,.42,'u',.006);[b('dark',.70,.735,1.27,2.03,PIT+.05+i*.29,PIT+.31+i*.29,'d') for i in range(3)];k.flask(1.0,1.5,.42,1.6,'btl_c');k.andon(1.02,1.78,.42,.36,.17,5)
    for x,y,a,m in((-1.7,2.08,.1,'black'),(-1.45,2.10,-.1,'black'),(-.05,2.0,.2,'red'),(.35,1.55,.5,'cedar'),(-1.75,1.55,1.2,'black')):
        for s in(-.06,.06):c,q=cos(a),sin(a);z=PIT+.17 if y>1.98 and y<2.4 and m!='red' else PIT+.01;z=PIT+.175 if 2.08<=y<2.4 else PIT+.01;k.turn(m,(x+s*c,y+s*q+Y0,z),[(.001,0),(.042,0),(.048,.02),(.044,.045),(.001,.05)],14,sq=2.6)
    # ================= the hall =================
    H0,H1,HX=2.5,10.5,3.6;k.tatami(-HX,HX,H0+.10,H1,UP);TOP=UP+1.85
    for s in(-1,1):
        k.shoji('x',s*HX,H0+.1,H1,UP,-s,1.80,.55 if s<0 else .62,9);k.boards('x',s*HX,H0,H1,TOP+.04,CE,-s,'dark',.20);b('post',*sorted((s*HX,s*(HX-.07))),H0,H1,TOP+.42,TOP+.50,'d')
        for y in(H0+.02,5.15,7.85,H1-.14):b('post',*sorted((s*HX,s*(HX-.13))),y,y+.13,UP,CE,'z',.008)
    k.boards('y',H0,-HX,gx0,UP,CE,1,'dark');k.boards('y',H0,gx1,HX,UP,CE,1,'dark');k.boards('y',H0,gx0,gx1,1.95,CE,1,'dark');b('post',gx0-.12,gx0,H0-.08,H0+.09,UP,CE);b('post',gx1,gx1+.12,H0-.08,H0+.09,UP,CE);b('post',gx0,gx1,H0-.07,H0+.08,1.88,2.02,'u')
    k.flat('dark',-HX,HX,H0,H1,CE,-1,1.5)
    for y in(4.2,6.0,7.8,9.6):b('post',-HX,HX,y-.09,y+.09,CE-.24,CE-.02,'u',.012)
    for i in range(12):b('post',-3.4+i*.6,-3.33+i*.6,H0,H1,CE-.09,CE-.0,'d',.004)
    for x in(-1.62,1.62):
        b('post',x-.08,x+.08,H0,H1,CE-.36,CE-.2,'d',.012)
        for y in(4.2,7.8):b('cedar',x-.075,x+.075,y-.075,y+.075,UP,CE-.2,'z',.012);b('iron',x-.08,x+.08,y-.08,y+.08,UP,UP+.05,'u',.002)
    # the back of the hall: the alcove in red light, and beside it a door into the dark
    ax0,ax1=-.35,2.35;D=11.15
    b('post',ax0-.13,ax0,H1-.08,H1+.08,UP,CE,'z',.010);b('cedar',ax1,ax1+.13,H1-.08,H1+.08,UP,CE,'z',.010);b('lacquer',ax0,ax1,H1-.05,H1+.06,UP,UP+.14,'u',.008);k.flat('dark',ax0,ax1,H1+.05,D,UP+.14,1,1.5);k.wally('art:silk_brown',D,ax0,ax1,UP,CE,-1,1.2);[k.wallx('art:silk_brown',x,H1,D,UP,CE,f,1.2) for x,f in((ax0,1),(ax1,-1))];b('post',ax0,ax1,H1-.06,H1+.04,1.92,2.06,'u');k.boards('y',H1,ax0,ax1,2.06,CE,-1,'dark');k.flat('dark',ax0,ax1,H1,D,2.3,-1,1.5)
    k.boards('y',H1,ax1+.13,HX,UP,CE,-1,'dark');k.boards('y',H1,-HX,-2.55,UP,CE,-1,'dark');k.wally('art:fusuma',H1-.02,-.95,ax0-.13,UP+.05,TOP,-1,1,[(.0,0),(.25,0),(.25,1),(.0,1)]);k.boards('y',H1,-2.55,ax0-.1,TOP+.05,CE,-1,'dark');b('post',-2.55,ax0-.1,H1-.05,H1+.05,TOP,TOP+.09,'u');b('post',-2.63,-2.52,H1-.06,H1+.06,UP,CE);b('lacquer',-1.0,-.95,H1-.04,H1+.02,UP,TOP)
    k.wally('art:scroll_a',D-.012,.62,1.12,.42,1.78,-1,1,[(0,0),(1,0),(1,1),(0,1)]);[k.tube('lacquer',[(.58,D-.02+Y0,z),(1.16,D-.02+Y0,z)],.013,8) for z in(.42,1.78)]
    k.T('black',1.75,10.86,UP+.14,[(.001,0),(.06,0),(.10,.08),(.105,.16),(.05,.27),(.035,.30),(.05,.33),(.04,.33),(.001,.25)],26);[k.branch((1.75,10.86+Y0,UP+.44),(1.75+dx,10.80+Y0,UP+.44+dz),'blossom',90,.16,.040) for dx,dz in((.28,.62),(-.22,.72),(.02,.85))]
    k.lantern((1.0,10.30+Y0,2.05),'lan_momen',.19,.27,5,'round',w=0);k.L(1.0,10.62,1.70,(1,.07,.04),34,.16);k.L(1.0,10.05,1.70,(1,.12,.06),14,.16);b('lacquer_red',.15,.55,10.66,10.92,UP+.14,UP+.24,'u',.008);k.bowl(.35,10.79,UP+.24)
    # people of the house
    fg.geisha().place(k,(-1.85,5.35+Y0,UP+.05),.12,1,'#21');k.cushion(-1.85,5.42,UP,.36,.1,.07);fg.mama().place(k,(2.75,6.35+Y0,UP),-.95,1.02,'#22');fg.pimp().place(k,(1.0,9.72+Y0,UP+.07),0,1,'#23');k.cushion(1.0,9.74,UP,.44,0,.10)
    # tables, and what is left on them
    k.table(-1.85,4.48,UP,1.10,1.1,.33,'lacquer',True);z=UP+.33
    k.flask(-1.62,4.32,z);k.flask(-1.52,4.55,z,.9,'btl_b');k.cup(-1.85,4.80,z);k.cup(-2.05,4.25,z);k.bowl(-2.18,4.55,z);k.ash(-1.80,4.35,z);k.cushion(-1.95,3.55,UP,.33,.3);k.cushion(-2.95,4.4,UP,.33,1.2)
    k.table(1.05,6.75,UP,1.5,.75,.32);z=UP+.32
    for x,y,f,s in((.55,6.6,'f',1),(.72,6.85,'b',1),(1.0,6.62,'f',1.1),(1.45,6.9,'f',1)):k.flask(x,y,z,s) if f=='f' else k.bottle(V((x,y+Y0,z)),R)
    k.bottle(V((1.25,6.8+Y0,z)),R);[k.cup(x,y,z) for x,y in((.62,6.95),(1.2,6.55),(1.6,6.6))];k.bowl(.9,6.95,z);k.ash(1.35,6.62,z);k.cushion(1.05,7.55,UP,.33,.2);k.cushion(.15,6.8,UP,.33,1.4);k.cushion(2.1,7.2,UP,.33,.8)
    k.table(-2.55,8.1,UP,.8,1.3,.32);z=UP+.32;[k.flask(x,y,z) for x,y in((-2.6,7.8),(-2.4,8.3))];k.cup(-2.7,8.1,z);k.ash(-2.5,8.05,z);k.cushion(-1.85,8.2,UP,.33,.1);k.cushion(-3.15,8.0,UP,.3,.2)
    k.table(1.0,9.02,UP,.62,.40,.24,'lacquer_red');z=UP+.24;k.flask(.85,9.0,z);k.cup(1.0,8.95,z);k.ash(1.15,9.05,z)
    # the brazier: a black box with a red heart and an iron kettle
    bx,by=.55,4.35;b('lacquer',bx-.25,bx+.25,by-.25,by+.25,UP,UP+.05,'u',.006);[b('lacquer',*q,UP+.05,UP+.40,'z',.005) for q in((bx-.24,bx-.20,by-.24,by+.24),(bx+.20,bx+.24,by-.24,by+.24),(bx-.20,bx+.20,by+.20,by+.24))];b('gold',bx-.24,bx+.24,by-.245,by-.215,UP+.05,UP+.12,'u',.003);b('gold',bx-.24,bx+.24,by-.245,by-.215,UP+.36,UP+.40,'u',.003);[b('gold',bx-.16+i*.08-.005,bx-.16+i*.08+.005,by-.235,by-.225,UP+.12,UP+.36) for i in range(5)]
    b('black',bx-.2,bx+.2,by-.2,by+.2,UP+.05,UP+.16,'u')
    for i in range(46):
        a,r=R.uniform(0,tau),R.uniform(0,.17);c=V((bx+r*cos(a),by+Y0+r*sin(a),UP+.17+R.uniform(0,.05)));s=R.uniform(.016,.03);k.turn('coal' if R.random()<.55 else 'black',c,[(.001,-s*.6),(s,-s*.3),(s*.9,s*.4),(.001,s*.6)],7)
    k.L(bx,by-.12,UP+.30,(1,.22,.05),7,.12);z=UP+.36
    for i in range(3):a=i/3*tau;k.tube('iron',[(bx+.15*cos(a),by+Y0+.15*sin(a),UP+.18),(bx+.10*cos(a),by+Y0+.10*sin(a),z)],.008,6)
    k.T('iron',bx,by,z,[(.001,0),(.08,.0),(.125,.05),(.13,.09),(.10,.14),(.055,.155),(.05,.165),(.012,.175),(.014,.19),(.001,.195)],30);k.tube('iron',[(bx+.11,by+Y0,z+.09),(bx+.18,by+Y0,z+.13),(bx+.19,by+Y0,z+.155)],.013,8);k.tube('iron',[(bx-.10+.2*i/12,by+Y0,z+.13+.13*sin(i/12*pi)) for i in range(13)],.007,6)
    k.andon(-3.15,3.35,UP);k.andon(-3.2,6.2,UP);k.andon(-1.05,9.9,UP,.40,.19,5);k.andon(3.1,8.6,UP);k.andon(3.05,3.4,UP);k.andon(2.55,5.55,UP,.40,.19,9)
    # ================= the back room =================
    B0,B1=10.5,15.2;bx0,bx1=-3.6,1.7
    k.tatami(bx0,bx1,11.3,B1,UP);k.flat('dark',-2.55,-.45,B0,11.3,UP,1,1.5);k.wallx('dark',-2.55,B0,11.3,UP,CE,1,1.5);k.wallx('dark',-.45,B0,11.3,UP,CE,-1,1.5);k.flat('black',-6,6,1,16,UP-.06,1);k.wally('dark',11.3,bx0,-2.55,UP,CE,1,1.5);k.wally('dark',11.3,-.45,bx1,UP,CE,1,1.5);k.flat('dark',bx0,bx1,B0,B1,CE-.12,-1,1.5)
    k.wallx('art:silk_brown',bx0,11.3,B1,UP+.9,CE,1,1.3);k.boards('x',bx0,11.3,B1,UP,UP+.86,1,'dark',.18);b('post',bx0,bx0+.05,11.3,B1,UP+.84,UP+.92,'d')
    k.wally('art:fusuma',B1,bx0,bx1,UP-.03,TOP,-1,1,[(0,0),(1,0),(1,1),(0,1)]);[b('lacquer',bx0+i*1.325-.02,bx0+i*1.325+.02,B1-.035,B1,UP,TOP) for i in range(5)];b('post',bx0,bx1,B1-.07,B1,TOP,TOP+.09,'u');k.wally('art:silk_brown',B1-.005,bx0,bx1,TOP+.09,CE,-1,1.3)
    k.shoji('x',bx1,11.3,B1,UP,-1,1.80,.42,4);k.boards('x',bx1,11.3,B1,TOP+.04,CE,-1,'dark')
    for y in(12.4,14.0):b('post',bx0,bx1,y-.08,y+.08,CE-.32,CE-.12,'u',.012)
    px,py=-.95,14.0;b('cedar',px-.10,px+.10,py-.10,py+.10,UP,CE-.3,'z',.016);b('cedar',.95,1.09,py-.07,py+.07,UP,CE-.3,'z',.012)
    fg.soldier().place(k,(px+.02,py-.36+Y0,UP+.06),.10,1,'#24');k.cushion(px,py-.32,UP,.42,.05,.08);k.cushion(px-.75,py-.1,UP,.36,.7,.14);k.cushion(.75,13.2,UP,.33,.2)
    k.table(.02,13.05,UP,.72,.46,.28,'lacquer_red');z=UP+.28;b('lacquer_red',-.34,.38,12.82,12.85,z,z+.02,'u',.002);k.T('gold',.12,13.10,z,[(.001,0),(.05,0),(.055,.012),(.02,.02),(.018,.05),(.045,.07),(.045,.08),(.012,.09),(.008,.10),(.001,.10)],22);k.T('flame',.12,13.10,z+.10,[(.001,0),(.006,.008),(.0075,.018),(.004,.034),(.001,.046)],10);k.L(.12,13.10,z+.17,(1,.62,.26),7,.02)
    k.tube('cedar',[(-.28,12.93+Y0,z+.022),(.30,13.0+Y0,z+.045)],.011,10);k.turn('copper',(-.12,12.95+Y0,z+.028),[(.001,0),(.02,.0),(.026,.02),(.016,.04),(.001,.042)],16);k.flask(-.22,13.15,z,.8);k.bowl(.28,13.18,z,.7,'lacquer');k.T('steel',-.05,13.18,z,[(.001,0),(.022,0),(.022,.018),(.001,.018)],14)
    k.flask(.62,13.6,UP+.03,1,'white_glaze');k.wallx('art:scroll_b',bx0+.015,12.55,13.05,.62,1.92,1,1,[(0,0),(1,0),(1,1),(0,1)]);b('lacquer',bx0+.05,bx0+.42,13.6,14.6,UP,UP+.42,'d',.008);k.T('black',bx0+.24,14.1,UP+.42,[(.001,0),(.05,0),(.085,.08),(.08,.15),(.035,.25),(.03,.28),(.042,.30),(.001,.24)],24);[k.branch((bx0+.24,14.1+Y0,UP+.70),(bx0+.30+dx,14.1+dy+Y0,UP+.70+dz),'blossom',80,.15,.038) for dx,dy,dz in((.1,.3,.5),(.15,-.28,.62))]
    k.andon(1.32,14.75,UP);k.andon(-3.2,11.75,UP,.40,.19,5);k.L(-.75,13.0,2.0,(1,.56,.27),34,.12);k.lantern((-1.5,10.9+Y0,2.0),'lan_oden',.12,.30,5,w=2.5)
    # light through the front door on the steps
    k.L(-.35,1.55,1.2,(1,.62,.30),16,.12);k.L(0,6.4,2.05,(1,.60,.30),12,.25)
    k.cuts=[4.0,5.55,9.5,13.62];k.floor=dict(steps=[[2.58,0],[2.92,-.17],[3.26,-.34],[5.08,PIT],[5.42,PIT+.17],[99,UP]]);o=lambda x0,y0,x1,y1:[x0,y0+Y0,x1,y1+Y0]
    k.W=4
    k.col=[o(*c) for c in((-3.6,-5.5,3.6,-4.3),(-5,-5,-2.62,.2),(2.58,-5,5,.2),(-5,-.62,XL,1.06),(XR,-.62,5,1.06),(XL,.96,-.72,1.03),(-5,1,gx0,2.45),(gx1,1,5,2.45),(.68,1.2,1.3,2.1),(-5,2.4,gx0,2.6),(gx1,2.4,5,2.6),(-5,2,-HX+.02,16),(HX-.02,2,5,11),(-2.36,-3.9,-2.1,-2.1),(-2.7,-1.8,-2.1,-1.1),(.55,-.7,2.7,.1),(2.2,-1.7,2.7,-.5),
      (-2.3,4.05,-1.4,4.95),(-2.25,5.0,-1.45,5.85),(bx-.25,by-.25,bx+.25,by+.25),(.3,6.38,1.8,7.12),(2.45,6.05,3.0,6.65),(-2.95,7.45,-2.15,8.75),(.55,8.8,1.5,10.2),(-1.70,4.12,-1.54,4.28),(1.54,4.12,1.70,4.28),(-1.70,7.72,-1.54,7.88),(1.54,7.72,1.70,7.88),(-3.3,3.2,-3.0,3.5),(-3.35,6.05,-3.05,6.35),(2.95,8.45,3.25,8.75),(2.9,3.25,3.2,3.55),(2.42,5.42,2.68,5.68),
      (-5,10.45,-2.5,11.32),(-1.0,10.42,5,10.6),(-.5,10.5,5,11.32),(bx1-.02,11,5,16),(-5,15.15,5,17),(-1.35,13.1,-.55,14.15),(-.36,12.8,.40,13.3),(bx0,13.5,bx0+.45,14.7))]
    return k
if __name__=='__main__':
    ph,art,what,out=sys.argv[1:5];k=house(ph,art);k.build();print('tris',sum(len(f)-2 for _,(v,F,_) in k.g.items() for f in F),'mats',len(k.g),flush=True)
    if what=='bake':
        from bake import bake;bake(k,out,int(sys.argv[5]))
    if what=='shot':
        V_={'a':((0,.0,1.56),(-.2,4,1.1)),'d':((-.6,-1.2,1.56),(-.5,4,.7)),'b':((-.3,5.9,1.41),(.1,12,.75)),'c':((-1.6,14.4,1.3),(-.6,16.6,.4))}
        for n in sys.argv[5]:p,t=V_[n];k.shot(out+n+'.png',p,t,24,(800,480),24,.6)
