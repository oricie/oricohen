# python tools/pit.py <workdir> [spp]   (bpy 5) -> assets/pit.bin; tools/pit-pack.py -> pit-m.webp (r edges and wear, g crevices, b where hands go), pit-v.webp (what each spot sees of the left windows, the right windows, the roof)
# The front office of the AH-64A as the pilot sees it. Nothing here is lit or painted for good: the page chips the paint, lays the dust and lights it all with the city that is really outside. Game axes: x right, y up, z back, metres, eye at 0. Everything is one mesh; moving parts carry a part number.
import bpy,bmesh,json,math,sys,struct,os,numpy as np
from mathutils import Matrix as M,Vector as V,noise
OUT=sys.argv[1];SPP=int(sys.argv[2]) if len(sys.argv)>2 else 64;ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));rng=np.random.default_rng(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
VS,FS,FA,PC=[],[],[],[]      # vertices, faces, per face (part, mat, density, colour, wear, smooth), per face piece number
NPC=0;VCO={};GLS=[];NDL=[]          # dial glasses and needles: the page lays reflections and shadows there
PARTS=[{'n':'fix','p':[0,0,0],'a':[0,1,0]}];DEC=[];CTL=[]
# materials seen by the page: 0 crinkle paint, 1 bare metal, 2 rubber/plastic, 3 cloth, 4 leather, 5 lamp, 6 printed face, 7 attitude ball, 8 needle
BLK=(.017,.018,.018);PAN=(.032,.035,.034);GRN=(.080,.092,.070);ALU=(.36,.36,.34);RUB=(.020,.020,.021);NOM=(.118,.134,.086);LEA=(.125,.112,.090);SHIELD=(.024,.024,.023);RED=(.30,.016,.010);OD=(.105,.118,.066);WHT=(.62,.61,.56);YEL=(.55,.36,.03)
def part(n,p,a=(0,0,1)):PARTS.append({'n':n,'p':list(p),'a':list(a)});return len(PARTS)-1
def add(bm,T=M(),p=0,m=0,c=BLK,d=1.,w=1.,s=True):
    global NPC
    o=len(VS);bm.verts.index_update();NPC+=1
    for v in bm.verts:VS.append(T@v.co)
    for f in bm.faces:FS.append([o+v.index for v in f.verts]);FA.append((p,m,d,c(T@f.calc_center_median()) if callable(c) else c,w,s));PC.append(NPC)
    bm.free();return o
def box(sx,sy,sz,bev=.002,seg=1):
    b=bmesh.new();bmesh.ops.create_cube(b,size=1);bmesh.ops.scale(b,vec=(sx,sy,sz),verts=b.verts);b.normal_update()
    if bev:bmesh.ops.bevel(b,geom=b.edges[:],offset=bev,segments=seg,affect='EDGES',profile=.6)
    if max(sx,sy,sz)<.07 and sz<=min(sx,sy)*1.01:bot(b)
    return b
def bot(b):   # the underside of small things is never seen
    z=min(v.co.z for v in b.verts);bmesh.ops.delete(b,geom=[f for f in b.faces if f.normal.z<-.9 and f.calc_center_median().z<z+1e-5],context='FACES')
def cyl(r,h,n=20,r2=None,bev=0): # along z
    n=int(n*1.6)
    b=bmesh.new();bmesh.ops.create_cone(b,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h)
    if bev:bmesh.ops.bevel(b,geom=[e for e in b.edges if len(e.link_faces)==2 and any(len(f.verts)>4 for f in e.link_faces) and (e.verts[0].co.z+e.verts[1].co.z)>0],offset=bev,segments=1,affect='EDGES')
    b.normal_update();bot(b);return b
def ring(prof,n=40): # revolve (r,z) profile about z
    n=int(n*1.7)
    b=bmesh.new();R=[[b.verts.new((r*math.cos(a),r*math.sin(a),z)) for r,z in prof] for a in [i/n*math.tau for i in range(n)]]
    for i in range(n):
        for j in range(len(prof)-1):b.faces.new((R[i][j],R[(i+1)%n][j],R[(i+1)%n][j+1],R[i][j+1]))
    return b
def rframe(w,h,iw,ih,z,r=.012,ir=.016,k=8): # rounded rectangular bezel: outer skirt, face, sloped inner lip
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
        d=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized();x=d.cross(up) if not i else x-d*x.dot(d);x=x.normalized() if x.length>.05 else (V((1,0,0))-d*d.x).normalized();y=x.cross(d);r=rad[i] if hasattr(rad,'__len__') else rad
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
def rloop(W,H,R,Z,k):
    o=[]
    for cx,cy,a0 in((W/2-R,H/2-R,0),(-W/2+R,H/2-R,90),(-W/2+R,-H/2+R,180),(W/2-R,-H/2+R,270)):
        for i in range(k+1):a=math.radians(a0+90*i/k);o.append((cx+R*math.cos(a),cy+R*math.sin(a),Z))
    return o
def plate(w,h,t=.010,r=.006,bev=.0016,k=4): # a machined plate: rounded corners, broken edge
    b=bmesh.new();L=[rloop(w,h,r,0,k),rloop(w,h,r,t-bev,k),rloop(w-bev*.6,h-bev*.6,max(r-bev*.3,.0002),t-bev*.3,k),rloop(w-bev*2,h-bev*2,max(r-bev,.0001),t,k)];Q=[[b.verts.new(p) for p in l] for l in L];n=len(Q[0])
    for a,c in zip(Q,Q[1:]):
        for i in range(n):b.faces.new((a[i],a[(i+1)%n],c[(i+1)%n],c[i]))
    b.faces.new(Q[-1]);return b
def flange(w,r,bev,hole,t=.003,k=8,h=0): # square plate with rounded corners round a hole
    n=4*(k+1);b=bmesh.new();ci=lambda R,z:[(R*math.cos(math.radians(90*(i//(k+1))+90*(i%(k+1))/(k+1)*1.0+45/(k+1))),R*math.sin(math.radians(90*(i//(k+1))+90*(i%(k+1))/(k+1)+45/(k+1))),z) for i in range(n)]
    h=h or w;L=[rloop(w,h,r,0,k),rloop(w,h,r,t-bev,k),rloop(w-bev*.6,h-bev*.6,r-bev*.3,t-bev*.3,k),rloop(w-bev*2,h-bev*2,r-bev,t,k),ci(hole,t)];Q=[[b.verts.new(p) for p in l] for l in L]
    for a,c in zip(Q,Q[1:]):
        for i in range(n):b.faces.new((a[i],a[(i+1)%n],c[(i+1)%n],c[i]))
    return b
def cap(prof,n): # ring closed at the top
    b=ring(prof,n);n=int(n*1.7);b.verts.ensure_lookup_table();m=len(prof);b.faces.new([b.verts[i*m+m-1] for i in range(n)]);return b
def cut(prof,n,tools): # a turned head with its slot really cut into it
    def ob_(b,nm):me=bpy.data.meshes.new(nm);b.to_mesh(me);b.free();o=bpy.data.objects.new(nm,me);bpy.context.collection.objects.link(o);return o
    b=cap(prof,n);b.verts.ensure_lookup_table();m=len(prof);k=len(b.verts)//m;b.faces.new([b.verts[i*m] for i in range(k)][::-1]);bmesh.ops.recalc_face_normals(b,faces=b.faces);o=ob_(b,'h')
    for sx,sy,z0 in tools:
        c=bmesh.new();bmesh.ops.create_cube(c,size=1);bmesh.ops.scale(c,vec=(sx,sy,1.),verts=c.verts);bmesh.ops.translate(c,vec=(0,0,z0+.5),verts=c.verts);t=ob_(c,'t');md=o.modifiers.new('b','BOOLEAN');md.object=t;md.operation='DIFFERENCE';md.solver='EXACT'
    dg=bpy.context.evaluated_depsgraph_get();b=bmesh.new();b.from_mesh(o.evaluated_get(dg).to_mesh())
    for q in list(bpy.data.objects):bpy.data.objects.remove(q)
    lo=min(v.co.z for v in b.verts);bmesh.ops.delete(b,geom=[f for f in b.faces if f.normal.z<-.9 and f.calc_center_median().z<lo+1e-5],context='FACES');b.normal_update();return b
PHI=cut([(1.,-.10),(1.,.16),(.93,.30),(.72,.42),(.40,.50)],15,[(1.24,.34,.0),(.34,1.24,.0)]);SLT=cut([(1.,-.12),(1.,.22),(.94,.33),(.80,.41),(.50,.46)],17,[(2.4,.32,.02)])
def slot_(T,r,w,l,c): # grime at the bottom of the recess
    I_=T.inverted()
    def f(q):p=I_@q;return (.006,.006,.006) if p.z<r*.10 and (abs(p.y)<w*r*.52 and abs(p.x)<l*r or abs(p.x)<w*r*.52 and abs(p.y)<l*r) else c
    return f
def screw(F,x,y,r=.0032,z=0): # a countersunk cup, a round head, a cross recess
    r*=1.12;add(ring([(r*1.46,0),(r*1.42,.0005),(r*1.24,.0005),(r*1.10,-.0004)],16),F@T_(x,y,z),0,1,(.10,.10,.095),1.2,.9)
    b=PHI.copy();bmesh.ops.scale(b,vec=(r,r,r),verts=b.verts);T=F@T_(x,y,z)@M.Rotation(rng.uniform(0,3),4,'Z');add(b,T,0,1,slot_(T,r,.34,.62,(.15,.15,.14)),1.5,.9)
def dzus(F,x,y,z=0,r=.0056): # quarter-turn stud in its cup
    add(ring([(r*1.5,0),(r*1.5,.0007),(r*1.34,.0013),(r*1.12,.0010),(r*1.08,-.0004)],18),F@T_(x,y,z),0,1,(.24,.24,.23),1.4,.9)
    b=SLT.copy();bmesh.ops.scale(b,vec=(r,r,r),verts=b.verts);T=F@T_(x,y,z)@M.Rotation(rng.choice((.0,.12,-.1,1.57,.7)),4,'Z');add(b,T,0,1,slot_(T,r,.32,.97,(.20,.20,.19)),1.5,1)
def panel(F,x,y,w,h,c=PAN,t=.010,scr=True,hole=0,hy=0):
    if hole:
        b=flange(w-.004,.005,.0016,hole,t+.004,8,h-.004)
        for v in b.verts:
            if math.hypot(v.co.x,v.co.y)<hole*1.01:v.co.y+=hy
        add(b,F@T_(x,y,-.004),0,0,c,1.3,1.1)
    else:add(plate(w-.004,h-.004,t+.004,.005),F@T_(x,y,-.004),0,0,c,1.3,1.1)
    if scr:
        for a in(-1,1):
            for b in(-1,1):sm=min(w,h)<.13;q=.0078 if sm else .0115;dzus(F,x+a*(w/2-q),y+b*(h/2-q),t,.0038 if sm else .0056)
def knob(F,x,y,r=.009,h=.014,p=0,z=.010,c=RUB,line=True): # knurled cap on a skirt
    n=max(14,int(r*2600))
    b=bmesh.new();pr=[(1.,0,1),(1.,h*.72,1),(.95,h*.80,0),(.93,h*.95,0),(.84,h,0)];R=[[b.verts.new(((r*k*(1-.075*(i%2)*g))*math.cos(i/(2*n)*math.tau),(r*k*(1-.075*(i%2)*g))*math.sin(i/(2*n)*math.tau),q)) for k,q,g in pr] for i in range(2*n)]
    for i in range(2*n):
        for j in range(len(pr)-1):b.faces.new((R[i][j],R[(i+1)%(2*n)][j],R[(i+1)%(2*n)][j+1],R[i][j+1]))
    b.faces.new([q[-1] for q in R]);b.normal_update();add(b,F@T_(x,y,z+.0024),p,2,c,1.6,.7,True)
    add(cap([(r*1.30,0),(r*1.30,.0014),(r*1.18,.0024),(r*1.0,.0026)],20),F@T_(x,y,z),p,0,BLK,1.3,1.2)
    if line:add(box(.0014,r*.95,.0005,0),F@T_(x,y+r*.40,z+h+.0024),p,3,WHT,1.4,0,False)
def toggle(F,x,y,p=0,z=.010,L=.017,tilt=-22,c=ALU):
    add(cap([(.0078,0),(.0078,.0012),(.0070,.0018),(.0045,.0018)],6),F@T_(x,y,z),0,1,(.22,.22,.21),1.4,.8);add(ring([(.0052,.0018),(.0052,.0046),(.0046,.0052),(.0026,.0054)],14),F@T_(x,y,z),0,1,ALU,1.4,.8)
    T=F@T_(x,y,z+.004)@M.Rotation(math.radians(tilt),4,'X');add(tube([(0,0,0),(0,0,L*.35),(0,0,L*.62),(0,0,L*.82),(0,0,L*.95),(0,0,L)],[.0017,.0019,.0027,.0036,.0032,.0016],12),T,p,1,c,1.6,.9)
def lampost(F,x,y,z,a=0): # post light, cold green as the night goggles want it: a little hooded lamp that looks at its dial
    T=F@T_(x,y,z)@M.Rotation(a,4,'Z');add(cap([(.0042,0),(.0042,.009),(.0036,.0104),(.002,.0108)],14),T,0,0,BLK,1.4,1.2);add(quad(.0052,.0028),T@T_(0,-.00425,.0066)@M.Rotation(math.pi/2,4,'X'),0,5,(.45,1.,.74),1,0,False)
def needle(F,x,y,z,r,n,l,wd,col,i,name=None): # a folded pointer with a counterweight and a hub
    p=part(n,[round(v,5) for v in F@V((x,y,z))],[round(v,5) for v in F.to_3x3()@V((0,0,1))]);b=bmesh.new();q=[(-wd*.9,-l*.24*r),(-wd*1.05,l*r*.70),(0,l*r),(wd*1.05,l*r*.70),(wd*.9,-l*.24*r)];lo=[b.verts.new((u,v,-.0006)) for u,v in q];mi=[b.verts.new((u,v,.0002)) for u,v in q];t0=b.verts.new((0,-l*.24*r,.0010));t1=b.verts.new((0,l*r*.70,.0010))
    b.faces.new((mi[0],t0,t1,mi[1]));b.faces.new((mi[1],t1,mi[2]));b.faces.new((mi[2],t1,mi[3]));b.faces.new((mi[3],t1,t0,mi[4]));b.faces.new((mi[4],t0,mi[0]))
    for k in range(5):b.faces.new((lo[(k+1)%5],lo[k],mi[k],mi[(k+1)%5]))
    bmesh.ops.recalc_face_normals(b,faces=b.faces);add(b,F@T_(x,y,z),p,8,col,1.5,0,False);R_=.0052-.0011*i;add(cap([(R_,-.0006),(R_,.0010),(R_*.8,.0018),(R_*.4,.0020)],18),F@T_(x,y,z),p,2,(.03,.03,.03),1.5,.5);NDL.append({'p':n,'l':round(l*r,5),'w':wd,'z':round(z,5),'i':i,'f':[[round(c,5) for c in F.to_3x3().col[k]] for k in range(3)]});return p
def bezel(F,x,y,r,z,deep=.012,seg=60,fl=True): # flange, screws, deep ring, glass
    if fl:
        add(flange(r*2.42,r*.70,.0008,r*1.10),F@T_(x,y,z),0,0,BLK,1.4,1.1)
        for i in range(4):a=math.radians(45+90*i);screw(F,x+r*1.29*math.cos(a),y+r*1.29*math.sin(a),.0027,z+.0030)
    add(ring([(r*1.16,.002),(r*1.16,.0085),(r*1.135,.0110),(r*1.09,.0120),(r*1.060,.0121),(r*1.040,.0117),(r*1.022,.0106),(r*1.008,.0092),(r*1.004,.0085),(r*.985,.0083),(r*.982,.0070),(r*.980,.0040),(r*.978,.0005)],seg),F@T_(x,y,z),0,0,BLK,1.6,1.3)
    T=F@T_(x,y,z+.0088);GLS.append({'c':[round(v,5) for v in T@V((0,0,0))],'x':[round(v,5) for v in T.to_3x3()@V((r*1.012,0,0))],'y':[round(v,5) for v in T.to_3x3()@V((0,r*1.012,0))]})
def dial(name,F,x,y,r,needles,z=.010):
    bezel(F,x,y,r,z);decal('dial:'+name,F,x,y,r*1.985,r*1.985,z+.0009,0,6,BLK)
    for i,(n,l,wd,col) in enumerate(needles):needle(F,x,y,z+.0036+i*.0016,r,n,l,wd,col,i)
    if y>-.05:lampost(F,x-r*.86,y+r*1.36,z);lampost(F,x+r*.86,y+r*1.36,z)
SCR=[]
def key(F,x,y,w,h,z,c=(.042,.044,.041)):
    add(rframe(w+.0044,h+.0044,w+.0010,h+.0010,.0018,.0022,.0014,2),F@T_(x,y,z),0,0,BLK,1.2,.8);add(plate(w,h,.0062,.0016,.0011,2),F@T_(x,y,z-.0005),0,2,c,1.6,1);add(quad(w*.42 if w>h else .0011,.0011 if w>h else h*.42),F@T_(x,y,z+.00575),0,3,(.42,.42,.36),1,0,False)
def crt(slot,F,x,y,w,h,keys=True):
    bw=.0185;W_,H_=w+bw*2,h+bw*2+.006;Z=.030
    # the frame: a casting with a broken outer edge and a deep sloped throat down to the glass
    k=11;Lp=[rloop(W_,H_,.013,.006,k),rloop(W_,H_,.013,Z-.004,k),rloop(W_-.0026,H_-.0026,.0120,Z-.0010,k),rloop(W_-.0076,H_-.0076,.0100,Z,k),rloop(w+.0125,h+.0125,.0175,Z,k),rloop(w+.0090,h+.0090,.0165,Z-.0008,k),rloop(w+.0068,h+.0068,.0155,Z-.0034,k),rloop(w+.0012,h+.0012,.0135,Z-.0150,k),rloop(w-.0002,h-.0002,.0130,Z-.0215,k)]
    b=bmesh.new();Q=[[b.verts.new(p) for p in l] for l in Lp];n=len(Q[0])
    for a,c in zip(Q,Q[1:]):
        for i in range(n):b.faces.new((a[i],a[(i+1)%n],c[(i+1)%n],c[i]))
    add(b,F@T_(x,y-.002,0),0,0,BLK,1.7,1.25)
    b=quad(w,h,24,18,.0070);o=len(SCR);T=F@T_(x,y-.002,.0100);b.verts.index_update()
    SCR.append({'s':slot,'n':[25,19],'p':[round(c,5) for v in b.verts for c in T@v.co],'c':[round(v,5) for v in T@V((0,0,0))]});add(b,T,0,9,(.02,.03,.02),.3,0)
    ctl(slot,F,x,y,w,h,.016)
    if keys:
        for i in range(5):
            for s in(-1,1):key(F,x+s*(w/2+bw*.56),y-.002+h*(.36-.18*i),.0072,.0115,Z)
        for i in range(5):key(F,x+w*(-.32+.16*i),y-h/2-bw*.68-.002,.0140,.0074,Z)
    for a in(-1,1):
        for q in(-1,1):screw(F,x+a*(w/2+bw*.52),y-.002+q*(h/2+bw*.72),.0030,Z-.0002)
    for a,t in((-1,'BRT'),(1,'CON')):knob(F,x+a*(w*.43),y+h/2+bw*.60-.002,.0052,.0065,0,Z,RUB,False)
def dymo(t,F,x,y,w=.040,h=.0088,z=.0100,rot=0): # raised letters on a strip of tape
    T=F@T_(x,y,z)@M.Rotation(math.radians(rot),4,'Z');add(box(w,h,.0008,.0002),T@T_(0,0,.0003),0,2,(.02,)*3,1.4,0);decal('dymo:'+t,T,0,0,w,h,.0008,0,3,(.02,)*3)
def tape(t,F,x,y,w,h,z=.0100,rot=0):
    T=F@T_(x,y,z)@M.Rotation(math.radians(rot),4,'Z');decal('tape:'+t,T,0,0,w,h,.0004,0,3,(.45,.42,.32))
# ---------------------------------------------------------------- the panel
C=frame((0,-.308,-.705),0,-13);HW=.408
L=frame((-HW,-.308,-.705),24,0)@M.Rotation(math.radians(-13),4,'X');R=frame((HW,-.308,-.705),-24,0)@M.Rotation(math.radians(-13),4,'X')
add(box(HW*2+.01,.36,.004,0),C@T_(0,-.08,-.012),0,0,BLK,.7);add(box(.66,.36,.004,0),L@T_(-.33,-.08,-.012),0,0,BLK,.5);add(box(.66,.36,.004,0),R@T_(.33,-.08,-.012),0,0,BLK,.5)
panel(C,0,-.008,.352,.285,PAN,.010,False);crt('A',C,0,-.003,.296,.220)
for s,F,k in((-1,'B',0),(1,'C',0)):
    panel(C,s*.290,.026,.222,.216,PAN,.010,False);crt(F,C,s*.290,.029,.188,.156)
# under the left screen the caution lights, under the right the master arm and the light knob
panel(C,-.290,-.112,.222,.056,PAN,.010,False)
for s in(-1,1):screw(C,-.290+s*.1062,-.112,.0022,.010);crt_l=C@T_(-.290,-.112,.0146);b=quad(.202,.050);b.verts.index_update()
SCR.append({'s':'L','n':[2,2],'p':[round(c,5) for v in b.verts for c in crt_l@v.co],'c':[round(v,5) for v in crt_l@V((0,0,0))]});b.free()
for i in range(5):
    for j in range(2):add(rframe(.0402,.0248,.0362,.0208,.0064,.0022,.0018,4),C@T_(-.290+(i-2)*.0404,-.112+(j-.5)*.0250,.010),0,0,BLK,1.4,1)
panel(C,.290,-.114,.222,.060,PAN);G_=C@T_(.232,-.105,.010)
add(box(.042,.050,.003,.001),G_,0,0,(.30,.20,.015),1,1.4);toggle(C,.232,-.112,part('arm',C@V((.232,-.112,.014)),C.to_3x3()@V((1,0,0))),.0115,.021)
gp=part('guard',C@V((.232,-.084,.019)),C.to_3x3()@V((1,0,0)))
for s in(-1,1):add(box(.0024,.036,.022,.0009,2),C@T_(.232+s*.0115,-.104,.0245),gp,2,RED,1.3,1.5)
add(box(.0254,.026,.0024,.0009,2),C@T_(.232,-.109,.035),gp,2,RED,1.3,1.5);add(box(.0254,.012,.0024,.0009,2),C@T_(.232,-.090,.0328)@M.Rotation(math.radians(-22),4,'X'),gp,2,RED,1.3,1.5);add(cyl(.0025,.03,10),C@T_(.232,-.084,.019)@M.Rotation(math.pi/2,4,'Y'),0,1,ALU)
decal('txt:MASTER ARM',C,.232,-.1355,.048,.0085,.0106);ctl('arm',C,.232,-.108,.056,.062,.025)
for i,(n,t) in enumerate((('zoom','MAP'),('swap','PAGE'),('light','LIGHT'))):
    x=.282+i*.040;kp=part(n,C@V((x,-.106,.01)),C.to_3x3()@V((0,0,1)));knob(C,x,-.106,.0118,.017,kp);decal('txt:'+t,C,x,-.1335,.034,.0085,.0106);ctl(n,C,x,-.110,.039,.058,.015)
# wings: attitude, speed, height on the left; threat scope, torque, engine on the right; a third column for wide screens
panel(L,-.086,.030,.160,.166,hole=.0585,hy=.004);panel(L,-.086,-.112,.160,.108);panel(L,-.228,.030,.118,.166);panel(L,-.228,-.112,.118,.108);panel(L,-.352,.030,.118,.166);panel(L,-.36,-.120,.13,.124,GRN)
panel(R,.086,.030,.160,.166);panel(R,.086,-.112,.160,.108);panel(R,.228,.030,.118,.166);panel(R,.228,-.112,.118,.108);panel(R,.352,.030,.118,.166);panel(R,.36,-.120,.13,.124,GRN)
bx,by,br=-.086,.034,.056;bezel(L,bx,by,br*.97,.010,seg=64);lampost(L,bx-.05,by+.070,.010);lampost(L,bx+.05,by+.070,.010);add(ring([(br*.96,.0125),(br*.90,.0060),(br*.90,-.010)],40),L@T_(bx,by,.0),0,0,(.012,)*3,1.2,0)
bp=part('ball',L@V((bx,by,-.024)),L.to_3x3()@V((0,0,1)));b=bmesh.new();bmesh.ops.create_uvsphere(b,u_segments=72,v_segments=48,radius=.050);bmesh.ops.delete(b,geom=[v for v in b.verts if v.co.z<.004],context='VERTS');add(b,L@T_(bx,by,-.024)@M.Diagonal((1.12,1.12,.80,1)),bp,7,(.05,)*3,.6,0)
add(ring([(.0545,.0074),(.0468,.0074),(.0463,.0068),(.0463,-.008)],64),L@T_(bx,by,0),0,0,(.024,.025,.025),1.2,.1)
for d_ in(-90,-60,-45,-30,-20,-10,0,10,20,30,45,60,90):
    lg=d_%30==0;add(box(.0011 if lg else .0007,.0052 if lg else .0036,.0006,0),L@T_(bx,by)@M.Rotation(math.radians(-d_),4,'Z')@T_(0,.0474+(.0026 if lg else .0018),.0075),0,8,(.72,.71,.64),1,0,False)
def poly(F,pts,z,h,p,c): # a flat shape with a chamfer
    b=bmesh.new();A=[b.verts.new((x,y,z+h)) for x,y in pts];D=[b.verts.new((x,y,z)) for x,y in pts];b.faces.new(A);n=len(pts)
    for i in range(n):b.faces.new((D[i],D[(i+1)%n],A[(i+1)%n],A[i]))
    bmesh.ops.recalc_face_normals(b,faces=b.faces);add(b,F,p,8,c,1.2,0,False)
BF=L@T_(bx,by,0);bk=part('bank',BF@V((0,0,0)),L.to_3x3()@V((0,0,1)));poly(BF,[(-.0030,.0395),(.0030,.0395),(0,.0456)],.0060,.0006,bk,(.80,.50,.05))
for s_ in(-1,1):poly(BF,[(s_*x,y) for x,y in((.0365,.0012),(.0365,-.0012),(.0150,-.0012),(.0098,-.0072),(.0062,-.0030),(.0076,-.0014),(.0096,-.0038),(.0138,.0012))],.0168,.0008,0,(.80,.47,.04))
add(cap([(.0017,.0168),(.0017,.0176),(.0012,.0179)],14),BF,0,8,(.80,.47,.04),1,0)
SF=L@T_(bx,by-.0700,.0092);add(plate(.052,.0132,.0052,.0040,.0010,6),SF,0,0,BLK,1.5,1.1);arc_=lambda x:.0022*((x/.019)**2-.4)
add(tube([(x,arc_(x),.0046) for x in np.linspace(-.019,.019,25)],.0040,18),SF,0,8,(.20,.24,.16),1.2,0)
for s_ in(-1,1):add(box(.0005,.0080,.0005,0),SF@T_(s_*.0046,arc_(.0046),.0089),0,3,(.004,)*3,1,0,False)
sp_=part('slip',SF@V((0,.0868,0)),L.to_3x3()@V((0,0,1)));b=bmesh.new();bmesh.ops.create_uvsphere(b,u_segments=20,v_segments=14,radius=.0034);add(b,SF@T_(0,arc_(0),.0062),sp_,2,(.006,)*3,1.4,0)
W=(.75,.72,.62);OR=(.85,.30,.03)
dial('speed',L,-.228,.040,.044,[('speed',.80,.0017,W)]);gb=part('gear',L@V((-.228,.040,.0120)),L.to_3x3()@V((0,0,1)));b=bmesh.new();b.faces.new([b.verts.new(q) for q in((-.0042,.0432,0),(0,.0335,0),(.0042,.0432,0))]);add(b,L@T_(-.228,.040,.0122),gb,8,(1.,.40,.03),1,0,False);dial('alt',L,-.086,-.101,.044,[('alt2',.80,.0019,W)])
T=L@T_(-.086,-.101-.0112,.0118);add(rframe(.0272,.0106,.0242,.0078,.0012,.0014,.0010,4),L@T_(-.086,-.101-.0112,.0108),0,0,BLK,1.3,.4);b=quad(.0244,.0080);b.verts.index_update();SCR.append({'s':'N0','n':[2,2],'p':[round(c,5) for v in b.verts for c in T@v.co],'c':[round(v,5) for v in T@V((0,0,0))]});b.free()
ro=(.086,.034);r=.058;bezel(R,*ro,r,.010,seg=64);GLS.pop()
b=quad(r*2,r*2,12,12,.004);b.verts.index_update();T=R@T_(*ro,.0125);SCR.append({'s':'T','n':[13,13],'p':[round(c,5) for v in b.verts for c in T@v.co],'c':[round(v,5) for v in T@V((0,0,0))]});add(b,T,0,9,(.02,.03,.02),.3,0);ctl('T',R,*ro,r*2,r*2,.01)
decal('txt:THREAT',R,.086,-.0425,.05,.0085,.0106);knob(R,.148,-.040,.0062,.010);knob(R,.024,-.040,.0062,.010)
dial('torque',R,.086,-.101,.044,[('tq1',.80,.0020,W),('tq2',.62,.0016,OR)]);dial('engine',R,.228,.040,.044,[('hull',.80,.0019,W)])
dial('rotor',R,.352,.040,.040,[('nr',.80,.0016,W)]);dial('clock',L,-.352,.040,.040,[('hr',.5,.0024,W),('mn',.8,.0014,W)])
for F,s in((L,-1),(R,1)):
    for j in range(2):
        for i in range(3):toggle(F,s*(.325+.035*i),-.098-.045*j,0,.010,.016,-22 if (i+j)%3 else 22);decal('txt:'+['HYD','ANTI ICE','GEN 1','GEN 2','PITOT','FUEL'][i+3*j],F,s*(.325+.035*i),-.118-.045*j,.026,.006,.0106)
    if s<0:
        for i in range(4):knob(F,s*(.195+.022*i),-.160,.0065,.011)
toggle(L,-.206,-.100,part('lamp',L@V((-.206,-.100,.014)),L.to_3x3()@V((1,0,0))));decal('txt:SEARCH LIGHT',L,-.206,-.125,.044,.0065,.0106);ctl('lamp',L,-.206,-.104,.05,.05,.015);toggle(L,-.250,-.100);decal('txt:NVG',L,-.250,-.125,.024,.0065,.0106)
# what a crew leaves behind: tape, labels, looms of cable with their clamps
dymo('RAVEN 21',C,-.342,-.1325,.050,.0088);dymo('NO COFFEE HERE',R,.231,-.036,.078,.0086,rot=-.8);tape("bull's lucky gauge",R,.352,-.034,.074,.013,rot=2.2);dymo('117.9 TOWER',L,-.352,-.036,.066,.0086,rot=.6);tape('min 200 ft!!',L,-.228,-.034,.062,.012,rot=-2)
def loom(pts,n=5,r=.0042,clamp=(.35,.7),seed=1):
    P=[V(p) for p in pts];q=[]
    for i in range(len(P)-1):
        a,b_,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
        for k in range(6):t=k/6;q.append(.5*((2*b_)+(c-a)*t+(2*a-5*b_+4*c-d)*t*t+(3*b_-a-3*c+d)*t**3))
    q.append(P[-1])
    for j in range(n):
        a=j/n*math.tau+seed;off=[V((math.cos(a+.10*i)*r*1.5,math.sin(a+.10*i)*r*1.1,math.sin(a+.10*i)*r*.9)) for i in range(len(q))]
        add(tube([p+o for p,o in zip(q,off)],r*(.75+.25*((j*7+seed)%3)/2),8,False),M(),0,2,[(.022,)*3,(.05,.048,.042),(.028,)*3,(.17,.025,.018),(.10,.10,.095)][(j+seed)%5],1.1,.2)
    for t in clamp:
        i=int(t*(len(q)-2));d=(q[i+1]-q[i]).normalized();m=d.to_track_quat('Z','Y').to_matrix().to_4x4();m.translation=q[i];add(ring([(r*3.0,-.005),(r*3.15,-.004),(r*3.15,.004),(r*3.0,.005)],20),m,0,1,(.26,.26,.25),1.3,1)
for s in(-1,1):
    loom([(s*.404,-.158,-.712),(s*.406,-.262,-.690),(s*.404,-.36,-.668),(s*.425,-.45,-.640),(s*.50,-.54,-.58)],5,.0034,(.2,.55),2+s)
    loom([(s*.62,-.40,-.60),(s*.66,-.47,-.52),(s*.72,-.50,-.44)],4,.0032,(.5,),5)
loom([(-.40,-.452,-.650),(-.20,-.458,-.655),(.0,-.452,-.655),(.2,-.459,-.655),(.40,-.452,-.650)],4,.0038,(.12,.38,.62,.88),4)
# ---------------------------------------------------------------- glare shield: padded roll, stitched edge, flat top falling away forward
def zp(x):a=abs(x);return -.705+max(0,a-HW)*math.tan(math.radians(24))
def tl(x):a=abs(x);return .2385+.030*max(0,min(1,(a-.30)/.5))**1.3
PI_=.0068;xs=np.unique(np.round(np.concatenate([np.linspace(-1.06,-.78,24),np.arange(-.78,.78,PI_/4),np.linspace(.78,1.06,24)]),6))
# a foam roll under hide: hem with its row of stitches, the roll, a second seam behind it, the flat top
prof=[(-.030,-.0365),(-.0290,-.0330),(-.0018,-.0335),(.0008,-.0325),(.0014,-.0300),(.0014,-.0272),(.0012,-.0252),(.0016,-.0236)]+[(-.0112+.0150*math.cos(a),-.0118+.0140*math.sin(a)) for a in np.radians((-52,-36,-20,-4,12,28,44,60,76,92,108))]+[(-.0215,-.0002),(-.0236,-.0006),(-.0258,.0006),(-.0300,.0014),(-.038,.0010),(-.06,-.003),(-.14,-.020),(-.26,-.054)]
STH=5;SNB=20
b=bmesh.new();rows=[]
for x in xs:
    zc=zp(x)+.030;y=-tl(x)*-zc;w=.0010*noise.noise(V((x*9,0,0)))+.0007*noise.noise(V((x*31,3,0)));pk=.5+.5*math.cos(x/PI_*math.tau) if abs(x)<.78 else 0
    row=[]
    for k,(dz,dy) in enumerate(prof):
        wr=.0010*noise.noise(V((x*34,k*.55,1)))*(8<k<18)+.0009*noise.noise(V((x*80,k*.8,5)))*(k>6);d_=(-.0008*(k==STH)-.0004*(k in(STH-1,STH+1)))*pk
        row.append(b.verts.new((x*(1+.12*max(0,-dz)),y+dy+w*(k>7)+wr+(-.0008*pk if k==SNB else 0),zc+dz+wr*.6*(7<k<16)+d_)))
    rows.append(row)
for a,c in zip(rows,rows[1:]):
    for k in range(len(prof)-1):b.faces.new((a[k],c[k],c[k+1],a[k+1]))
bmesh.ops.recalc_face_normals(b,faces=b.faces)
if sum(f.normal.y for f in b.faces)<0:bmesh.ops.reverse_faces(b,faces=b.faces)
ROLL=(add(b,M(),0,4,SHIELD,1.1,.25),len(prof),len(rows));ROLL_PC=NPC
b=bmesh.new();ro=[]   # dark curtain behind the instrument plates: no street through the joints
for x in xs[::4]:zc=zp(x)-.062;ro.append([b.verts.new((x*1.06,y,zc+d)) for y,d in((-tl(x)*(-zp(x)+.062)-.012,0),(-.44,.03))])
for a,c in zip(ro,ro[1:]):b.faces.new((a[1],c[1],c[0],a[0]))
add(b,M(),0,4,(.02,.022,.02),1.,.1)
for x in np.arange(-.78,.78,PI_): # waxed thread, a slack bridge from hole to hole
    x=float(np.round(x/PI_)*PI_);sk=.0004*math.sin(x*733)
    for k,dz_,dy_ in((STH,1,0),):
        P=[]
        for t in(0.,.12,.3,.5,.7,.88,1.):
            q=x+PI_*(.06+.88*t);zc=zp(q)+.030;y=-tl(q)*-zc;h_=.00085*math.sin(t*math.pi)**.6-.0004;P.append((q,y+prof[k][1]+(h_ if dy_ else sk*(t-.5)*2),zc+prof[k][0]+(h_ if dz_ else 0)))
        add(tube(P,.00066,7,False),M(),0,3,(.34,.33,.27),1.1,0)
# eyebrow lights in the lip
for i,x in enumerate((-.205,.205)):
    F=frame((x,-tl(x)*.675-.0115,-.6715),0,-6);add(rframe(.0640,.0225,.0558,.0153,.0075,.003,.0012,3),F@T_(0,0,-.002),0,0,BLK,1.6,1.3);b=quad(.056,.0155);b.verts.index_update();T=F@T_(0,0,.0026);SCR.append({'s':'LM'[0]+str(i),'n':[2,2],'p':[round(c,5) for v in b.verts for c in T@v.co],'c':[round(v,5) for v in T@V((0,0,0))]});b.free();ctl('caut'+str(i),F,0,0,.064,.024,.004)
# ---------------------------------------------------------------- canopy: flat plates, riveted posts, rubber seals, sill, grab handle
def bar(a,b_,w,t,c=GRN,n=1,d=.7,m=0,bev=.004,roll=0):
    a,b_=V(a),V(b_);z=(b_-a).normalized();x=V((0,0,1)).cross(z);x=x.normalized();y=z.cross(x);T=M((x,y,z)).transposed().to_4x4();T.translation=(a+b_)/2;T=T@M.Rotation(roll,4,'Z');add(box(w,t,(b_-a).length,bev),T,0,m,c,d);return T,(b_-a).length
for s in(-1,1):
    A,B=(s*.868,-.262,-.965),(s*.680,.660,-.745);T,l=bar(A,B,.030,.050,GRN,d=1.2,bev=.005,roll=s*.55);add(box(.044,.0036,l,.0014),T@T_(0,-.0262,0),0,0,GRN,1.2,1.3);add(box(.044,.0036,l,.0014),T@T_(0,.0262,0),0,0,GRN,1.2,1.3)
    for o_ in(-1,1):add(tube([(A[0]+(B[0]-A[0])*t-s*.020*o_,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t+(.006 if o_>0 else -.012)) for t in np.linspace(0,1,14)],.0062,10,False),M(),0,2,RUB,1.1,.4)
    for i in range(22):add(cap([(.0036,0),(.0033,.0011),(.0022,.0019),(.0009,.0022)],9),T@T_(-s*.015 if i%2 else s*.015,-.0280,(i/21-.5)*l*.96)@M.Rotation(math.pi/2,4,'X'),0,0,GRN,1.2,1.4)
    for i in range(22):add(cap([(.0036,0),(.0033,.0011),(.0022,.0019),(.0009,.0022)],9),T@T_(-s*.015 if i%2 else s*.015,.0280,(i/21-.5)*l*.96)@M.Rotation(-math.pi/2,4,'X'),0,0,GRN,1.2,1.4)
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
        panel(CF,0,.14-.17*j,.146,.15,PAN,.010)
        for i in range(3):knob(CF,-.042+.042*i,.165-.17*j,.009,.013)
        for i in range(4):toggle(CF,-.045+.03*i,.11-.17*j,0,.010,.015,-22 if i%2 else 22)
        decal('txt:'+['VHF','UHF','ICS','ECS','IFF','NAV'][j+(0 if s<0 else 3)],CF,0,.140-.17*j,.06,.009,.0106)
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
# cyclic: AH-64 grip with trigger guard and thumb hats
CY=frame((.0,-.505,-.400),0,0)@M.Rotation(math.radians(-14),4,'X')@M.Rotation(math.radians(0),4,'Z');cy=part('cyclic',(.0,-.86,-.36),(1,0,0));tr=part('trigger',CY@V((.02,.034,-.02)),CY.to_3x3()@V((0,1,0)))
add(tube([(0,-.33,.03),(0,-.20,.012),(0,-.075,.0),(0,-.066,0),(0,-.05,0),(.001,.0,0),(0,.040,0),(0,.052,-.002)],[.012,.012,.012,.021,.0165,.0165,.0175,.020],18),CY,cy,2,RUB,.8,.5)
GB=(.040,.042,.040);GF=CY@T_(-.002,.068,-.006)@M.Rotation(math.radians(18),4,'X');add(box(.046,.036,.046,.010,5),GF,cy,2,GB,1.4,1)
def button(F,x,y,z,r,h,c,p,col=True): # in its own collar
    if col:add(ring([(r*1.55,0),(r*1.55,.0014),(r*1.40,.0022),(r*1.18,.0022),(r*1.12,.0006)],22),F@T_(x,y,z),p,1,(.20,.20,.19),1.6,.9)
    add(cap([(r,0),(r,h*.72),(r*.90,h*.92),(r*.66,h)],22),F@T_(x,y,z),p,2,c,1.6,.8)
def hat(F,x,y,z,r,p): # four-way switch: a stalk, a cross of ridges
    add(ring([(r*1.35,0),(r*1.35,.0012),(r*1.2,.0020),(r*.6,.0022)],24),F@T_(x,y,z),p,1,(.20,.20,.19),1.6,.9);add(cyl(r*.42,.0055,14),F@T_(x,y,z+.0028),p,1,ALU,1.4,.4);add(cap([(r*.92,.0052),(r,.0062),(r,.0084),(r*.88,.0094),(r*.55,.0088)],24),F@T_(x,y,z),p,2,(.05,.052,.050),1.6,1)
    for i in range(4):add(box(r*.24,r*.58,.0016,.0004,2),F@T_(x,y,z+.0096)@M.Rotation(i*math.pi/2,4,'Z')@T_(0,r*.58,0),p,2,(.07,.072,.068),1.6,1)
def gplate(F,w,h,z,p,lab):
    add(plate(w,h,.0016,.004,.0005,4),F@T_(0,0,z),p,0,BLK,1.6,1.3)
    for a in(-1,1):
        for b in(-1,1):add(cap([(.0019,0),(.0019,.0006),(.0012,.0011)],12),F@T_(a*(w/2-.0034),b*(h/2-.0034),z+.0016),p,1,(.2,.2,.19),1.6,.8)
    for t,x,y,q in lab:decal('txt:'+t,F,x,y,q,.0042,z+.0018,p,0,BLK)
gplate(GF,.038,.028,.0228,cy,[('TRIM',-.0085,-.0105,.012),('WPN',.0098,-.0105,.010)]);hat(GF,-.0085,.0018,.0244,.0062,cy);hat(GF,.0098,.0018,.0244,.0050,cy)
for x,z,c,q in((-.012,-.008,(.40,.03,.02),.0052),(.011,-.006,(.42,.29,.03),.0044),(0,.010,(.09,)*3,.0040)):button(GF@T_(0,.0178,0)@M.Rotation(-math.pi/2,4,'X'),x,-z,0,q,.0065,c,cy)
# collective: lever, twist throttle, switch box; the left hand lies over the throttle
CO=frame((-.500,-.520,-.330),-6,0)@M.Rotation(math.radians(-46),4,'X')@M.Rotation(math.radians(-10),4,'Z');co=part('coll',(-.42,-.70,.30),(1,0,0));th=part('throttle',CO@V((0,0,0)),CO.to_3x3()@V((0,1,0)));pass
add(tube([(.01,-.36,.05),(.004,-.2,.015),(0,-.07,0),(0,.03,0),(0,.058,0)],[.014,.014,.014,.014,.014],16),CO,co,1,(.10,.105,.10),.8,.8)
add(ring([(.0155,-.05),(.0205,-.046)]+[(.0205-(i%2)*.0016,-.042+i*.0042) for i in range(22)]+[(.0155,.052)],22),CO@M.Rotation(-math.pi/2,4,'X'),th,2,RUB,.8,.5)
CB=CO@T_(0,.080,-.004);add(box(.054,.046,.052,.008,5),CB,co,2,GB,1.4,1);gplate(CB,.048,.040,.0258,co,[('JTSN',-.0125,.0032,.013),('LIGHT',.0118,.0032,.014),('RADIO',-.0125,-.0160,.014),('CUT',.0118,-.0160,.010)])
for i in range(3):button(CB,-.0125+.0243*(i%2),.0110-.0190*(i//2),.0274,.0040,.0062,[(.40,.03,.02),(.09,)*3,(.42,.29,.03)][i],co)
hat(CB,.0118,-.0080,.0274,.0050,co)
# kneeboard on the edge of the console, seat edge: seen when you look down
add(box(.10,.012,.05,.003,2),T_(.50,-.540,-.34),0,1,(.16,.16,.15),.6);KB=M.Translation((.425,-.530,-.34))@M.Rotation(math.radians(-84),4,'X')@M.Rotation(math.radians(-6),4,'Z');add(box(.125,.185,.006,.002),KB,0,1,(.16,.16,.15),.7);decal('card',KB,0,-.004,.112,.165,.0036,0,0,WHT);add(box(.06,.014,.010,.002),KB@T_(0,.083,.006),0,1,ALU,.6)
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
    if len(e.link_faces)==2 and e.calc_face_angle(0)>math.radians(80 if FA[e.link_faces[0].index][1]==3 else 38):e.smooth=False
bm.to_mesh(me);bm.free()
wn=ob.modifiers.new('w','WEIGHTED_NORMAL');wn.keep_sharp=True;wn.weight=60;bpy.ops.object.modifier_apply(modifier='w')
from mathutils.bvhtree import BVHTree
PCa=np.array(PC);Va=[V(v) for v in VS];bv_=BVHTree.FromPolygons(Va,FS);see=np.zeros(nf,bool);EY=[V(e) for e in((0,0,0),(.05,.03,0),(-.05,.03,0),(0,-.06,.02),(0,.07,-.02),(.05,-.05,-.04),(-.05,-.05,-.04))];_dv={d['v'] for d in DEC};mvp=(FAa[:,0]>0)|np.array([min(f) in _dv for f in FS]);big_=np.zeros(nf,np.float32)
for i,f in enumerate(FS):
    P=[Va[k] for k in f];c=sum(P,V())/len(P);n=(P[1]-P[0]).cross(P[2]-P[0]);n=n.normalized() if n.length>0 else V((0,0,1));d=c.length
    big_[i]=max(.22,abs(n.dot(c)/max(d,1e-6)))*.77/max(d,.4)
    if mvp[i] or len(f)>12 or FAa[i,1] in(4,6,7,8,9):see[i]=True;continue
    for e in EY:
        if see[i]:break
        for t in [c]+[c.lerp(q,k_) for q in P[:6] for k_ in(.5,.92)]:
            r_=t-e;L_=r_.length
            if n.dot(r_)>0 and FAa[i,1]!=3:continue
            h=bv_.ray_cast(e,r_/L_,L_-.0006)
            if h[0] is None or h[2]==i:see[i]=True;break
print('seen',see.sum(),'of',nf,flush=True)
pw=np.zeros(PCa.max()+1,np.float32);np.maximum.at(pw,PCa,np.where(see,big_,0.));pw=np.maximum(pw,.12);FAa[:,2]=np.clip(FAa[:,2]*pw[PCa]*1.,.05,3.);FAa[:,2]=np.where(np.isin(FAa[:,1],(6,9)),.15,FAa[:,2])
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=0,correct_aspect=False,scale_to_bounds=False);bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT')
uv=np.zeros(len(me.loops)*2,np.float32);me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)*FAa[ls][:,2:3]   # islands never mix densities: parts are separate meshes
# the hide of the glare shield lies flat in one strip, cut in eight: no seams in the light where it is stitched
_o,_k,_r=ROLL;_ar=np.concatenate([[0],np.cumsum([math.hypot(prof[i+1][0]-prof[i][0],prof[i+1][1]-prof[i][1]) for i in range(_k-1)])]);_vv=np.zeros(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',_vv);_pc=PCa[ls];_i=np.where(_pc==ROLL_PC)[0]
_j=np.where(_pc!=ROLL_PC)[0][0];_all=np.zeros(nf);me.polygons.foreach_get('area',_all);_U=uv.reshape(-1,2)
def _ua(f):q=me.polygons[f];p=_U[q.loop_start:q.loop_start+q.loop_total];return .5*abs(np.dot(p[:,0],np.roll(p[:,1],1))-np.dot(p[:,1],np.roll(p[:,0],1)))/max(FAa[f,2],1e-6)**2
_big=[f for f in np.argsort(-_all)[:400] if PCa[f]!=ROLL_PC][:60];_s=float(np.median([math.sqrt(_ua(f)/_all[f]) for f in _big if _all[f]>0]));print('uv per metre',_s,flush=True)
_f=np.repeat(np.arange(nf),[len(f) for f in FS])[_i];_fx=np.array([min(VS[v].x for v in FS[f]) for f in range(nf) if PCa[f]==ROLL_PC]);_f0=int(np.where(PCa==ROLL_PC)[0][0]);_sg=np.clip(((_fx[_f-_f0]+1.2)/.30).astype(int),0,7);_x=np.array([VS[v].x for v in _vv[_i]])
_U[_i,0]=(_x+1.2-_sg*.30)*_s*1.5+_sg*7;_U[_i,1]=_ar[(_vv[_i]-_o)%_k]*_s*1.5+40;uv=_U
me.uv_layers[0].data.foreach_set('uv',uv.ravel());bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='FRACTION',margin=.0010);bpy.ops.object.mode_set(mode='OBJECT')
me.calc_loop_triangles();print('faces',nf,'tris',len(me.loop_triangles),'decals',len(DEC),'parts',len(PARTS),flush=True)
# ---------------------------------------------------------------- export: 20 byte vertices
nl=len(me.loops);vi=np.zeros(nl,np.int32);me.loops.foreach_get('vertex_index',vi);nn=np.zeros(nl*3,np.float32);me.corner_normals.foreach_get('vector',nn);nn=nn.reshape(-1,3);me.uv_layers[0].data.foreach_get('uv',(u:=np.zeros(nl*2,np.float32)));u=u.reshape(-1,2)
co=np.array(VS,dtype=np.float32)[vi];N=np.stack([nn[:,0],nn[:,2],-nn[:,1]],1);keep=FAa[ls][:,1]!=9
lo,hi=co.min(0),co.max(0);q=(np.round((co-lo)/(hi-lo)*16383)*4).astype(np.uint16);qn=np.round(np.clip(N,-1,1)*127).astype(np.int8);qu=(np.round(np.clip(u,0,1)*16383)*4).astype(np.uint16);pt=FAa[ls][:,0].astype(np.uint8);mt=FAa[ls][:,1].astype(np.uint8)
rec=np.zeros(nl,dtype=[('p','<u2',3),('u','<u2',2),('n','i1',3),('k','u1'),('m','u1'),('c','u1',3)]);rec['p']=q;rec['u']=qu;rec['n']=qn;rec['k']=pt;rec['m']=mt
# decal corners must stay apart (they get a second uv), so tag them
own={};
for i,d in enumerate(DEC):
    for j in range(4):own[d['v']+j]=(i,j)
tag=np.array([own.get(int(v),(-1,0)) for v in vi]);cl_=FAa[ls][:,3:6].copy();vo=np.array([VCO.get(int(v),(-1,0,0)) for v in vi]);cl_=np.where(vo[:,:1]>=0,vo,cl_);rec['c']=np.round(np.sqrt(np.clip(cl_,0,1))*255).astype(np.uint8);key=np.concatenate([rec.view(np.uint8).reshape(nl,-1),tag.astype(np.int16).view(np.uint8).reshape(nl,-1)],1)
tri=np.zeros(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('loops',tri);tf=np.zeros(len(me.loop_triangles),np.int32);me.loop_triangles.foreach_get('polygon_index',tf);tri=tri.reshape(-1,3)[(FAa[tf][:,1]!=9)&see[tf]].ravel()
used=np.unique(tri);_,ix,inv=np.unique(key[used],axis=0,return_index=True,return_inverse=True);order=np.argsort(ix);rank=np.empty_like(order);rank[order]=np.arange(len(order));mp=np.full(nl,-1);mp[used]=rank[inv.ravel()];tri=mp[tri];src=used[ix[order]];rec=rec[src];print('verts',len(rec),'tris',len(tri)//3)
tg=tag[src];decs=[]
for i,d in enumerate(DEC):decs.append({'n':d['n'],'w':round(d['w'],4),'h':round(d['h'],4),'i':[int(np.where((tg[:,0]==i)&(tg[:,1]==j))[0][0]) for j in range(4)]})
rd=lambda p:{'n':p['n'],'p':[round(float(x),5) for x in p['p']],'a':[round(float(x),5) for x in p['a']]}
head=json.dumps({'lo':[float(x) for x in lo],'hi':[float(x) for x in hi],'nv':len(rec),'nt':len(tri),'parts':[rd(p) for p in PARTS],'dec':decs,'scr':SCR,'ctl':CTL,'gls':GLS,'ndl':NDL},separators=(',',':')).encode();head+=b' '*((-(4+len(head)))%4)
# vertices in order of first use, columns as delta byte planes, then deflate (fflate from three's examples opens it)
import zlib
_,fi=np.unique(tri,return_index=True);od=np.argsort(fi);rk=np.empty_like(od);rk[od]=np.arange(len(od));rec=rec[od];tri=rk[tri]
for d in decs:d['i']=[int(rk[i]) for i in d['i']]
head=json.dumps({**json.loads(head),'dec':decs},separators=(',',':')).encode()
def plane(a,bits):
    a=np.asarray(a).astype(np.int64);d=np.diff(a,prepend=0);z=(d&((1<<bits)-1)).astype(np.uint32);return b''.join(((z>>(8*i))&255).astype(np.uint8).tobytes() for i in range(bits//8))
body=b''.join(plane(rec[k][:,i],16) for k,n in(('p',3),('u',2)) for i in range(n))+b''.join(plane(rec['n'][:,i].view(np.uint8),8) for i in range(3))+rec['k'].tobytes()+rec['m'].tobytes()+b''.join(plane(rec['c'][:,i],8) for i in range(3))+plane(tri.reshape(-1,3)[:,0],24)+plane(tri.reshape(-1,3)[:,1].astype(np.int64)-tri.reshape(-1,3)[:,0]+32768,16)+plane(tri.reshape(-1,3)[:,2].astype(np.int64)-tri.reshape(-1,3)[:,0]+32768,16)
assert np.abs(tri.reshape(-1,3)[:,1:].astype(np.int64)-tri.reshape(-1,3)[:,:1]).max()<32768
open(ROOT+'/assets/pit.bin','wb').write(zlib.compress(struct.pack('<I',len(head))+head+body,9));print('pit.bin',os.path.getsize(ROOT+'/assets/pit.bin')//1024,'KB',flush=True)
if SPP<=0:sys.exit()
# ---------------------------------------------------------------- bake
sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.render.threads_mode='FIXED';sc.render.threads=4;sc.world=bpy.data.worlds.new('w');sc.world.color=(0,0,0)
def nodes(name):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');return m,t,o
m1,t,o=nodes('mask');nd=t.nodes;lk=t.links.new;Wr=nd.new('ShaderNodeAttribute');Wr.attribute_name='wear';tc=nd.new('ShaderNodeTexCoord')
def mth(op,a,b_):
    n=nd.new('ShaderNodeMath');n.operation=op
    for i,x in enumerate((a,b_)):
        if isinstance(x,(int,float)):n.inputs[i].default_value=x
        else:lk(x,n.inputs[i])
    return n.outputs[0]
def step(x,a,b_):
    r=nd.new('ShaderNodeMapRange');r.interpolation_type='SMOOTHSTEP';r.inputs[1].default_value=a;r.inputs[2].default_value=b_;lk(x,r.inputs[0]);return r.outputs[0]
def dotn(rad,smp):
    b_=nd.new('ShaderNodeBevel');b_.samples=smp;b_.inputs['Radius'].default_value=rad;g=nd.new('ShaderNodeNewGeometry');d=nd.new('ShaderNodeVectorMath');d.operation='DOT_PRODUCT';lk(b_.outputs[0],d.inputs[0]);lk(g.outputs['Normal'],d.inputs[1]);return mth('SUBTRACT',1,d.outputs['Value'])
def ao(dist,inside=False):
    a=nd.new('ShaderNodeAmbientOcclusion');a.samples=12;a.inside=inside;a.inputs['Distance'].default_value=dist;return a.outputs['AO']
# an edge is where the bevelled normal leaves the true one AND the outside is open
E_=mth('MULTIPLY',step(dotn(.0026,12),.0,.16),step(ao(.006),.55,.95));E_=mth('MULTIPLY',E_,mth('MINIMUM',mth('MULTIPLY',Wr.outputs['Fac'],.72),1))
G_=mth('MULTIPLY',mth('ADD',mth('MULTIPLY',ao(.012),.5),mth('MULTIPLY',ao(.07),.5)),1)
# hands: round the switches, knobs and grips, the lower lip of the screens, the sill
H_=None
for q,rad in [(C@V((.232,-.105,.02)),.045),(C@V((.322,-.106,.02)),.075),(L@V((-.206,-.10,.02)),.04),(L@V((-.36,-.12,.02)),.07),(R@V((.36,-.12,.02)),.07),(C@V((0,-.128,.03)),.10),(C@V((-.29,-.065,.03)),.06),(C@V((.29,-.065,.03)),.06),(V((.75,.12,-.82)),.10),(V((-.86,-.24,-.75)),.16),(V((.86,-.24,-.75)),.16),(V((.18,-.17,-.66)),.12)]:
    d=nd.new('ShaderNodeVectorMath');d.operation='DISTANCE';lk(tc.outputs['Object'],d.inputs[0]);d.inputs[1].default_value=toB(q);k=mth('SUBTRACT',1,step(d.outputs['Value'],rad*.25,rad*1.1));H_=k if H_ is None else mth('MAXIMUM',H_,k)
cb=nd.new('ShaderNodeCombineXYZ');lk(E_,cb.inputs[0]);lk(G_,cb.inputs[1]);lk(H_,cb.inputs[2]);em=nd.new('ShaderNodeEmission');lk(cb.outputs[0],em.inputs[0]);lk(em.outputs[0],o.inputs[0])
m2,t,o=nodes('sees');nd=t.nodes;lk=t.links.new;df=nd.new('ShaderNodeBsdfDiffuse');df.inputs[0].default_value=(.22,.22,.22,1);lk(df.outputs[0],o.inputs[0])
def lamp(p,to,sx,sy,col,e):
    l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.color=col;l.energy=e;ob2=bpy.data.objects.new('l',l);bpy.context.collection.objects.link(ob2);ob2.location=toB(p);d=V(toB(to))-V(toB(p));ob2.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
for s,c in((-1,(1,0,0)),(1,(0,1,0))):lamp((s*1.7,.62,-.35),(0,-.35,-.5),1.7,1.2,c,34)
lamp((0,1.5,.10),(0,-.3,-.55),1.3,1.6,(0,0,1),30);lamp((0,.75,-1.9),(0,-.1,-.6),1.5,.9,(0,0,1),9)
def bake(mat,size,kind,name,spp):
    im=bpy.data.images.new(name,size,size,float_buffer=True);im.colorspace_settings.name='Non-Color';me.materials.clear();me.materials.append(mat);n=mat.node_tree.nodes.new('ShaderNodeTexImage');n.image=im;mat.node_tree.nodes.active=n;sc.cycles.samples=spp;sc.render.bake.margin=5
    bpy.ops.object.bake(type=kind,**({'pass_filter':{'DIRECT','INDIRECT'}} if kind=='DIFFUSE' else {}));a=np.zeros(size*size*4,np.float32);im.pixels.foreach_get(a);return a.reshape(size,size,4)[::-1,:,:3]
import time;t0=time.time();MASK=not os.environ.get('NOMASK')
if MASK:MS=int(os.environ.get('MASK_SIZE',4096));a=bake(m1,MS,'EMIT','c',5);np.save(OUT+'/m.npy',a.astype(np.float16));print('mask',time.time()-t0,flush=True)
t0=time.time();a=bake(m2,int(os.environ.get('LIGHT_SIZE',1536)),'DIFFUSE','l',SPP);np.save(OUT+'/v.npy',a.astype(np.float16));print('sees',time.time()-t0,[np.percentile(a[...,k],[50,90,99]) for k in range(3)],flush=True)
