# Small things a pilot carries: name tape, dog tags, ribbons, wings, rank bar, coin, lighter.  python gear.py <work> <out.png> [scale] [samples]
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import kitlib;from kitlib import *;import numpy as np,truth as T
from PIL import Image,ImageDraw,ImageFont,ImageFilter
wk,out=sys.argv[1:3];sc=float(sys.argv[3]) if len(sys.argv)>3 else 2;sm=int(sys.argv[4]) if len(sys.argv)>4 else 40;fresh(8);W,H=620,330;rng=np.random.default_rng(2);kitlib.TX[0]=T.TX=wk+'/tx'
tx=wk+'/tx/';fab=lambda n,k:glob.glob(f'{tx}{n}/*{k}*')[0];F=lambda n,w:glob.glob(f'{wk}/npm/{n}/package/files/*latin-{w}-normal.woff')[0];AN,SS=F('archivo-narrow',700),F('stardos-stencil',700)
scr=fab('Scratches003','Color') if glob.glob(tx+'Scratches003/*Color*') else None
steel=bare('steel',(.40,.40,.385),.38,.8,.7,seed=1);hi=mat('hi',(.86,.85,.80),.42,.85,emit=(.80,.79,.74),es=.16);hg=mat('hg',(.95,.70,.32),.3,1);dark=mat('dark',(.03,.03,.03),.5);gold=bare('gold',(.58,.37,.14),.36,1.,.6,seed=2,dcol=(.045,.028,.012));silv=bare('silv',(.52,.51,.48),.30,1.,.5,seed=3);blk=mat('blk',(.008,.008,.009),.26,coat=.5);rubb=dead('rubb',(.012,.012,.012),.7,.7)
def ttf(p):
    import tempfile
    from fontTools.ttLib import TTFont
    q=wk+'/f_'+os.path.basename(p)[:12]+'.ttf'
    if not os.path.exists(q):f=TTFont(p);f.flavor=None;f.save(q)
    return q
try:AT,ST=ttf(AN),ttf(SS)
except Exception:AT,ST=AN,SS
def cloth(x,y,w,h,z,draw,bump,name,rot=0,f=None):
    k=6;c=Image.new('RGB',(int(w*k),int(h*k)));b=Image.new('L',c.size,128);draw(ImageDraw.Draw(c),ImageDraw.Draw(b),k);a=np.asarray(c,float);n=rng.normal(1,.05,a.shape[:2]);a*=n[...,None];H_,W_=a.shape[:2];a=T.tint(a/255,np.clip(T.cloud(rng,W_,H_,26*k,4)+.1,0,1)*.42,(.52,.46,.34));e_=np.mgrid[0:H_,0:W_];e_=np.minimum(np.minimum(e_[0],H_-1-e_[0]),np.minimum(e_[1],W_-1-e_[1]))/k;a=T.tint(a,np.exp(-e_/1.6)*np.clip(.6+.7*T.cloud(rng,W_,H_,9*k,3),0,1)*.7,(.42,.36,.26));q_=np.clip(T.cloud(rng,W_,H_,40*k,3),0,1)[...,None]*.35;a=(a*(1-q_)+(a.mean(-1,keepdims=True)*.6+.18)*q_)*255;c=Image.fromarray(a.clip(0,255).astype('uint8'));c.save(f'{wk}/g_{name}.png');B=np.asarray(b,float);yy,xx=np.mgrid[0:B.shape[0],0:B.shape[1]];B+=bump(xx,yy,k);Image.fromarray(B.clip(0,255).astype('uint8')).save(f'{wk}/g_{name}h.png')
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
# last name / first name, initial / number (000 was never issued) / blood / faith
CR=[('HAYES','JAMES L','000-41-7720','O NEG','METHODIST'),('MARTINEZ','RAUL A','000-58-1163','A POS','CATHOLIC'),("O'BRIEN",'THOMAS P','000-27-0946','WHISKY','CATHOLIC'),('WASHINGTON','DIANE M','000-63-3158','B POS','BAPTIST'),('KOWALSKI','KARL J','000-35-8204','AB NEG','NO PREF')]
for i,R_ in enumerate(CR):
    x,y=4+i*62,122;P=rr(x+3,y+36,50,86,25,14);slab(P,0,2.2,steel,.8);tube([(*p,1.6) for p in P[::2]],2.1,rubb,True);cyl(x+28,y+46,1.6,4.2,1.3,dark,0)
    for k,s in enumerate(R_):
        t=text(s,x+28,y+60+k*11.4,2.6,9.6 if len(s)<9 else 8.6 if len(s)<11 else 7.9,hi,AT,ext=.8,sp=1.04);t.data.bevel_depth=.0022
    pts=[(x+28+math.sin(q)*(7+17*math.sin(q/2)**1.2),y+46-math.sin(q/2)**1.0*40+0*q) for q in np.linspace(0,math.tau,64)]
    d=[0]
    for p,q in zip(pts,pts[1:]):d.append(d[-1]+math.dist(p,q))
    for s in np.arange(0,d[-1],3.7):
        k=min(len(pts)-2,int(np.searchsorted(d,s,'right')-1));u=(s-d[k])/max(1e-6,d[k+1]-d[k]);ball(pts[k][0]+(pts[k+1][0]-pts[k][0])*u,pts[k][1]+(pts[k+1][1]-pts[k][1])*u,2.6 if s>3 and s<d[-1]-3 else 3.4,1.55,steel)
