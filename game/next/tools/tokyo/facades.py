# Facade bays of 1960-1989 Tokyo, modelled with real depth and rendered straight on (Blender as a module, Cycles).
#   python facades.py <outDir> [first] [last]      one bay x one storey per tile; passes: albedo, normal, occlusion, material id, depth
#   python facades.py <outDir> pack <assets dir>   packs every rendered tile
import sys,os,math,random
import numpy as np
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);PX=256
W1,W2,FX,GL=0.,.34,.67,1.          # material ids: wall (takes the first tint), second wall colour, own colour, glass
class Tile:
    def __init__(s,w,h):s.w,s.h,s.b=w,h,[]
    # x0,x1,z0,z1 in metres, d0 (front) and d1 (back): depth behind the wall face, negative stands out
    def box(s,x0,x1,z0,z1,d0,d1,c=(.62,)*3,i=W1,r=.6):s.b.append((x0,x1,z0,z1,d0,d1,c if isinstance(c,tuple) else (c,)*3,i));return s
    def wall(s,holes,d=.35,c=.62,i=W1,f=0.):                       # a wall with rectangular openings, cut into boxes
        X=sorted({0,s.w,*[v for h in holes for v in h[:2]]});Z=sorted({0,s.h,*[v for h in holes for v in h[2:]]})
        for a,b in zip(X,X[1:]):
            for e,g in zip(Z,Z[1:]):
                m,n=(a+b)/2,(e+g)/2
                if not any(q[0]<m<q[1] and q[2]<n<q[3] for q in holes):s.box(a,b,e,g,f,f+d,c,i)
        return s
    def win(s,x0,x1,z0,z1,d=.14,n=2,fr=(.60,.62,.63),t=.05,rail=0,slide=1): # frame, sashes, glass
        s.box(x0,x1,z0,z1,d+.05,d+.06,.06,GL)
        for a,b,e,g in((x0,x1,z1-t,z1),(x0,x1,z0,z0+t),(x0,x0+t,z0,z1),(x1-t,x1,z0,z1)):s.box(a,b,e,g,d-.05,d+.06,fr,FX)
        for k in range(1,n):x=x0+(x1-x0)*k/n;s.box(x-t*.5,x+t*.5,z0,z1,d-(.03 if slide else .05),d+.05,fr,FX)
        if rail:z=z0+(z1-z0)*rail;s.box(x0,x1,z-t*.5,z+t*.5,d-.03,d+.05,fr,FX)
        return s
    def ac(s,x,z,d=0,w=.8):                                       # condenser unit standing out
        g=(.66,.64,.58);s.box(x,x+w,z,z+.56,d-.34,d,g,FX);s.box(x+.06,x+w*.62,z+.05,z+.5,d-.35,d-.34,(.22,.22,.22),FX)
        for k in range(7):s.box(x+.06,x+w*.62,z+.08+k*.06,z+.1+k*.06,d-.36,d-.35,(.5,.5,.47),FX)
        s.box(x+w*.66,x+w-.04,z+.1,z+.46,d-.345,d-.34,(.52,.51,.47),FX);s.box(x+.05,x+.1,z-.12,z,d-.3,d,(.3,.3,.3),FX);s.box(x+w-.1,x+w-.05,z-.12,z,d-.3,d,(.3,.3,.3),FX);return s
    def bars(s,x0,x1,z0,z1,d,n,c=(.55,.56,.56),t=.022):
        for k in range(n+1):x=x0+(x1-x0)*k/n;s.box(x-t/2,x+t/2,z0,z1,d,d+t,c,FX)
        s.box(x0,x1,z1-.04,z1,d-.01,d+t+.01,c,FX);s.box(x0,x1,z0,z0+.04,d-.01,d+t+.01,c,FX);return s
    def pipe(s,x,r=.05,d=0,c=(.52,.5,.46)):s.box(x-r,x+r,0,s.h,d-2*r-.03,d-.03,c,FX);s.box(x-r*1.5,x+r*1.5,s.h*.5,s.h*.5+.05,d-2*r-.05,d,c,FX);return s
R=random.Random(7);T=[]
AL=(.60,.62,.63);BR=(.20,.135,.08);BK=(.05,.05,.055);WH=(.78,.78,.76)
def tile(n,w,h):
    def d(f):t=Tile(w,h);f(t);T.append((n,t));return f
    return d
