# Art frame: the target look of a street, in Cycles, made of the same bays the game uses (tools/tokyo/facades.py) and CC0 surfaces of Poly Haven.
#   python street.py <textures dir> <assets dir> <out.png> [width] [samples]
import sys,os,math,random
TX,AS,OUT=sys.argv[1:4];W=int((sys.argv+[0]*9)[4] or 960);SP=int((sys.argv+[0]*9)[5] or 48)
sys.argv=[sys.argv[0],'/tmp'];sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../tokyo'))
import facades as F,bpy,numpy as np
from mathutils import Vector
from PIL import Image,ImageDraw,ImageFont
R=random.Random(11);BAY=dict(F.T);TMP=os.path.dirname(os.path.abspath(OUT))
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES'
def link(o):S.collection.objects.link(o);return o
class M:
    def __init__(q,n):q.m=bpy.data.materials.new(n);q.m.use_nodes=True;q.t=q.m.node_tree;q.t.nodes.clear();q.o=q.N('OutputMaterial')
    def N(q,k,**a):
        n=q.t.nodes.new('ShaderNode'+k)
        for x,v in a.items():setattr(n,x,v)
        return n
    def L(q,a,b):q.t.links.new(a,b)
    def math(q,op,a,b=0.):
        n=q.N('Math',operation=op,use_clamp=op!='POWER')
        for i,v in enumerate((a,b)):
            if isinstance(v,(int,float)):n.inputs[i].default_value=v
            else:q.L(v,n.inputs[i])
        return n.outputs[0]
IM={}
def img(p,data=False):
    k=p
    if k not in IM:IM[k]=bpy.data.images.load(p);IM[k].colorspace_settings.name='Non-Color' if data else 'sRGB'
    return IM[k]
# a surface: photographed texture laid in true size, soot from above, water runs, dirt in the corners, worn edges
def surf(n,tex,size=2.4,tint=(1,1,1),sat=.35,val=1.,bump=1.,rough=0.,soot=.75,metal=0.,wet=0.):
    q=M(n);b=q.N('BsdfPrincipled');q.L(b.outputs[0],q.o.inputs[0]);g=q.N('NewGeometry');mp=q.N('Mapping');mp.inputs['Scale'].default_value=(1/size,)*3;q.L(g.outputs['Position'],mp.inputs[0])
    def t(s,d):x=q.N('TexImage',projection='BOX',projection_blend=.15);x.image=img(f'{TX}/{tex}_{s}_2k.jpg',d);q.L(mp.outputs[0],x.inputs[0]);return x
    c=t('diff',False);h=q.N('HueSaturation');h.inputs['Saturation'].default_value=sat;h.inputs['Value'].default_value=val;q.L(c.outputs[0],h.inputs['Color'])
    mx=q.N('MixRGB',blend_type='MULTIPLY');mx.inputs[0].default_value=1;mx.inputs[2].default_value=(*tint,1);q.L(h.outputs[0],mx.inputs[1])
    # streaks: noise pulled long in z; big stains; dirt where surfaces meet
    def noise(sc,det=4):m=q.N('Mapping');m.inputs['Scale'].default_value=sc;q.L(g.outputs['Position'],m.inputs[0]);x=q.N('TexNoise');x.inputs['Detail'].default_value=det;x.inputs['Scale'].default_value=1;q.L(m.outputs[0],x.inputs['Vector']);return x.outputs[0]
    def ramp(v,a,b,lo,hi):r=q.N('MapRange');r.inputs[1].default_value=a;r.inputs[2].default_value=b;r.inputs[3].default_value=lo;r.inputs[4].default_value=hi;q.L(v,r.inputs[0]);return r.outputs[0]
    k=q.math('MULTIPLY',ramp(noise((2.6,2.6,.10)),.42,.62,1,1-.55*soot),ramp(noise((.22,.22,.16)),.35,.65,1,1-.45*soot));ao=q.N('AmbientOcclusion',samples=6);ao.inputs['Distance'].default_value=.7;k=q.math('MULTIPLY',k,ramp(ao.outputs['AO'],.25,.95,1-.6*soot,1))
    m2=q.N('MixRGB',blend_type='MULTIPLY');m2.inputs[0].default_value=1;q.L(mx.outputs[0],m2.inputs[1]);q.L(k,m2.inputs[2]);q.L(m2.outputs[0],b.inputs['Base Color'])
    ro=t('rough',True).outputs[0];ro=q.math('ADD',ro,rough)
    if wet:w=ramp(noise((.16,.10,1),6),.50,.60,0,1);r=q.N('MixRGB');q.L(w,r.inputs[0]);q.L(ro,r.inputs[1]);r.inputs[2].default_value=(.07,.07,.07,1);ro=r.outputs[0];bs=q.math('SUBTRACT',1.,q.math('MULTIPLY',w,.9))
    q.L(ro,b.inputs['Roughness']);b.inputs['Metallic'].default_value=metal
    nm=q.N('NormalMap',space='TANGENT');bp=q.N('Bump');bp.inputs['Strength'].default_value=.55*bump;bp.inputs['Distance'].default_value=.02;q.L(c.outputs[0],bp.inputs['Height'])
    if wet:q.L(q.math('MULTIPLY',bs,.6),bp.inputs['Strength'])
    bv=q.N('Bevel',samples=4);bv.inputs[0].default_value=.012;q.L(bv.outputs[0],bp.inputs['Normal']);q.L(bp.outputs[0],b.inputs['Normal']);return q.m
