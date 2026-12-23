# The bunk: an Army blanket and the flight jacket, back up, ready for patches. Sheet is 1280 x 720 css px.
#   python bunk.py <work> <jacket.npz> <out.png> [scale] [samples]
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kitlib import *;import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont
wk,jk,out=sys.argv[1:4];sc=float(sys.argv[4]) if len(sys.argv)>4 else 1;sm=int(sys.argv[5]) if len(sys.argv)>5 else 32
fresh(3);tx=wk+'/tx/';rng=np.random.default_rng(4);CX,CY=630,376
fab=lambda n,k:glob.glob(f'{tx}{n}/*{k}*')[0]
# jacket paint: uv is the flat pattern, 1000 x 1000 px at 2 px each
K=2;W=1000*K;h=Image.new('L',(W,W),128);c=Image.new('RGB',(W,W),(70,78,56));dh=ImageDraw.Draw(h);dc=ImageDraw.Draw(c);X=lambda x,y:((x+500)*K,(y+500)*K)
rib=(52,58,42)
def ribs(x0,y0,x1,y1,step=5):
    dc.rectangle([*X(x0,y0),*X(x1,y1)],fill=rib);x=x0
    while x<x1:dh.rectangle([*X(x,y0),*X(x+step*.5,y1)],fill=205);dh.rectangle([*X(x+step*.5,y0),*X(x+step,y1)],fill=40);dc.rectangle([*X(x+step*.55,y0),*X(x+step,y1)],fill=(33,38,28));x+=step
ribs(-300,276,300,340);ribs(-420,176,-296,240,4);ribs(296,176,420,240,4);ribs(-110,-350,110,-312,4)
def seam(P,two=True):
    P=[X(*q) for q in P];dh.line(P,fill=30,width=5,joint='curve');dc.line(P,fill=(44,50,36),width=4,joint='curve')
    for o in((-5,5) if two else (5,)):
        for a,b in zip(P,P[1:]):
            n=int(max(1,((a[0]-b[0])**2+(a[1]-b[1])**2)**.5/9));L=max(1e-6,((a[0]-b[0])**2+(a[1]-b[1])**2)**.5);nx,ny=(b[1]-a[1])/L*o*K,-(b[0]-a[0])/L*o*K
            for k in range(n):p=[(a[0]+(b[0]-a[0])*t+nx,a[1]+(b[1]-a[1])*t+ny) for t in(k/n,(k+.62)/n)];dh.line(p,fill=215,width=3);dc.line(p,fill=(104,112,82),width=3)
for s in(-1,1):seam([(s*262,-276),(s*276,-200),(s*281,-120),(s*276,-60)]);seam([(s*336,-215),(s*350,-60),(s*350,90),(s*346,176)],False)
seam([(-272,274),(0,277),(272,274)]);seam([(-104,-318),(0,-306),(104,-318)]);seam([(-268,-196),(0,-186),(268,-196)],False)
a=np.asarray(c,float);n=np.asarray(Image.fromarray((rng.random((60,60))*255).astype('uint8')).resize((W,W),3),float)/255;a*=(.86+.28*n)[...,None];f=np.asarray(Image.fromarray((rng.random((W//2,W//2))*255).astype('uint8')).resize((W,W)),float)/255;a*=(.93+.14*f)[...,None]
Image.fromarray(a.clip(0,255).astype('uint8')).save(wk+'/jk_c.png');b=np.asarray(h.filter(ImageFilter.GaussianBlur(.8)),float);yy,xx=np.mgrid[0:W,0:W];b+=10*np.sin((xx+yy)*1.05);Image.fromarray(b.clip(0,255).astype('uint8')).save(wk+'/jk_h.png')
m=mat('nyl',(1,1,1),.42,tex=wk+'/jk_c.png',mapping='UV',sheen=.25);N=m.node_tree;B=N.nodes['Principled BSDF'];i=N.nodes.new('ShaderNodeTexImage');i.image=img(wk+'/jk_h.png',True);u=N.nodes.new('ShaderNodeTexCoord');N.links.new(u.outputs['UV'],i.inputs[0]);bu=N.nodes.new('ShaderNodeBump');bu.inputs['Strength'].default_value=.45;bu.inputs['Distance'].default_value=.02;N.links.new(i.outputs[0],bu.inputs['Height']);N.links.new(bu.outputs[0],B.inputs['Normal'])
d=np.load(jk);me=bpy.data.meshes.new('j');me.from_pydata(d['v'].tolist(),[],d['f'].tolist());l=me.uv_layers.new();r=d['rest'];vi=np.empty(len(me.loops),int);me.loops.foreach_get('vertex_index',vi);uv=np.stack([r[vi,0]/10+.5,r[vi,1]/10+.5],1).astype('f');l.data.foreach_set('uv',uv.ravel());o=bpy.data.objects.new('j',me);link(o);me.materials.append(m)
for p in me.polygons:p.use_smooth=True
o.location=(CX/100,-CY/100,.0);o.scale=(1,1,.8);q=o.modifiers.new('s','SUBSURF');q.levels=q.render_levels=1
# blanket: wool with black end stripes and the stencil
I=Image.open(fab('Fabric061','Color')).convert('L').resize((560,560));bw=2560;bh=1440;t=Image.new('L',(bw,bh))
for x in range(0,bw,560):
    for y in range(0,bh,560):t.paste(I,(x,y))
g=np.asarray(t,float);g=g/g.mean();col=np.array([74,68,46.]);A=np.clip(col*(g[...,None]**.9),0,255);M=Image.new('L',(bw,bh));q=ImageDraw.Draw(M);q.rectangle([90,0,190,bh],fill=230);q.rectangle([222,0,238,bh],fill=230);F=ImageFont.truetype(glob.glob(wk+'/npm/stardos-stencil/package/files/*latin-700-normal.woff')[0],210);q.text((2250,1230),'U S',font=F,fill=225,anchor='mm')
M=np.asarray(M.filter(ImageFilter.GaussianBlur(1.6)),float)[...,None]/255*np.clip(g[...,None]*.9,0,1);A=A*(1-M)+np.array([18,18,17])*M;Image.fromarray(A.clip(0,255).astype('uint8')).save(wk+'/bl_c.png')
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