# ---- offices and small commercial buildings
@tile('punch',3,3.3)
def _(t):t.wall([(.45,2.55,.95,2.6)]).win(.45,2.55,.95,2.6).box(.38,2.62,.86,.95,-.07,.12,.55,W2)
@tile('punch2',3,3.3)
def _(t):
    t.wall([(.3,1.35,.95,2.65),(1.65,2.7,.95,2.65)]);t.win(.3,1.35,.95,2.65,n=1,rail=.72).win(1.65,2.7,.95,2.65,n=1,rail=.72)
    for x in(.24,1.59):t.box(x,x+1.17,.87,.95,-.06,.1,.55,W2)
@tile('ribbon',3,3.5)
def _(t):t.wall([(0,3,1.05,2.75)]).win(-.05,3.05,1.05,2.75,d=.1,n=3,slide=0).box(0,3,.99,1.05,-.05,.1,AL,FX)
@tile('ribbonfin',3,3.5)
def _(t):t.wall([(0,3,1.15,2.8)]).win(-.05,3.05,1.15,2.8,d=.22,n=2,rail=.28,slide=0).box(0,3,2.8,2.95,-.38,.1,.6,W2).box(0,3,1.0,1.15,-.12,.1,.6,W2)
@tile('grid',3,3.4)
def _(t):t.wall([(.28,2.72,.42,3.05)],d=.6).win(.28,2.72,.42,3.05,d=.45,n=2,rail=.3,slide=0).box(0,.28,0,3.4,-.12,0,.62,W1).box(2.72,3,0,3.4,-.12,0,.62,W1)
@tile('fins',3,3.6)
def _(t):
    t.box(0,3,0,1.05,.12,.3,.5,W2).win(-.05,3.05,1.05,3.0,d=.16,n=2,slide=0).box(0,3,3.0,3.6,.12,.3,.5,W2)
    for x in(0,1.5,3):t.box(x-.09,x+.09,0,3.6,-.3,.2,.68,W1)
@tile('curtain',3,3.6)
def _(t):
    t.box(0,3,0,.95,.03,.1,(.10,.14,.17),W2).win(-.02,3.02,.95,3.6,d=.02,n=2,slide=0,t=.045)
    for x in(0,1.5,3):t.box(x-.035,x+.035,0,3.6,-.1,.05,AL,FX)
    t.box(0,3,.92,.98,-.05,.05,AL,FX).box(0,3,3.56,3.6,-.05,.05,AL,FX)
@tile('bronze',3,3.6)
def _(t):
    t.box(0,3,0,.8,.03,.1,(.16,.105,.06),W2).win(-.02,3.02,.8,3.6,d=.02,n=2,slide=0,fr=BR)
    for x in(0,1,2,3):t.box(x-.03,x+.03,0,3.6,-.13,.05,BR,FX)
    t.box(0,3,.78,.84,-.03,.05,BR,FX)
@tile('silver',3,3.6)
def _(t):
    t.box(0,3,0,3.6,.05,.1,.06,GL)
    for x in(0,1,2,3):t.box(x-.014,x+.014,0,3.6,.035,.05,BK,FX)
    for z in(0,1.2,2.4,3.6):t.box(0,3,z-.014,z+.014,.035,.05,BK,FX)
@tile('capsule',3,3.4)
def _(t): # pressed panels with rounded openings
    t.wall([(.55,2.45,.75,2.75)],d=.3);t.win(.55,2.45,.75,2.75,d=.2,n=1,fr=BK)
    for k in range(6):
        a=.3*(1-math.sin(k/6*math.pi/2));q=.3*(1-math.cos(k/6*math.pi/2))
        for sx in(0,1):
            for sz in(0,1):x0=.55 if not sx else 2.45-a;z=.75+q if not sz else 2.75-q-.06;t.box(x0,x0+a,z,z+.07,.0,.2,.62,W1)
    t.box(0,3,0,.02,-.0,.01,.2,W2).box(0,.02,0,3.4,-.0,.01,.2,W2)
@tile('slit',3,3.4)
def _(t):
    H=[(x,x+.5,.35,3.05) for x in(.25,1.25,2.25)];t.wall(H,d=.4)
    for h in H:t.win(*h,d=.28,n=1,rail=.35)
@tile('arch',3,3.5)
def _(t):
    t.wall([(.6,2.4,.7,2.9)],d=.4).win(.6,2.4,.7,2.9,d=.25,n=2,fr=(.16,.15,.14))
    for k in range(8):
        z=2.0+k*.9/8;y=(k+1)/8;a=.9*(1-math.sqrt(max(0,1-y*y)));t.box(.6,.6+a,z,z+.115,0,.26,.62,W1);t.box(2.4-a,2.4,z,z+.115,0,.26,.62,W1)
    t.box(.52,2.48,.6,.7,-.08,.1,.55,W2)
