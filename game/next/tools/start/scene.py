# THE START SCREEN: the game's own Apache on a wet pad at Camp Zama, 24 November 1989, one floodlight.  Cycles still, no people.
#   python3 tools/start/scene.py <out.png> <samples> <width>        (a .webp name works too; 16:9)
# The aircraft is read fresh from assets/heli.bin + src/heli-mats.js each time, so after a change of the model this one command makes the new picture.
# Panel lines come from tools/start/skin.webp (made by skin.mjs). Concrete and night sky are CC0 pictures from Poly Haven, fetched once into the temp folder.
# It also writes <out>.json: where the beacon stands in the picture, in percent, for the page.
import bpy,sys,os,json,math,re,struct,tempfile,urllib.request
import numpy as np
from mathutils import Vector,Matrix
D=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.join(D,'..','..');sys.path.insert(0,os.path.join(D,'..','kit'))
import grey as G
OUT=sys.argv[1];SAMP=int(sys.argv[2]) if len(sys.argv)>2 else 32;W=int(sys.argv[3]) if len(sys.argv)>3 else 640
s=G.reset(SAMP,W,round(W*9/16));s.cycles.max_bounces=5;s.cycles.volume_bounces=0;s.cycles.sample_clamp_indirect=4;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.02;s.view_settings.look='AgX - High Contrast'
C=os.path.join(tempfile.gettempdir(),'start-tex');os.makedirs(C,exist_ok=True)
def get(url):
    f=os.path.join(C,url.rsplit('/',1)[1])
    if not os.path.exists(f):
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'asset-fetch/1.0'}),timeout=120) as r,open(f+'.part','wb') as o:o.write(r.read())
        os.rename(f+'.part',f)
    return f
