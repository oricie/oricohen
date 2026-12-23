# python tools/pit.py <workdir> [spp]   (bpy 5) -> assets/pit.bin, pit-c.webp (paint), pit-l.webp (baked light: r from the left windows, g from the right, b panel lamps)
# The front office of the AH-64A as the pilot sees it. Game axes: x right, y up, z back, metres, eye at 0. Everything is one mesh; moving parts carry a part number.
import bpy,bmesh,json,math,sys,struct,os,numpy as np
from mathutils import Matrix as M,Vector as V,noise
OUT=sys.argv[1];SPP=int(sys.argv[2]) if len(sys.argv)>2 else 64;ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));rng=np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
VS,FS,FA=[],[],[]            # vertices, faces, per face (part, mat, density, colour, wear, smooth)
PARTS=[{'n':'fix','p':[0,0,0],'a':[0,1,0]}];DEC=[];CTL=[]
# materials seen by the page: 0 crinkle paint, 1 bare metal, 2 rubber/plastic, 3 cloth, 4 leather, 5 lamp, 6 printed face, 7 attitude ball, 8 needle
BLK=(.022,.024,.024);PAN=(.034,.038,.036);GRN=(.060,.068,.052);ALU=(.30,.30,.29);RUB=(.014,.014,.015);NOM=(.062,.078,.044);LEA=(.040,.038,.034);SHIELD=(.020,.021,.021);RED=(.42,.028,.018);OD=(.085,.095,.055);WHT=(.62,.61,.56);YEL=(.55,.36,.03)
def part(n,p,a=(0,0,1)):PARTS.append({'n':n,'p':list(p),'a':list(a)});return len(PARTS)-1
def add(bm,T=M(),p=0,m=0,c=BLK,d=1.,w=1.,s=True):
    o=len(VS);bm.verts.index_update()
    for v in bm.verts:VS.append(T@v.co)
    for f in bm.faces:FS.append([o+v.index for v in f.verts]);FA.append((p,m,d,c(T@f.calc_center_median()) if callable(c) else c,w,s))
    bm.free();return o
def box(sx,sy,sz,bev=.002,seg=1):
    b=bmesh.new();bmesh.ops.create_cube(b,size=1);bmesh.ops.scale(b,vec=(sx,sy,sz),verts=b.verts);b.normal_update()
    if bev:bmesh.ops.bevel(b,geom=b.edges[:],offset=bev,segments=seg,affect='EDGES',profile=.6)
    if max(sx,sy,sz)<.07 and sz<=min(sx,sy)*1.01:bot(b)
    return b
def bot(b):   # the underside of small things is never seen
    z=min(v.co.z for v in b.verts);bmesh.ops.delete(b,geom=[f for f in b.faces if f.normal.z<-.9 and f.calc_center_median().z<z+1e-5],context='FACES')
def cyl(r,h,n=20,r2=None,bev=0): # along z
    b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h)
    if bev:bmesh.ops.bevel(b,geom=[e for e in b.edges if len(e.link_faces)==2 and any(len(f.verts)>4 for f in e.link_faces) and (e.verts[0].co.z+e.verts[1].co.z)>0],offset=bev,segments=1,affect='EDGES')
    b.normal_update();bot(b);return b
def ring(prof,n=40): # revolve (r,z) profile about z
    b=bmesh.new();R=[[b.verts.new((r*math.cos(a),r*math.sin(a),z)) for r,z in prof] for a in [i/n*math.tau for i in range(n)]]
    for i in range(n):
        for j in range(len(prof)-1):b.faces.new((R[i][j],R[(i+1)%n][j],R[(i+1)%n][j+1],R[i][j+1]))
    return b
def rframe(w,h,iw,ih,z,r=.012,ir=.016,k=6): # rounded rectangular bezel: outer skirt, face, sloped inner lip
    def loop(W,H,R,Z):
        o=[]
        for cx,cy,a0 in((W/2-R,H/2-R,0),(-W/2+R,H/2-R,90),(-W/2+R,-H/2+R,180),(W/2-R,-H/2+R,270)):
            for i in range(k+1):a=math.radians(a0+90*i/k);o.append((cx+R*math.cos(a),cy+R*math.sin(a),Z))
        return o
    L=[loop(w,h,r,0),loop(w,h,r,z-.002),loop(w-.004,h-.004,r-.002,z),loop(iw+.006,ih+.006,ir+.003,z),loop(iw,ih,ir,z-.002),loop(iw-.004,ih-.004,ir-.002,.001)]
    b=bmesh.new();Q=[[b.verts.new(p) for p in l] for l in L];n=len(Q[0])
    for a,c in zip(Q,Q[1:]):
        for i in range(n):b.faces.new((a[i],a[(i+1)%n],c[(i+1)%n],c[i]))
    return b
def tube(pts,rad,n=10,cap=True): # swept tube with changing radius
    b=bmesh.new();pts=[V(p) for p in pts];R=[];up=V((0,1,.01))
    for i,p in enumerate(pts):
        d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized();x=d.cross(up);x=x.normalized() if x.length>.05 else V((1,0,0));y=x.cross(d);r=rad[i] if hasattr(rad,'__len__') else rad
        R.append([b.verts.new(p+x*math.cos(a)*r+y*math.sin(a)*r) for a in [k/n*math.tau for k in range(n)]])
    for a,c in zip(R,R[1:]):
        for k in range(n):b.faces.new((a[k],a[(k+1)%n],c[(k+1)%n],c[k]))
    if cap:b.faces.new(R[0][::-1]);b.faces.new(R[-1])
    bmesh.ops.recalc_face_normals(b,faces=b.faces);return b
def quad(w,h,nx=1,ny=1,bulge=0):
    b=bmesh.new();g=[[b.verts.new((w*(i/nx-.5),h*(j/ny-.5),bulge*(1-(2*i/nx-1)**2)*(1-(2*j/ny-1)**2))) for i in range(nx+1)] for j in range(ny+1)]
    for j in range(ny):
        for i in range(nx):b.faces.new((g[j][i],g[j][i+1],g[j+1][i+1],g[j+1][i]))
    return b
def frame(o,yaw=0,tilt=0):return M.Translation(V(o))@M.Rotation(math.radians(yaw),4,'Y')@M.Rotation(math.radians(tilt),4,'X')
T_=lambda x,y,z=0:M.Translation((x,y,z))
def decal(name,F,x,y,w,h,z=.0007,p=0,m=0,c=PAN,rot=0):
    T=F@T_(x,y,z)@M.Rotation(math.radians(rot),4,'Z');o=add(quad(w,h),T,p,m,c,1.4,0,False);DEC.append({'n':name,'v':o,'w':w,'h':h})