@tile('zakkyo',3,3.2)
def _(t):t.wall([(.3,2.7,1.0,2.55)]).win(.3,2.7,1.0,2.55,n=2).ac(1.7,.25).box(.24,2.76,2.55,2.66,-.3,.1,.55,W2)
@tile('zakkyo2',3,3.2)
def _(t): # windows papered with a business name, grille below
    t.wall([(.2,2.8,1.0,2.6)]).win(.2,2.8,1.0,2.6,n=4)
    for k,c in enumerate([(.62,.10,.08),(.62,.10,.08),(.08,.16,.45),(.08,.16,.45)]):x=.2+.65*k;t.box(x+.12,x+.53,1.35,2.2,.175,.18,c,FX)
    t.bars(.2,2.8,1.0,1.45,-.12,10)
@tile('louvre',3,3.4)
def _(t):
    t.wall([(.15,2.85,.3,3.1)],d=.4).box(.15,2.85,.3,3.1,.33,.35,.05,GL)
    for k in range(15):t.box(.15+k*.186,.2+k*.186,.3,3.1,.0,.2,(.62,.62,.60),FX)
@tile('spandrel',3,3.5)
def _(t): # coloured panels under strip windows
    t.box(0,3,0,1.1,.05,.2,.6,W2).win(-.05,3.05,1.1,2.75,d=.1,n=2,rail=.25,slide=0).box(0,3,2.75,3.5,.05,.2,.6,W2)
    for x in(0,1,2,3):t.box(x-.02,x+.02,0,3.5,0,.1,AL,FX)
    t.box(0,.15,0,3.5,-.15,.1,.62,W1).box(2.85,3,0,3.5,-.15,.1,.62,W1)
@tile('glassblock',3,3.2)
def _(t):
    t.wall([(.5,2.5,.0,3.2)],d=.2).box(.5,2.5,0,3.2,.1,.12,(.30,.36,.35),FX)
    for i in range(10):
        for j in range(16):t.box(.51+i*.2,.69+i*.2,.01+j*.2,.19+j*.2,.05,.1,.06,GL)
@tile('stonewin',3.4,3.6)
def _(t): # heavy pre-war stone front with paired sashes
    t.wall([(.5,1.55,.8,2.85),(1.85,2.9,.8,2.85)],d=.6)
    for x in(.5,1.85):t.win(x,x+1.05,.8,2.85,d=.4,n=2,rail=.68,fr=(.13,.12,.11));t.box(x-.1,x+1.15,.65,.8,-.12,.2,.6,W2);t.box(x-.08,x+1.13,2.85,3.05,-.07,.2,.6,W2)
    t.box(0,.3,0,3.6,-.14,0,.62,W1).box(3.1,3.4,0,3.6,-.14,0,.62,W1)
# ---- department stores, hotels
@tile('screen',3,3.6)
def _(t): # aluminium screen over blank floors
    t.box(0,3,0,3.6,.25,.3,.35,W2)
    for i in range(6):
        for j in range(7):
            o=(i+j)%2;x=i*.5;z=j*.5143;t.box(x+.03,x+.47,z+.03,z+.48,-.1 if o else .02,.0 if o else .1,(.7,.69,.66),W1);t.box(x+.13,x+.37,z+.13,z+.38,-.13 if o else .0,.12,(.35,.35,.33),W2)
@tile('ribs',3,3.6)
def _(t):
    t.box(0,3,0,3.6,.12,.3,.6,W1)
    for k in range(10):t.box(k*.3+.05,k*.3+.19,0,3.6,-.05,.12,.66,W1)
    t.box(0,3,0,.12,-.1,.12,.5,W2)
@tile('hotel',3.4,3.1)
def _(t):t.wall([(.6,2.8,.55,2.4)],d=.4).win(.6,2.8,.55,2.4,d=.26,n=2,slide=0,fr=(.25,.22,.19)).box(.5,2.9,.43,.55,-.05,.1,.55,W2).box(.6,2.8,.1,.43,.1,.2,(.28,.27,.25),FX)
# ---- flats
def balc(t,rail,extra=None):
    W,H=t.w,t.h;D=1.15;t.wall([(.35,W-.55,.12,2.15)],d=.2,f=D).win(.35,W-.55,.12,2.15,d=D+.1,n=2).box(0,W,0,.14,0,D,.55,W2).box(0,W,H-.05,H,0,D,.5,W2).box(W-.03,W+.03,.14,H,.05,D,(.62,.62,.58),FX).box(-.03,.03,.14,H,.05,D,(.62,.62,.58),FX);rail(t);extra and extra(t)