def plain(n,c,r=.5,metal=0.):q=M(n);b=q.N('BsdfPrincipled');q.L(b.outputs[0],q.o.inputs[0]);b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=metal;return q.m
def glow(n,im,k,tint=(1,1,1)):q=M(n);e=q.N('Emission');q.L(e.outputs[0],q.o.inputs[0]);x=q.N('TexImage');x.image=im;x.extension='EXTEND';m=q.N('MixRGB',blend_type='MULTIPLY');m.inputs[0].default_value=1;m.inputs[2].default_value=(*tint,1);q.L(x.outputs[0],m.inputs[1]);q.L(m.outputs[0],e.inputs[0]);e.inputs[1].default_value=k;return q.m
def pane():q=M('pane');a=q.N('BsdfTransparent');a.inputs[0].default_value=(.80,.86,.86,1);b=q.N('BsdfGlossy');b.inputs['Roughness'].default_value=.02;f=q.N('Fresnel');f.inputs[0].default_value=1.7;m=q.N('MixShader');q.L(f.outputs[0],m.inputs[0]);q.L(a.outputs[0],m.inputs[1]);q.L(b.outputs[0],m.inputs[2]);q.L(m.outputs[0],q.o.inputs[0]);return q.m
WALL=[surf('conc','dirty_concrete',3.2,val=.85),surf('conc6','concrete_wall_006',3.,val=.80),surf('conc8','concrete_wall_008',3.,val=.75),surf('prec','precast_concrete_wall',3.6,val=.85),surf('plas','damaged_plaster',3.4,(1,.99,.96),.3,.8),surf('tile','rectangular_facade_tiles',2.2,(.92,.97,1),.25,.75,rough=-.15),surf('sqt','square_tiled_wall',1.6,(.95,1,1),.2,.8,rough=-.15),surf('paint','painted_plaster_wall',3.,(.85,.92,.95),.35,.75)]
STEEL=surf('steel','worn_corrugated_iron',2.2,(.9,.95,1),.35,.8,metal=.35);SHUT=surf('shut','painted_metal_shutter',2.6,(.9,.95,.95),.3,.8,metal=.2);ROAD=surf('road','asphalt_04',3.5,(.8,.84,.88),.2,.20,soot=.35,wet=1);PAVE=surf('pave','square_tiled_wall',1.2,(.7,.72,.72),.15,.32,soot=.6,wet=1)
ALU=plain('alu',(.36,.38,.39),.38,.7);DARK=plain('dark',(.03,.032,.035),.5);BEIGE=plain('beige',(.36,.35,.31),.55);PANE=pane();CABLE=plain('cable',(.008,.008,.009),.5);LINE=surf('line','concrete_wall_008',1.1,(1,1,1),.05,1.5,soot=.9)
room=img(AS+'/rooms.webp');LIT=[glow('l0',room,2.6,(.86,1,.95)),glow('l1',room,2.9,(1,.80,.52)),glow('l2',room,1.6,(.95,.98,1))];OFF=glow('off',room,.035,(.7,.85,1))
class Mesh:
    def __init__(q):q.V=[];q.F=[];q.I=[];q.UV=[];q.M=[]
    def quad(q,p,m,uv=((0,0),(1,0),(1,1),(0,1))):
        if m not in q.M:q.M.append(m)
        k=len(q.V);q.V+=p;q.F.append((k,k+1,k+2,k+3));q.I.append(q.M.index(m));q.UV+=uv
    def box(q,f,a,b,z0,z1,d0,d1,m,faces='fblrtu'):
        A=lambda x,z,d:f(x,z,d);P={'f':((a,z0,d0),(b,z0,d0),(b,z1,d0),(a,z1,d0)),'b':((b,z0,d1),(a,z0,d1),(a,z1,d1),(b,z1,d1)),'l':((a,z0,d1),(a,z0,d0),(a,z1,d0),(a,z1,d1)),'r':((b,z0,d0),(b,z0,d1),(b,z1,d1),(b,z1,d0)),'t':((a,z1,d0),(b,z1,d0),(b,z1,d1),(a,z1,d1)),'u':((a,z0,d1),(b,z0,d1),(b,z0,d0),(a,z0,d0))}
        for c in faces:q.quad([A(*v) for v in P[c]],m)
    def done(q,n):
        me=bpy.data.meshes.new(n);me.from_pydata([tuple(v) for v in q.V],[],q.F)
        for m in q.M:me.materials.append(m)
        me.polygons.foreach_set('material_index',q.I);u=me.uv_layers.new();u.data.foreach_set('uv',[c for p in q.UV for c in p]);me.update();return link(bpy.data.objects.new(n,me))