# aviator badge, 3/4 by 2 1/2 inches: feathers in three rows struck from one die, blackened silver, the shield of the States over them
k=10;WW,WH=136*k,44*k;yy,xx=np.mgrid[0:WH,0:WW]/k;hh=np.zeros((WH,WW));X_=np.abs(xx-68)
def feather(x,y,a,L,w,z):
    c,s_=math.cos(a),math.sin(a);u=((X_-x)*c+(yy-y)*s_)/L;v=(-(X_-x)*s_+(yy-y)*c)/w;p=np.clip(1-np.clip((u-.72)/.28,0,1)**2.4,0,1)**.5;M=(u>0)&(u<1)&(np.abs(v)<p);q=np.clip(1-(v/np.maximum(p,.05))**2,0,1)**.6;h=z+.30*q-.05*u+.045*np.sin((u*L-np.abs(v)*w*1.2)*5.2)*(np.abs(v)>.14)-.10*(np.abs(v)<.09);hh[M]=h[M]
for i in range(9):t=i/8;feather(7+t*27,28.5-t*13.5,.40-t*.44,24+t*8.5,2.35,.12+t*.12)
for i in range(8):t=i/7;feather(7+t*22,22.5-t*8.5,.30-t*.36,15+t*3,2.1,.42+t*.08)
for i in range(7):t=i/6;feather(6+t*19,17-t*3.8,.16-t*.26,10+t*2,1.9,.66)
M=(X_<44)&(np.abs(yy-(13.6-X_*.075))<1.5)&(X_>6);hh[M]=(.80+.2*np.sqrt(np.clip(1-((yy-(13.6-X_*.075))/1.5)**2,0,1)))[M]
def sh(m):top=8.5-1.6*np.cos(X_/9*3.0)*.6+m;w=9.6-m;return (X_<w*np.where(yy<24,1,np.sqrt(np.clip(1-((yy-24)/(13.5-m))**2,0,1))))&(yy>top)&(yy<37.5-m)
hh[sh(0)]=1.15;I=sh(1.2);hh[I]=1.02;S_=I&(yy>17.5);hh[S_&((xx-68+60)%2.6<1.3)]=1.22;C_=I&(yy<16.6);hh[C_]=1.10
for sx in(-5,0,5):
    for sy in(11.2,14.4):hh[(np.hypot(xx-68-sx,yy-sy)<.75)&I]=1.3