def solid(t):t.box(0,t.w,.14,1.15,0,.12,.62,W1).box(0,t.w,1.15,1.2,-.03,.15,.55,W2)
def steel(t):t.bars(0,t.w,.2,1.18,.03,24,c=(.42,.44,.44))
def smoke(t):
    t.box(0,t.w,.22,1.1,.05,.07,(.16,.13,.10),FX);t.bars(0,t.w,.16,1.18,.02,3,c=(.55,.55,.53),t=.05)
def wash(t):
    t.box(.3,t.w-.5,1.95,1.98,.55,.58,(.6,.6,.58),FX);x=.4
    for c,w,l in(((.75,.75,.72),.42,.75),((.28,.36,.55),.35,.6),((.72,.60,.60),.5,.95),((.76,.76,.75),.3,.4),((.60,.22,.2),.28,.5)):t.box(x,x+w,1.95-l,1.95,.55,.58,c,FX);x+=w+.05
def futon(t):t.box(.5,1.5,.45,1.24,-.08,.0,(.70,.62,.60),FX).box(1.65,2.6,.55,1.24,-.08,.0,(.45,.52,.66),FX)
tile('balc',3.6,2.9)(lambda t:balc(t,solid))
tile('balcfuton',3.6,2.9)(lambda t:balc(t,solid,futon))
tile('balcsteel',3.6,2.9)(lambda t:balc(t,steel,lambda t:t.ac(2.6,.14,1.0,.75)))
tile('balcwash',3.6,2.9)(lambda t:balc(t,steel,wash))
tile('balcsmoke',3.6,2.9)(lambda t:balc(t,smoke,wash))
@tile('corridor',3.6,2.9)
def _(t): # the back of a block of flats: open gallery, steel doors
    D=1.2;t.box(0,3.6,0,2.9,D,D+.2,.62,W1).box(.5,1.35,.1,2.1,D-.03,D,(.24,.32,.36),FX).box(1.25,1.3,1,1.1,D-.08,D,AL,FX).win(1.9,3.0,1.0,1.95,d=D-.02,n=2).bars(1.85,3.05,.98,1.98,D-.12,9);t.box(1.45,1.7,.3,1.2,D-.12,D,(.5,.5,.47),FX);solid(t);t.box(0,3.6,0,.14,0,D,.55,W2).box(0,3.6,2.85,2.9,0,D,.5,W2).box(.7,1.1,2.72,2.8,.5,.6,(.9,.95,.9),GL)
@tile('bay',3,2.9)
def _(t):t.wall([(.6,2.4,.9,2.1)]).win(.6,2.4,.9,2.1,n=2).bars(.55,2.45,.72,1.25,-.32,12).box(.55,2.45,.7,.74,-.32,0,AL,FX).box(.9,1.15,.74,.95,-.28,-.05,(.42,.2,.12),FX).box(.85,1.2,.95,1.2,-.3,-.03,(.12,.26,.1),FX).box(1.5,1.7,.74,.9,-.28,-.05,(.42,.2,.12),FX)
# ---- houses, sheds
@tile('mortar',3,2.8)
def _(t):t.wall([(.6,2.3,.85,2.05)]).win(.6,2.3,.85,2.05,n=2,d=.02).box(2.3,2.75,.8,2.12,-.13,0,(.42,.36,.28),FX).box(.55,2.75,2.05,2.12,-.18,.0,(.42,.36,.28),FX).bars(.6,2.3,.85,1.2,-.16,8)
@tile('boards',3,2.8)
def _(t):
    for k in range(12):z=k*.2333;t.box(0,3,z,z+.225,0 if k%2 else .008,.1,(.27+.02*(k%3),.18,.115),W1)
    t.box(.5,2.5,.4,2.1,.04,.09,.05,GL).box(.42,2.58,2.1,2.2,-.08,.1,(.18,.12,.08),FX).box(.42,2.58,.3,.4,-.08,.1,(.18,.12,.08),FX)
    for k in range(17):t.box(.5+k*.122,.55+k*.122,.4,2.1,-.02,.03,(.18,.12,.08),FX)
