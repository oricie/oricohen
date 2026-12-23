# python tools/rig.py <workdir> [spp]  (bpy 5) -> assets/rig.bin and <workdir>/c.npy, l.npy for rig-pack.py
# The two instrument boxes, the pop-up target screen, the weapon drum and the chin gun of the open first person view. Real size: one millimetre is one pixel of a 720 line picture.
# Helpers, export and bake come from pit.py; here every part lies apart from the others so that each gets its own baked light, and the page puts them together.
import os,sys
SRC=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pit.py')).read();HEAD,REST=SRC.split('# ---------------------------------------------------------------- the panel\n',1);TAIL=REST.split('# ---------------------------------------------------------------- one mesh\n',1)[1]
exec(HEAD)
ORD={}                       # face -> number of the round (1..n); the page hides what has been fired
def num(n,f):
    a=len(FS);f()
    for i in range(a,len(FS)):ORD[i]=n
CAST=(.030,.033,.031);OLV=(.070,.076,.050);DRK=(.012,.013,.013);BRS=(.42,.27,.07);STL=(.17,.175,.18);AMB=(.9,.42,.04)
rx=lambda a:M.Rotation(math.radians(a),4,'X');ry=lambda a:M.Rotation(math.radians(a),4,'Y');rz=lambda a:M.Rotation(math.radians(a),4,'Z')
def shell(w,h,d,holes,bev=.003,z=0):   # a cast front with openings and side walls
    xs=sorted({-w/2,w/2,*[x+s*a/2 for x,y,a,b in holes for s in(-1,1)]});ys=sorted({-h/2,h/2,*[y+s*b/2 for x,y,a,b in holes for s in(-1,1)]});b=bmesh.new();g=[[b.verts.new((x,y,z)) for x in xs] for y in ys]
    for j in range(len(ys)-1):
        for i in range(len(xs)-1):
            cx,cy=(xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2
            if any(abs(cx-x)<a/2 and abs(cy-y)<c/2 for x,y,a,c in holes):continue
            b.faces.new((g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i]))
    for v in [v for v in b.verts if not v.link_faces]:b.verts.remove(v)
    ed=[e for e in b.edges if len(e.link_faces)==1];r=bmesh.ops.extrude_edge_only(b,edges=ed);
    for v in r['geom']:
        if isinstance(v,bmesh.types.BMVert):v.co.z-=d if abs(abs(v.co.x)-w/2)<1e-6 or abs(abs(v.co.y)-h/2)<1e-6 else .016
    bmesh.ops.recalc_face_normals(b,faces=b.faces)
    if max(b.faces,key=lambda f:f.calc_area() if abs(f.normal.z)>.9 else 0).normal.z<0:bmesh.ops.reverse_faces(b,faces=b.faces)
    b.normal_update();bmesh.ops.bevel(b,geom=[e for e in b.edges if len(e.link_faces)==2 and e.calc_face_angle(0)>1.],offset=bev,segments=2,affect='EDGES',profile=.6);b.normal_update();return b
def bumper(F,x,y,p,sx,sy,r=.020,t=.012):    # rubber corner
    add(box(r*1.5,r*1.5,t+.022,.005,3),F@T_(x-sx*r*.45,y-sy*r*.45,-.006),p,2,RUB,.8,.4)
    screwp(F,x-sx*r*.45,y-sy*r*.45,p,.0036,.0105)
def screwp(F,x,y,p,r=.0032,z=0):
    add(cyl(r*1.25,.0009,12),F@T_(x,y,z+.0004),p,1,(.05,.05,.05),1,0);add(cyl(r,.0020,7,r*.84),F@T_(x,y,z+.0014),p,1,(.15,.15,.145),1,.4);T=F@T_(x,y,z+.0026)@rz(rng.uniform(0,90))
    for a in(0,90):add(quad(r*1.35,.0008),T@rz(a),p,0,(.004,)*3,1,0,False)