def tex(name,kind):return get(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/{name}/{name}_{kind}_2k.jpg')
def img(t,path,raw=False,vec=None,box=False):
    n=G._n(t,'ShaderNodeTexImage');n.image=bpy.data.images.load(path,check_existing=True)
    if raw:n.image.colorspace_settings.name='Non-Color'
    if box:n.projection='BOX';n.projection_blend=.2
    if vec:t.links.new(vec,n.inputs[0])
    return n
class Sh:
    """A few words for building shaders."""
    def __init__(q,name):
        q.m=bpy.data.materials.new(name);q.m.use_nodes=True;q.t=q.m.node_tree;q.p=q.t.nodes['Principled BSDF'];q.o=G._n(q.t,'ShaderNodeTexCoord').outputs['Object']
    def L(q,a,b):q.t.links.new(a,b)
    def put(q,v,i):
        if isinstance(v,(int,float)):i.default_value=v if not hasattr(i.default_value,'__len__') else (v,v,v,1)[:len(i.default_value)]
        elif isinstance(v,tuple):i.default_value=(*v,1) if len(i.default_value)==4 else v
        else:q.L(v,i)
    def math(q,op,a,b=0,c=None,clamp=False):
        n=G._n(q.t,'ShaderNodeMath',operation=op,use_clamp=clamp);q.put(a,n.inputs[0]);q.put(b,n.inputs[1])
        if c is not None:q.put(c,n.inputs[2])
        return n.outputs[0]
    def mix(q,f,a,b):n=G._n(q.t,'ShaderNodeMix',data_type='RGBA');q.put(f,n.inputs[0]);q.put(a,n.inputs[6]);q.put(b,n.inputs[7]);return n.outputs[2]
    def step(q,v,lo,hi,a=0,b=1):n=G._n(q.t,'ShaderNodeMapRange',interpolation_type='SMOOTHSTEP');q.put(v,n.inputs[0]);[q.put(x,n.inputs[i+1]) for i,x in enumerate((lo,hi,a,b))];return n.outputs[0]
    def noise(q,scale,det=5,rough=.6,stretch=(1,1,1),off=0):
        mp=G._n(q.t,'ShaderNodeMapping');mp.inputs['Scale'].default_value=stretch;mp.inputs['Location'].default_value=(off,off*.7,off*.3);q.L(q.o,mp.inputs[0]);n=G._n(q.t,'ShaderNodeTexNoise');n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=rough;q.L(mp.outputs[0],n.inputs['Vector']);return n.outputs[0]
    def attr(q,n):return G._n(q.t,'ShaderNodeAttribute',attribute_name=n).outputs['Fac']
    def drops(q,scale,size,keep):
        """Beads of rain: rounded cells, only some of them."""
        v=G._n(q.t,'ShaderNodeTexVoronoi');v.inputs['Scale'].default_value=scale;q.L(q.o,v.inputs['Vector']);sp=G._n(q.t,'ShaderNodeSeparateColor');q.L(v.outputs['Color'],sp.inputs[0]);r=q.math('MULTIPLY',size,sp.outputs[0]);d=q.math('DIVIDE',v.outputs['Distance'],q.math('MAXIMUM',r,.01));h=q.math('SQRT',q.math('MAXIMUM',q.math('SUBTRACT',1,q.math('MULTIPLY',d,d)),0));return q.math('MULTIPLY',h,q.math('GREATER_THAN',sp.outputs[1],1-keep))
    def bump(q,h,strength,dist,n=None):
        b=G._n(q.t,'ShaderNodeBump');b.inputs['Strength'].default_value=strength;b.inputs['Distance'].default_value=dist;q.L(h,b.inputs['Height'])
        if n:q.L(n,b.inputs['Normal'])
        return b.outputs[0]
    def bevel(q,r):b=G._n(q.t,'ShaderNodeBevel',samples=4);b.inputs[0].default_value=r;return b.outputs[0]
    def set(q,**a):
        for k,v in a.items():q.put(v,q.p.inputs[k.replace('_',' ')])
        return q.m
# ------------------------------------------------------------------ the aircraft's own materials
def paint(name,col,skin=False,rough=.60,wear=1.0,wet=True):
    q=Sh(name);big=q.noise(1.3,6);mid=q.noise(9,6,.65,(1,1,.5),3);fine=q.noise(70,3,.6)
    c=q.mix(q.step(big,.3,.7),tuple(v*.72 for v in col),tuple(v*1.28 for v in col));n=q.bevel(.006);h=q.math('MULTIPLY',fine,.10);streak=q.step(q.noise(8,6,.72,(1,1,.09),9),.50,.68)
    r=q.math('ADD',rough-.16,q.math('MULTIPLY',mid,.34))
    if skin:
        i=img(q.t,os.path.join(D,'skin.webp'),True);sp=G._n(q.t,'ShaderNodeSeparateColor');q.L(i.outputs[0],sp.inputs[0]);tone,ht,soot=sp.outputs
        c=q.mix(q.step(tone,.50,.06),c,(.0030,.0030,.0027));c=q.mix(q.math('MULTIPLY',q.step(tone,.50,.68),.55),c,tuple(v*1.9 for v in col));c=q.mix(q.math('MULTIPLY',q.step(tone,.74,.92),q.step(mid,.2,.55,.35,.8)),c,(.105,.108,.095));c=q.mix(q.math('MULTIPLY',soot,.9,clamp=True),c,(.003,.0028,.0025));h=q.math('ADD',h,q.math('MULTIPLY',ht,2.2));r=q.math('ADD',r,q.math('MULTIPLY',soot,.25))
    c=q.mix(q.math('MULTIPLY',streak,.55),c,(.004,.0036,.003));r=q.math('SUBTRACT',r,q.math('MULTIPLY',streak,.14))
    e=q.math('MULTIPLY',q.attr('edge'),wear);w=q.step(q.math('ADD',q.math('MULTIPLY',e,.62),q.math('MULTIPLY',q.noise(26,7,.72),.9)),.97,1.06)
    prim=q.step(q.math('ADD',q.math('MULTIPLY',e,.62),q.math('MULTIPLY',q.noise(26,7,.72),.9)),.88,.97);c=q.mix(q.math('MULTIPLY',prim,.5),c,(.055,.056,.048));c=q.mix(w,c,(.30,.30,.29));h=q.math('SUBTRACT',h,q.math('MULTIPLY',w,.25))
    ao=q.step(q.attr('ao'),.1,.7,.35,1);c=q.mix(ao,(.0025,.0024,.002),c)
    dirt=q.step(q.noise(3.2,8,.74,(1,1,.6),21),.52,.70);c=q.mix(q.math('MULTIPLY',dirt,.5),c,(.021,.020,.017));r=q.math('ADD',r,q.math('MULTIPLY',dirt,.12))
    if wet:d=q.math('ADD',q.drops(120,.42,.42),q.math('MULTIPLY',q.drops(46,.36,.16),1.6));h=q.math('ADD',h,q.math('MULTIPLY',d,1.25));r=q.math('SUBTRACT',r,q.math('MULTIPLY',q.math('MINIMUM',d,1),.36))
    return q.set(Base_Color=c,Roughness=q.math('MAXIMUM',r,.07),Metallic=q.math('MULTIPLY',w,.9),Normal=q.bump(h,.55,.0035,n),Specular_IOR_Level=.5)
def metal(name,col,rough,me=.8,var=.2):
    q=Sh(name);a=q.noise(30,6);c=q.mix(q.step(a,.35,.7),tuple(v*.45 for v in col),col);c=q.mix(q.step(q.attr('ao'),.1,.6,.3,1),(.003,.003,.003),c);c=q.mix(q.math('MULTIPLY',q.attr('edge'),q.step(a,.45,.6)),c,tuple(min(1,v*3+.05) for v in col));return q.set(Base_Color=c,Metallic=me,Roughness=q.math('ADD',rough-var/2,q.math('MULTIPLY',a,var)),Normal=q.bevel(.004))
def flat(name,col,rough,me=0,emit=0):
    q=Sh(name);q.set(Base_Color=col,Roughness=rough,Metallic=me)
    if emit:q.set(Emission_Color=col,Emission_Strength=emit)
    return q.m
def rubber(name):
    q=Sh(name);a=q.noise(24,6);return q.set(Base_Color=q.mix(q.step(a,.4,.75),(.008,.008,.008),(.030,.029,.026)),Roughness=q.math('ADD',.48,q.math('MULTIPLY',a,.3)),Normal=q.bump(q.noise(160,2),.3,.002,q.bevel(.006)))
def lens(name,tint=(.16,.42,1.0)):
    q=Sh(name);return q.set(Base_Color=(.0006,.0009,.0022),Roughness=.02,IOR=1.75,Specular_Tint=tint,Normal=q.bump(q.noise(3.5,1),.5,.03))
def canopy():
    q=Sh('canopy');t=q.t;f=G._n(t,'ShaderNodeFresnel');f.inputs[0].default_value=1.62;tr=G._n(t,'ShaderNodeBsdfTransparent');tr.inputs[0].default_value=(.10,.125,.12,1);gl=G._n(t,'ShaderNodeBsdfGlossy');gl.inputs['Roughness'].default_value=.012;x=G._n(t,'ShaderNodeMixShader');b=q.bump(q.math('ADD',q.math('MULTIPLY',q.noise(2.2,2),1.0),q.math('MULTIPLY',q.drops(70,.36,.22),.16)),.35,.006);q.L(b,gl.inputs['Normal']);q.L(q.math('ADD',f.outputs[0],.03,clamp=True),x.inputs[0]);q.L(tr.outputs[0],x.inputs[1]);q.L(gl.outputs[0],x.inputs[2]);q.L(x.outputs[0],t.nodes['Material Output'].inputs[0]);return q.m
GREEN=(.0300,.0312,.0250)
MAT={'olive':lambda:paint('olive',GREEN,True),'olive2':lambda:paint('olive2',(.0262,.0275,.0222)),'black':lambda:paint('black',(.007,.007,.0072),False,.42,.8),'tyre':lambda:rubber('tyre'),'iron':lambda:metal('iron',(.050,.050,.047),.42,.75),'chrome':lambda:metal('chrome',(.62,.62,.60),.16,1,.1),'burnt':lambda:metal('burnt',(.05,.036,.026),.5,.8),'duct':lambda:flat('duct',(.002,.002,.002),.9),'lens':lambda:lens('lens'),
 'missile':lambda:paint('missile',(.026,.029,.017),False,.40,.7),'rocket':lambda:paint('rocket',(.036,.037,.031),False,.45,.8),'yellow':lambda:flat('yellow',(.16,.10,.010),.55),'brown':lambda:flat('brown',(.05,.022,.010),.5),'navR':lambda:flat('navR',(.25,.006,.003),.12),'navG':lambda:flat('navG',(.004,.12,.04),.12),'navW':lambda:flat('navW',(.5,.5,.48),.12),'strip':lambda:flat('strip',(.035,.045,.026),.5),
 'lamp':lambda:flat('lamp',(.5,.5,.48),.06,.6),'tube':lambda:flat('tube',(.001,.001,.001),.9),'ir':lambda:lens('ir'),'brass':lambda:lens('brass',(1.0,.40,.13)),'steelw':lambda:metal('steelw',(.34,.34,.33),.34,.9),'blade':lambda:paint('blade',(.0065,.0066,.0066),False,.45,.9),'bladeTip':lambda:paint('bladeTip',(.16,.11,.012),False,.5,.8),'inside':lambda:flat('inside',(.010,.011,.011),.6),'seat':lambda:flat('seat',(.018,.018,.014),.9),'crt':lambda:flat('crt',(.004,.012,.007),.1),'amber':lambda:flat('amber',(.02,.010,.003),.2),'grey':lambda:metal('grey',(.12,.12,.12),.5,.3)}
PEOPLE={'helmet','suit','skin','visor','vest'}
js=open(os.path.join(ROOT,'src','heli-mats.js')).read();MATS=json.loads(re.search(r'MATS=(\[.*?\])',js).group(1));V3=lambda k:json.loads(re.search(k+r'=(\[[^\]]*\])',js).group(1));HUB,TAIL=V3(r'\bHUB'),V3(r'\bTAIL')
GROUND=1.86;AIM=(.20,-.10);_h=open(os.path.join(ROOT,'src','heli.js')).read();PIV={i:[float(v) for v in re.search(r'[{,]%d:\[([^\]]*)\]'%i,_h).group(1).split(',')] for i in(1,2,3,6)};BEACON=[float(v) for v in re.search(r'st\.position\.set\(([^)]*)\)',_h).group(1).split(',')]
SK={k:float(v) for k,v in re.findall(r'\b(TW|YT|SH|TH)=(\d+)',open(os.path.join(ROOT,'src','airframe.js')).read())}   # layout of the painted skin   # the sensor and the gun look a little to the left of the picture
def rotY(p,o,a):q=p-o;c,n=math.cos(a),math.sin(a);return np.stack([q[:,0]*c+q[:,2]*n,q[:,1],-q[:,0]*n+q[:,2]*c],1)+o
def rotX(p,o,a):q=p-o;c,n=math.cos(a),math.sin(a);return np.stack([q[:,0],q[:,1]*c-q[:,2]*n,q[:,1]*n+q[:,2]*c],1)+o
Z3=np.zeros(3);cache={}
# The model hangs in flight, legs out. On the pad the main legs are pressed in by .235 m and the aircraft leans back on to its tail wheel (its foot is .35 m up, 10.22 m behind the main wheels)
def stand(p):p=np.array(p,float).reshape(-1,3);return rotX(p,np.array([0,-GROUND,-1.27]),math.atan(.35/10.22))
def squat(p):
    h=p[:,1]+GROUND;z=p[:,2]+5.25;w=(np.abs(p[:,0])>.55)&(h<.98)&(z>3.1)&(z<4.55);p[w,1]+=.235*np.clip((.98-h[w])/.56,0,1);return p
def material(n):
    if n not in cache:cache[n]=canopy() if n=='CANOPY' else MAT.get(n,MAT['olive2'])()
    return cache[n]
def aircraft():
    b=open(os.path.join(ROOT,'assets','heli.bin'),'rb').read();n=struct.unpack('<I',b[:4])[0];o=4+n
    for m in json.loads(b[4:o]):
        k=m['k']
        if k not in('body','glass','rotor','tail'):continue
        N=m['n'];rd=lambda t,c,i:np.frombuffer(b,t,c,o+m['o'][i]);p=rd('<i2',N*3,0).reshape(-1,3)/2048.;nr=rd('i1',N*3,1).reshape(-1,3)/127.;ao=rd('u1',N,2)/255.;mt=rd('u1',N,3);bn=rd('u1',N,4);ed=rd('u1',N,5)/255.;ix=rd('<u4' if m['w']==4 else '<u2',m['i'],6).reshape(-1,3).astype(int);p0=p.copy();n0=nr.copy()
        if k=='body':
            p=squat(p)
            for i,(y,x) in {1:(AIM[0],0),2:(AIM[0]*1.5,.0),3:(AIM[0]*1.3,AIM[1]),6:(0,.24)}.items():
                w=bn==i
                if w.any():c=np.array(PIV[i]);p[w]=rotY(rotX(p[w],c,x),c,y);nr[w]=rotY(rotX(nr[w],Z3,x),Z3,y)
        if k=='rotor':
            w=bn==7;r=np.hypot(p[w,0],p[w,2]);p[w,1]-=(r*.55+r*r*.062)*.075;p=rotY(p,Z3,ROT);nr=rotY(nr,Z3,ROT);p=p+np.array(HUB)
        if k=='tail':p=p+np.array(TAIL)
        p=stand(p);nr=rotX(nr,Z3,math.atan(.35/10.22))
        keep=np.array([MATS[i] not in PEOPLE for i in mt])[ix[:,0]];ix=ix[keep];q=np.stack([p[:,0],-p[:,2],p[:,1]+GROUND],1);nq=np.stack([nr[:,0],-nr[:,2],nr[:,1]],1);nq/=np.maximum(np.linalg.norm(nq,axis=1,keepdims=True),1e-6)
        me=bpy.data.meshes.new(k);me.from_pydata(q.tolist(),[],ix.tolist());ids=sorted(set(mt[ix[:,0]].tolist()));me.polygons.foreach_set('material_index',np.array([ids.index(v) for v in mt[ix[:,0]]],dtype=np.int32));me.polygons.foreach_set('use_smooth',np.ones(len(ix),bool))
        for i in ids:me.materials.append(material('CANOPY' if k=='glass' else MATS[i]))
        for nm,a in(('ao',ao),('edge',ed)):me.attributes.new(nm,'FLOAT','POINT').data.foreach_set('value',a.astype(np.float32))
        if k=='body':   # the same projection as the shader of the game: side views and plan
            fn=np.abs(n0[ix].mean(1));f=ix.reshape(-1);side=np.repeat(fn[:,0]/np.maximum(np.linalg.norm(fn,axis=1),1e-6)>.52,3);cx=np.repeat(p0[ix].mean(1)[:,0]>0,3);U0=(p0[f,2]+5.25)/15;PX=SK['TW']/15;u=np.where(side&cx,1-U0,U0);v=np.where(side,(np.clip(SK['YT']-GROUND-p0[f,1],.004,3.31)*PX+cx*SK['SH'])/SK['TH'],(np.minimum(np.abs(p0[f,0]),2.64)*PX+2*SK['SH'])/SK['TH']);me.uv_layers.new(name='UVMap').data.foreach_set('uv',np.stack([u,1-v],1).astype(np.float32).ravel())
        me.normals_split_custom_set_from_vertices(nq.tolist());x=bpy.data.objects.new(k,me);bpy.context.collection.objects.link(x)
ROT=math.radians(52);aircraft()
# ------------------------------------------------------------------ the pad
def pad():
    q=Sh('pad');N='hangar_concrete_floor';mp=G._n(q.t,'ShaderNodeMapping');mp.inputs['Scale'].default_value=(.25,.25,.25);mp.inputs['Rotation'].default_value=(0,0,.3);q.L(q.o,mp.inputs[0]);v=mp.outputs[0];c=img(q.t,tex(N,'diff'),False,v).outputs[0];rg=img(q.t,tex(N,'rough'),True,v).outputs[0];ds=img(q.t,tex(N,'disp'),True,v).outputs[0]
    br=G._n(q.t,'ShaderNodeTexBrick',offset=0.0);br.inputs['Scale'].default_value=1;br.inputs['Brick Width'].default_value=4.6;br.inputs['Row Height'].default_value=4.6;br.inputs['Mortar Size'].default_value=.016;br.inputs['Mortar Smooth'].default_value=.4;m2=G._n(q.t,'ShaderNodeMapping');m2.inputs['Location'].default_value=(1.1,.9,0);q.L(q.o,m2.inputs[0]);q.L(m2.outputs[0],br.inputs['Vector']);j=br.outputs['Fac']
    lo=q.noise(.34,5,.55,off=4);low=q.math('ADD',q.math('MULTIPLY',lo,1.0),q.math('MULTIPLY',ds,.10));pud=q.step(low,.585,.545);damp=q.step(low,.70,.52)
    dk=G._n(q.t,'ShaderNodeVectorMath',operation='SCALE');q.L(c,dk.inputs[0]);q.put(q.step(damp,0,1,.34,.17),dk.inputs['Scale']);col=q.mix(q.math('MULTIPLY',q.step(q.noise(.9,6,.6,off=2),.56,.72),.7),dk.outputs[0],(.006,.006,.0055));col=q.mix(j,col,(.004,.004,.004))
    r=q.mix(damp,q.math('MULTIPLY',rg,.62),.20);r=q.mix(pud,r,.018);h=q.math('SUBTRACT',q.math('MULTIPLY',ds,1.0),q.math('MULTIPLY',j,.9));b=G._n(q.t,'ShaderNodeBump');b.inputs['Distance'].default_value=.010;q.L(h,b.inputs['Height']);q.put(q.step(pud,0,.9,.75,0),b.inputs['Strength']);w=q.bump(q.noise(5,2),.025,.01,b.outputs[0])
    return q.set(Base_Color=col,Roughness=r,Normal=w,Specular_IOR_Level=.55)
me=bpy.data.meshes.new('pad');me.from_pydata([(-160,-260,0),(160,-260,0),(160,60,0),(-160,60,0)],[],[(0,1,2,3)]);G.obj(me,'pad',pad())
# ------------------------------------------------------------------ what stands round it, nearly in the dark
def wall():
    q=Sh('wall');N='concrete_wall_006';mp=G._n(q.t,'ShaderNodeMapping');mp.inputs['Scale'].default_value=(.35,.35,.35);q.L(q.o,mp.inputs[0]);c=img(q.t,tex(N,'diff'),False,mp.outputs[0],True).outputs[0];d=img(q.t,tex(N,'disp'),True,mp.outputs[0],True).outputs[0];st=q.step(q.noise(3,5,.6,(1,1,.12)),.45,.7);dk=G._n(q.t,'ShaderNodeVectorMath',operation='SCALE');q.L(c,dk.inputs[0]);q.put(q.math('SUBTRACT',.42,q.math('MULTIPLY',st,.26)),dk.inputs['Scale']);return q.set(Base_Color=dk.outputs[0],Roughness=.6,Normal=q.bump(d,.5,.02,q.bevel(.03)))
WALL=wall();CAM=Vector((-3.95,9.55,.80));LOOK=Vector((.12,3.35,1.80));LENS=37
f=(LOOK-CAM);f.z=0;f.normalize();RT=Vector((f.y,-f.x,0));at=lambda d,x,z=0:CAM*1+f*d+RT*x+Vector((0,0,z-CAM.z))   # d metres into the picture, x to the right
yaw=math.atan2(RT.y,RT.x)
for i in range(16):   # concrete revetment, one element a little out of line
    x=-21+i*2.05;p=at(23+.10*math.sin(i*2.3)+x*.10,x);G.box((2.0,.34,2.7),WALL,(p.x,p.y,1.35),(0,0,yaw+.10+.012*math.sin(i*5)),bev=.03);G.box((2.0,1.1,.3),WALL,(p.x,p.y,.15),(0,0,yaw+.10),bev=.05)
steel=Sh('sheet');wv=G._n(steel.t,'ShaderNodeTexWave',bands_direction='X');wv.inputs['Scale'].default_value=1.6;steel.L(steel.o,wv.inputs[0]);SHEET=steel.set(Base_Color=steel.mix(steel.noise(1.2,6,.65,(1,1,.2)),(.014,.017,.020),(.040,.045,.048)),Roughness=.42,Metallic=.3,Normal=steel.bump(wv.outputs[0],.9,.05))
h=at(40,17);G.box((26,16,9),SHEET,(h.x,h.y,4.5),(0,0,yaw+.22),bev=.05);DARK=G.paint('dark',G.DARK,.5,.01,2)
LAMP=(1.0,.80,.55)
def bulb(d,x,z,r,col,e):p=at(d,x,z);me=bpy.data.meshes.new('b');o=G.lathe([(0,-r),(r*.7,-r*.7),(r,0),(r*.7,r*.7),(0,r)],G.plain('b',col,.5,0,e),p,n=16,name='bulb');o.visible_diffuse=False;return o
for d,x,z,r,c,e in((150,-64,15,.20,LAMP,60),(170,-52,17.5,.18,(.75,.9,1),50),(210,-74,21.5,.22,LAMP,60),(190,-38,18.5,.2,LAMP,55),(230,-40,46,.25,(1,.05,.02),40),(230,-40,36,.2,(1,.05,.02),24),(200,-24,19,.2,(.75,.9,1),50),(160,-19,15.3,.16,LAMP,50)):bulb(d,x,z,r,c,e)
# the power unit and its cable, on the far side of the nose
def unit(p,a):
    P=G.paint('gpu',tuple(v*.62 for v in G.PAINT),.45,.012,2.2);B=G.plain('gpublack',(.004,.004,.004),.6);M=G.paint('gpumetal',(.25,.25,.24),.8,.006,6,.4);R=Matrix.Translation(p)@Matrix.Rotation(a,4,'Z');before=set(bpy.data.objects)
    G.box((1.9,.95,.78),P,(0,0,.82),bev=.05);G.box((1.96,1.0,.06),P,(0,0,1.23),bev=.015);G.box((2.0,.9,.10),DARK,(0,0,.40),bev=.02);G.box((.66,.02,.46),DARK,(-.50,.485,.86),bev=.01);G.lathe([(0,0),(.10,0),(.10,.02),(.08,.03),(0,.03)],M,(-.66,.50,.96),(-math.pi/2,0,0));G.lathe([(0,0),(.10,0),(.10,.02),(.08,.03),(0,.03)],M,(-.38,.50,.96),(-math.pi/2,0,0))
    for i in range(9):G.box((.62,.03,.022),B,(.46,.485,.62+i*.052),(.5,0,0),bev=0)
    for x in(-.62,.62):
        for y in(-.44,.44):G.lathe([(0,-.09),(.12,-.09),(.13,-.07),(.25,-.09),(.28,-.05),(.28,.05),(.25,.09),(.13,.07),(.12,.09),(0,.09)],rubber('w'),(x,y,.28),(math.pi/2,0,0),n=48)
    G.box((1.1,.05,.05),M,(-1.5,0,.30),(0,-.16,0),bev=.01);G.lathe([(.05,0),(.055,.3)],B,(.7,-.2,1.25))
    bpy.context.view_layer.update()
    for o in set(bpy.data.objects)-before:o.matrix_world=R@o.matrix_world
for d,x,w_,z in((235,-92,34,21),(250,-62,24,27),(240,-40,3,44),(260,-20,40,23)):p=at(d,x);G.box((w_,12,z),G.plain('far',(.004,.0045,.005),.9),(p.x,p.y,z/2),(0,0,yaw),bev=0)
unit(at(13.5,-2.2),yaw+math.pi+.5)
def cable(pts,r,mat):
    c=bpy.data.curves.new('cable','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=3;sp=c.splines.new('NURBS');sp.points.add(len(pts)-1);sp.use_endpoint_u=True;sp.order_u=4
    for q,p in zip(sp.points,pts):q.co=(*p,1)
    o=bpy.data.objects.new('cable',c);bpy.context.collection.objects.link(o);c.materials.append(mat)
RB=rubber('cable');a,b,c,d,e=at(12.9,-1.7,.75),at(12.4,-1.6,.02),at(11.6,-1.4,.02),at(10.4,-1.7,.02),at(9.8,-.9,.02);cable([a,(a+b)/2+Vector((0,0,-.25)),b,c,d,e,Vector((.9,2.4,.02)),Vector((.95,2.0,.9)),Vector((.7,1.9,1.05))],.022,RB)
# chocks at the main wheels
CH=G.paint('chock',(.006,.0055,.004),.3,.01,3,.7,.05)
def chock(x,y,a):
    me=bpy.data.meshes.new('chock');w=.20;me.from_pydata([(u,v,z) for u in(-w,w) for v,z in((-.13,0),(.13,0),(.05,.15),(-.03,.15))],[],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)]);G.bevel(G.obj(me,'chock',CH,(x,y,0),(0,0,a)),.012)