@tile('sheet',3,3)
def _(t):
    for k in range(30):t.box(k*.1,k*.1+.05,0,3,0,.05,.6,W1)
    t.box(0,3,0,3,.03,.05,.55,W1).win(.9,2.1,1.1,2.0,d=-.09,n=2)
@tile('shed',3,4)
def _(t):
    for k in range(24):t.box(k*.125,k*.125+.07,0,2.5,0,.06,.6,W1)
    t.box(0,3,0,2.5,.04,.06,.55,W1).win(-.05,3.05,2.5,3.7,d=.05,n=4,slide=0).box(0,3,3.7,4,0,.1,.55,W2).box(1.42,1.58,0,4,-.12,0,(.3,.36,.34),FX)
# ---- backs and blind walls
@tile('back',3,3.2)
def _(t):t.wall([(.4,1.2,1.3,2.2)]).win(.4,1.2,1.3,2.2,n=2,d=.08).ac(1.6,.5).ac(1.6,1.25).pipe(2.75).pipe(2.6,.03).box(.15,.35,2.35,2.6,-.2,0,AL,FX)
@tile('backduct',3,3.2)
def _(t):t.wall([(.3,.9,1.4,2.1)]).win(.3,.9,1.4,2.1,n=1,d=.08).box(1.5,2.0,0,3.2,-.4,0,(.55,.56,.56),FX).box(1.46,2.04,1.5,1.56,-.42,0,(.45,.46,.46),FX).pipe(2.4,.06).ac(2.05,.4,-.0,.75)
@tile('smallwin',3,3.1)
def _(t):t.wall([(.5,1.0,1.4,2.0),(1.9,2.4,1.4,2.0)]).win(.5,1.0,1.4,2.0,n=1,d=.1).win(1.9,2.4,1.4,2.0,n=1,d=.1).box(1.35,1.55,2.3,2.5,-.14,0,AL,FX).pipe(2.8,.045)
@tile('entry',3,3.2)
def _(t): # office lobby / small plain ground floor
    t.wall([(.25,2.75,0,2.6)],d=.5).win(.25,2.75,0,2.6,d=.35,n=3,slide=0,fr=(.3,.3,.3)).box(0,3,2.7,2.85,-.35,.1,.5,W2)
@tile('shutter',3,3.2)
def _(t):
    t.wall([(.2,2.8,0,2.7)],d=.3).box(.2,2.8,2.4,2.7,.02,.3,(.5,.5,.48),FX)
    for k in range(30):t.box(.2,2.8,k*.08,k*.08+.07,.1,.2,(.52+.02*(k%3),.53,.51),FX)
# ---- roof covering
@tile('kawara',1.8,1.8)
def _(t):
    for j in range(6):
        for i in range(6):
            for k in range(6):a=k/6;t.box(i*.3+a*.3,i*.3+a*.3+.052,j*.3,j*.3+.31,.05-.05*math.sin(a*math.pi*2)-j%1+.03*0,.12,(.42+.05*((i*3+j*5)%4)/4,)*3,W1)
        t.box(0,1.8,j*.3,j*.3+.02,.10,.12,.1,W1)