def plate(F,x,y,w,h,p,c=PAN,t=.003,sc=True):
    add(box(w,h,t,.0009,2),F@T_(x,y,t/2),p,0,c,1.1)
    if sc:
        for a in(-1,1):screwp(F,x+a*(w/2-.0055),y,p,.0024,t)
def tubecrt(slot,F,x,y,w,h,p,bz=.013):   # deep bezel, rubber gasket, bulging glass
    add(rframe(w+bz*2,h+bz*2,w+.004,h+.004,.013,.013,.016,7),F@T_(x,y,-.001),p,0,CAST,1.4,1.3);add(rframe(w+.0065,h+.0065,w-.002,h-.002,.0075,.013,.014,7),F@T_(x,y,0),p,2,RUB,.8,.3)
    b=quad(w,h,14,11,.0065);b.verts.index_update();T=F@T_(x,y,.0008);SCR.append({'s':slot,'part':p,'n':[15,12],'p':[round(c,5) for v in b.verts for c in T@v.co]});add(b,T,p,9,(.02,.03,.02),.2,0)
    for a in(-1,1):
        for q in(-1,1):screwp(F,x+a*(w/2+bz*.52),y+q*(h/2+bz*.52),p,.0027,.0118)
def ctlp(name,F,x,y,w,h,p,z=.01):ctl(name,F,x,y,w,h,z);CTL[-1]['part']=p
def cable(pts,r,p,c=RUB,n=9):
    q=[V(a) for a in pts];o=[]
    for i in range(len(q)-1):
        a,b_,c_,d=q[max(i-1,0)],q[i],q[i+1],q[min(i+2,len(q)-1)]
        for k in range(6):t=k/6;o.append(.5*((2*b_)+(c_-a)*t+(2*a-5*b_+4*c_-d)*t*t+(3*b_-a-3*c_+d)*t**3))
    o.append(q[-1]);add(tube(o,r,n),M(),p,2,c,.6,.4)
def plug(F,x,y,p,r=.011):   # knurled connector
    T=F@T_(x,y,0);add(ring([(r*1.15,0),(r*1.15,.003)]+[(r*(1.0 if i%2 else .93),.003+i*.0016) for i in range(8)]+[(r*.72,.018),(r*.6,.026),(0,.026)],18),T,p,1,(.13,.13,.125),1,1.2)
# ================================================================ left box: map tube, threat scope, hull gauge, flares
LF=T_(-1,0,0);pl=part('L',(-1,0,0))
add(shell(.262,.214,.070,[(0,.010,.226,.172)]),LF,pl,0,CAST,.9,1.3);tubecrt('M',LF,0,.010,.216,.162,pl);ctlp('M',LF,0,.010,.216,.162,pl)
for a in(-1,1):
    for q in(-1,1):bumper(LF,a*.131,q*.107,pl,a,q)
# hood over the tube: a bent rubber lip that keeps the street light off the glass
b=bmesh.new();R=[]
for i in range(19):
    x=-.120+.240*i/18;k=1-(abs(x)/.120)**6;R.append([b.verts.new((x,.099+dy+.0025*k,z)) for dy,z in((-.002,.006),(-.001,.030*k+.010),(.0022,.030*k+.010),(.004,.004))])
for u,v in zip(R,R[1:]):
    for k in range(3):b.faces.new((u[k],v[k],v[k+1],u[k+1]))
bmesh.ops.recalc_face_normals(b,faces=b.faces);add(b,LF,pl,2,RUB,.8,.5)
plate(LF,0,-.0935,.150,.014,pl,GRN,.0025);decal('txt:CHART   TOKYO  1:10 000',LF,0,-.0935,.115,.0075,.0027,pl,0,GRN)
for i,(n,x) in enumerate((('zout',.088),('zin',.108))):
    p=part(n,LF@V((x,-.0935,0)));add(box(.0165,.0135,.010,.0016,2),LF@T_(x,-.0935,.006),p,2,(.045,.048,.045),1,.8);decal('key:'+('-' if i==0 else '+'),LF,x,-.0935,.012,.010,.0112,p,5,(.045,.048,.045));ctlp(n,LF,x,-.0935,.020,.018,pl,.011)
