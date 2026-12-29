# What is seen in the windows of the whole city (Blender as a module, Cycles): sixteen furnished rooms, and sixteen ways a window is dressed, lit from behind.
# The rooms keep the box of rooms.py (4 x 3 x 4 m, camera one depth in front). A dressing is one bay, 3 m wide and 3.3 m high, with its cover in alpha.
#   python windows.py <work dir with ph/ models, ads/ pictures> <people.bin> <samples> <first> <last>      python windows.py <work dir> pack <assets>
import sys,os
if sys.argv[2]=='pack':
    from PIL import Image,ImageFilter;W=sys.argv[1];A=sys.argv[3];Z=512
    o=Image.new('RGB',(Z*4,Z*4));d=Image.new('RGB',(Z*4,Z*4));a=Image.new('L',(Z*4,Z*4))
    for i in range(16):
        q=(i%4*Z,i//4*Z);o.paste(Image.open(f'{W}/win/r{i:02d}.png').convert('RGB').resize((Z,Z),Image.LANCZOS),q);t=Image.open(f'{W}/win/d{i:02d}.png').convert('RGBA').resize((Z,Z),Image.LANCZOS);d.paste(t.convert('RGB'),q);a.paste(t.split()[3],q)
    o.save(A+'/rooms.webp',quality=82,method=6);d.save(A+'/dress.webp',quality=80,method=6);a.convert('RGB').save(A+'/dress-a.webp',quality=80,method=6);print([os.path.getsize(f'{A}/{f}.webp')//1024 for f in('rooms','dress','dress-a')]);sys.exit()
A0,A1=int(sys.argv[4]),int(sys.argv[5]);here=os.path.dirname(os.path.abspath(__file__));sys.argv=[sys.argv[0],sys.argv[1],os.path.abspath(sys.argv[2]),sys.argv[3],'100']
src=open(here+'/../shops.py').read();exec(src[:src.index('def ramen():')])
os.makedirs('win',exist_ok=True)
def reset():
    global _pb
    bpy.ops.wm.read_factory_settings(use_empty=True);LIB.clear()
    MC.clear()
# the game's own twenty seven characters, skinned to a frame of their clips; seated ones have the thighs turned forward
_P=None
def person(k,x,y,rz,fr=None,suit=None,h=1.7,z=0,clip=None):
    global _P;import gzip
    if _P is None:b=gzip.open(PEOPLE,'rb').read();l=struct.unpack('<I',b[:4])[0];_P=(np.frombuffer(b,'u1')[4+l:],json.loads(b[4:4+l]))
    b,H=_P;H=H[{0:0,1:1,2:3,3:11,4:5,5:17,6:12,7:16,8:4,20:10,21:9,22:8}.get(k,k)]
    def col(o,n,w,un=0):
        N=n*w;q=b[o:o+N].astype('u4')|b[o+N:o+2*N].astype('u4')<<8;d=((q>>1).astype('i4')^-(q&1).astype('i4')).reshape(w,n);r=np.cumsum(d,1)&65535;r=r if un else ((r+32768)&65535)-32768;return r.T
    l=H['lv'][0];n=l['n'];p=col(l['p'],n,3)/8192.;u=col(l['u'],n,2,1)/65535.;J=col(l['j'],n,3);W_=col(l['w'],n,3)&255;K=col(l['k'],n,1)[:,0];I=col(l['ix'],l['t'],1,1).reshape(-1,3);c=H['clips'];c=c[clip or rnd.choice(['idle','look','talk'])];F=col(H['fr'],H['f'],22*7)[c[0]+rnd.randrange(c[1])].reshape(22,7)
    q=F[:,:4]/32767.;tr=F[:,4:]/8192.;X,Y,Z,Q=q.T;R=np.stack([1-2*(Y*Y+Z*Z),2*(X*Y-Z*Q),2*(X*Z+Y*Q),2*(X*Y+Z*Q),1-2*(X*X+Z*Z),2*(Y*Z-X*Q),2*(X*Z-Y*Q),2*(Y*Z+X*Q),1-2*(X*X+Y*Y)],1).reshape(22,3,3);w=W_/np.maximum(W_.sum(1,keepdims=True),1);v=np.zeros((n,3))
    for i in range(3):v+=w[:,i:i+1]*(np.einsum('nij,nj->ni',R[J[:,i]],p)+tr[J[:,i]])
    v=np.stack([v[:,0],-v[:,2],v[:,1]],1);v[:,2]-=v[:,2].min();T_=v[:,2].max()
    if h<1.5:   # seated: hips at .5 of the height go down to a chair, thighs forward, shins down
        hp,kn=T_*.52,T_*.28;zz=v[:,2].copy();yy=v[:,1].copy();a=np.clip((hp-zz)/(hp-kn),0,1);lo=zz<hp;v[lo,1]=yy[lo]-a[lo]*(hp-kn);v[lo,2]=np.where(zz[lo]>kn,hp+(yy[lo]*.75),zz[lo]+(hp-kn)*.95);v[:,2]-=(hp-kn)*.95;v[:,2]-=min(0,v[:,2].min())
    me=bpy.data.meshes.new('p');me.from_pydata(v.tolist(),[],I.tolist());uv=me.uv_layers.new();uv.data.foreach_set('uv',np.stack([u[I.ravel(),0],1-u[I.ravel(),1]],1).ravel());me.polygons.foreach_set('use_smooth',[True]*len(I))
    pal=H['pal'];s=rnd.choice(pal) if pal else '#999999';sc=tuple((int(s[i:i+2],16)/255.)**2.2*1.35 for i in(1,3,5))
    for tint in(0,1):
        m=bpy.data.materials.new('p');m.use_nodes=True;nt=m.node_tree;a=nt.nodes['Principled BSDF'];i=nt.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(os.path.dirname(PEOPLE)+'/people.webp',check_existing=True);x_=nt.nodes.new('ShaderNodeMix');x_.data_type='RGBA';x_.blend_type='MULTIPLY';x_.inputs[0].default_value=1;x_.inputs[7].default_value=(*(sc if tint else (1,1,1)),1);nt.links.new(i.outputs[0],x_.inputs[6]);nt.links.new(x_.outputs[2],a.inputs['Base Color']);a.inputs['Roughness'].default_value=.8;me.materials.append(m)
    me.polygons.foreach_set('material_index',(K[I[:,0]]==1).astype('i4'));o=bpy.data.objects.new('p',me);o.location=(x,y,z);o.rotation_euler=(0,0,rz);bpy.context.collection.objects.link(o)
def shell(wall,floor,ceil=(.8,.8,.77),W=4.,H=3.,D=4.,rail=None):
    w=mat(wall,.8,noise=.25);f=mat(floor,.4,noise=.35);c=mat(ceil,.9);box(0,D/2,-.1,W,D,.1,f);box(0,D/2,H,W,D,.1,c);box(0,D+.05,0,W,.1,H,w);box(-W/2-.05,D/2,0,.1,D,H,w);box(W/2+.05,D/2,0,.1,D,H,w);box(0,D-.01,0,W,.03,.09,mat((.12,.09,.07),.6));box(0,D-.03,H-.12,W,.05,.1,mat((.35,.32,.28),.7))
def tb(n,col=(.90,1.,.96),e=8,x=(0,)):
    for i in range(n):
        for u in x:y=.5+i*3.6/n;box(u,y,2.93,2.6 if len(x)==1 else 1.25,.30,.06,mat(WHITE,.5));[box(u,y+j,2.89,2.5 if len(x)==1 else 1.2,.04,.04,mat(col,.5,em=e*2.2)) for j in(-.08,.08)]
def drop(x,y,z,p,col=(1,.72,.42),r=.17,sh=(.5,.12,.06)):
    b=B(mat(sh,.6),16);b.lathe(x,y,z,[(r*.25,r*.9),(r,.0),(r*.97,.0),(r*.22,r*.86)],20);b.done();b=B(mat(col,.5,em=22),12);b.lathe(x,y,z-.02,[(0,-.05),(.045,-.02),(.045,.03),(0,.06)],12);b.done();box(x,y,z+r*.8,.012,.012,3-z-r*.8,mat((.02,.02,.02)));lamp(x,y,z-.10,p,col,.05)
def papers(x,y,z,w,d,n):
    for i in range(n):h=U(.02,.26);box(x+U(-w/2,w/2),y+U(-d/2,d/2),z,U(.2,.3),U(.2,.3),h,mat(rnd.choice([(.8,.78,.7),(.75,.7,.55),(.2,.35,.5),(.5,.15,.12),(.6,.6,.6)]),.8),rz=U(-.3,.3))
def books_(x0,x1,y,z0,z1,cols=None):
    box((x0+x1)/2,y+.18,z0-.05,x1-x0+.06,.02,z1-z0+.1,mat((.22,.2,.18),.7));z=z0
    while z<z1-.3:
        box((x0+x1)/2,y,z-.03,x1-x0+.06,.36,.025,mat((.35,.33,.3),.6));x=x0
        while x<x1-.07:
            w=U(.03,.085);h=U(.2,.29)
            if rnd.random()<.93:box(x+w/2,y-U(0,.05),z,w-.004,.24,h,mat(rnd.choice(cols or [(.62,.60,.52),(.13,.2,.4),(.45,.1,.08),(.08,.28,.16),(.62,.46,.15),(.08,.08,.1),(.7,.7,.7)]),.6),ry=0) if False else box(x+w/2,y-U(0,.05),z,w-.004,.24,h,mat(rnd.choice(cols or [(.62,.60,.52),(.13,.2,.4),(.45,.1,.08),(.08,.28,.16),(.62,.46,.15),(.08,.08,.1),(.7,.7,.7)]),.6))
            x+=w
        z+=.36
def bottles(x0,x1,y,z,n=1):
    x=x0
    while x<x1:
        c=rnd.choice([(.5,.2,.03),(.04,.22,.08),(.45,.42,.36),(.3,.05,.03),(.55,.38,.08)]);h=U(.22,.32);r=U(.03,.042);b=B(mat(c,.12,trans=.0),12);b.lathe(x,y,z,[(0,0),(r,.005),(r,h*.6),(r*.35,h*.78),(r*.35,h),(0,h)],12);b.done();box(x,y-r*.9,z+h*.2,r*1.3,.01,h*.28,mat((.75,.7,.55),.7));x+=U(.085,.13)
def M_(n,x,y,z=0,rz=0,h=None,s=1):
    try:model(n,x,y,z,s=s,rz=rz,h=h)
    except Exception as e:print('no',n,str(e)[:80])
WD=(.26,.13,.06);pi=math.pi
def office():
    shell((.62,.63,.60),(.23,.25,.27));tb(3,x=(-1,1));books_(-1.9,.3,3.75,.1,2.1);M_('drawer_cabinet',1.0,3.7,h=1.35);M_('wall_clock',.8,3.93,2.3,h=.3)
    for i,(x,y) in enumerate([(-1.1,1.),(.75,1.),(-1.1,2.4),(.75,2.4)]):M_('metal_office_desk',x,y,rz=pi if i%2 else 0,h=.76);papers(x,y,.77,1.,.35,5);box(x+.2,y,.77,.34,.32,.3,mat((.62,.6,.5),.5));box(x+.2,y-.17,.81,.26,.01,.2,mat((.1,.8,.35),.4,em=.7));M_('dining_chair_02',x-.2,y+.65,rz=U(-.5,.5),h=.85)
    person(0,-.9,1.75,pi*.9,suit=(.8,.8,.82));person(2,.95,3.1,.2,suit=(.14,.16,.25));person(1,1.6,1.9,-1.2,suit=(.75,.75,.78));M_('potted_plant_04',1.7,.5,h=1.)
def office2():
    shell((.55,.53,.48),(.30,.24,.18));tb(2);M_('steel_frame_shelves_01',-1.3,3.6,h=2.1);M_('steel_frame_shelves_03',.1,3.6,h=2.1);[M_('cardboard_box_01',U(-1.7,1.7),3.55,z,rz=U(0,3),h=.3) for z in(.1,.7,1.3,2.1,2.1)];M_('metal_office_desk',.2,1.7,rz=.05,h=.76);papers(.2,1.7,.77,1.3,.4,9);M_('desk_lamp_arm_01',.8,1.75,.77,rz=2.2,h=.45);lamp(.6,1.6,1.12,14);person(3,.1,2.4,pi,suit=(.75,.76,.8));M_('drawer_cabinet',1.6,3.6,h=1.2);pic(1.2,3.96,1.4,.6,.85,'ads/AP_posters.jpg');M_('pachira_aquatica_01',-1.6,.8,h=1.3)
def meeting():
    shell((.50,.38,.27),(.13,.08,.06));[drop(x,2.,2.3,40,(1,.80,.56),.2,(.7,.68,.6)) for x in(-.8,.8)];M_('dining_table',0,2.,h=.74,rz=pi/2);[(M_('dining_chair_02',x,1.15,rz=pi,h=.9),M_('dining_chair_02',x,2.85,h=.9)) for x in(-1,-.3,.4,1.1)];person(1,-1.1,3.,pi,suit=(.10,.11,.16));person(3,.5,3.05,pi,suit=(.16,.15,.15));person(0,1.35,1.3,-.3,suit=(.09,.10,.17));papers(0,2,.75,1.6,.4,6);M_('fancy_picture_frame_01',0,3.93,1.35,h=.9);M_('pachira_aquatica_01',1.65,3.5,h=1.6);M_('vintage_cabinet_01',-1.4,3.7,h=1.1)
def archive():
    shell((.40,.41,.40),(.2,.2,.2));tb(1,e=5);[M_('steel_frame_shelves_01',x,3.4,h=2.2) for x in(-1.2,.5)];M_('steel_frame_shelves_03',1.6,2.,rz=pi/2,h=2.1)
    for i in range(34):M_('cardboard_box_01',U(-1.8,1.7),rnd.choice([3.4,3.4,2.6,1.4]),rnd.choice([.0,.0,.35,.75,1.35,1.9]),rz=U(-.4,.4),h=U(.26,.42))
def flat():
    shell((.70,.62,.48),(.36,.20,.10),(.78,.74,.66));drop(0,2.,2.35,75,(1,.74,.46),.32,(.85,.75,.55));M_('sofa_02',-.7,3.35,h=.85);M_('CoffeeTable_01',-.5,2.1,h=.42);M_('Television_01',1.45,3.3,.5,rz=-.5,h=.55);M_('painted_wooden_cabinet',1.45,3.55,h=.5);box(1.38,3.0,.62,.36,.02,.28,mat((.45,.65,1.),.4,em=3),rz=-.5);lamp(1.2,2.7,.85,9,(.5,.7,1));person(6,-1.1,3.05,pi,suit=(.55,.2,.18),h=1.55);M_('hanging_picture_frame_01',-.7,3.94,1.6,h=.5);M_('potted_plant_01',-1.7,.8,h=.9);books_(.3,.95,3.75,.1,1.8);M_('wall_clock',.62,3.95,2.25,h=.28)
def tatami():
    shell((.55,.46,.30),(.42,.38,.17),(.34,.21,.11));drop(0,2.,2.1,70,(1,.78,.50),.34,(.86,.80,.66));[box(x,3.9,.05,.96,.04,1.95,mat((.80,.74,.60),.9)) for x in(-1.5,-.5,.5,1.5)];[box(x,3.86,.0,.05,.05,2.05,mat(WD,.5)) for x in(-2,-1,0,1,2)];box(0,3.86,2.02,4,.06,.09,mat(WD,.5));[box(x,2,0,.05,4,.006,mat((.04,.08,.05),.9)) for x in(-1,0,1)];M_('chinese_tea_table',0,2.1,h=.36);person(4,-1.25,2.6,2.4,suit=(.22,.25,.42),h=1.55);M_('painted_wooden_cabinet',1.4,3.5,h=1.15);M_('Television_01',1.4,3.5,1.15,rz=-.4,h=.45);[box(u,3.6,2.35,.4,.06,.5,mat((.7,.66,.5),.9)) for u in(-1.2,-.7)]
def kitchen():
    shell((.72,.72,.62),(.42,.33,.22));tb(1,(.95,1,.92),10);box(-.4,3.6,0,2.8,.65,.86,mat((.62,.55,.42),.5));box(-.4,3.58,.86,2.84,.7,.04,mat((.7,.7,.7),.25,.9));box(-.4,3.78,1.65,2.8,.36,.7,mat((.45,.26,.14),.45));[box(x,3.59,1.67,.012,.01,.66,mat((.1,.06,.04))) for x in(-1.1,-.4,.3)];box(1.5,3.5,0,.75,.7,1.75,mat((.80,.80,.74),.3));M_('electric_stove',-1.35,3.5,h=.92);person(6,.1,3.05,0,suit=(.75,.45,.35),h=1.58);M_('dining_table',-.2,1.4,h=.72,rz=pi/2);drop(-.2,1.4,1.85,26);[M_('dining_chair_02',x,.8,rz=pi,h=.86) for x in(-.7,.3)];M_('vintage_microwave',1.5,3.45,1.75,h=.3);bottles(-1.,.6,3.7,.9);books_(-1.7,-1.2,3.8,1.7,2.4)
def bedroom():
    shell((.50,.50,.56),(.26,.18,.13),(.6,.6,.6));M_('vintage_day_bed',-.4,3.0,h=.95);M_('ClassicNightstand_01',1.3,3.5,h=.6);box(1.3,3.5,0,.5,.45,.55,mat(WD,.5));drop(1.3,3.45,1.0,40,(1,.62,.32),.18,(.85,.6,.4));M_('hanging_picture_frame_01',-.4,3.94,1.6,h=.55);books_(-1.9,-1.4,3.75,.1,1.9);M_('boombox',1.55,3.2,.56,h=.2)
def bar():
    shell((.13,.035,.025),(.05,.025,.02),(.05,.02,.02));[drop(x,2.35,1.95,26,(1,.50,.20),.15,(.35,.05,.03)) for x in(-1.4,-.5,.4,1.3)];box(0,2.4,0,3.4,.5,1.06,mat((.20,.07,.03),.35,noise=.4));box(0,2.35,1.06,3.5,.62,.05,mat((.30,.11,.04),.15))
    for z in(1.25,1.65,2.05):box(0,3.8,z-.03,3.6,.3,.025,mat(WD,.4));bottles(-1.75,1.7,3.8,z)
    box(0,3.93,2.42,3.4,.03,.03,mat((1,.45,.15),.5,em=14));lamp(0,3.5,2.4,30,(1,.5,.2),.4);[M_('bar_chair_round_01',x,1.75,h=.85) for x in(-1.5,-.7,.1,.9)];person(1,-.7,1.75,.2,suit=(.10,.11,.16),z=.12,h=1.5);person(4,.1,1.75,-.1,suit=(.5,.06,.08),z=.12,h=1.45);person(0,.6,3.1,pi,suit=(.78,.78,.78))
def snack():
    shell((.20,.03,.12),(.10,.015,.04),(.10,.03,.09));box(0,3.93,2.45,3.9,.04,.045,mat((1,.12,.42),.5,em=26));box(-1.96,2,2.45,.04,3.9,.045,mat((.15,.3,1.),.5,em=26));box(1.96,2,2.45,.04,3.9,.045,mat((.15,.3,1.),.5,em=26));lamp(0,3.2,2.35,42,(1,.25,.5),.5);lamp(-1.5,1.5,2.3,18,(.3,.45,1),.5);lamp(1.5,1.5,2.3,18,(.3,.45,1),.5);[M_('sofa_02',x,3.35,h=.85) for x in(-1.,1.)];[M_('CoffeeTable_01',x,2.4,h=.42) for x in(-1,1)];bottles(-1.2,-.8,2.4,.43);bottles(.8,1.2,2.4,.43);person(4,-1.3,3.1,pi,suit=(.7,.08,.2),h=1.35);person(1,-.6,3.1,pi,suit=(.10,.10,.14),h=1.45);person(5,.8,3.1,pi*.9,suit=(.75,.6,.2),h=1.35);person(8,.2,1.9,.4,suit=(.35,.05,.3),h=1.6);pic(0,3.95,1.35,1.1,.72,'ads/AP_bd_snack.jpg',em=.8)
def restaurant():
    shell((.60,.34,.15),(.20,.10,.06),(.42,.28,.16));[drop(x,y,1.95,30,(1,.70,.38),.18,(.6,.08,.04)) for x in(-1.1,.9) for y in(1.3,2.8)]
    for x in(-1.1,.9):
        for y in(1.3,2.8):box(x,y,.68,1.0,.75,.05,mat((.42,.16,.06),.25));[box(x+a,y+b,0,.06,.06,.68,mat(WD)) for a in(-.42,.42) for b in(-.3,.3)];[M_('dining_chair_02',x+a,y,rz=pi/2 if a<0 else -pi/2,h=.88) for a in(-.75,.75)];[person(rnd.randrange(8),x+a*.72,y,(-pi/2 if a>0 else pi/2),suit=rnd.choice([(.1,.11,.17),(.7,.7,.72),(.5,.12,.1),(.2,.3,.25)]),h=1.35) for a in(-1,1) if rnd.random()<.75];bottles(x-.15,x+.2,y,.73)
    [pic(-1.6+i*.36,3.95,1.5,.26,.95,'ads/AP_'+rnd.choice(['bd_sakaba','bd_ramen','bd_tsuki'])+'.jpg') for i in range(9)];person(6,0,3.4,pi,suit=(.8,.78,.72))
def mahjong():
    shell((.42,.45,.34),(.16,.13,.10),(.6,.6,.52));tb(2,(.86,1,.80),7)
    for x,y in((-1.,1.4),(1.,1.4),(-1.,3.),(1.,3.)):box(x,y,.66,.9,.9,.06,mat((.16,.07,.03),.4));box(x,y,.72,.8,.8,.008,mat((.02,.26,.09),.9));[box(x+a*.28*(1 if b else 1),y+b*.28,.73,.32 if b else .03,.03 if b else .32,.03,mat((.82,.80,.68),.4)) for a,b in((0,1),(0,-1),(1,0),(-1,0))];[person(rnd.randrange(4),x+a,y+b,math.atan2(a,-b)+pi,suit=rnd.choice([(.75,.75,.76),(.12,.14,.22),(.35,.25,.16),(.2,.22,.2)]),h=1.32) for a,b in((0,.72),(.72,0),(-.72,0)) if rnd.random()<.85];lamp(x,y,2.2,9,(1,.9,.7),.2)
    pic(1.2,3.95,1.4,.7,1.,'ads/AP_posters.jpg');M_('wall_clock',0,3.95,2.3,h=.3)
def hotel():
    shell((.50,.36,.22),(.24,.07,.05),(.62,.52,.4));M_('old_bed_frame',0,2.9,h=1.1);box(0,2.8,.3,1.8,2.1,.28,mat((.72,.66,.55),.9),bev=.06);box(0,3.6,.58,1.5,.4,.14,mat((.82,.80,.74),.9),bev=.05);[(box(x,3.65,0,.5,.45,.5,mat(WD,.4)),drop(x,3.6,.85,34,(1,.66,.36),.17,(.85,.62,.42))) for x in(-1.4,1.4)];M_('fancy_picture_frame_01',0,3.94,1.6,h=.7);M_('mid_century_lounge_chair',1.3,1.3,h=.8);person(5,-1.2,1.8,.6,suit=(.75,.70,.6),h=1.6)
def stairs():
    shell((.46,.50,.47),(.26,.26,.26),(.56,.56,.56));tb(1,(.78,1,.86),8);[box(-1.6+i*.28,2.9,0,.28,1.5,.17*(i+1),mat((.36,.37,.36),.8)) for i in range(12)];[box(-1.6+i*.28,2.12,.17*(i+1),.02,.02,.9,mat((.2,.2,.2),.4,.8)) for i in range(12)];box(1.6,3.94,1.9,.55,.04,.22,mat((.08,1,.35),.5,em=5));lamp(1.6,3.6,1.9,6,(.2,1,.4));M_('cardboard_box_01',1.4,3.4,h=.4);box(-1.9,1.2,.0,.1,.4,1.3,mat((.55,.06,.04),.4))
def salon():
    shell((.68,.60,.56),(.62,.60,.56),(.8,.78,.74));tb(2,(1,.96,.90),7,x=(-1,1))
    for x in(-1.25,0,1.25):box(x,3.93,.85,.85,.03,1.25,mat((.75,.78,.8),.05,1.));box(x,3.9,2.12,.9,.05,.05,mat((1,.85,.65),.5,em=10));M_('BarberShopChair_01',x,2.7,rz=pi,h=1.1);box(x,3.8,.78,.9,.3,.05,mat((.2,.2,.2),.3));bottles(x-.3,x+.3,3.8,.83)
    person(4,-1.25,2.0,0,suit=(.8,.8,.8));person(6,.1,2.0,0,suit=(.15,.15,.18));M_('potted_plant_02',1.7,.8,h=1.)
def school():
    shell((.62,.64,.56),(.28,.18,.10),(.74,.74,.70));tb(3,(.92,1,.94),7,x=(-1,1));box(0,3.94,.9,3.2,.04,1.2,mat((.02,.10,.055),.7,noise=.5));box(0,3.9,.85,3.3,.1,.05,mat(WD));[(M_('SchoolDesk_01',x,y,rz=pi,h=.72),M_('SchoolChair_01',x,y-.45,h=.8)) for x in(-1.3,-.4,.5,1.4) for y in(1.,2.1)];[person(rnd.randrange(8),x,y-.4,0,suit=(.05,.055,.10),h=1.3) for x in(-1.3,-.4,.5,1.4) for y in(1.,2.1) if rnd.random()<.8];person(1,.9,3.5,pi*.8,suit=(.3,.28,.25))
ROOMS=[office,office2,meeting,archive,flat,tatami,kitchen,bedroom,bar,snack,restaurant,mahjong,hotel,stairs,salon,school]
# ---- dressings: seen straight on, light from the room behind ----
def cloth(x0,x1,z0,z1,c=(.80,.76,.68),y=.1,fold=9.,amp=.045,thin=.6,tie=None,seed=0,al=1.):
    n=int((x1-x0)*90)+2;k=24;v=[];f=[]
    for j in range(k+1):
        t=j/k;z=z0+(z1-z0)*t
        for i in range(n+1):
            a=i/n;x=x0+(x1-x0)*a
            if tie:w=1-.68*math.exp(-((z-tie[1])/.45)**2);x=tie[0]+(x-tie[0])*w
            v.append((x+.008*math.sin(a*23+z*3),y+amp*(.5+.5*(1-t))*math.sin(a*(x1-x0)*fold*6.28/ (x1-x0) *(x1-x0)+seed+.5*math.sin(a*9+seed)+.35*math.sin(z*2.)),z))
    for j in range(k):
        for i in range(n):f.append((j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i))
    me=bpy.data.meshes.new('c');me.from_pydata(v,[],f);me.polygons.foreach_set('use_smooth',[True]*len(f));m=bpy.data.materials.new('c');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links.new;d=N.new('ShaderNodeBsdfDiffuse');t=N.new('ShaderNodeBsdfTranslucent');w=N.new('ShaderNodeMixShader');q=N.new('ShaderNodeBsdfTransparent');w2=N.new('ShaderNodeMixShader')
    d.inputs[0].default_value=t.inputs[0].default_value=(*c,1);w.inputs[0].default_value=thin;w2.inputs[0].default_value=al;L(d.outputs[0],w.inputs[1]);L(t.outputs[0],w.inputs[2]);L(q.outputs[0],w2.inputs[1]);L(w.outputs[0],w2.inputs[2]);L(w2.outputs[0],N['Material Output'].inputs[0]);me.materials.append(m);bpy.context.collection.objects.link(bpy.data.objects.new('c',me))
def slats(z0,z1,vert=False,tilt=.7,c=(.70,.68,.58),x0=-1.5,x1=1.5,skew=0.):
    m=mat(c,.5)
    if vert:
        x=x0
        while x<x1:box(x,.1,z0,.10,.004,z1-z0,m,rz=tilt);x+=.095
    else:
        z=z0
        while z<z1:box((x0+x1)/2,.1,z+U(-.002,.002),x1-x0,.036,.003,m,rx=tilt+U(-.05,.05));z+=.032
        [box(x,.08,z0,.006,.004,z1-z0,mat((.5,.5,.45))) for x in(x0+.3,(x0+x1)/2,x1-.3)];box((x0+x1)/2,.1,z0-.03,x1-x0,.04,.03,m)
def word(t,x,z,h,col='#d8261c',tate_=False):
    n=len(t);im=Image.new('RGBA',(200,200*n) if tate_ else (200*n,200),(0,0,0,0));d=ImageDraw.Draw(im);[d.text((100,200*i+100) if tate_ else (200*i+100,100),c,font=fnt(G,180),fill=col,anchor='mm') for i,c in enumerate(t)]
    p=f'tmp/w{abs(hash((t,col)))}.png';im.save(p);m=bpy.data.materials.new('w');m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links.new;i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(os.path.abspath(p));b=N['Principled BSDF'];L(i.outputs[0],b.inputs['Base Color']);L(i.outputs[1],b.inputs['Alpha']);L(i.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=.35
    w,H=(h,h*n) if tate_ else (h*n,h);me=bpy.data.meshes.new('w');me.from_pydata([(x-w/2,.02,z),(x+w/2,.02,z),(x+w/2,.02,z+H),(x-w/2,.02,z+H)],[],[(0,1,2,3)]);u=me.uv_layers.new();[setattr(u.data[k],'uv',q) for k,q in enumerate([(0,0),(1,0),(1,1),(0,1)])];me.materials.append(m);bpy.context.collection.objects.link(bpy.data.objects.new('w',me))
def D0():cloth(-1.5,-.3,.0,2.75,tie=(-1.45,1.25));cloth(.3,1.5,.0,2.75,tie=(1.45,1.25),seed=2)
def D1():cloth(-1.5,.02,.0,2.75,amp=.055);cloth(.10,1.5,.0,2.75,amp=.055,seed=3)
def D2():cloth(-1.5,1.5,.0,2.75,(.9,.9,.88),fold=13,amp=.03,thin=.5,al=.55);cloth(-1.5,-1.0,.0,2.75,(.5,.35,.25),y=.02);cloth(1.05,1.5,.0,2.75,(.5,.35,.25),y=.02,seed=1)
def D3():slats(1.55,2.8,tilt=.75)
def D4():slats(.75,2.8,tilt=1.05,x1=.02);slats(1.95,2.8,tilt=.5,x0=.06)
def D5():box(-.76,.1,1.75,1.46,.01,1.05,mat((.62,.58,.46),.8));box(.76,.1,1.25,1.46,.01,1.55,mat((.62,.58,.46),.8));slats(2.7,2.75)
def D6():
    cloth(-1.5,1.5,0,2.75,(.86,.80,.66),fold=0,amp=0,thin=.7);wd=mat((.10,.05,.03),.6)
    [box(x,.08,0,.045,.03,2.75,wd) for x in(-1.48,-.75,0,.75,1.48)];[box(x,.085,0,.014,.02,2.75,wd) for x in(-1.24,-.99,-.5,-.25,.25,.5,.99,1.24)];[box(0,.085,z,3,.02,.016,wd) for z in(.5,.85,1.2,1.55,1.9,2.25,2.6)]
def D7():box(0,.25,1.0,3,.3,.03,mat((.5,.45,.4)));[M_(n,x,.25,1.03,h=h,rz=U(0,6)) for n,x,h in(('potted_plant_01',-1.1,.7),('potted_plant_04',-.45,.45),('calathea_orbifolia_01',.35,.6),('potted_plant_02',1.05,.75))]
def D8():person(1,.35,.6,.25,suit=(.10,.11,.16),h=1.72);cloth(-1.5,-1.05,0,2.75);cloth(1.1,1.5,0,2.75,seed=2)
def D9():
    for i in range(16):M_('cardboard_box_01',U(-1.4,1.4),U(.25,.5),rnd.choice([.75,.95,1.05,1.3]),rz=U(-.3,.3),h=U(.3,.45))
    papers(0,.4,1.4,2.6,.3,10)
def D10():slats(.1,2.8,vert=True,tilt=.55,x1=.5);slats(.1,2.8,vert=True,tilt=1.35,x0=.5)
def D11():word('英会話',-.0,1.35,.72,'#e5281c');slats(2.35,2.8)
def D12():cloth(-1.5,-.1,0,2.75,tie=(-1.45,1.3));M_('pachira_aquatica_01',1.0,.45,.3,h=1.5)
def D13():person(4,-.55,.7,1.2,suit=(.7,.68,.62),h=1.58);person(1,.15,.75,-1.2,suit=(.10,.11,.17),h=1.72);slats(2.2,2.8)
def D14():
    for z in(1.0,1.5,2.0):box(0,.2,z-.03,3,.22,.025,mat(WD,.5));bottles(-1.42,1.42,.2,z)
def D15():
    box(0,.1,2.32,3,.02,.02,mat((.5,.5,.5),.3,.9))
    for i,c in enumerate([(.85,.85,.84),(.30,.42,.62),(.86,.86,.85),(.62,.20,.18),(.85,.82,.70),(.25,.28,.30)]):x=-1.25+i*.5;h=U(.6,.95);cloth(x-.2,x+.2,2.3-h,2.3,c,fold=3,amp=.03,thin=.45,seed=i);cloth(x-.32,x+.32,2.02,2.3,c,fold=2,amp=.02,thin=.45,seed=i) if i%2==0 else 0
DR=[D0,D1,D2,D3,D4,D5,D6,D7,D8,D9,D10,D11,D12,D13,D14,D15]
for q in range(A0,A1):
    reset();rnd.seed(90+q);S_=bpy.context.scene;w=bpy.data.worlds.new('w');S_.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.03,.06,1);cd=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',cd);S_.collection.objects.link(cam);S_.camera=cam;cam.rotation_euler=(pi/2,0,0)
    if q<16:ROOMS[q]();cam.location=(0,-4,1.5);cd.sensor_fit='HORIZONTAL';cd.angle=2*math.atan(.5);cd.clip_start=3.98;S_.render.resolution_x,S_.render.resolution_y=640,480
    else:
        was=set(bpy.data.objects);shell((.6,.57,.5),(.35,.28,.2),W=3.4,H=3.3,D=3.);box(0,1.5,3.1,1.8,.5,.05,mat((1,1,1),.5,em=9))
        for o in set(bpy.data.objects)-was:o.visible_camera=False
        lamp(.3,1.7,2.35,60,(1,.95,.88),.25);DR[q-16]();cam.location=(0,-6,1.65);cd.type='ORTHO';cd.sensor_fit='VERTICAL';cd.ortho_scale=3.3;S_.render.film_transparent=True;S_.render.resolution_x,S_.render.resolution_y=466,512
    S_.render.engine='CYCLES';c=S_.cycles;c.samples=SPP;c.use_denoising=True;c.max_bounces=6;c.diffuse_bounces=4;c.sample_clamp_indirect=4;c.caustics_reflective=c.caustics_refractive=False;S_.view_settings.view_transform='Standard';S_.render.image_settings.file_format='PNG';S_.render.image_settings.color_mode='RGBA' if q>15 else 'RGB'
    S_.render.filepath=os.path.abspath(f"win/{'d' if q>15 else 'r'}{q%16:02d}.png");bpy.ops.render.render(write_still=True);print('OK',q,flush=True)