def ctl(name,F,x,y,w,h,z=.01):CTL.append({'n':name,'c':[round(v,4) for v in F@V((x,y,z))],'x':[round(v,4) for v in (F.to_3x3()@V((w/2,0,0)))],'y':[round(v,4) for v in (F.to_3x3()@V((0,h/2,0)))]})
def screw(F,x,y,r=.0032,z=0):
    add(cyl(r,.0016,7,r*.8),F@T_(x,y,z+.0008),0,1,(.10,.10,.095),1,0);add(quad(r*1.5,.0007),F@T_(x,y,z+.0018)@M.Rotation(rng.uniform(0,3),4,'Z'),0,0,(.004,)*3,1,0,False)
def panel(F,x,y,w,h,c=PAN,t=.004,scr=True):
    add(box(w,h,t,.0012),F@T_(x,y,t/2),0,0,c)
    if scr:
        for a in(-1,1):
            for b in(-1,1):screw(F,x+a*(w/2-.006),y+b*(h/2-.006),z=t)
def knob(F,x,y,r=.009,h=.014,p=0,z=.004,c=RUB):
    b=cyl(r,h,14,r*.86,.0012);add(b,F@T_(x,y,z+h/2),p,2,c,1,.6)
    add(ring([(r*1.25,0),(r*1.25,.002),(r,.0025)],14),F@T_(x,y,z),p,0,BLK);add(quad(.0016,r*.9),F@T_(x,y+r*.42,z+h+.0004),p,2,WHT,1,0,False)
def toggle(F,x,y,p=0,z=.004,L=.017,tilt=-22,c=ALU):
    add(cyl(.0065,.0025,6),F@T_(x,y,z+.0012),0,1,(.13,.13,.12));add(cyl(.0045,.004,8),F@T_(x,y,z+.003),0,1,ALU)
    T=F@T_(x,y,z+.004)@M.Rotation(math.radians(tilt),4,'X');add(cyl(.0017,L*.7,6),T@T_(0,0,L*.35),p,1,c);add(tube([(0,0,L*.55),(0,0,L*.7),(0,0,L*.95),(0,0,L)],[.0022,.0034,.0034,.0018],8),T,p,1,c)
def dial(name,F,x,y,r,needles,z=.004):
    add(ring([(r*1.17,0),(r*1.17,.006),(r*1.12,.0085),(r*1.03,.0085),(r*.985,.006),(r*.98,.001)],34),F@T_(x,y,z),0,0,BLK,1.2)
    for i in range(4):a=math.radians(45+90*i);screw(F,x+r*1.22*math.cos(a),y+r*1.22*math.sin(a),.0028,z)
    decal('dial:'+name,F,x,y,r*2,r*2,z+.0012,0,6,BLK)
    for i,(n,l,wd,col) in enumerate(needles):
        P=F@V((x,y,z+.003+i*.0012));p=part(n,[round(v,5) for v in P],[round(v,5) for v in F.to_3x3()@V((0,0,1))])
        b=bmesh.new();q=[(-wd,-l*.22*r),(wd,-l*.22*r),(wd*.8,l*r*.8),(0,l*r),(-wd*.8,l*r*.8)];vs=[b.verts.new((u,v,0)) for u,v in q];b.faces.new(vs);add(b,F@T_(x,y,z+.003+i*.0012),p,8,col,1,0,False);add(cyl(.0042-.001*i,.0016,14),F@T_(x,y,z+.0035+i*.0012),p,2,(.02,.02,.02),1,0)
SCR=[]
def crt(slot,F,x,y,w,h,keys=True):
    bw=.017;add(rframe(w+bw*2,h+bw*2+.006,w,h,.016),F@T_(x,y-.002,.004),0,0,BLK,1.2,1.2)
    b=quad(w,h,12,10,.0035);o=len(SCR);T=F@T_(x,y,.0052);b.verts.index_update()
    SCR.append({'s':slot,'n':[13,11],'p':[round(c,5) for v in b.verts for c in T@v.co],'c':[round(v,5) for v in T@V((0,0,0))]});add(b,T,0,9,(.02,.03,.02),.3,0)
    ctl(slot,F,x,y,w,h,.008)
    if keys:
        for i in range(5):
            for s in(-1,1):add(box(.0075,.011,.005,.001,1),F@T_(x+s*(w/2+bw*.52),y+h*(.36-.18*i),.0215),0,2,(.045,.047,.044),1,.8)
        for i in range(5):add(box(.013,.007,.005,.001,1),F@T_(x+w*(-.32+.16*i),y-h/2-bw*.62,.0215),0,2,(.045,.047,.044),1,.8)
    for a in(-1,1):
        for q in(-1,1):screw(F,x+a*(w/2+bw*.55),y-.002+q*(h/2+bw*.72),.0026,.0202)
# ---------------------------------------------------------------- the panel
C=frame((0,-.308,-.705),0,-13);HW=.408
L=frame((-HW,-.308,-.705),24,0)@M.Rotation(math.radians(-13),4,'X');R=frame((HW,-.308,-.705),-24,0)@M.Rotation(math.radians(-13),4,'X')
add(box(HW*2+.01,.36,.012,0),C@T_(0,-.08,-.007),0,0,GRN,1);add(box(.66,.36,.012,0),L@T_(-.33,-.08,-.007),0,0,GRN,.8);add(box(.66,.36,.012,0),R@T_(.33,-.08,-.007),0,0,GRN,.8)
panel(C,0,-.008,.352,.285);crt('A',C,0,-.003,.296,.220)
for s,F,k in((-1,'B',0),(1,'C',0)):
    panel(C,s*.290,.026,.222,.216);crt(F,C,s*.290,.029,.188,.156)
# under the left screen the caution lights, under the right the master arm and the light knob
panel(C,-.290,-.112,.222,.056);crt_l=C@T_(-.290,-.110,.0062);b=quad(.200,.046);b.verts.index_update()
SCR.append({'s':'L','n':[2,2],'p':[round(c,5) for v in b.verts for c in crt_l@v.co],'c':[round(v,5) for v in crt_l@V((0,0,0))]});b.free()
for i in range(5):
    for j in range(3):add(rframe(.0395,.0150,.0365,.0122,.004,.002,.0015,1),C@T_(-.290+(i-2)*.0402,-.110+(j-1)*.0154,.004),0,2,BLK,.8,0)