FT='/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc';SG={}
def sign(txt,w,h,bg,fg,neon=False):
    k=(txt,bg,fg,neon)
    if k in SG:return SG[k]
    px=170;im=Image.new('RGB',(int(w*px),int(h*px)),bg);d=ImageDraw.Draw(im);v=h>w;n=len(txt);s=int(min(w*px*.76 if v else w*px*.88/n,(h*px*.92/n) if v else h*px*.72));f=ImageFont.truetype(FT,s)
    for i,c in enumerate(txt):
        x,y=(w*px/2,h*px*(i+.5)/n) if v else (w*px*(.06+.88*(i+.5)/n),h*px/2);d.text((x,y),c,fg,font=f,anchor='mm',stroke_width=max(1,s//40) if not neon else s//60)
    if neon:d.rounded_rectangle((8,8,im.width-9,im.height-9),14,outline=fg,width=7)
    a=np.asarray(im).astype(np.float32);g=np.random.default_rng(len(SG)).normal(1,.05,a.shape[:2])[...,None];yy=np.linspace(.88,1.04,a.shape[0])[:,None,None];im=Image.fromarray(np.clip(a*g*yy,0,255).astype(np.uint8));p=f'{TMP}/sg{len(SG)}.png';im.save(p);SG[k]=img(p);return SG[k]
TXT=['純喫茶','居酒屋','麻雀','質','歯科','焼肉','サウナ','書道教室','貸ビル','不動産','鍼灸院','カラオケ','法律事務所','写真','寿司']
shopim=Image.open(AS+'/shops-c.webp').convert('RGB');SW=shopim.width;cols=SW//1024 or 1;SHN=(shopim.width//1024)*(shopim.height//592);SH=[]
for i in range(SHN):
    p=f'{TMP}/sh{i}.png';shopim.crop((i%cols*1024,i//cols*592,i%cols*1024+1024,i//cols*592+592)).save(p);SH.append(glow(f'sh{i}',img(p),1.5))
lamps=[]
def area(at,to,sx,sy,col,e):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size=sx;l.size_y=sy;l.color=col;l.energy=e;o=link(bpy.data.objects.new('a',l));o.location=at;o.rotation_euler=(Vector(to)-Vector(at)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False;return o
HALF=7.6;Y=0
def house(side,y0,w,H,name,wall,gf=4.2,neon=None):
    # side -1 left, 1 right; wall coordinate x runs so that +d goes into the house
    q=Mesh();x0=side*HALF;f=(lambda s,z,d:(x0+side*d,y0+s,z)) if side<0 else (lambda s,z,d:(x0+side*d,y0+w-s,z))
    t=BAY[name];n=max(1,round(w/t.w));bw=w/n;fh=t.h;rows=int((H-gf-.9)/fh);H=gf+rows*fh+1.1;W2=R.choice(WALL[:4]);W1=WALL[wall]
    for r in range(rows):
        tenant=R.random()
        for c in range(n):
            nm=name
            if name in('zakkyo','back','punch') and R.random()<.4:nm=R.choice(['zakkyo','zakkyo2','punch2','punch'])
            b=BAY[nm];sx=bw/b.w;sz=fh/b.h;lit=R.random()<(.50 if tenant<.38 else .10);k=R.randrange(3);cell=R.randrange(4)+(4 if name.startswith('balc') else 0)
            for a0,a1,z0,z1,d0,d1,col,i in b.b:
                A0,A1,Z0,Z1=c*bw+a0*sx,c*bw+a1*sx,gf+r*fh+z0*sz,gf+r*fh+z1*sz;A0=max(A0,0);A1=min(A1,w)
                if i==F.GL:
                    q.quad([f(A0,Z0,d0),f(A1,Z0,d0),f(A1,Z1,d0),f(A0,Z1,d0)],PANE);u,v=(cell&3)/4,1-((cell>>2)+1)/4;fr=(R.random()*.02);dd=d0+.9
                    q.quad([f(A0-.4,Z0-.3,dd),f(A1+.4,Z0-.3,dd),f(A1+.4,Z1+.3,dd),f(A0-.4,Z1+.3,dd)],LIT[k] if lit else OFF,((u+.01,v+.01),(u+.24,v+.01),(u+.24,v+.24),(u+.01,v+.24)))
                    if R.random()<.45:zb=Z1-(Z1-Z0)*R.uniform(.15,.8);q.quad([f(A0,zb,d0+.08),f(A1,zb,d0+.08),f(A1,Z1,d0+.08),f(A0,Z1,d0+.08)],BLIND[R.randrange(3)])
                    continue
                m=W1 if i==F.W1 else W2 if i==F.W2 else (ALU if min(col)>.42 and max(col)-min(col)<.08 else DARK if max(col)<.25 else BEIGE);q.box(f,A0,A1,Z0,Z1,d0,d1,m,'flrtu')
    q.quad([f(0,gf,1.6),f(w,gf,1.6),f(w,H,1.6),f(0,H,1.6)],W2)
    q.box(f,0,w,gf+rows*fh,H,-.06,.3,W1);q.box(f,0,w,gf-.55,gf,-.16,.6,W2)                                         # parapet, band over the shops
    for s in(0,w):q.quad([f(s,0,0),f(s,0,14),f(s,H,14),f(s,H,0)],W1)                                                # party walls
    q.quad([f(0,H-.9,.3),f(w,H-.9,.3),f(w,H-.9,14),f(0,H-.9,14)],WALL[0])
    ns=max(1,round(w/5));sw=w/ns
    for i in range(ns):
        a,b=i*sw+.22,(i+1)*sw-.22;q.box(f,i*sw,a,0,gf,0,.7,W1);q.box(f,b,(i+1)*sw,0,gf,0,.7,W1)
        if R.random()<.30:q.quad([f(a,0,.35),f(b,0,.35),f(b,gf,.35),f(a,gf,.35)],SHUT)
        else:
            q.quad([f(a,.1,.6),f(b,.1,.6),f(b,3.0,.6),f(a,3.0,.6)],R.choice(SH));tx=R.choice(TXT);bg,fg=R.choice([('#b9b7ac','#1a1a1c'),('#2c2e30','#c9c5b8'),('#5a2420','#d8d2c0'),('#20382e','#cfcab8')]);q.box(f,a,b,3.05,3.62,-.12,.3,DARK)
            q.quad([f(a+.05,3.08,-.13),f(b-.05,3.08,-.13),f(b-.05,3.6,-.13),f(a+.05,3.6,-.13)],glow('g'+tx+bg,sign(tx*2 if len(tx)<3 else tx,4.6,.52,bg,fg),.55));p=f((a+b)/2,2.6,-.5);tp=f((a+b)/2,0,-2.6);area(p,tp,b-a,.9,(1,.90,.74),34)
            if R.random()<.5:A=[f(a,3.0,-.1),f(b,3.0,-.1),f(b,2.55,-1.25),f(a,2.55,-1.25)];q.quad(A,AWN[R.randrange(3)])
    # upright signs: mostly dull painted boxes, one tube sign at most
    z=gf+.4
    for j in range(R.randrange(1,3)):
        s=.5 if j else w-.6;zz=z+R.uniform(0,1.5);hh=min(R.choice([3.2,4.4,6.]),H-zz-2);tx=neon[0] if neon and not j else R.choice(TXT)
        if hh<2:continue
        nn=bool(neon) and not j;bg,fg=('#08080a',neon[1]) if nn else R.choice([('#a9a89e','#22242a'),('#8f9490','#5a1a18'),('#34383a','#b8b6aa'),('#a8a69a','#1e3a30')]);im=sign(tx,.95,hh,bg,fg,nn);m=glow(f'b{y0}{j}{side}',im,7. if nn else R.choice([.05,.10,.35]));q.box(f,s-.13,s+.13,zz,zz+hh,-1.2,-.2,DARK,'flrtu')
        for e,u in((-.135,((0,0),(1,0),(1,1),(0,1))),(.135,((1,0),(0,0),(0,1),(1,1)))):q.quad([f(s+e,zz+.03,-1.17),f(s+e,zz+.03,-.23),f(s+e,zz+hh-.03,-.23),f(s+e,zz+hh-.03,-1.17)],m,((0,0),(1,0),(1,1),(0,1)) if e<0 else ((1,0),(0,0),(0,1),(1,1)))
        for bz in(zz+.3,zz+hh-.3):q.box(f,s-.04,s+.04,bz,bz+.06,-.25,.05,ALU)
    for j in range(R.randrange(2,5)):s=R.uniform(.2,w-.2);r=R.choice([.04,.06,.09]);q.box(f,s-r,s+r,0 if R.random()<.5 else gf,H-R.uniform(.3,4),-.05-2*r,-.05,R.choice([BEIGE,ALU,STEEL]))
    for j in range(R.randrange(2,6)):s=R.uniform(.5,w-1.5);zz=gf+R.randrange(rows)*fh+.1;q.box(f,s,s+.82,zz,zz+.58,-.42,-.06,BEIGE);q.quad([f(s+.07,zz+.05,-.425),f(s+.53,zz+.05,-.425),f(s+.53,zz+.53,-.425),f(s+.07,zz+.53,-.425)],DARK)
    if R.random()<.8:a=R.uniform(1,w-3);q.box(f,a,a+2.2,H-.6,H+1.6,2,4.2,STEEL);q.box(f,a+3,a+3.06,H,H+5,2,2.06,ALU)
    # fire stairs
    if name.startswith('back') or R.random()<.22 and w>8:
        s=w*.5
        for r in range(rows):
            zz=gf+r*fh;q.box(f,s,s+2.6,zz-.05,zz,-1.1,-.05,STEEL)
            for k in range(9):q.box(f,s+.3+k*.22,s+.52+k*.22,zz+k*fh/9,zz+k*fh/9+.03,-1.05,-.45,STEEL)
            for k in range(14):q.box(f,s+k*.2,s+k*.2+.02,zz,zz+1.05,-1.1,-1.08,DARK)
            q.box(f,s,s+2.6,zz+1.03,zz+1.07,-1.12,-1.07,ALU)
    q.done(f'h{side}{y0}');return H
BLIND=[plain('bl0',(.30,.29,.25),.9),plain('bl1',(.20,.21,.20),.9),plain('bl2',(.34,.30,.24),.9)];AWN=[surf('aw0','painted_metal_shutter',3,(.35,.10,.09),.6,.7),surf('aw1','painted_metal_shutter',3,(.16,.24,.20),.6,.8),surf('aw2','painted_metal_shutter',3,(.5,.48,.42),.4,.8)]
kinds=['zakkyo','grid','balcsteel','punch','ribbonfin','stonewin','balc','back','spandrel','slit','bay','punch2'];ne={(-1,1):('純喫茶','#ff5a30'),(1,2):('麻雀','#28e0a0'),(1,5):('酒','#ff4030'),(-1,4):('サウナ','#58b8ff')}
for side in(-1,1):
    y=-14.;i=0;wprev=-1
    while y<150:
        w=R.choice([6.2,7.6,9.2,11,13.5]);H=R.choice([17,21,25,29,34,40]);wl=R.choice([k for k in range(8) if k!=wprev]);wprev=wl;house(side,y,w,H,kinds[(i*5+(3 if side>0 else 0))%12],wl,neon=ne.get((side,i)));y+=w+R.choice([.12,.12,.5]);i+=1
g=Mesh();I=lambda x,z,d:(x,z,d)
def flat(a,b,c,d,z,m):g.quad([(a,c,z),(b,c,z),(b,d,z),(a,d,z)],m)
flat(-4.8,4.8,-30,170,0,ROAD);[flat(*(sorted((s*4.95,s*7.65))),-30,170,.14,PAVE) for s in(-1,1)]
for s in(-1,1):
    for k in range(200):a=-30+k;g.quad([(s*4.8,a,.0),(s*4.8,a+.98,.0),(s*4.8,a+.98,.15),(s*4.8,a,.15)][::s],WALL[0]);flat(*(sorted((s*4.8,s*4.95))),a,a+.98,.15,WALL[0])
    flat(s*4.35-.07,s*4.35+.07,-30,170,.004,LINE)
for k in range(26):flat(-.07,.07,-28+k*7.5,-24+k*7.5,.004,LINE)
for k in range(9):flat(-4.2+k*.95,-3.75+k*.95,17,20.4,.005,LINE)
for x,yy in((1.9,9),(-2.3,27),(2.2,41),(-1.5,14)):
    n=24;[g.quad([(x,yy,.006),(x+.36*math.cos(a*6.2832/n),yy+.36*math.sin(a*6.2832/n),.006),(x+.36*math.cos((a+1)*6.2832/n),yy+.36*math.sin((a+1)*6.2832/n),.006),(x,yy,.006)],STEEL) for a in range(n)]
g.done('ground')
def tube(p,r,m,n='c'):
    c=bpy.data.curves.new(n,'CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=2;s=c.splines.new('POLY');s.points.add(len(p)-1);[setattr(s.points[i],'co',(*v,1)) for i,v in enumerate(p)];c.materials.append(m);return link(bpy.data.objects.new(n,c))
def sag(a,b,k):return[tuple(Vector(a).lerp(Vector(b),t/14)-Vector((0,0,4*k*(t/14)*(1-t/14)))) for t in range(15)]
P=[(s*5.35,yy) for yy in range(6,150,24) for s in(1,)]+[(-5.35,yy) for yy in range(18,150,24)]
for x,yy in P:
    tube([(x,yy,0),(x,yy,11.5)],.15,WALL[1]);b=Mesh()
    for z in(9.2,10.4):b.box(lambda u,v,d:(x+u,yy+d,v),-.9,.9,z,z+.08,-.05,.05,STEEL)
    b.done('arm');tube([(x+.42,yy,8),(x+.42,yy,8.95)],.27,STEEL);side=-1 if x>0 else 1
    tube([(x,yy,7.2),(x+side*1.5,yy,7.5)],.035,ALU);hb=Mesh();hb.box(lambda u,v,d:(x+side*1.6+u,yy+d,v),-.32,.32,7.42,7.52,-.12,.12,ALU);hb.quad([(x+side*1.6-.28,yy-.1,7.41),(x+side*1.6-.28,yy+.1,7.41),(x+side*1.6+.28,yy+.1,7.41),(x+side*1.6+.28,yy-.1,7.41)],glow('lamp',room,30));hb.done('head');area((x+side*1.6,yy,7.38),(x+side*1.8,yy,0),.6,.25,(.93,1,.95),240)
    for z in(9.32,10.52):
        for u in(-.8,-.3,.35,.8):tube(sag((x+u,yy,z),(x+u,yy+24,z),.45),.011,CABLE)
    for k in range(4):tube(sag((x,yy,R.uniform(8.6,10)),(-math.copysign(HALF-.05,x) if k<2 else math.copysign(HALF-.05,x),yy+R.uniform(-9,9),R.uniform(6,12)),.7),.012,CABLE)
# sky: low cloud lit grey by the city
wd=bpy.data.worlds.new('w');S.world=wd;wd.use_nodes=True;wd.node_tree.nodes['Background'].inputs[0].default_value=(.60,.70,.82,1);wd.node_tree.nodes['Background'].inputs[1].default_value=.05
area((0,30,75),(0,40,0),120,160,(.72,.84,1),15000)
c=bpy.data.cameras.new('c');cam=link(bpy.data.objects.new('c',c));S.camera=cam;c.lens=25;cam.location=(-1.3,-7,12.5);cam.rotation_euler=(Vector((.5,34,9.2))-cam.location).to_track_quat('-Z','Y').to_euler();c.clip_end=400
S.render.resolution_x=W;S.render.resolution_y=W*9//16;S.cycles.samples=SP;S.cycles.use_denoising=True;S.cycles.max_bounces=5;S.cycles.sample_clamp_indirect=4;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.view_settings.exposure=float(os.environ.get('EXP','1.1'))
vl=S.view_layers[0];S.render.filepath=OUT;S.render.image_settings.file_format='PNG'
bpy.ops.render.render(write_still=True)