for i in range(6):add(box(.010,.0022,.003,.0005),LF@T_(-.095+.0,-.0885-.0,-.0)@T_(0,-.0024*i,0),pl,0,(.004,)*3,.6,0)
# threat scope: a tube of its own, leaning towards the pilot
RF=LF@T_(-.078,.163,-.004)@ry(5)@rx(-5);add(ring([(.050,-.060),(.0505,-.004),(.0535,.0),(.0535,.009),(.0515,.0125),(.0465,.0125),(.0435,.009),(.0425,.002)],44),RF,pl,0,CAST,1.3,1.4)
add(ring([(.0432,.0085),(.0420,.0105),(.0405,.0085),(.0400,.001)],44),RF,pl,2,RUB,.7,.2)
b=quad(.082,.082,12,12,.004);b.verts.index_update();SCR.append({'s':'T','part':pl,'n':[13,13],'p':[round(c,5) for v in b.verts for c in RF@T_(0,0,.002)@v.co]});add(b,RF@T_(0,0,.002),pl,9,(.02,)*3,.2,0);ctlp('T',RF,0,0,.09,.09,pl)
for i in range(4):a=math.radians(45+90*i);screwp(RF,.0490*math.cos(a),.0490*math.sin(a),pl,.0025,.0122)
add(box(.090,.050,.050,.006,2),LF@T_(-.078,.118,-.034),pl,0,CAST,.6,1)
# hull gauge
GF=LF@T_(.012,.150,-.004)@rx(-6);add(ring([(.0345,-.050),(.035,0),(.0365,.004),(.0355,.0085),(.0310,.0085),(.0295,.005),(.0290,.0005)],36),GF,pl,0,CAST,1.3,1.3);decal('hull',GF,0,0,.058,.058,.0012,pl,6,BLK)
P=GF@V((0,0,.003));p=part('hull',[round(v,5) for v in P],[round(v,5) for v in GF.to_3x3()@V((0,0,1))]);b=bmesh.new();b.faces.new([b.verts.new((u,v,0)) for u,v in((-.0016,-.006),(.0016,-.006),(.0013,.018),(0,.0235),(-.0013,.018))]);add(b,GF@T_(0,0,.0032),p,8,AMB,1,0,False);add(cyl(.0042,.002,14),GF@T_(0,0,.0036),p,2,(.02,)*3,1,0)
add(box(.060,.040,.040,.005,2),LF@T_(.012,.118,-.030),pl,0,CAST,.6,1)
# flares: three jewels and their key
FF=LF@T_(.088,.132,-.002);add(box(.066,.046,.034,.004,2),FF@T_(0,-.004,-.017),pl,0,GRN,1,1.2);decal('txt:FLARES',FF,0,-.0195,.040,.0085,.0006,pl,0,GRN)
for i in range(3):
    add(ring([(.0088,0),(.0088,.003),(.0070,.0042),(.0064,.002)],18),FF@T_(-.021+.021*i,.004,0),pl,1,(.16,.16,.15),1,.6);num(i+1,lambda:add(cyl(.0064,.006,14,.0042,.0015),FF@T_(-.021+.021*i,.004,.003),pl,10,(.75,.30,.04),1,0))
# master caution, master warning: engraved caps that light
add(box(.082,.030,.034,.004,2),LF@T_(.088,.1755,-.019),pl,0,CAST,1,1.2)
for n,x,t in(('mc',.069,'MASTER CAUTION'),('mw',.107,'MASTER WARNING')):
    p=part(n,LF@V((x,.1755,0)));add(rframe(.036,.0245,.032,.0205,.004,.003,.003,3),LF@T_(x,.1755,-.001),pl,1,(.06,.062,.06),1,1);add(box(.0305,.019,.008,.0016,2),LF@T_(x,.1755,.001),p,2,(.05,.05,.046),1.5,.5);decal('cap:'+t,LF,x,.1755,.029,.0175,.0052,p,5,(.05,.05,.046))