panel(C,.290,-.114,.222,.060,GRN);DY=.016;G_=C@T_(.232,-.105,.004)
add(box(.042,.050,.003,.001),G_,0,0,(.30,.20,.015),1,1.4);toggle(C,.232,-.112,part('arm',C@V((.232,-.112,.008)),C.to_3x3()@V((1,0,0))),.0055,.021)
gp=part('guard',C@V((.232,-.084,.013)),C.to_3x3()@V((1,0,0)))
for s in(-1,1):add(box(.0022,.036,.022,.0008,1),C@T_(.232+s*.0115,-.104,.0185),gp,2,RED,1.3,1.5)
add(box(.025,.026,.0022,.0008,1),C@T_(.232,-.109,.029),gp,2,RED,1.3,1.5);add(box(.025,.012,.0022,.0008,1),C@T_(.232,-.090,.0268)@M.Rotation(math.radians(-22),4,'X'),gp,2,RED,1.3,1.5);add(cyl(.0025,.03,10),C@T_(.232,-.084,.013)@M.Rotation(math.pi/2,4,'Y'),0,1,ALU)
decal('txt:MASTER ARM',C,.232,-.1355,.048,.0085,.0045);ctl('arm',C,.232,-.108,.056,.062,.025)
for i,(n,t) in enumerate((('zoom','MAP'),('swap','PAGE'),('light','LIGHT'))):
    x=.282+i*.040;kp=part(n,C@V((x,-.106,.01)),C.to_3x3()@V((0,0,1)));knob(C,x,-.106,.0118,.016,kp);decal('txt:'+t,C,x,-.1335,.034,.0085,.0045);ctl(n,C,x,-.110,.039,.058,.015)
# wings: attitude, speed, height on the left; threat scope, torque, engine on the right; a third column for wide screens
panel(L,-.086,.030,.160,.166);panel(L,-.086,-.112,.160,.108);panel(L,-.228,.030,.118,.166);panel(L,-.228,-.112,.118,.108);panel(L,-.352,.030,.118,.166);panel(L,-.36,-.120,.13,.124,GRN)
panel(R,.086,.030,.160,.166);panel(R,.086,-.112,.160,.108);panel(R,.228,.030,.118,.166);panel(R,.228,-.112,.118,.108);panel(R,.352,.030,.118,.166);panel(R,.36,-.120,.13,.124,GRN)
bx,by,br=-.086,.034,.056;add(ring([(br*1.2,0),(br*1.2,.010),(br*1.13,.014),(br*1.02,.014),(br*.97,.009),(br*.95,.0)],36),L@T_(bx,by,.004),0,0,BLK,1.2)
bp=part('ball',L@V((bx,by,-.030)),L.to_3x3()@V((0,0,1)));b=bmesh.new();bmesh.ops.create_uvsphere(b,u_segments=28,v_segments=18,radius=.050);bmesh.ops.delete(b,geom=[v for v in b.verts if v.co.z<.004],context='VERTS');add(b,L@T_(bx,by,-.030)@M.Diagonal((1.12,1.12,.80,1)),bp,7,(.05,)*3,.6,0)
add(box(.030,.0026,.001,0),L@T_(bx-.026,by,.0165),0,8,YEL,1,0);add(box(.030,.0026,.001,0),L@T_(bx+.026,by,.0165),0,8,YEL,1,0);add(cyl(.0026,.001,12),L@T_(bx,by,.0165),0,8,YEL,1,0)
for s in(-1,1):screw(L,bx+s*.066,by-.064,.0032,.004);screw(L,bx+s*.066,by+.064,.0032,.004)
decal('txt:ATTITUDE',L,bx,by-.0745,.05,.0075,.0045)
W=(.75,.72,.62);OR=(.85,.30,.03)
dial('speed',L,-.228,.040,.044,[('speed',.80,.0017,W)]);gb=part('gear',L@V((-.228,.040,.0065)),L.to_3x3()@V((0,0,1)));b=bmesh.new();b.faces.new([b.verts.new(q) for q in((-.0042,.0432,0),(0,.0335,0),(.0042,.0432,0))]);add(b,L@T_(-.228,.040,.0068),gb,8,(1.,.40,.03),1,0,False);dial('alt',L,-.086,-.101,.044,[('alt1',.52,.0030,W),('alt2',.82,.0016,W)])
ro=(.086,.034);r=.058;add(ring([(r*1.2,0),(r*1.2,.012),(r*1.12,.016),(r*1.0,.016),(r*.96,.010),(r*.95,.001)],36),R@T_(*ro,.004),0,0,BLK,1.2)
b=quad(r*2,r*2,8,8,.004);b.verts.index_update();T=R@T_(*ro,.0065);SCR.append({'s':'T','n':[9,9],'p':[round(c,5) for v in b.verts for c in T@v.co],'c':[round(v,5) for v in T@V((0,0,0))]});add(b,T,0,9,(.02,.03,.02),.3,0);ctl('T',R,*ro,r*2,r*2,.01)
decal('txt:THREAT',R,.086,-.0425,.05,.0085,.0045);knob(R,.145,-.036,.006,.010);knob(R,.027,-.036,.006,.010)
dial('torque',R,.086,-.101,.044,[('tq1',.80,.0020,W),('tq2',.62,.0016,OR)]);dial('engine',R,.228,.040,.044,[('hull',.80,.0019,W)])
dial('rotor',R,.352,.040,.040,[('nr',.80,.0016,W)]);dial('clock',L,-.352,.040,.040,[('hr',.5,.0024,W),('mn',.8,.0014,W)])
for F,s in((L,-1),(R,1)):
    for j in range(2):
        for i in range(3):toggle(F,s*(.325+.035*i),-.098-.045*j,0,.004,.016,-22 if (i+j)%3 else 22);decal('txt:'+['HYD','ANTI ICE','GEN 1','GEN 2','PITOT','FUEL'][i+3*j],F,s*(.325+.035*i),-.118-.045*j,.026,.006,.0045)
    if s<0:
        for i in range(4):knob(F,s*(.195+.022*i),-.160,.0065,.011)
toggle(L,-.206,-.100,part('lamp',L@V((-.206,-.100,.008)),L.to_3x3()@V((1,0,0))));decal('txt:SEARCH LIGHT',L,-.206,-.125,.044,.0065,.0045);ctl('lamp',L,-.206,-.104,.05,.05,.015);toggle(L,-.250,-.100);decal('txt:NVG',L,-.250,-.125,.024,.0065,.0045)
# ---------------------------------------------------------------- glare shield: padded roll, stitched edge, flat top falling away forward
def zp(x):a=abs(x);return -.705+max(0,a-HW)*math.tan(math.radians(24))
def tl(x):a=abs(x);return .2385+.030*max(0,min(1,(a-.30)/.5))**1.3
xs=np.linspace(-1.06,1.06,107);prof=[(-.030,-.036),(-.028,-.024),(.004,-.026),(.004,-.0225),(-.001,-.020),(.0,-.010),(.003,-.004),(.0,.001),(-.008,.0032),(-.022,.0028),(-.06,-.002),(-.14,-.020),(-.26,-.054)]
b=bmesh.new();rows=[]
for x in xs:
    zc=zp(x)+.030;y=-tl(x)*-zc;w=.0008*noise.noise(V((x*9,0,0)))+.0004*noise.noise(V((x*40,3,0)));rows.append([b.verts.new((x*(1+.12*max(0,-dz)),y+dy+w*(k>4),zc+dz)) for k,(dz,dy) in enumerate(prof)])