NAMES=[n for n,_ in T]
def render(a,b):
    import bpy
    from mathutils import Vector
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=48;S.cycles.use_denoising=False;S.cycles.max_bounces=0
    vl=S.view_layers[0];vl.use_pass_ambient_occlusion=True;vl.use_pass_normal=True;vl.use_pass_z=True;vl.use_pass_diffuse_color=True
    av=vl.aovs.add();av.name='id';av.type='VALUE';w=bpy.data.worlds.new('w');S.world=w;w.light_settings.distance=1.2
    cd=bpy.data.cameras.new('c');cd.type='ORTHO';cam=bpy.data.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam;cam.rotation_euler=(math.pi/2,0,0);cd.clip_end=50
    S.render.image_settings.media_type='MULTI_LAYER_IMAGE';S.render.image_settings.file_format='OPEN_EXR_MULTILAYER'
    mats={}
    def mat(c,i):
        k=(tuple(round(v,3) for v in c),i)
        if k in mats:return mats[k]
        m=bpy.data.materials.new('m');m.use_nodes=True;n=m.node_tree;n.nodes.clear();o=n.nodes.new('ShaderNodeOutputMaterial');d=n.nodes.new('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(*c,1);n.links.new(d.outputs[0],o.inputs[0]);a=n.nodes.new('ShaderNodeOutputAOV');a.aov_name='id';a.inputs['Value'].default_value=i;mats[k]=m;return m
    for q,(name,t) in enumerate(T):
        if not a<=q<b:continue
        for o in [o for o in S.collection.objects if o.type=='MESH']:bpy.data.objects.remove(o)
        V=[];F=[];MI=[];ML=[]
        for sx in(-1,0,1):
            for sz in(-1,0,1):
                for x0,x1,z0,z1,d0,d1,c,i in t.b:
                    m=mat(c,i)
                    if m not in ML:ML.append(m)
                    e=len(V);X=sx*t.w;Z=sz*t.h;V+=[(x+X,d,z+Z) for d in(d0,d1) for z in(z0,z1) for x in(x0,x1)];F+=[tuple(e+v for v in f) for f in((0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3))];MI+=[ML.index(m)]*6
        me=bpy.data.meshes.new('t');me.from_pydata(V,[],F)
        for m in ML:me.materials.append(m)
        me.polygons.foreach_set('material_index',MI);o=bpy.data.objects.new('t',me);S.collection.objects.link(o)
        S.render.resolution_x=PX*2;S.render.resolution_y=PX*2;S.render.pixel_aspect_x=1;S.render.pixel_aspect_y=1
        s=max(t.w,t.h);S.render.resolution_x=round(PX*2*t.w/s);S.render.resolution_y=round(PX*2*t.h/s);cd.ortho_scale=s;cam.location=(t.w/2,-10,t.h/2);S.render.filepath=f'{OUT}/{name}.exr';bpy.ops.render.render(write_still=True);print('tile',q,name,flush=True)
def pack(dst):
    import OpenEXR
    from PIL import Image
    n=len(T);C=[];P=[[] for _ in range(5)]
    for name,t in T:
        f=OpenEXR.File(f'{OUT}/{name}.exr',separate_channels=True);ch={}
        for part in f.parts:
            for k,v in part.channels.items():ch[k]=np.asarray(v.pixels,dtype=np.float32)
        g=lambda s:next(v for k,v in ch.items() if k.endswith(s))
        rs=lambda a,b=0:np.asarray(Image.fromarray(a.astype(np.float32),'F').resize((PX,PX),Image.BOX if not b else Image.LANCZOS))
        col=np.stack([rs(g('Diffuse Color.'+c)) if any(k.endswith('Diffuse Color.'+c) for k in ch) else rs(g('DiffCol.'+c)) for c in 'RGB'],-1);col=np.where(col<=.0031308,col*12.92,1.055*np.maximum(col,1e-6)**(1/2.4)-.055)
        N=[rs(g('Normal.'+c)) for c in 'XYZ'];ao=rs(next(v for k,v in ch.items() if 'Occlusion' in k and k.endswith('.R') or k.endswith('AO.R')));idk=next(v for k,v in ch.items() if 'id' in k.split('.')[-2:] or k.endswith('id.V') or k.endswith('id.X'));z=next(v for k,v in ch.items() if k.endswith('Depth.V') or k.endswith('Depth.Z') or k.endswith('Z.V'))
        C.append((np.clip(col,0,1)*255).round().astype(np.uint8));u=lambda a:(np.clip(a,0,1)*255).round().astype(np.uint8)
        for q,a in enumerate((u(N[0]*.5+.5),u(N[2]*.5+.5),u(ao),u(rs(idk)),u((rs(z)-10+.45)/1.8))):P[q].append(a)
    cols=8;rows=math.ceil(n/cols)
    def sheet(L,ch):
        o=np.zeros((rows*PX,cols*PX)+((3,) if ch==3 else ()),np.uint8)
        for i,a in enumerate(L):o[i//cols*PX:i//cols*PX+PX,i%cols*PX:i%cols*PX+PX]=a
        return o
    Image.fromarray(sheet(C,3)).save(dst+'/bays-c.webp',quality=84,method=6)
    Image.fromarray(np.concatenate([sheet(P[q],1) for q in(0,1,2,4)],0)).convert('RGB').save(dst+'/bays-n.webp',quality=80,method=6)
    Image.fromarray(sheet(P[3],1)).convert('RGB').save(dst+'/bays-i.webp',quality=88,method=6)
    print(n,NAMES,[os.path.getsize(dst+'/bays-%s.webp'%k) for k in 'cni'])
if __name__=='__main__':
    if len(sys.argv)>2 and sys.argv[2]=='pack':pack(sys.argv[3])
    else:render(int(sys.argv[2]) if len(sys.argv)>2 else 0,int(sys.argv[3]) if len(sys.argv)>3 else 999)