for x in(-1.02,1.02):
    chock(x,1.67,math.pi);chock(x,.87,0)
# ------------------------------------------------------------------ light: one floodlight through a slot, and what the base lights leave on the edges
T=Vector((-.45,3.75,1.62));G.strip(T,dist=26,az=203,el=21,width=1.55,length=14,turn=-52,power=175000,size=.07,col=(1.0,.95,.87))
def spot(p,to,power,col,size,cone=40):
    l=bpy.data.lights.new('rim','SPOT');l.energy=power;l.color=col;l.shadow_soft_size=size;l.spot_size=math.radians(cone);l.spot_blend=.5;o=bpy.data.objects.new('rim',l);bpy.context.collection.objects.link(o);o.location=p;o.rotation_euler=(Vector(to)-Vector(p)).to_track_quat('-Z','Y').to_euler();return o
spot(at(24,17,8.5),(0,2,1.8),9000,(.60,.86,1.0),.22);spot(at(21,3.4,8.0),(0,3,2.0),7600,(.70,.90,1.0),.18,46)
w=s.world;t=w.node_tree;bg=t.nodes['Background'];o=t.nodes['World Output'];L=t.links.new;tc=G._n(t,'ShaderNodeTexCoord');sx=G._n(t,'ShaderNodeSeparateXYZ');L(tc.outputs['Generated'],sx.inputs[0]);cr=G._n(t,'ShaderNodeValToRGB');L(sx.outputs['Z'],cr.inputs[0]);k=cr.color_ramp;k.elements[0].position=0;k.elements[0].color=(.034,.032,.029,1);k.elements[1].position=.62;k.elements[1].color=(.0006,.0013,.0017,1);k.elements.new(.07).color=(.0110,.0145,.0150,1);k.elements.new(.22).color=(.0022,.0042,.0050,1);L(cr.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=1
en=G._n(t,'ShaderNodeTexEnvironment');en.image=bpy.data.images.load(get('https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/modern_buildings_night_2k.hdr'));mp=G._n(t,'ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,0,HD:=2.2);L(tc.outputs['Generated'],mp.inputs[0]);L(mp.outputs[0],en.inputs[0]);b2=G._n(t,'ShaderNodeBackground');L(en.outputs[0],b2.inputs[0]);b2.inputs[1].default_value=.10;lp=G._n(t,'ShaderNodeLightPath');ad=G._n(t,'ShaderNodeAddShader');L(bg.outputs[0],ad.inputs[0]);L(b2.outputs[0],ad.inputs[1]);mx=G._n(t,'ShaderNodeMixShader');L(lp.outputs['Is Camera Ray'],mx.inputs[0]);L(ad.outputs[0],mx.inputs[1]);L(bg.outputs[0],mx.inputs[2]);L(mx.outputs[0],o.inputs['Surface'])
# thin mist
v=bpy.data.materials.new('mist');v.use_nodes=True;n=v.node_tree;n.nodes.clear();vs=G._n(n,'ShaderNodeVolumeScatter');vs.inputs['Density'].default_value=.0032;vs.inputs['Anisotropy'].default_value=.55;n.links.new(vs.outputs[0],G._n(n,'ShaderNodeOutputMaterial').inputs['Volume']);G.box((70,80,14),v,(0,-14,6.9),bev=0,name='mist')
cam=G.camera(CAM,LOOK,LENS);cam.data.dof.use_dof=True;cam.data.dof.focus_distance=6.4;cam.data.dof.aperture_fstop=5.6
s.view_settings.exposure=0
from bpy_extras.object_utils import world_to_camera_view as wc
bpy.context.view_layer.update();json.dump({k:[round(100*q.x,2),round(100-100*q.y,2)] for k,q in(('beacon',wc(s,cam,(lambda b:Vector((0,-b[2],b[1]+GROUND)))(stand(BEACON)[0]))),('nose',wc(s,cam,Vector((0,5.0,1.4)))),('hub',wc(s,cam,Vector((0,-HUB[2],HUB[1]+GROUND)))))},open(OUT.rsplit('.',1)[0]+'.json','w'))
if OUT.endswith('.webp'):s.render.image_settings.file_format='WEBP';s.render.image_settings.quality=86
s.render.filepath=os.path.abspath(OUT);bpy.ops.render.render(write_still=True)