for a,c in zip(rows,rows[1:]):
    for k in range(len(prof)-1):b.faces.new((a[k],c[k],c[k+1],a[k+1]))
bmesh.ops.recalc_face_normals(b,faces=b.faces)
if sum(f.normal.y for f in b.faces)<0:bmesh.ops.reverse_faces(b,faces=b.faces)
add(b,M(),0,4,SHIELD,1.1,.25)
b=bmesh.new();ro=[]   # dark curtain behind the instrument plates: no street through the joints
for x in xs[::4]:zc=zp(x)-.062;ro.append([b.verts.new((x*1.06,y,zc+d)) for y,d in((-tl(x)*(-zp(x)+.062)-.012,0),(-.44,.03))])
for a,c in zip(ro,ro[1:]):b.faces.new((a[1],c[1],c[0],a[0]))
add(b,M(),0,4,(.02,.022,.02),1.,.1)
for x in np.arange(-.9,.9,.0085):
    zc=zp(x)+.030;y=-tl(x)*-zc;add(quad(.0050,.0009),T_(x,y-.0225,zc+.0052),0,3,(.16,.16,.13),.4,0,False)
# eyebrow lights in the lip
for i,x in enumerate((-.205,.205)):
    F=frame((x,-tl(x)*.675-.0115,-.6715),0,-6);add(box(.062,.019,.008,.0015),F@T_(0,0,-.002),0,0,BLK,1);b=quad(.056,.0155);b.verts.index_update();T=F@T_(0,0,.0026);SCR.append({'s':'LM'[0]+str(i),'n':[2,2],'p':[round(c,5) for v in b.verts for c in T@v.co],'c':[round(v,5) for v in T@V((0,0,0))]});b.free();ctl('caut'+str(i),F,0,0,.064,.024,.004)
# ---------------------------------------------------------------- canopy: flat plates, riveted posts, rubber seals, sill, grab handle
def bar(a,b_,w,t,c=GRN,n=1,d=.7,m=0,bev=.004,roll=0):
    a,b_=V(a),V(b_);z=(b_-a).normalized();x=V((0,0,1)).cross(z);x=x.normalized();y=z.cross(x);T=M((x,y,z)).transposed().to_4x4();T.translation=(a+b_)/2;T=T@M.Rotation(roll,4,'Z');add(box(w,t,(b_-a).length,bev),T,0,m,c,d);return T,(b_-a).length
for s in(-1,1):
    A,B=(s*.868,-.262,-.965),(s*.680,.660,-.745);T,l=bar(A,B,.030,.052,GRN,roll=s*.55);bar((A[0]-s*.021,A[1],A[2]+.006),(B[0]-s*.021,B[1],B[2]+.006),.010,.020,RUB,m=2,roll=s*.55)
    for i in range(22):add(cyl(.0030,.0018,6,.0018),T@T_(-s*.004 if i%2 else s*.006,-.0265,(i/21-.5)*l*.96)@M.Rotation(math.pi/2,4,'X'),0,1,GRN,.6,1)
    for i in range(22):add(cyl(.0030,.0018,6,.0018),T@T_(-s*.004 if i%2 else s*.006,.0265,(i/21-.5)*l*.96)@M.Rotation(-math.pi/2,4,'X'),0,1,GRN,.6,1)
    bar((s*.868,-.268,-.99),(s*.86,-.285,.35),.050,.040,GRN,d=.5);bar((s*.680,.660,-.76),(s*.68,.68,.35),.045,.04,GRN,d=.3);bar((s*.862,-.27,-.12),(s*.69,.67,-.05),.045,.05,GRN,d=.4)
    # side wall and console
    add(box(.02,.56,1.35,0),T_(s*.885,-.56,-.31),0,0,GRN,.4);add(box(.30,.02,1.1,.004),T_(s*.70,-.545,-.10),0,0,PAN,.5)
    W2=M.Translation((s*.874,-.39,-.42))@M.Rotation(math.radians(-90*s),4,'Y');add(box(.42,.17,.006,.001),W2,0,0,PAN,.6)
    for j in range(3):
        for i in range(9):
            add(cyl(.0062,.006,8,.0056),W2@T_(-.175+.044*i,.052-.050*j,.006),0,2,RUB,.7,.4);add(cyl(.0042,.007,7,.004),W2@T_(-.175+.044*i,.052-.050*j,.011),0,2,(.05,.05,.05) if (i*7+j)%11 else WHT,.7,0)
        decal('brk:'+str(j+(0 if s<0 else 3)),W2,0,.032-.050*j,.40,.010,.0036)
    CF=M.Translation((s*.70,-.535,-.33))@M.Rotation(-math.pi/2,4,'X')
    for j in range(3):
        panel(CF,0,.14-.17*j,.146,.15,PAN,.004)
        for i in range(3):knob(CF,-.042+.042*i,.165-.17*j,.009,.013)
        for i in range(4):toggle(CF,-.045+.03*i,.11-.17*j,0,.004,.015,-22 if i%2 else 22)
        decal('txt:'+['VHF','UHF','ICS','ECS','IFF','NAV'][j+(0 if s<0 else 3)],CF,0,.140-.17*j,.06,.009,.0045)
bar((-.70,.662,-.765),(.70,.662,-.765),.045,.045,GRN,d=.4)
# grab handle on the right post, and the braided cord of the charm
add(tube([(.792,.02,-.862),(.765,.035,-.835),(.742,.10,-.812),(.728,.17,-.795),(.738,.235,-.80),(.752,.25,-.818)],.0075,12),M(),0,2,RUB,.8,.5)
# omamori from Meiji: red brocade pouch, white knot, two tassels; swings from the handle
cp=part('charm',(.744,.092,-.812),(0,0,1));CH=T_(.744,.092,-.812)@M.Scale(1.45,4)
add(tube([(0,.006,0),(.002,-.012,.001),(0,-.026,0)],.0012,6),CH,cp,3,(.70,.66,.55),1,0);add(tube([(-.004,-.027,0),(.004,-.030,.002),(-.003,-.033,-.001),(.004,-.036,0)],.0022,8),CH,cp,3,(.75,.72,.62),1,0)
b=box(.028,.040,.006,.0025,3);
for v in b.verts:
    if v.co.y>.012:v.co.x*=1-.42*(v.co.y-.012)/.008
