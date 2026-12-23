# The bunk: an Army blanket and the flight jacket, back up, ready for patches. Sheet is 1280 x 720 css px.
#   python bunk.py <work> <jacket.npz> <out.png> [scale] [samples]
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kitlib import *;import numpy as np,truth as T
from PIL import Image,ImageDraw,ImageFilter,ImageFont
wk,jk,out=sys.argv[1:4];sc=float(sys.argv[4]) if len(sys.argv)>4 else 1;sm=int(sys.argv[5]) if len(sys.argv)>5 else 32
fresh(3);tx=wk+'/tx/';T.TX=wk+'/tx';rng=np.random.default_rng(4);CX,CY=630,376
fab=lambda n,k:glob.glob(f'{tx}{n}/*{k}*')[0]
# jacket paint: uv is the flat pattern, 1000 x 1000 px at 2 px each
K=2.4;W=int(1000*K);h=Image.new('L',(W,W),128);c=Image.new('RGB',(W,W),(84,91,66));dh=ImageDraw.Draw(h);dc=ImageDraw.Draw(c);X=lambda x,y:((x+500)*K,(y+500)*K)
rib=(70,76,55)
def ribs(x0,y0,x1,y1,step=5):
    dc.rectangle([*X(x0,y0),*X(x1,y1)],fill=rib);x=x0
    while x<x1:dh.rectangle([*X(x,y0),*X(x+step*.5,y1)],fill=205);dh.rectangle([*X(x+step*.5,y0),*X(x+step,y1)],fill=40);dc.rectangle([*X(x+step*.55,y0),*X(x+step,y1)],fill=(44,49,35));x+=step
ribs(-300,276,300,340);ribs(-420,176,-296,240,4);ribs(296,176,420,240,4);
# the collar of a CWU-45/P is cloth and lies folded down: its edge throws a shadow on the yoke
CL=[(-152,-345),(-140,-306),(-112,-292),(-60,-284),(0,-281),(60,-284),(112,-292),(140,-306),(152,-345)];Q_=[X(*q) for q in CL];dc.polygon(Q_,fill=(88,95,69));dh.polygon(Q_,fill=176)
def seam(P,two=True):
    P=[X(*q) for q in P];dh.line(P,fill=30,width=int(2.6*K),joint='curve');dc.line(P,fill=(44,50,36),width=4,joint='curve')
    for o in((-5,5) if two else (5,)):
        for a,b in zip(P,P[1:]):
            n=int(max(1,((a[0]-b[0])**2+(a[1]-b[1])**2)**.5/9));L=max(1e-6,((a[0]-b[0])**2+(a[1]-b[1])**2)**.5);nx,ny=(b[1]-a[1])/L*o*K,-(b[0]-a[0])/L*o*K
            for k in range(n):p=[(a[0]+(b[0]-a[0])*t+nx,a[1]+(b[1]-a[1])*t+ny) for t in(k/n,(k+.62)/n)];dh.line(p,fill=215,width=3);dc.line(p,fill=(104,112,82),width=3)
for s in(-1,1):seam([(s*262,-276),(s*276,-200),(s*281,-120),(s*276,-60)]);seam([(s*336,-215),(s*350,-60),(s*350,90),(s*346,176)],False)
seam([(-272,274),(0,277),(272,274)]);
sh=Image.new('L',(W,W));ImageDraw.Draw(sh).line([(x_,y_+5*K) for x_,y_ in Q_],fill=200,width=int(9*K),joint='curve');sh=np.asarray(sh.filter(ImageFilter.GaussianBlur(3*K)),float)/255;cm=Image.new('L',(W,W));ImageDraw.Draw(cm).polygon(Q_,fill=255);cm=np.asarray(cm,float)/255;sh=sh*(1-cm);seam([(x_*.955,-345+(y_+345)*.86) for x_,y_ in CL[1:-1]],False)
for s_ in(-1,1):dh.rectangle([*X(s_*262-3,-268),*X(s_*262+3,-60)],fill=20)      # bi-swing pleats behind the arms
seam([(-268,-196),(0,-186),(268,-196)],False)
a=np.asarray(c,float)/255;yy,xx=np.mgrid[0:W,0:W];ux=(xx/K-500);uy=(yy/K-500);cl=lambda cell,o=4,ro=.55:T.cloud(rng,W,W,cell*K,o,ro)
a*=(1-.62*sh)[...,None];tw=T.relief('Fabric030',W,W,int(150*K));a*=(1+.55*tw)[...,None]                       # weave
lum=a.mean(-1,keepdims=True);fd=T.ss(-.2,1.3,cl(190)+.35*np.exp(-((uy+250)/90)**2))[...,None];a=a*(1-.42*fd)+(lum*.55+np.array([.29,.285,.225])*.62)*.42*fd   # washed and sun-bleached over the shoulders
dirt=lambda m,k,col:T.tint(a,np.clip(m,0,1)*k,col)
a=dirt(np.exp(-((uy+312)/20)**2)*(np.abs(ux)<150)*(.7+.5*cl(24)),.55,(.42,.36,.24));a=dirt(np.exp(-((uy-262)/22)**2)*(np.abs(ux)<290)*(.5+.6*cl(40)),.45,(.40,.35,.24));a=dirt(np.exp(-((uy-165)/26)**2)*(np.abs(ux)>290)*(.6+.6*cl(20)),.6,(.36,.31,.22))
a=dirt(cl(120)-.35,.24,(.45,.40,.28))
for _ in range(9):                                          # hydraulic oil, wiped fingers, a cigarette
    x_,y_,q_=rng.uniform(-330,330),rng.uniform(-180,250),rng.uniform(8,34);e=np.hypot(ux-x_,(uy-y_)*rng.uniform(.6,1.4))/q_+.16*cl(14,3);a=dirt(T.ss(1.2,.6,e)*(.55+.45*T.ss(.3,1.,e)),rng.uniform(.14,.32),(.40,.36,.27))
