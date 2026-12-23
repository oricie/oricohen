# Small things a pilot carries: name tape, dog tags, ribbons, wings, rank bar, coin, lighter.  python gear.py <work> <out.png> [scale] [samples]
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kitlib import *;import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
wk,out=sys.argv[1:3];sc=float(sys.argv[3]) if len(sys.argv)>3 else 2;sm=int(sys.argv[4]) if len(sys.argv)>4 else 40;fresh(8);W,H=620,330;rng=np.random.default_rng(2)
tx=wk+'/tx/';fab=lambda n,k:glob.glob(f'{tx}{n}/*{k}*')[0];F=lambda n,w:glob.glob(f'{wk}/npm/{n}/package/files/*latin-{w}-normal.woff')[0];AN,SS=F('archivo-narrow',700),F('stardos-stencil',700)
scr=fab('Scratches003','Color') if glob.glob(tx+'Scratches003/*Color*') else None
steel=mat('steel',(.36,.36,.35),.36,1,bump=.12,bs=14,grime=.5);hi=mat('hi',(.80,.79,.76),.3,1);hg=mat('hg',(.95,.70,.32),.3,1);dark=mat('dark',(.03,.03,.03),.5);gold=mat('gold',(.72,.47,.17),.32,1,bump=.1,bs=30,grime=.45);silv=mat('silv',(.52,.51,.49),.26,1,grime=.5,bump=.1,bs=18);blk=mat('blk',(.008,.008,.009),.18,coat=.6)
def ttf(p):
    import tempfile
    from fontTools.ttLib import TTFont
    q=wk+'/f_'+os.path.basename(p)[:12]+'.ttf'
    if not os.path.exists(q):f=TTFont(p);f.flavor=None;f.save(q)
    return q
try:AT,ST=ttf(AN),ttf(SS)
except Exception:AT,ST=AN,SS
def cloth(x,y,w,h,z,draw,bump,name,rot=0,f=None):
    k=6;c=Image.new('RGB',(int(w*k),int(h*k)));b=Image.new('L',c.size,128);draw(ImageDraw.Draw(c),ImageDraw.Draw(b),k);a=np.asarray(c,float);n=rng.normal(1,.05,a.shape[:2]);a*=n[...,None];c=Image.fromarray(a.clip(0,255).astype('uint8'));c.save(f'{wk}/g_{name}.png');B=np.asarray(b,float);yy,xx=np.mgrid[0:B.shape[0],0:B.shape[1]];B+=bump(xx,yy,k);Image.fromarray(B.clip(0,255).astype('uint8')).save(f'{wk}/g_{name}h.png')
    m=mat(name,(1,1,1),.8,tex=f'{wk}/g_{name}.png',mapping='UV',sheen=.3);N=m.node_tree;i=N.nodes.new('ShaderNodeTexImage');i.image=img(f'{wk}/g_{name}h.png',True);u=N.nodes.new('ShaderNodeTexCoord');N.links.new(u.outputs['UV'],i.inputs[0]);q=N.nodes.new('ShaderNodeBump');q.inputs['Strength'].default_value=.6;q.inputs['Distance'].default_value=.012;N.links.new(i.outputs[0],q.inputs['Height']);N.links.new(q.outputs[0],N.nodes['Principled BSDF'].inputs['Normal'])
    plane(x,y,w,h,z,m,60,12,f or (lambda u,v:1.2*(1-(2*v-1)**6)*(1-(2*u-1)**40)))
# name tape: olive webbing, folded ends, machine stitched
def tape(c,b,k):
    c.rectangle([0,0,9999,9999],fill=(104,110,76));w,h=300*k,44*k
    for e in(7,300-7):c.line([e*k,0,e*k,h],fill=(62,66,44),width=6);b.line([e*k,0,e*k,h],fill=60,width=8)
    for y in(4.2,39.8):
        for x in range(8,292,5):c.line([x*k,y*k,(x+3.2)*k,y*k],fill=(58,62,40),width=5);b.line([x*k,y*k,(x+3.2)*k,y*k],fill=225,width=6)