add(b,CH@T_(0,-.058,0),cp,3,(.46,.022,.030),2,0);decal('omamori',CH,0,-.0585,.024,.034,.0034,cp,3,(.46,.022,.03))
# crew picture, taped over the third column side of the shield post; kneeboard card
PH=L@T_(-.215,-.142,.0062)@M.Rotation(math.radians(4),4,'Z')
# ---------------------------------------------------------------- hands
def capsules(segs,vox=.0026,it=5,tris=2600):
    b=bmesh.new()
    for a,c,r0,r1 in segs:
        a,c=V(a),V(c);n=max(2,int((c-a).length/min(r0,r1)*2.2))
        for i in range(n+1):
            t=i/n;bmesh.ops.create_icosphere(b,subdivisions=2,radius=r0+(r1-r0)*t,matrix=M.Translation(a.lerp(c,t)))
    me=bpy.data.meshes.new('h');b.to_mesh(me);b.free();o=bpy.data.objects.new('h',me);bpy.context.collection.objects.link(o)
    m=o.modifiers.new('r','REMESH');m.mode='VOXEL';m.voxel_size=vox;m=o.modifiers.new('s','SMOOTH');m.factor=.5;m.iterations=it
    dg=bpy.context.evaluated_depsgraph_get();n=len(o.evaluated_get(dg).data.polygons);m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,tris/(2*n));dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg).to_mesh();b=bmesh.new();b.from_mesh(e);bpy.data.objects.remove(o);return b
def hand(T,mir,p,pt,wrist_end,trig):
    S=M.Diagonal((mir,1,1,1));f=[]
    ys=[.036,.012,-.0105,-.031];ln=[1,1.06,1.0,.84];r=[.0112,.0116,.0110,.0098]
    seg=[];tseg=[]
    for i in range(4):
        y=ys[i];k=ln[i];K=(.037,y+.001,-.017*k);w=(.030,-.004+y*.45,.070)
        seg.append((w,K,.0135,r[i]*1.14))
        P=(.010,y-.001,-.017-.027*k);D=(-.0185*k,y-.003,-.034*k);E=(-.0285,y-.004,-.012)
        if i==0:P=(.016,y+.001,-.047);D=(-.004,y-.001,-.050);E=(-.0165,y-.002,-.037)
        (tseg if i==0 else seg).extend([(K,P,r[i],r[i]*.93),(P,D,r[i]*.93,r[i]*.87),(D,E,r[i]*.87,r[i]*.78)])
    seg+=[((.026,-.004,.058),(.012,.030,.045),.0165,.0135),((.012,.030,.045),(-.006,.049,.026),.0125,.0112),((-.006,.049,.026),(-.0125,.0565,.004),.0110,.0090),((.030,.010,.045),(.033,.012,.0),.015,.013),((.030,-.015,.045),(.033,-.02,.0),.015,.012)]
    W=V((.030,-.008,.078))
    def paint(q):
        l=(T@S).inverted()@q;h=math.hypot(l.x,l.z);inner=h<.0245 and l.z<.05
        seam=l.z>-.012 and abs(math.sin((l.y+.0005)*math.pi/.0232))<.12;return LEA if inner or (l.x<.012 and l.z>.0) or -.030<l.z<-.012 and l.x>.02 else tuple(c*(.45 if seam or .060<l.z<.072 else 1) for c in NOM)
    def put(sg,pp,tr):
        b=capsules(sg,tris=tr)
        for v in b.verts: # stitched ridges over the knuckles and folds in the cloth
            v.co+=v.normal*(.0011*noise.noise(v.co*95)+.0006*noise.noise(v.co*260)+(.0013 if pp==p and v.co.z>-.012 and abs(math.sin((v.co.y+.0005)*math.pi/.0232))<.13 else 0)+(.0016 if .060<v.co.z<.072 else 0))
        X=T@S
        if mir<0:bmesh.ops.reverse_faces(b,faces=b.faces)
        b.normal_update();add(b,X,pp,3,paint,1.5,.0)
    put(seg,p,3400);put(tseg,pt,900)
    w=T@S@W;e=V(wrist_end);d=e-w;n=30;pts=[];rad=[]
    for i in range(n+1):
        t=i/n;pts.append(w+d*t);g=.029 if t<.10 else .034+.020*t;g+=.0022*math.sin(t*46+math.sin(t*11)*2)*(t>.12)+(.004 if .10<=t<.155 else 0);rad.append(g)
    b=tube(pts,rad,26,False)
    for v in b.verts:v.co+=v.normal*(.0034*noise.noise(v.co*26)+.0016*noise.noise(v.co*70))
    b.normal_update();add(b,M(),p,3,lambda q:NOM if (q-w).length<.042 else OD,1.2,0)