e=np.hypot(ux+168,uy-118)/3.4;a=dirt(T.ss(1.6,.8,e),.9,(.10,.08,.06))
a=a*(1+.045*cl(1.6,2)[...,None]);a=a*255
Image.fromarray(a.clip(0,255).astype('uint8')).save(wk+'/jk_c.png');b=np.asarray(h.filter(ImageFilter.GaussianBlur(.8)),float);yy,xx=np.mgrid[0:W,0:W];b+=26*tw*4+18*cl(34,4)*(1-cm)+9*cl(9,3);Image.fromarray(b.clip(0,255).astype('uint8')).save(wk+'/jk_h.png')
m=mat('nyl',(1,1,1),.88,tex=wk+'/jk_c.png',mapping='UV',sheen=.12);N=m.node_tree;B=N.nodes['Principled BSDF'];i=N.nodes.new('ShaderNodeTexImage');i.image=img(wk+'/jk_h.png',True);u=N.nodes.new('ShaderNodeTexCoord');N.links.new(u.outputs['UV'],i.inputs[0]);bu=N.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.6;bu.inputs['Distance'].default_value=.035;N.links.new(i.outputs[0],bu.inputs['Height']);N.links.new(bu.outputs[0],B.inputs['Normal'])
d=np.load(jk);me=bpy.data.meshes.new('j');me.from_pydata(d['v'].tolist(),[],d['f'].tolist());l=me.uv_layers.new();r=d['rest'];vi=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',vi);uv=np.stack([r[vi,0]/10+.5,r[vi,1]/10+.5],1).astype('f');l.data.foreach_set('uv',uv.ravel());o=bpy.data.objects.new('j',me);link(o);me.materials.append(m)
for p in me.polygons:p.use_smooth=True
o.location=(CX/100,-CY/100,.0);o.scale=(1,1,.62);q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=1
# blanket: wool with black end stripes and the stencil
I=Image.open(fab('Fabric061','Color')).convert('L').resize((560,560));bw=2560;bh=1440;t=Image.new('L',(bw,bh))
for x in range(0,bw,560):
    for y in range(0,bh,560):t.paste(I,(x,y))
g=np.asarray(t,float);g=g/g.mean();col=np.array([74,68,46.]);wc=lambda c_:T.cloud(rng,bw,bh,c_,4);A=np.clip(col*(g[...,None]**.9),0,255);A=T.tint(A/255,np.clip(wc(420)-.2,0,1)*.45,(.50,.44,.34));A=T.cover(A,np.clip(wc(300)-.3,0,1)*.25,(.42,.40,.32));A=T.cover(A,np.clip(wc(7)-1.5,0,1)*.6,(.55,.53,.44))*255;M=Image.new('L',(bw,bh));q=ImageDraw.Draw(M);q.rectangle([90,0,190,bh],fill=230);q.rectangle([222,0,238,bh],fill=230);F=ImageFont.truetype(glob.glob(wk+'/npm/stardos-stencil/package/files/*latin-700-normal.woff')[0],210);q.text((2250,1230),'U S',font=F,fill=225,anchor='mm')
M=np.asarray(M.filter(ImageFilter.GaussianBlur(1.6)),float)[...,None]/255*np.clip(g[...,None]*.9-.30*np.clip(wc(26)+.1,0,1)[...,None],0,1);A=A*(1-M)+np.array([24,24,21])*M;Image.fromarray(A.clip(0,255).astype('uint8')).save(wk+'/bl_c.png')
m=mat('wool',(1,1,1),.95,tex=wk+'/bl_c.png',mapping='UV',sheen=.6,bump=.9,bs=34)
R=[(rng.uniform(0,6.28),rng.uniform(1.5,4),rng.uniform(0,6.28),rng.uniform(.25,1)) for _ in range(9)]
def wav(u,v):
    z=0
    for a,f,p,k in R:
        s=math.sin((u*1.78*math.cos(a)+v*math.sin(a)+.05*math.sin(v*7+p))*f*3+p);z+=k*(1-abs(s))**3
    return z*7-26
plane(-20,-20,1320,760,0,m,220,130,wav)
c0=V((6.4,-3.6,0));area(c0+V((-9,5,4.6)),c0,2.6,430,(1,.80,.56));area(c0+V((10,-2,4)),c0,3,95,(.42,.80,1));area(c0+V((0,2,12)),c0,8,230,(.92,1,.95))
wo=bpy.data.worlds.new('w');bpy.context.scene.world=wo;wo.use_nodes=True;wo.node_tree.nodes['Background'].inputs[0].default_value=(.03,.035,.04,1)
shoot(out,1280,720,sc,sm,1.35)