ctlp('mc',LF,.088,.1755,.08,.03,pl)
for x,y in((-.108,-.107),(.040,-.107)):plug(LF@T_(x,y,-.030)@rx(90),0,0,pl)
cable([(-1.108,-.128,-.030),(-1.112,-.190,-.036),(-1.150,-.260,-.05),(-1.22,-.36,-.06)],.0075,pl);cable([(-.960,-.128,-.030),(-.955,-.175,-.034),(-.985,-.25,-.05),(-1.02,-.36,-.06)],.0055,pl,(.05,.045,.03))
cable([(-1.128,.150,-.035),(-1.165,.165,-.05),(-1.20,.12,-.07),(-1.30,.06,-.09)],.0050,pl)
add(tube([(-1.12,-.02,-.055),(-1.25,-.06,-.075),(-1.42,-.12,-.10)],.016,14),M(),pl,1,(.10,.105,.10),.6,1.2)   # the arm it hangs on
# ================================================================ right box: weapon drum, name roll, counter, keys, master arm
RO=T_(1,0,0);pr=part('R',(1,0,0));WX,WY,WW,WH=0,.048,.226,.092
add(shell(.270,.214,.085,[(WX,WY,WW,WH),(-.052,-.0215,.128,.0225),(.0915,-.0235,.050,.0305)]),RO,pr,0,CAST,.9,1.3)
add(rframe(WW+.020,WH+.018,WW-.004,WH-.004,.009,.010,.010,6),RO@T_(WX,WY,-.0005),pr,0,CAST,1.4,1.5)
for a in(-1,-.33,.33,1):
    for q in(-1,1):screwp(RO,WX+a*(WW/2+.002),WY+q*(WH/2+.0035),pr,.0024,.0082)
for a in(-1,1):
    for q in(-1,1):bumper(RO,a*.135,q*.107,pr,a,q)
for x,w,h in((-.052,.128,.0225),(.0915,.050,.0305)):add(rframe(w+.011,h+.010,w-.001,h-.001,.005,.004,.003,4),RO@T_(x,-.0215 if x<0 else -.0235,-.0005),pr,1,(.055,.057,.055),1.3,1.2)
# inside of the bay: black walls and the lamp rail
b=box(.250,.120,.13,0);bmesh.ops.delete(b,geom=[f for f in b.faces if f.normal.z>.5],context='FACES');bmesh.ops.reverse_faces(b,faces=b.faces);add(b,RO@T_(WX,WY,-.083),pr,0,DRK,.3,0)
ctlp('bay',RO,WX,WY,WW,WH,pr,.004)
# readiness bar: ten lamps between bay and counter
for i in range(10):
    num(i+1,lambda:add(box(.0095,.0050,.004,.0008,1),RO@T_(-.111+.0131*i,-.0420,.0016),pr,10,(.10,.55,.20) if i<5 else (.75,.38,.03) if i<8 else (.75,.05,.02),1,0))
add(box(.134,.0088,.0016,.0006),RO@T_(-.052,-.0420,.0003),pr,0,DRK,.8,.5)
# amber jewel: empty
jw=part('empty',RO@V((.050,-.0215,0)));add(ring([(.0080,0),(.0080,.003),(.0064,.0042),(.0058,.002)],18),RO@T_(.0395,-.0215,0),pr,1,(.16,.16,.15),1,.6);add(cyl(.0058,.006,14,.0038,.0015),RO@T_(.0395,-.0215,.003),jw,5,AMB,1,0)
# five big keys: travel, print and lamp of their own
for i in range(5):
    x=-.108+.0388*i;p=part('k%d'%(i+1),RO@V((x,-.073,0)));add(rframe(.0370,.0400,.0320,.0350,.0050,.004,.004,3),RO@T_(x,-.0735,0),pr,1,(.060,.062,.060),1,1);add(box(.0305,.0335,.016,.0032,3),RO@T_(x,-.0735,.005),p,2,(.050,.053,.050),1.5,.9);decal('wep:%d'%(i+1),RO,x,-.0735,.0262,.0290,.01315,p,5,(.050,.053,.050));ctlp('k%d'%(i+1),RO,x,-.0735,.038,.042,pr,.012)