# cyclic: AH-64 grip with trigger guard and thumb hats
CY=frame((.500,-.338,-.505),-8,0)@M.Rotation(math.radians(-14),4,'X')@M.Rotation(math.radians(7),4,'Z');cy=part('cyclic',(.42,-.86,-.46),(1,0,0));tr=part('trigger',CY@V((.02,.034,-.02)),CY.to_3x3()@V((0,1,0)))
add(tube([(0,-.33,.03),(0,-.20,.012),(0,-.075,.0),(0,-.066,0),(0,-.05,0),(.001,.0,0),(0,.040,0),(0,.052,-.002)],[.012,.012,.012,.021,.0165,.0165,.0175,.020],18),CY,cy,2,RUB,.8,.5)
b=box(.046,.036,.046,.009,3);add(b,CY@T_(-.002,.068,-.006)@M.Rotation(math.radians(18),4,'X'),cy,2,RUB,1.2,.7)
for x,z,c in((-.012,-.018,(.35,.03,.02)),(.011,-.016,(.06,)*3),(-.001,.004,(.09,)*3)):add(cyl(.0062,.009,12,.0050,.001),CY@T_(x,.090+z*-.32,z-.004)@M.Rotation(math.radians(-72),4,'X'),cy,2,c,1.5,.4)
hand(CY,1,cy,tr,(.57,-.68,-.08),1)
# collective: lever, twist throttle, switch box; the left hand lies over the throttle
CO=frame((-.512,-.342,-.505),-6,0)@M.Rotation(math.radians(-46),4,'X')@M.Rotation(math.radians(-10),4,'Z');co=part('coll',(-.42,-.62,.25),(1,0,0));th=part('throttle',CO@V((0,0,0)),CO.to_3x3()@V((0,1,0)));tj=part('lthumb',CO@V((-.02,.034,-.02)),CO.to_3x3()@V((0,1,0)))
add(tube([(.01,-.36,.05),(.004,-.2,.015),(0,-.07,0),(0,.03,0),(0,.058,0)],[.014,.014,.014,.014,.014],16),CO,co,1,(.10,.105,.10),.8,.8)
add(ring([(.0155,-.05),(.0205,-.046)]+[(.0205-(i%2)*.0016,-.042+i*.0042) for i in range(22)]+[(.0155,.052)],22),CO@M.Rotation(-math.pi/2,4,'X'),th,2,RUB,.8,.5)
add(box(.050,.040,.052,.006,3),CO@T_(0,.078,-.004),co,2,(.030,.032,.030),1.2,1)
for i in range(4):add(cyl(.0045,.010,10,.0036,.0008),CO@T_(-.013+.026*(i%2),.090-.018*(i//2),.024),co,2,[(.35,.03,.02),(.09,)*3,(.09,)*3,(.40,.27,.03)][i],1.5,.3)
hand(CO,-1,co,tj,(-.60,-.68,-.06),0)
# thighs, kneeboard, seat edge: seen when you look down
for s in(-1,1):
    b=tube([(s*.13,-.70,.05),(s*.17,-.665,-.15),(s*.21,-.63,-.36),(s*.23,-.625,-.50),(s*.235,-.66,-.58)],[.095,.092,.080,.068,.045],22);bmesh.ops.subdivide_edges(b,edges=b.edges[:],cuts=1,use_grid_fill=True)
    for v in b.verts:v.co+=v.normal*(.006*noise.noise(v.co*18)+.002*noise.noise(v.co*55))
    b.normal_update();add(b,M(),0,3,OD,.5,0)
KB=M.Translation((.212,-.552,-.34))@M.Rotation(math.radians(-84),4,'X')@M.Rotation(math.radians(-6),4,'Z');add(box(.125,.185,.006,.002),KB,0,1,(.16,.16,.15),.7);decal('card',KB,0,-.004,.112,.165,.0036,0,0,WHT);add(box(.06,.014,.010,.002),KB@T_(0,.083,.006),0,1,ALU,.6)
add(box(.52,.07,.5,.02,4),T_(0,-.80,.06),0,4,(.06,.065,.05),.3);add(box(1.9,.02,1.6,0),T_(0,-.83,-.4),0,0,(.02,)*3,.15);add(box(1.9,.5,.02,0),T_(0,-.62,-.86),0,0,(.012,)*3,.15)
decal('photo',C@T_(0,0,.0),0,0,.001,.001) if 0 else None
# the crew picture: taped to the left post sill where the eye rests between calls
PF=L@T_(-.247,-.137,.0052)
def photo():
    F=L@T_(-.226,.0,.0)
decal('photo',L,-.228,-.0385,.052,.034,.0125,0,0,WHT,rot=-4) if 0 else (add(box(.086,.060,.0012,0),(PH2:=frame((-.835,-.135,-.895),40,-8)@M.Rotation(math.radians(-5),4,'Z')),0,3,(.55,.52,.44),1.2,0),decal('photo',PH2,0,0,.082,.056,.0012,0,3,WHT))
# ---------------------------------------------------------------- one mesh
toB=lambda v:(v[0],-v[2],v[1]);me=bpy.data.meshes.new('pit');me.from_pydata([toB(v) for v in VS],[],FS);me.update();ob=bpy.data.objects.new('pit',me);bpy.context.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob;ob.select_set(True)
nf=len(FS);FAa=np.array([(a[0],a[1],a[2],*a[3],a[4],a[5]) for a in FA],dtype=np.float32);assert len(me.polygons)==nf,(len(me.polygons),nf)
me.polygons.foreach_set('use_smooth',FAa[:,7]>.5)
for n,k in(('part',0),('mat',1),('wear',6)):
    at=me.attributes.new(n,'FLOAT','FACE');at.data.foreach_set('value',FAa[:,k])
at=me.attributes.new('colr','FLOAT_COLOR','CORNER');ls=np.repeat(np.arange(nf),[len(f) for f in FS]);at.data.foreach_set('color',np.concatenate([FAa[ls][:,3:6],np.ones((len(ls),1),np.float32)],1).ravel())
bm=bmesh.new();bm.from_mesh(me)
for e in bm.edges:
    if len(e.link_faces)==2 and e.calc_face_angle(0)>math.radians(38):e.smooth=False
bm.to_mesh(me);bm.free()
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=0,correct_aspect=False,scale_to_bounds=False);bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT')
uv=np.zeros(len(me.loops)*2,np.float32);me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)*FAa[ls][:,2:3]   # islands never mix densities: parts are separate meshes
me.uv_layers[0].data.foreach_set('uv',uv.ravel());bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='FRACTION',margin=.0012);bpy.ops.object.mode_set(mode='OBJECT')
me.calc_loop_triangles();print('faces',nf,'tris',len(me.loop_triangles),'decals',len(DEC),'parts',len(PARTS),flush=True)
# ---------------------------------------------------------------- export: 20 byte vertices
nl=len(me.loops);vi=np.zeros(nl,np.int32);me.loops.foreach_get('vertex_index',vi);nn=np.zeros(nl*3,np.float32);me.corner_normals.foreach_get('vector',nn);nn=nn.reshape(-1,3);me.uv_layers[0].data.foreach_get('uv',(u:=np.zeros(nl*2,np.float32)));u=u.reshape(-1,2)
co=np.array(VS,dtype=np.float32)[vi];N=np.stack([nn[:,0],nn[:,2],-nn[:,1]],1);keep=FAa[ls][:,1]!=9
lo,hi=co.min(0),co.max(0);q=np.round((co-lo)/(hi-lo)*65535).astype(np.uint16);qn=np.round(np.clip(N,-1,1)*127).astype(np.int8);qu=np.round(np.clip(u,0,1)*65535).astype(np.uint16);pt=FAa[ls][:,0].astype(np.uint8);mt=FAa[ls][:,1].astype(np.uint8)
rec=np.zeros(nl,dtype=[('p','<u2',3),('u','<u2',2),('n','i1',3),('k','u1'),('m','u1'),('x','u1')]);rec['p']=q;rec['u']=qu;rec['n']=qn;rec['k']=pt;rec['m']=mt
# decal corners must stay apart (they get a second uv), so tag them
own={};
for i,d in enumerate(DEC):
    for j in range(4):own[d['v']+j]=(i,j)