h2=T.blur(hh,.22*k);cav=np.clip((T.blur(hh,1.1*k)-h2)*2.6,0,1);col=np.array([.50,.49,.455])*(1-.88*np.clip(cav*1.8+.16*np.clip(T.cloud(rng,WW,WH,9*k,4),0,1),0,1))[...,None]*(.80+.35*np.clip(h2,0,1.3))[...,None];al=np.clip(T.blur((hh>0)*1.,.06*k)*2-.5,0,1)
Image.fromarray((np.clip(np.dstack([col**(1/2.2),al]),0,1)*255).astype('uint8'),'RGBA').save(wk+'/g_w.png');Image.fromarray((np.clip(h2/1.4,0,1)*255).astype('uint8')).save(wk+'/g_wh.png')
m=picture('wing',wk+'/g_w.png',wk+'/g_wh.png',.34,True,dist=.055,strength=1.);m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=.92;plane(322,1,136,44,3,m,40,12,lambda u,v:4*(1-(2*u-1)**2))
# CW2: silver, two squares of black enamel, three to one
slab(rr(476,5,66,22,2),0,5,silv,1.5);[slab(rr(x,8.6,13.6,14.8,.8),4.5,1.2,blk,.4) for x in(488.6,515.8)]
# challenge coin
cx,cy=372,96;cyl(cx,cy,0,44,5,gold,1.2,128);torus(cx,cy,5,42.4,1.5,gold)
for k in range(96):a=k/96*math.tau;ball(cx+42.6*math.cos(a),cy+42.6*math.sin(a),5.9,.95,gold)
en=mat('en',(.05,.07,.035),.22,coat=.7);cyl(cx,cy,4.6,28,.9,en,.2,96);torus(cx,cy,5.4,28.4,.9,gold)
import designs as Q;o=Q.D('','','');o=None
o=Q.D([(0,0)],'k','k');RV=[[(21,49),(27.5,44.6),(33,42),(38,42.6),(43,45.5),(52,48),(61,51.5),(77,56),(80,59.5),(75,59.6),(77,63),(71,61.4),(70,64),(60,60),(50,59.5),(42,57.5),(36,53.5),(31.5,50.4),(27,50)],[(41,47),(45,34),(52,26),(61,20.5),(59.5,24.5),(68,22.5),(64.5,27),(73,26.5),(68,31),(76,31.8),(69.5,35.4),(76,38),(68,40),(71,43.5),(63,45),(60,54),(48,55)]]
for q,(P_,z_) in enumerate(zip(RV,(3.2,3.8))):slab([(cx+(x-52)*.74,cy+(y-43)*.74) for x,y in P_],5.2,z_,gold,1.,3)
def around(s,r,size,top):
    n=len(s);st=size*.72/r
    for k,ch in enumerate(s):
        m=(k-(n-1)/2)*st;t=text(ch,cx+math.sin(m)*r,cy+(-1 if top else 1)*math.cos(m)*r,5.4,size,hg,AT,ext=.8,rot=math.degrees(m) if top else -math.degrees(m));t.data.bevel_depth=.002
around('NIGHT RAVENS',35.2,10,True);around('YOU ARE BUYING',35.4,9,False)
# lighter, engraved
lx,ly=428,40;br=bare('chrome',(.56,.55,.52),.30,.9,.9,seed=5,brush=(60,1.2,1.2));slab(rr(lx,ly+41.4,66,60.6,4),0,20,br,2.4,6);slab(rr(lx,ly,66,40.2,4),0,20,br,2.4,6);slab(rr(lx-3,ly+33,4,17,1.5),6,8,br,1)   # 38 x 57 mm, lid two fifths
for k,(s,z) in enumerate((('IF FOUND',11),('RETURN TO',11),('THE BAR',14))):engrave(s,lx+33,ly+58.5+k*15.5,z*.72,dark,20,w=1.15,sp=.86)
engrave('ZAMA',lx+33,ly+18.5,8,dark,20,w=1.1);engrave('1989',lx+33,ly+33,8,dark,20,w=1.1)
for _ in range(34):
    a=random.uniform(0,3.14);l=random.uniform(3,16);x,y=lx+random.uniform(8,58),ly+random.uniform(6,96)
    if abs(y-ly-41)>6 and ly+4<y+math.sin(a)*l<ly+98 and lx+4<x+math.cos(a)*l<lx+62 and abs(y+math.sin(a)*l-ly-41)>5:tube([(x,y,20.05),(x+math.cos(a)*l,y+math.sin(a)*l,20.05)],.13,silv)
c0=V((W/200,-H/200,0));area(c0+V((-4.5,4.2,3.2)),c0,1.5,300,(1,.82,.58));area(c0+V((5.5,-1.5,2.6)),c0,2.2,60,(.45,.80,1));area(c0+V((-1,3.5,7)),c0,2.4,110,(.95,1,.95))
wo=bpy.data.worlds.new('w');bpy.context.scene.world=wo;wo.use_nodes=True;wo.node_tree.nodes['Background'].inputs[0].default_value=(.035,.04,.045,1)
shoot(out,W,H,sc,sm,.35)