# master arm under its red guard
AX=.1105;plate(RO,AX,-.0735,.040,.044,pr,YEL,.002,False)
for i in range(6):add(quad(.0042,.050),RO@T_(AX-.020+.008*i,-.0735,.0022)@rz(-35)@M.Scale(.55,4),pr,0,(.01,)*3,1,0,False)
ar=part('arm',RO@V((AX,-.0735,.004)),(1,0,0));add(cyl(.0060,.004,8),RO@T_(AX,-.0735,.004),pr,1,ALU);add(tube([(0,0,0),(0,0,.010),(0,0,.015),(0,0,.0165)],[.0022,.0030,.0030,.0018],8),RO@T_(AX,-.0735,.005),ar,1,ALU)
gd=part('guard',RO@V((AX,-.0540,.004)),(1,0,0));b=box(.026,.036,.020,.004,3);bmesh.ops.delete(b,geom=[f for f in b.faces if f.normal.z<-.9],context='FACES');add(b,RO@T_(AX,-.0735,.013),gd,2,RED,1.2,1.1);add(cyl(.0030,.032,10),RO@T_(AX,-.0540,.005)@ry(90),gd,1,ALU,1,.5);decal('txt:ARM',RO,AX,-.0735,.021,.010,.0233,gd,2,RED);ctlp('arm',RO,AX,-.0735,.042,.048,pr,.02)
decal('txt:MASTER',RO,AX,-.0475,.030,.0055,.0006,pr,0,CAST);decal('tape',RO,-.076,.1005,.082,.0125,.0008,pr,3,(.60,.55,.42),1.2)
for x,y in((-.060,-.107),(.105,-.107)):plug(RO@T_(x,y,-.032)@rx(90),0,0,pr)
cable([(1.105,-.128,-.032),(1.110,-.190,-.036),(1.150,-.260,-.05),(1.22,-.36,-.06)],.0075,pr);cable([(.940,-.128,-.032),(.938,-.18,-.034),(.97,-.25,-.05),(1.02,-.36,-.06)],.0055,pr,(.05,.045,.03))
add(tube([(1.12,-.02,-.055),(1.25,-.06,-.075),(1.42,-.12,-.10)],.016,14),M(),pr,1,(.10,.105,.10),.6,1.2)
# hinge block for the target screen
for s in(-1,1):add(box(.018,.026,.030,.003,2),RO@T_(.045+s*.064,.112,-.020),pr,0,CAST,1,1.2);add(cyl(.0055,.026,12),RO@T_(.045+s*.064,.120,-.016)@ry(90),pr,1,ALU,1,.6)
# ---------------------------------------------------------------- the target screen, on its own at bake time
TO=T_(1,.5,0);tv=part('tv',TO@V((0,0,-.016)),(1,0,0));add(shell(.176,.144,.055,[(0,.074,.150,.118)],.003),TO@T_(0,.074,0)@T_(0,-.0,0) if 0 else TO@T_(0,.074,0),tv,0,CAST,.9,1.3) if 0 else None
TC=TO@T_(0,.076,0);add(shell(.176,.144,.050,[(0,.002,.148,.116)]),TC,tv,0,CAST,.9,1.3);tubecrt('S',TC,0,.002,.140,.108,tv,.012);ctlp('S',TC,0,.002,.140,.108,tv)
add(box(.110,.012,.018,.003,2),TO@T_(0,.000,-.016),tv,0,CAST,1,1);decal('txt:TADS',TC,-.060,-.0655,.022,.0055,.0006,tv,0,CAST)
lt=part('tally',TC@V((.066,-.0655,0)));add(cyl(.0036,.004,12,.0026,.0008),TC@T_(.068,-.0655,.001),lt,5,(.8,.05,.03),1,0)
for a in(-1,1):add(tube([(a*.088,-.045,-.012),(a*.102,-.040,-.010),(a*.102,.040,-.010),(a*.088,.045,-.012)],.0042,9),TC,tv,1,(.12,.12,.115),1,1.2)
# ================================================================ the drum: five trays, each baked in a bay of its own
TR=[];LAMPX=[]
for i in range(5):
    F=T_(2+.5*i,0,0);p=part('t%d'%(i+1),(2+.5*i,0,0));TR.append((F,p));LAMPX.append(2+.5*i);add(box(.236,.0885,.006,.002,2),F@T_(0,0,-.003),p,0,(.030,.032,.030),.8,1)
    for a in(-1,1):screwp(F,a*.110,-.036,p,.003,0);screwp(F,a*.110,.036,p,.003,0)