cloth(4,4,300,44,0,tape,lambda x,y,k:34*np.sin(y/k*5.2)+14*np.sin(x/k*4),'tape')
# ribbons on their bars
RB=[[('#1f3f8a',10),('#eee8d6',5),('#b3202a',6),('#eee8d6',5),('#1f3f8a',22),('#eee8d6',5),('#b3202a',6),('#eee8d6',5),('#1f3f8a',10)],[('#3c4427',18),('#f0a02c',8),('#3c4427',22),('#f0a02c',8),('#3c4427',18)],[('#7c1712',26),('#111111',10),('#7c1712',10),('#111111',10),('#7c1712',26)],[('#2f9fb0',12),('#eee8d6',12),('#c42a1c',16),('#eee8d6',12),('#2f9fb0',12)],[('#f2cc3a',24),('#16203a',18),('#f2cc3a',24)],[('#111111',14),('#8b8f8c',8),('#eee8d6',8),('#16203a',20),('#eee8d6',8),('#8b8f8c',8),('#111111',14)]]
for i,r in enumerate(RB):
    x,y=4+(i%3)*78,56+(i//3)*28;slab(rr(x,y,74,21,1.5),0,2,silv,.6);t=sum(w for _,w in r)
    def d(c,b,k,r=r,t=t):
        X=0
        for q,w in r:c.rectangle([X/t*74*k,0,(X+w)/t*74*k,999],fill=q);X+=w
    cloth(x+.4,y+.3,73.2,20.4,2.2,d,lambda x,y,k:60*np.sin(y/k*3.6*2),f'rb{i}',f=lambda u,v:1.5*(1-(2*v-1)**8)*(1-(2*u-1)**30))
# dog tags: rolled edge, embossed lines, ball chain
CR=[('HAYES','JAMES','O NEG','DUSTY'),('MARTINEZ','RAUL','A POS','SPARKS'),("O'BRIEN",'THOMAS','WHISKY','BULL'),('WASHINGTON','DIANE','B POS','ROSIE'),('KOWALSKI','KARL','AB NEG','DOC')]
for i,(a,b,c,n) in enumerate(CR):
    x,y=4+i*62,122;P=rr(x+3,y+36,50,86,25,14);slab(P,0,2.2,steel,.8);tube([(*p,2.3) for p in P[::2]],1.25,steel,True);cyl(x+28,y+46,1.6,4.2,1.3,dark,0)
    for k,s in enumerate((a,b,'RVN 2-1',c,n)):
        t=text(s,x+28,y+60+k*11.4,2.6,10.4 if len(s)<9 else 8.4,hi,AT,ext=.55,sp=1.04);t.data.bevel_depth=.0022
    pts=[(x+28+math.sin(q)*(7+17*math.sin(q/2)**1.2),y+46-math.sin(q/2)**1.0*40+0*q) for q in np.linspace(0,math.tau,64)]
    d=[0]
    for p,q in zip(pts,pts[1:]):d.append(d[-1]+math.dist(p,q))
    for s in np.arange(0,d[-1],3.7):
        k=min(len(pts)-2,int(np.searchsorted(d,s,'right')-1));u=(s-d[k])/max(1e-6,d[k+1]-d[k]);ball(pts[k][0]+(pts[k+1][0]-pts[k][0])*u,pts[k][1]+(pts[k+1][1]-pts[k][1])*u,2.6 if s>3 and s<d[-1]-3 else 3.4,1.55,steel)
# aviator wings: shield and spread feathers
wx,wy=320,24
for s in(-1,1):
    for r,(n,L,dy) in enumerate(((7,60,-9),(6,50,-2),(5,40,5))):
        for k in range(n):
            u0=12+k*(L-12)/n;u1=min(L+4,u0+(L-12)/n+7);y0=wy+dy+r*1.2-u0*.12
            slab([(wx+70+s*u0,y0-3.6),(wx+70+s*(u1-3),y0-3.4-(u1-u0)*.12),(wx+70+s*u1,y0-.6-(u1-u0)*.12),(wx+70+s*(u1-2.5),y0+3),(wx+70+s*u0,y0+3.6)],2+r*1.1+(n-k)*.35,2.2,silv,.7,3)
slab([(wx+70+a,wy+b) for a,b in((-11,-15),(0,-18),(11,-15),(11,2),(7,11),(0,17),(-7,11),(-11,2))],4,5,silv,1.6);slab([(wx+70+a*.76,wy+b*.76) for a,b in((-11,-15),(0,-18),(11,-15),(11,2),(7,11),(0,17),(-7,11),(-11,2))],8.4,1.4,silv,.5)
for a in(-4.6,0,4.6):slab(rr(wx+70+a-1.1,wy-3,2.2,12,1),9.6,1.1,silv,.3)
slab(rr(wx+62,wy-9.5,16,3.4,1),9.6,1.1,silv,.4)
# CW2: silver bar, two black squares
slab(rr(478,4,62,24,2.4),0,5,silv,1.6);[slab(rr(x,8.6,15,14.8,1),4.4,1.4,blk,.5) for x in(489,514)]
# challenge coin
cx,cy=372,96;cyl(cx,cy,0,44,5,gold,1.2,128);torus(cx,cy,5,42.4,1.5,gold)
for k in range(96):a=k/96*math.tau;ball(cx+42.6*math.cos(a),cy+42.6*math.sin(a),5.9,.95,gold)
en=mat('en',(.05,.07,.035),.22,coat=.7);cyl(cx,cy,4.6,28,.9,en,.2,96);torus(cx,cy,5.4,28.4,.9,gold)
import designs as Q;o=Q.D('','','');o=None
rv=Q.smooth([(24,42),(30,37),(38,38),(46,46),(58,36),(74,28),(84,29),(77,36),(80,40),(72,43),(74,47),(66,49),(66,53),(58,56),(66,66),(58,65),(52,60),(42,58),(34,48)],6);slab([(cx+(x-54)*.78,cy+(y-47)*.78) for x,y in rv],5.2,3.4,gold,1.2,3)
def around(s,r,size,top):
    n=len(s);st=size*.72/r
    for k,ch in enumerate(s):
        m=(k-(n-1)/2)*st;t=text(ch,cx+math.sin(m)*r,cy+(-1 if top else 1)*math.cos(m)*r,5.4,size,hg,AT,ext=.8,rot=math.degrees(m) if top else -math.degrees(m));t.data.bevel_depth=.002
around('NIGHT RAVENS',35.2,10,True);around('YOU ARE BUYING',35.4,9,False)
# lighter, engraved
lx,ly=428,40;br=mat('brass',(.55,.54,.51),.3,1,grime=.5,bump=.06,bs=70);slab(rr(lx,ly+30,66,72,5),0,20,br,3.6,6);slab(rr(lx,ly,66,28.6,5),0,20,br,3.6,6);slab(rr(lx-4,ly+22,5,18,1.5),6,8,br,1)
for k,(s,z) in enumerate((('IF FOUND',11),('RETURN TO',11),('THE BAR',14))):text(s,lx+33,ly+48+k*15.5,20.25,z,dark,AT,ext=.12)
text('CAMP ZAMA 89',lx+33,ly+15,20.25,8.4,dark,AT,ext=.12)
for _ in range(34):
    a=random.uniform(0,3.14);l=random.uniform(3,16);x,y=lx+random.uniform(8,58),ly+random.uniform(6,96)
    if abs(y-ly-29)>6 and ly+4<y+math.sin(a)*l<ly+98 and lx+4<x+math.cos(a)*l<lx+62 and abs(y+math.sin(a)*l-ly-29)>5:tube([(x,y,20.05),(x+math.cos(a)*l,y+math.sin(a)*l,20.05)],.13,silv)
c0=V((W/200,-H/200,0));area(c0+V((-4.5,4.2,3.2)),c0,1.5,300,(1,.82,.58));area(c0+V((5.5,-1.5,2.6)),c0,2.2,60,(.45,.80,1));area(c0+V((-1,3.5,7)),c0,2.4,110,(.95,1,.95))
wo=bpy.data.worlds.new('w');bpy.context.scene.world=wo;wo.use_nodes=True;wo.node_tree.nodes['Background'].inputs[0].default_value=(.035,.04,.045,1)
shoot(out,W,H,sc,sm,.35)