tag=np.array([own.get(int(v),(-1,0)) for v in vi]);rec['x']=0;key=np.concatenate([rec.view(np.uint8).reshape(nl,-1),tag.astype(np.int16).view(np.uint8).reshape(nl,-1)],1)
tri=np.zeros(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('loops',tri);tf=np.zeros(len(me.loop_triangles),np.int32);me.loop_triangles.foreach_get('polygon_index',tf);tri=tri.reshape(-1,3)[FAa[tf][:,1]!=9].ravel()
used=np.unique(tri);_,ix,inv=np.unique(key[used],axis=0,return_index=True,return_inverse=True);order=np.argsort(ix);rank=np.empty_like(order);rank[order]=np.arange(len(order));mp=np.full(nl,-1);mp[used]=rank[inv.ravel()];tri=mp[tri];src=used[ix[order]];rec=rec[src];print('verts',len(rec),'tris',len(tri)//3)
tg=tag[src];decs=[]
for i,d in enumerate(DEC):decs.append({'n':d['n'],'w':round(d['w'],4),'h':round(d['h'],4),'i':[int(np.where((tg[:,0]==i)&(tg[:,1]==j))[0][0]) for j in range(4)]})
rd=lambda p:{'n':p['n'],'p':[round(float(x),5) for x in p['p']],'a':[round(float(x),5) for x in p['a']]}
head=json.dumps({'lo':[float(x) for x in lo],'hi':[float(x) for x in hi],'nv':len(rec),'nt':len(tri),'parts':[rd(p) for p in PARTS],'dec':decs,'scr':SCR,'ctl':CTL},separators=(',',':')).encode();head+=b' '*((-(4+len(head)))%4)
# vertices in order of first use, columns as delta byte planes, then deflate (fflate from three's examples opens it)
import zlib
_,fi=np.unique(tri,return_index=True);od=np.argsort(fi);rk=np.empty_like(od);rk[od]=np.arange(len(od));rec=rec[od];tri=rk[tri]
for d in decs:d['i']=[int(rk[i]) for i in d['i']]
head=json.dumps({**json.loads(head),'dec':decs},separators=(',',':')).encode()
def plane(a,bits):
    a=np.asarray(a).astype(np.int64);d=np.diff(a,prepend=0);z=(d&((1<<bits)-1)).astype(np.uint32);return b''.join(((z>>(8*i))&255).astype(np.uint8).tobytes() for i in range(bits//8))
body=b''.join(plane(rec[k][:,i],16) for k,n in(('p',3),('u',2)) for i in range(n))+b''.join(plane(rec['n'][:,i].view(np.uint8),8) for i in range(3))+rec['k'].tobytes()+rec['m'].tobytes()+plane(tri.reshape(-1,3)[:,0],16)+plane(tri.reshape(-1,3)[:,1].astype(np.int64)-tri.reshape(-1,3)[:,0]+32768,16)+plane(tri.reshape(-1,3)[:,2].astype(np.int64)-tri.reshape(-1,3)[:,0]+32768,16)
assert len(rec)<65536 and np.abs(tri.reshape(-1,3)[:,1:].astype(np.int64)-tri.reshape(-1,3)[:,:1]).max()<32768
open(ROOT+'/assets/pit.bin','wb').write(zlib.compress(struct.pack('<I',len(head))+head+body,9));print('pit.bin',os.path.getsize(ROOT+'/assets/pit.bin')//1024,'KB',flush=True)
if SPP<=0:sys.exit()
# ---------------------------------------------------------------- bake
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.render.threads_mode='FIXED';sc.render.threads=2;sc.world=bpy.data.worlds.new('w');sc.world.color=(0,0,0)
def nodes(name):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');return m,t,o
m1,t,o=nodes('paint');nd=t.nodes;lk=t.links.new
A=nd.new('ShaderNodeAttribute');A.attribute_name='colr';Wr=nd.new('ShaderNodeAttribute');Wr.attribute_name='wear';tc=nd.new('ShaderNodeTexCoord')
def nz(sc_,det,lo_,hi_,a,b_):
    n=nd.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc_;n.inputs['Detail'].default_value=det;lk(tc.outputs['Object'],n.inputs['Vector']);r=nd.new('ShaderNodeMapRange');r.inputs[1].default_value=lo_;r.inputs[2].default_value=hi_;r.inputs[3].default_value=a;r.inputs[4].default_value=b_;lk(n.outputs[0],r.inputs[0]);return r.outputs[0]
def mth(op,a,b_):
    n=nd.new('ShaderNodeMath');n.operation=op
    for i,x in enumerate((a,b_)):
        if isinstance(x,(int,float)):n.inputs[i].default_value=x
        else:lk(x,n.inputs[i])
    return n.outputs[0]
bv=nd.new('ShaderNodeBevel');bv.samples=8;bv.inputs['Radius'].default_value=.0028;ge=nd.new('ShaderNodeNewGeometry');dt=nd.new('ShaderNodeVectorMath');dt.operation='DOT_PRODUCT';lk(bv.outputs[0],dt.inputs[0]);lk(ge.outputs['Normal'],dt.inputs[1])
# worn paint: colour, then zinc chromate primer, then aluminium, where an edge meets the noise; scratches, thumbs and dust from scans (ambientCG, CC0; folder in env TXS, see kit/REFERENCE.md)
import glob
TXS=os.environ.get('TXS','')
def scan(n_,k,lo_,hi_,rot=0.):
    f=glob.glob(f'{TXS}/{n_}/*_Metalness*')+glob.glob(f'{TXS}/{n_}/*_Opacity*')
    if not f:return nz(90,8,.55,.70,0,1)
    i_=nd.new('ShaderNodeTexImage');i_.image=bpy.data.images.load(f[0],check_existing=True);i_.image.colorspace_settings.name='Non-Color';i_.projection='BOX';i_.projection_blend=.2;p_=nd.new('ShaderNodeMapping');p_.inputs['Scale'].default_value=(k,)*3;p_.inputs['Rotation'].default_value=(rot,rot*.7,rot*1.3);lk(tc.outputs['Object'],p_.inputs[0]);lk(p_.outputs[0],i_.inputs[0]);r=nd.new('ShaderNodeMapRange');r.inputs[1].default_value=lo_;r.inputs[2].default_value=hi_;lk(i_.outputs[0],r.inputs[0]);return r.outputs[0]
def blend(f,a,b_):
    x=nd.new('ShaderNodeMix');x.data_type='RGBA'
    for q_,v_ in((0,f),(6,a),(7,b_)):
        if hasattr(v_,'node'):lk(v_,x.inputs[q_])
        else:x.inputs[q_].default_value=v_ if q_==0 else (*v_,1)
    return x.outputs[2]
def step(x,a,b_):
    r=nd.new('ShaderNodeMapRange');r.interpolation_type='SMOOTHSTEP';r.inputs[1].default_value=a;r.inputs[2].default_value=b_;lk(x,r.inputs[0]);return r.outputs[0]
WF=mth('MINIMUM',Wr.outputs['Fac'],1.25);edge=step(mth('SUBTRACT',1,dt.outputs['Value']),.0,.20);fine=nz(240,9,.25,.75,0,1);mid=nz(46,6,.25,.75,0,1);big=nz(9,3,.3,.7,0,1)
v_=mth('ADD',mth('ADD',mth('MULTIPLY',mth('MULTIPLY',edge,WF),.42),mth('MULTIPLY',big,.30)),mth('ADD',mth('MULTIPLY',fine,.36),mth('MULTIPLY',mid,.45)));A_=step(v_,1.13,1.16);Pm=step(v_,1.085,1.115);sheet_=mth('MULTIPLY',scan('PaintedMetal004',4.2,.35,.65,.4),step(mth('ADD',mth('MULTIPLY',mid,.6),mth('MULTIPLY',big,.6)),.80,.92));sheet_=mth('MULTIPLY',sheet_,mth('GREATER_THAN',WF,.35))
A_=mth('MAXIMUM',A_,sheet_);Pm=mth('MAXIMUM',Pm,A_);scr=mth('MULTIPLY',mth('MULTIPLY',scan('Scratches005',5.0,.18,.6,.8),step(mid,.35,.7)),WF)
mul=nd.new('ShaderNodeVectorMath');mul.operation='SCALE';lk(A.outputs['Color'],mul.inputs[0]);lk(mth('MULTIPLY',nz(900,2,.3,.7,.84,1.18),nz(20,5,.3,.7,.74,1.20)),mul.inputs['Scale'])
fad=nd.new('ShaderNodeVectorMath');fad.operation='MULTIPLY_ADD';lk(A.outputs['Color'],fad.inputs[0]);fad.inputs[1].default_value=(1.4,1.4,1.3);fad.inputs[2].default_value=(.012,.012,.010);c_=blend(mth('MULTIPLY',step(big,.4,.9),.55),mul.outputs[0],fad.outputs[0]);c_=blend(mth('MULTIPLY',scr,.55),c_,(.17,.17,.155));c_=blend(mth('MULTIPLY',mth('MULTIPLY',mth('MULTIPLY',edge,WF),step(mid,.1,.8)),.26),c_,(.16,.16,.145))
c_=blend(mth('MULTIPLY',mth('MULTIPLY',scan('Fingerprints002',6.5,.2,.9,.2),.38),1),c_,(.018,.017,.014));met=mth('GREATER_THAN',WF,.35);c_=blend(mth('MULTIPLY',Pm,met),c_,(.155,.165,.055));c_=blend(mth('MULTIPLY',A_,met),c_,(.30,.30,.285));c_=blend(mth('MULTIPLY',scan('SurfaceImperfections013',4.5,.35,.9,.5),.22),c_,(.10,.088,.062))
class _M:outputs={2:c_}
mx=_M
ao=nd.new('ShaderNodeAmbientOcclusion');ao.samples=8;ao.inputs['Distance'].default_value=.02;du=nd.new('ShaderNodeMix');du.data_type='RGBA';d2=mth('MULTIPLY',mth('SUBTRACT',1,ao.outputs['AO']),nz(30,4,.4,.65,0,.55));lk(d2,du.inputs[0]);lk(mx.outputs[2],du.inputs[6]);du.inputs[7].default_value=(.085,.072,.050,1)
sq=nd.new('ShaderNodeGamma');sq.inputs[1].default_value=1;lk(du.outputs[2],sq.inputs[0]);em=nd.new('ShaderNodeEmission');lk(sq.outputs[0],em.inputs[0]);lk(em.outputs[0],o.inputs[0])
m2,t,o=nodes('light');nd=t.nodes;lk=t.links.new;df=nd.new('ShaderNodeBsdfDiffuse');df.inputs[0].default_value=(.16,.16,.16,1);at=nd.new('ShaderNodeAttribute');at.attribute_name='mat';gt=nd.new('ShaderNodeMath');gt.operation='GREATER_THAN';gt.inputs[1].default_value=8.5;lk(at.outputs['Fac'],gt.inputs[0]);em=nd.new('ShaderNodeEmission');em.inputs[0].default_value=(0,0,1,1);em.inputs[1].default_value=1.3;mxs=nd.new('ShaderNodeMixShader');lk(gt.outputs[0],mxs.inputs[0]);lk(df.outputs[0],mxs.inputs[1]);lk(em.outputs[0],mxs.inputs[2]);lk(mxs.outputs[0],o.inputs[0])
def lamp(p,to,sx,sy,col,e):
    l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.color=col;l.energy=e;ob2=bpy.data.objects.new('l',l);bpy.context.collection.objects.link(ob2);ob2.location=toB(p);d=V(toB(to))-V(toB(p));ob2.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
for s,c in((-1,(1,0,0)),(1,(0,1,0))):lamp((s*1.7,.62,-.55),(0,-.35,-.5),1.6,1.3,c,34);lamp((s*.45,1.0,-.8),(0,-.4,-.5),.9,1.6,c,11)
for x in(-.62,-.29,0,.29,.62):lamp((x,-tl(x)*.67-.027,zp(x)+.030),(x*.97,-.40,zp(x)-.02),.16,.006,(0,0,1),.10)
lamp((0,.62,.10),(0,-.45,-.45),.10,.10,(0,0,1),.9)
def bake(mat,size,kind,name,spp):
    im=bpy.data.images.new(name,size,size,float_buffer=True);im.colorspace_settings.name='Non-Color';me.materials.clear();me.materials.append(mat);n=mat.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;mat.node_tree.nodes.active=n;sc.cycles.samples=spp;sc.render.bake.margin=6
    bpy.ops.object.bake(type=kind,**({'pass_filter':{'DIRECT','INDIRECT'}} if kind=='DIFFUSE' else {}));a=np.zeros(size*size*4,np.float32);im.pixels.foreach_get(a);return a.reshape(size,size,4)[::-1,:,:3]
import time;t0=time.time();a=bake(m1,2048,'EMIT','c',6);np.save(OUT+'/c.npy',a.astype(np.float16));print('paint',time.time()-t0,flush=True);
if 'ONLY_PAINT' in os.environ:sys.exit()
t0=time.time();a=bake(m2,1024,'DIFFUSE','l',SPP);np.save(OUT+'/l.npy',a.astype(np.float16));print('light',time.time()-t0,[np.percentile(a[...,k],[50,90,99]) for k in range(3)],flush=True)