# 1: the chain gun from its left side, belt feeding from the left
F,p=TR[0];G=F@T_(0,-.004,.017);add(box(.066,.036,.026,.004,3),G@T_(-.040,0,0),p,1,STL,1.4,1.2);add(box(.030,.014,.030,.003,2),G@T_(-.050,.022,.0),p,1,(.10,.105,.10),1.2,1);add(cyl(.0125,.030,20,None,.002),G@T_(-.052,-.020,.004)@ry(90),p,1,(.09,.095,.09),1.2,1)
add(cyl(.0100,.030,20,None,.002),G@T_(.006,0,0)@ry(90),p,1,STL,1.2,1.2);add(ring([(.0075,0),(.0085,.002)]+[(.0085-(i%2)*.002,.004+i*.0025) for i in range(10)]+[(.0070,.031)],18),G@T_(.018,0,0)@ry(90),p,1,(.13,.13,.135),1.2,1)
add(tube([(.045,0,0),(.055,0,0),(.095,0,0)],[.0062,.0056,.0050],16),G,p,11,(.15,.15,.16),1.2,.8);add(ring([(.0050,0),(.0078,.001),(.0078,.006),(.0055,.0072),(.0078,.0084),(.0078,.0134),(.0055,.0146),(.0074,.0158),(.0070,.021),(.0035,.021)],16),G@T_(.090,0,0)@ry(90),p,11,(.13,.13,.14),1.2,1)
for x in(-.062,-.020):add(box(.006,.030,.034,.0015,2),F@T_(x,-.006,.012),p,0,OLV,1,1.2)
for x in(-.056,-.046,-.036,-.026):add(cyl(.0024,.0025,6),G@T_(x,.006,.0136),p,1,(.2,.2,.19),1,.5)
bt=part('belt',(2,0,0))
for i in range(6):
    T=F@T_(-.111+.0098*i,.0245,.020);add(cyl(.0038,.020,10),T@rx(90),bt,1,BRS,1,.6);add(cyl(.0038,.009,10,.0012),T@T_(0,.0,0)@rx(90)@T_(0,0,.0145),bt,2,(.30,.05,.03),1,.3)
add(box(.014,.040,.022,.003,2),F@T_(-.0535,.026,.020),p,1,(.09,.095,.09),1,1.2)
# 2: two pods of nineteen
hexes=[(q+r/2,r*.866) for r in range(-2,3) for q in range(max(-2,-r-2),min(2,-r+2)+1)];F,p=TR[1];o=sorted(range(19),key=lambda i:-(hexes[i][0]**2+hexes[i][1]**2))
for s in(-1,1):
    G=F@T_(s*.054,0,.006)@ry(-s*9);add(ring([(.0425,-.004),(.0425,.024),(.0405,.0265),(.0,.0265)],40),G,p,0,OLV,1,1.4)
    for k,i in enumerate(o):
        x,y=hexes[i];x*=.0163;y*=.0163;add(ring([(.0070,0),(.0070,.0022),(.0060,.0026),(.0055,.0004)],12),G@T_(x,y,.0262),p,1,(.12,.12,.115),1,1);add(quad(.0100,.0100),G@T_(x,y,.02665),p,0,(.002,)*3,.5,0,False)
        n=(19-k)*2-(1 if s<0 else 0);num(n,lambda:(add(cyl(.0052,.009,12),G@T_(x,y,.0300),p,1,(.32,.31,.24),1,.8),add(cyl(.0052,.0085,12,.0012),G@T_(x,y,.0385),p,1,(.50,.30,.03),1,.8)))
# 3: Hellfires on their rails, eight
F,p=TR[2]
for r in range(4):
    y=.033-.022*r;add(box(.222,.0045,.008,.001),F@T_(0,y-.0088,.006),p,1,(.11,.115,.11),1,1.2)
    for s in(-1,1):
        n=8-(r*2+(0 if s>0 else 1));T=F@T_(s*.054,y,.0115)@ry(90)
        def ms():
            add(cyl(.0072,.066,16),T@T_(0,0,-.012),p,1,(.085,.092,.062),1.2,.8);add(tube([(0,0,.021),(0,0,.030),(0,0,.036),(0,0,.040)],[.0072,.0068,.0050,.0022],16),T,p,1,(.05,.055,.075),1.2,.2)
            for z,c in((-.030,(.55,.36,.02)),(.010,(.55,.36,.02)),(.018,(.40,.10,.03))):add(ring([(.00735,z),(.00735,z+.0032)],16),T,p,1,c,1,.6)
            for a in(45,135,225,315):add(box(.0065,.0008,.014,0),T@rz(a)@T_(.0098,0,-.036),p,1,(.07,.075,.055),1,1);add(box(.0040,.0008,.007,0),T@rz(a)@T_(.0085,0,.008),p,1,(.07,.075,.055),1,1)
        num(n,ms)
# 4: fourteen tins of nails
F,p=TR[3];add(box(.214,.080,.010,.002),F@T_(0,0,.004),p,0,(.10,.055,.022),1,1)
for i in range(14):
    x=(-.0885+.0295*(i%7));y=.0195-.039*(i//7);add(ring([(.0137,.009),(.0137,.0125),(.0122,.0125),(.0122,.0092),(0,.0092)],20),F@T_(x,y,0),p,0,(.03,.02,.012),1,.4)
    num(14-i,lambda:(add(ring([(.0116,.009),(.0116,.030),(.0120,.031),(.0120,.0325),(.0108,.0325),(.0105,.0312),(0,.0312)],20),F@T_(x,y,0),p,1,(.34,.34,.32),1,1),decal('tin',F,x,y,.0150,.0150,.0314,p,1,(.34,.34,.32))))
# 5: six festival shells in a cedar rack
F,p=TR[4]
for y in(-.026,.026):add(box(.226,.010,.030,.002,2),F@T_(0,y,.015),p,3,(.20,.105,.045),1,.8)
for i in range(6):
    x=-.0925+.037*i;b=bmesh.new();bmesh.ops.create_uvsphere(b,u_segments=20,v_segments=12,radius=.0168);b.normal_update()
    num(6-i,lambda:(add(b,F@T_(x,0,.024),p,3,lambda q,x=x:(.46,.03,.03) if abs((F.inverted()@q).y)<.0048 else (.50,.40,.24),1.2,.3),decal('hana',F,x,0,.0175,.0175,.0412,p,3,(.50,.40,.24)),add(tube([(0,.016,0),(.002,.022,.002),(-.001,.027,.004)],.0014,6),F@T_(x,0,.024),p,3,(.60,.52,.35),1,0)))
# ---------------------------------------------------------------- name roll (five faces) and the two counter wheels (twelve)
def prism(n,face,width,name,at,pr_,off=0):
    a=face/2/math.tan(math.pi/n);F=T_(*at);p=part(name,at,(1,0,0))
    for i in range(n):
        T=F@rx(-360/n*i)@T_(0,0,a);add(quad(width,face),T,p,6,(.012,.012,.012),.8,0,False);decal(pr_(i),T,0,0,width*.97,face*.96,.0002,p,6,(.012,)*3)
    PARTS[-1]['r']=round(a,5);return p
prism(5,.0225,.126,'name',(5,0,0),lambda i:'name:%d'%(i+1));dg=lambda i:'dig:%s'%('0123456789'[i] if i<10 else ' ' if i==10 else '∞')
prism(12,.0295,.0235,'d10',(5,.3,0),dg);prism(12,.0295,.0235,'d1',(5,-.3,0),dg)
# ================================================================ the chin gun, seen from above and behind; and its spent cases
CO=T_(0,-1.2,0);gb=part('gun',(0,-1.2,0));gm=part('brl',(0,-1.2,0));up=CO
add(box(.110,.080,.20,.012,3),CO@T_(0,-.004,.09),gb,0,OLV,.7,1.3);add(box(.050,.030,.16,.006,2),CO@T_(.0,.046,.08),gb,1,(.10,.105,.10),.8,1.3);add(tube([(-.055,.02,.10),(-.09,.03,.08),(-.14,.0,.10),(-.2,-.08,.14)],[.030,.030,.032,.034],16),CO,gb,1,(.08,.085,.08),.6,1.2)
for i in range(8):add(box(.034,.006,.008,.001),CO@T_(0,.062,.012+.018*i),gb,1,(.07,.072,.07),1,1.2)
add(cyl(.034,.05,24,None,.004),CO@T_(0,0,-.025)@rx(0),gb,1,STL,.9,1.3)
add(ring([(.026,0),(.030,-.006)]+[(.030-(i%2)*.006,-.012-i*.008) for i in range(12)]+[(.024,-.115)],24),CO@T_(0,0,-.04),gm,1,(.13,.135,.14),.9,1.3)
add(tube([(0,0,-.14),(0,0,-.20),(0,0,-.40),(0,0,-.52)],[.0215,.0205,.0185,.0180],22),CO,gm,11,(.14,.145,.155),1,.9)
add(ring([(.0180,.0),(.0285,-.004),(.0285,-.022),(.0200,-.026),(.0285,-.030),(.0285,-.048),(.0200,-.052),(.0285,-.056),(.0270,-.078),(.0130,-.080),(.0120,-.04)],24),CO@T_(0,0,-.50),gm,11,(.12,.125,.135),1.2,1.2)
for i in range(6):
    q=(.4+.12*i,-1.2,0);p=part('c%d'%i,q,(0,0,1));T=T_(*q);add(cyl(.0085,.052,12,.0085,0),T,p,1,BRS,.8,.5);add(cyl(.0088,.004,12),T@T_(0,0,-.026),p,1,(.30,.19,.05),.8,.5)
# ================================================================ export and bake, borrowed
TAIL=TAIL.replace("pit.bin","rig.bin").replace("rec['x']=0;","rec['x']=np.array([ORD.get(i,0) for i in range(nf)],np.uint8)[ls];").replace("rec['k'].tobytes()+rec['m'].tobytes()","rec['k'].tobytes()+rec['m'].tobytes()+rec['x'].tobytes()").replace("rd=lambda p:{","rd=lambda p:{**({'r':p['r']} if 'r' in p else {}),")
i=TAIL.index("for s,c in((-1,(1,0,0))");j=TAIL.index("def bake(");LIT='''
for ox,oy in((-1,0),(1,0),(1,.55),(0,-1.2),(5,0),(5,.3),(5,-.3),(.7,-1.2)):
    for s,c in((-1,(1,0,0)),(1,(0,1,0))):lamp((ox+s*.42,oy+.22,.34),(ox,oy,-.02),.34,.40,c,1.9);lamp((ox+s*.10,oy+.45,.10),(ox,oy,0),.2,.3,c,.7)
    lamp((ox,oy+.16,.16),(ox,oy,0),.20,.02,(0,0,1),.20)
for x in LAMPX:
    lamp((x,.070,.052),(x,-.01,0),.21,.012,(0,0,1),.12)
    for s,c in((-1,(1,0,0)),(1,(0,1,0))):lamp((x+s*.16,.05,.24),(x,0,0),.12,.14,c,.42)
'''
exec(TAIL[:i]+LIT+TAIL[j:])
