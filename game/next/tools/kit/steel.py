# the hardware on the glass: step display, radio, map ring, gauges, lamps, armament panel, counters, buttons.   python steel.py <work> <out.png> [scale] [samples] [crop x,y,w,h]
# Everything is modelled with its true depth (housings 18 px thick, windows sunk 12 px) and lit by the street from the left and by the night from the right.
# Painted parts that need no depth (glass, drum figures, creases) are written beside the render and laid in by steel-pack.py.  Places: PL below = CUT in src/kneeboard.js.
import sys,os,json;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import kitlib;from kitlib import *
import numpy as np,truth as T
from PIL import Image,ImageDraw,ImageFont,ImageFilter
PL=dict(hs=[4,4,420,156],radio=[430,4,440,128],ring=[876,4,168,168],up=[1048,4,34,40],down=[1084,4,34,40],jo=[1048,48,16,16],jn=[1066,48,16,16],jr=[1084,48,16,16],flo=[1048,68,20,12],fln=[1070,68,20,12],dig=[1124,4,20,300],
 panel=[4,166,206,166],key=[216,166,82,58],keyo=[302,166,82,58],keyd=[388,166,82,58],pho=[474,140,96,100],gls=[574,140,296,108],spd=[876,176,92,92],alt=[970,176,92,92],needle=[1066,176,16,92],
 drw=[216,230,46,40],win=[266,230,46,26],count=[316,230,116,38],off=[216,276,54,28],amber=[274,276,54,28],red=[332,276,54,28],moff=[390,276,90,40],mred=[484,276,90,40],mamber=[578,276,90,40],plate=[672,256,120,70],kn=[796,256,72,72],knd=[876,274,72,72],rail=[216,322,210,30],card=[432,334,200,96],rfl=[640,338,230,90])
A,B=1148,434
if __name__!='__main__':raise SystemExit
wk,out=sys.argv[1:3];sc=float(sys.argv[3]) if len(sys.argv)>3 else 2.5;sm=int(sys.argv[4]) if len(sys.argv)>4 else 40
fresh();rng=np.random.default_rng(23);kitlib.TX[0]=T.TX=wk+'/tx'
def save(a,n,mode='RGB'):p=f'{wk}/s_{n}.png';Image.fromarray((np.clip(a,0,1)*255).astype('uint8'),mode).save(p);return p
# ---- metals
cast=paint('cast',(.020,.021,.021),.58,chip=.80,scr=.85,dust=.95,oil=.8,tooth=1.25,ts=46,seed=1,prim=(.055,.052,.045),bare=(.46,.455,.43),r=.10,eg=.13,dcol=(.092,.088,.082),fade=.8)
flat=paint('flat',(.019,.020,.020),.60,chip=.72,scr=.95,dust=1.0,oil=.9,tooth=1.0,ts=70,seed=4,prim=(.05,.05,.045),bare=(.46,.455,.43),r=.08,eg=.14,dcol=(.092,.088,.082),fade=.8)
wall=paint('wall',(.026,.026,.025),.50,chip=.40,scr=.4,dust=.7,oil=.4,tooth=.35,ts=110,seed=7,prim=(.05,.05,.045),bare=(.40,.39,.37),dcol=(.08,.076,.07))
frame=paint('frame',(.036,.037,.039),.46,chip=.92,scr=1.0,dust=.9,oil=.8,tooth=.9,ts=90,seed=11,prim=(.085,.083,.078),bare=(.44,.44,.43),r=.06,eg=.12,dcol=(.085,.08,.074),fade=.8);steel=bare('steel',(.32,.32,.315),.33,.75,.8,.45,seed=1);bright=bare('bright',(.46,.46,.455),.27,.6,.8,.12,seed=3);dark=mat('dark',(.003,.003,.003),.9)
rub=dead('rub',(.010,.010,.010),.62,.75,bump=.4,bs=34);knob=dead('knob',(.014,.014,.014),.48,.7,bump=.12,bs=60,seed=3);ink=dead('ink',(.36,.345,.30),.6,.3,bump=.05,seed=4)
def loft(R,m,cap=False,sharp=.7):                            # rings of equal count, each an outline and a height
    n=len(R[0][0]);V=[P(x,y,z) for o,z in R for x,y in o];F=[(k*n+i,(k+1)*n+i,(k+1)*n+(i+1)%n,k*n+(i+1)%n) for k in range(len(R)-1) for i in range(n)]
    if cap:F.append(tuple((len(R)-1)*n+i for i in range(n)))
    import bmesh;me=bpy.data.meshes.new('l');me.from_pydata(V,[],F);bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if sum(f.normal.z*f.calc_area() for f in bm.faces)<0:bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.to_mesh(me);bm.free()
    for p in me.polygons:p.use_smooth=True
    me.set_sharp_from_angle(angle=sharp);o=bpy.data.objects.new('l',me);link(o);me.materials.append(m);return o
def inset(x,y,w,h,r,d):return rr(x+d,y+d,w-2*d,h-2*d,max(1.2,r-d*.6),9)
def floor(n,w,h,glow=None,grid=True):                        # the back of a window: dead matrix of lamps, dust that fell to the bottom
    s=5;W,H=int(w*s),int(h*s);yy,xx=T.grid(W,H);b=np.ones((H,W,3))*np.array([.011,.0105,.010]);b*=(1+.6*T.cloud(rng,W,H,26*s,4))[...,None]
    if grid:q=np.clip(1.5*np.sin(xx/s*math.pi/2.2)**2*np.sin(yy/s*math.pi/2.2)**2-.35,0,1);b=T.cover(b,q*(.62+.25*T.cloud(rng,W,H,14*s,3)),(.085,.070,.050))
    b=T.cover(b,T.ss(.3,.85,T.scan('SurfaceImperfections013','Opacity',W,H,int(150*s)))*.35,(.050,.043,.032))
    b=T.cover(b,T.ss(.55,1.,yy/H)*np.clip(.35+.5*T.cloud(rng,W,H,9*s,4),0,1)*.45,(.085,.070,.048));return picture('fl'+n,save(b,'fl'+n),None,.55)
def window(x,y,w,h,z,d,sl,r=5,glow=None,n='',gask=True,grid=True,m=wall,g=1.7):  # sloping walls down to a floor; a rubber cord round the mouth
    loft([(inset(x,y,w,h,r,0),z-.4),(inset(x,y,w,h,r,sl*.10),z-2.0),(inset(x,y,w,h,r,sl),z-d)],m);a,b,c,e=x+sl-.6,y+sl-.6,w-2*sl+1.2,h-2*sl+1.2;plane(a,b,c,e,z-d+.1,floor(n,c,e,grid=grid))
    if gask:tube([(*p,z+.1) for p in inset(x,y,w,h,r+1,-g*.45)[::2]],g,rub,True,3)
    if glow:
        me=bpy.data.materials.new('gl');me.use_nodes=True;e_=me.node_tree.nodes['Principled BSDF'];ge=me.node_tree.nodes.new('ShaderNodeNewGeometry');mx=me.node_tree.nodes.new('ShaderNodeMix');me.node_tree.links.new(ge.outputs['Backfacing'],mx.inputs[0]);mx.inputs[2].default_value=glow[1];mx.inputs[3].default_value=0;me.node_tree.links.new(mx.outputs[0],e_.inputs['Emission Strength']);e_.inputs['Emission Color'].default_value=(*glow[0],1);e_.inputs['Base Color'].default_value=(0,0,0,1);e_.inputs['Specular IOR Level'].default_value=0;o=plane(a+3,b+3,c-6,e-6,z-d+1.2,me);o.visible_camera=False;o.visible_shadow=False
def rivet(x,y,z,r=2.3,m=steel):cyl(x,y,z-.2,r*1.35,.3,dark,0,24);ball(x,y,z,r,m,(1,1,.55))
def stud(x,y,z,r=6.2,a=None):                                # quarter turn stud in its cup, paint gone round it
    cyl(x,y,z-1.2,r*1.42,1.5,frame,.4);cyl(x,y,z-.2,r*1.18,.6,dark,.1);cyl(x,y,z,r,r*.42,bright,r*.30);a=random.uniform(.2,1.2) if a is None else a;c,s=math.cos(a),math.sin(a);l,w=r*.99,r*.20;slab([(x+c*u-s*v,y+s*u+c*v) for u,v in((-l,-w),(l,-w),(l,w),(-l,w))],z+r*.41,.35,dark,.05,1)
def scr(x,y,z,r=3.4,m=steel):cyl(x,y,z-1,r*1.35,1.1,dark,.2);screw(x,y,z,r,m,dark)
def cut(t,x,y,h,z,al=.5,w=None):engrave(t,x,y,h,ink,z,w or h*.13,al)
# ---- 1 the step display. Nine slices: left 184, right 140, top 48, bottom 24; what stands in the left field (drum, button) is laid on by the page
x,y,w,h=PL['hs'];Z=18
slab([rr(x+1,y+1,w-2,h-2,10,9),rr(x+110,y+38,w-122,h-52,6,9)[::-1]],0,Z,cast,3.2,6);loft([(rr(x+5,y+5,w-10,h-10,8,9),Z+.05),(rr(x+5.7,y+5.7,w-11.4,h-11.4,7.6,9),Z-.5),(rr(x+6.4,y+6.4,w-12.8,h-12.8,7.2,9),Z+.05)],dark)
window(x+110,y+38,w-122,h-52,Z,13,10,6,((1,.52,.12),1.1),'hs')
for a,b in((16,18),(w-16,18),(16,h-16),(w-16,h-16)):stud(x+a,y+b,Z)
slab(rr(x+30,y+7,150,24,2),Z-.5,2.2,frame,.6)               # the riveted stage plate, etched dark in the middle
slab(rr(x+42,y+9.5,126,19,1.5),Z+1.4,.6,flat,.3)
for a in(35.5,174.5):rivet(x+a,y+19,Z+1.7,2.6)
slab(rr(x+w-134,y+8.5,49,21,1.5),Z-.5,1.8,frame,.5);slab(rr(x+w-131,y+10.5,43,17,1),Z+1,.6,wall,.2);cyl(x+w-74,y+19,Z-2,9.5,2.6,frame,.8);cyl(x+w-74,y+19,Z,7.6,.8,dark,.1)
# ---- 2 the radio set: fixed fields of 112 left and 122 right, between them as much window as the words need
x,y,w,h=PL['radio'];Z=16;h-=4;R=x+w
slab([rr(x+1,y+1,w-2,h-2,7,9),rr(x+112,y+21,w-112-122,h-34,5,9)[::-1],rr(x+13,y+18,92,92,3,9)[::-1],rr(R-111,y+10,86,30,4,9)[::-1]],0,Z,cast,2.6,6)
window(x+112,y+21,w-234,h-34,Z,11,8,5,((.95,.80,.50),.35),'ra');window(x+13,y+18,92,92,Z,6,3.5,3,None,'ph',False,False);window(R-111,y+10,86,30,Z,8,4,4,None,'fr',False,False)
for a,b in((R-62,y+72,),):
    cyl(a-20,b+2,Z-.5,25,1.6,frame,.5);KN=[(a-20+(20.5+.95*math.cos(i*math.pi))*math.cos(i/72*math.tau),b+2+(20.5+.95*math.cos(i*math.pi))*math.sin(i/72*math.tau)) for i in range(72)];C=lambda k:[(a-20+(p-a+20)*k,b+2+(q-b-2)*k) for p,q in KN]
    loft([(C(1.03),Z+1),(C(1.),Z+3),(C(.97),Z+13),(C(.90),Z+15)],knob,False,.4);cyl(a-20,b+2,Z+1,18.6,14.6,knob,2.2);torus(a-20,b+2,Z+15.6,13.2,.7,frame);slab([(a-20-1.1+dx*.0,b+2-17) for dx in(0,)]+[(a-20+1.1,b+2-17),(a-20+1.1,b+2-6),(a-20-1.1,b+2-6)],Z+15.6,.5,ink,.1,1)
for i in range(11):
    q=math.radians(-140+i*28);s,c=math.sin(q),math.cos(q);tube([(R-82+s*27.5,y+74-c*27.5,Z+.1),(R-82+s*30.5,y+74-c*30.5,Z+.1)],.55,ink,order=2)
cut('VOL',R-96,y+112,8,Z+.1,.5)
def toggle(x,y,up,k=1.):                                     # keyed washer, hex nut, a bat handle that leans out of the panel
    d=-1 if up else 1;cyl(x,y,Z0,11.5*k,1.2,frame,.3);cyl(x,y,Z0+1,9.6*k,3.2,steel,.8,6);cyl(x,y,Z0+4,6.6*k,2.2,bright,.7);cyl(x,y,Z0+6,4.7*k,1.2,rub,.4)
    for i in range(22):
        t=i/21;r=(1.9+2.3*t**1.4)*k;ball(x,y+d*(1+15*t)*k,Z0+6+15*t*k,r*(1 if t<.93 else .97),ink if t>.80 else bright,(1,1,1))
Z0=Z;toggle(R-32,y+60,True,.82);cut('SQL',R-13,y+58,7.5,Z+.1)
cyl(R-32,y+97,Z-1,15,3,frame,1.);cyl(R-32,y+97,Z+2,12.4,9,knob,1.2,18);cyl(R-32,y+97,Z+10,9.6,3,frame,1.)      # connector with its coupling ring, the lead goes out over the edge
tube([(R-32,y+97,Z+12),(R-31,y+98,Z+25),(R-20,y+103,Z+27),(R-9,y+116,Z+23),(R-4,y+140,Z+16)],5.2,rub)
for a,b in((9.5,10),(w-9.5,10),(9.5,h-9),(w-9.5,h-9)):scr(x+a,y+b,Z,4.2)
scr(x+109,y+h-8,Z,3.2);scr(R-118,y+h-8,Z,3.2);cut('MHZ',R-14,y+27,7,Z+.1)
# ---- 3 the ring over the moving map: knurled rim, sloping throat, glass
x,y,w,h=PL['ring'];cx,cy=x+84,y+84;kn=[(cx+(82.4+.8*math.cos(i*math.pi))*math.cos(i/240*math.tau),cy+(82.4+.8*math.cos(i*math.pi))*math.sin(i/240*math.tau)) for i in range(240)];C=lambda k:[(cx+(p-cx)*k,cy+(q-cy)*k) for p,q in kn];c0=lambda r:circ(cx,cy,r,240)
loft([(C(1.),0),(C(1.),9),(C(.985),11),(c0(79.6),11.6)],frame,False,.35);loft([(c0(79.6),11.6),(c0(79),13.2),(c0(73.2),13.2),(c0(72.4),12.4),(c0(69.2),1)],cast,False,.6);torus(cx,cy,2.2,69.6,1.2,rub)
for i in range(8):q=i/8*math.tau+math.pi/8;scr(cx+math.sin(q)*76.1,cy-math.cos(q)*76.1,13.0,2.7)
# ---- 4 gauges: cast square case, black throat, dial far below the glass
BA='barlow-semi-condensed/package/files/barlow-semi-condensed-latin-600-normal.woff';F=lambda n,z:ImageFont.truetype(f'{wk}/npm/{n}',z)
def dial(n,mx,k,major,minor,med,unit,fs,div=1,red=None,grn=None):
    s=10;D=80*s;im=Image.new('L',(D,D));rd=Image.new('L',(D,D));gr=Image.new('L',(D,D));c=D/2;a0,a1=-122,122;an=lambda v:math.radians(a0+(a1-a0)*v*k/mx)
    def tick(v,r0,r1,w,g):a=an(v);g.line([(c+math.sin(a)*r0*s,c-math.cos(a)*r0*s),(c+math.sin(a)*r1*s,c-math.cos(a)*r1*s)],fill=255,width=int(w*s))
    g=ImageDraw.Draw(im);v=0
    while v*k<=mx+.01:tick(v,37.4,31.4 if v%major==0 else 33 if v%med==0 else 34.6,1.8 if v%major==0 else 1.2 if v%med==0 else .8,g);v+=minor
    v=0;f=F(BA,int(fs*s))
    while v*k<=mx:a=an(v);r=20.8 if v==0 or len(str(v//div))>2 else 22.6;g.text((c+math.sin(a)*r*s,c-math.cos(a)*r*s),str(v//div),font=f,fill=255,anchor='mm');v+=major
    g.text((c,c+25.7*s),unit,font=F('archivo-narrow/package/files/archivo-narrow-latin-700-normal.woff',int(16*s)),fill=255,anchor='mm')
    if red:tick(red,38.6,29.5,2.4,ImageDraw.Draw(rd))
    b=np.ones((D,D,3))*np.array([.022,.022,.021]);b*=(1+.45*T.cloud(rng,D,D,26*s,4)+.16*T.cloud(rng,D,D,1.2*s,2))[...,None];yy,xx=T.grid(D,D);R=np.hypot(xx-c,yy-c)/s;fl=np.clip(T.cloud(rng,D,D,1.6*s,3)-.85,0,1)
    for q_,col in((rd,(.62,.07,.035)),(im,(.78,.75,.62))):b=T.cover(b,np.clip(np.asarray(q_.filter(ImageFilter.GaussianBlur(.09*s)),float)/255*(.92+.10*T.cloud(rng,D,D,5*s,3))-fl*1.7,0,1),col)
    b=T.cover(b,T.ss(30,40,R)*np.clip(.35+.6*T.cloud(rng,D,D,8*s,3),0,1)*.35,(.13,.105,.07));p=save(b,'d'+n);return p
def glass(n,D,rim,k):                                        # hairlines, a thumb, dust in the lower rim, the street lamp and one cold window in it
    yy,xx=T.grid(D,D);c=D/2;q=rim/(D/2);R=np.hypot(xx-c,yy-c)*q/rim;th=np.arctan2(yy-c,xx-c)
    al=.015+T.ss(.3,.85,T.scan('Scratches005','Opacity',D,D,int(D*1.1),(k*317,k*91)))*.20+T.scan('Fingerprints002','Opacity',D,D,int(D*1.7),(k*431,k*77))*.10+T.ss(.35,.9,T.scan('SurfaceImperfections013','Opacity',D,D,D,(k*53,k*9)))*(.08+.5*T.ss(.7,1,R))
    a1=np.exp(-((R-.80)/.055)**2)*T.ss(.80,1.,np.cos(th+2.25));a2=np.exp(-((R-.84)/.035)**2)*T.ss(.86,1.,np.cos(th-.55));sheen=T.ss(.1,-.5,(xx-c)/D+(yy-c)/D*1.25)*.05;c_=T.cover(np.ones((D,D,3))*np.array([.55,.53,.46]),np.clip(a1*1.4,0,1),(1,.80,.52));c_=T.cover(c_,np.clip(a2*1.4,0,1),(.55,.85,1));return picture('gl'+n,save(np.dstack([c_,np.clip(al+a1*.30+a2*.20+sheen,0,.8)*(R<.99)]),'gl'+n,'RGBA'),None,.22,True)
def gauge(k,tex_,i):
    x,y,w,h=PL[k];c=x+46,y+46;slab([rr(x+1,y+1,90,90,15,9),circ(*c,42.4,40)[::-1]],0,14,cast,2.6,6);loft([(circ(*c,42.4,96),13.8),(circ(*c,41.6,96),12.2),(circ(*c,37,96),2)],wall);torus(*c,13.4,42.2,1.5,frame)
    plane(c[0]-39,c[1]-39,78,78,2.2,picture('d'+k,tex_,None,.72));plane(c[0]-41,c[1]-41,82,82,11.5,glass(k,820,41,i+1))
    for a,b in((10.5,10.5),(81.5,10.5),(10.5,81.5),(81.5,81.5)):scr(x+a,y+b,14,4.6)
gauge('spd',dial('spd',300,1.852,50,5,10,'KNOTS',17.,red=150),0);gauge('alt',dial('alt',200,.3048,200,20,100,'100 FT',18.5,100,red=50),1)
x,y,w,h=PL['needle'];nd=dead('nd',(.72,.69,.56),.5,.35,bump=.05);q=x+8;slab([(q,y+10),(q+2.2,y+16),(q+3.0,y+52),(q+3.5,y+63),(q-3.5,y+63),(q-3.0,y+52),(q-2.2,y+16)],6,1.6,nd,.4);cyl(q,y+46,5.5,5.6,3.2,frame,.9);cyl(q,y+46,8.6,2.2,.8,dark,.2)
# ---- 5 lamps: thick caps in a steel frame; dark they are almost black, lit they burn from inside and light the frame
def cap(k,kind,i):
    x,y,w,h=PL[k];s=8;W,H=int((w-9)*s),int((h-9)*s);yy,xx=T.grid(W,H);u,v=xx/W,yy/H;C=dict(o=(.034,.032,.027),a=(.98,.50,.04),r=(.80,.030,.012))[kind];b=np.ones((H,W,3))*np.array(C)
    if kind!='o':hot=sum(np.exp(-(((u-q)*w/h/.62)**2+((v-.5)/.55)**2)) for q in(.27,.73));b*=(.55+.60*np.clip(hot,0,1.1))[...,None];b=T.cover(b,np.clip(hot-.6,0,1)*.22,(1,.80,.42))
    d=np.minimum(np.minimum(xx,W-xx),np.minimum(yy,H-yy))/s;b*=(1-.6*np.exp(-d/1.1))[...,None];b=T.cover(b,np.exp(-d/1.3)*np.clip(.3+.8*T.cloud(rng,W,H,5*s,3),0,1)*.7,(.05,.042,.03));b=T.cover(b,T.ss(.25,.8,T.scan('Scratches005','Opacity',W,H,520,(i*131,i*57)))*.35,np.clip(np.array(C)*1.6+.07,0,1));b*=(1-.35*T.scan('Fingerprints002','Opacity',W,H,900,(i*211,i*97)))[...,None];b*=(1+.09*np.sin(yy/s*2*math.pi/1.5))[...,None]
    slab([rr(x+.8,y+.8,w-1.6,h-1.6,3,9),rr(x+4.2,y+4.2,w-8.4,h-8.4,2,9)[::-1]],0,10,frame,1.5,5);slab(rr(x+3,y+3,w-6,h-6,2),0,3,dark,.1);m=picture(f'c{k}',save(b,'c'+k),None,.36,coat=.35)
    if kind!='o':N=m.node_tree;q=N.nodes['Principled BSDF'];t=[n for n in N.nodes if n.type=='TEX_IMAGE'][0];N.links.new(t.outputs[0],q.inputs['Emission Color']);q.inputs['Emission Strength'].default_value=dict(a=.42,r=.62)[kind]
    slab(rr(x+4.8,y+4.8,w-9.6,h-9.6,2.2),2,8.6,dead('cs',(.05,.045,.035),.45),1.6);plane(x+5.4,y+5.4,w-10.8,h-10.8,10.75,m)
    if kind!='o':l=bpy.data.lights.new('l','POINT');l.energy=.28*(w/54);l.color=C;l.shadow_soft_size=.15;o=bpy.data.objects.new('l',l);o.location=P(x+w/2,y+h/2,34);link(o)
for i,(k,t) in enumerate((('off','o'),('amber','a'),('red','r'),('moff','o'),('mred','r'),('mamber','a'))):cap(k,t,i)
def jewel(k,col,lit):
    x,y,w,h=PL[k];c=x+8,y+8;cyl(*c,0,7.6,4,frame,1.2);cyl(*c,3.6,5.8,.8,dark,.1);m=bpy.data.materials.new('j'+k);m.use_nodes=True;q=m.node_tree.nodes['Principled BSDF'];q.inputs['Base Color'].default_value=(*[v*(.55 if lit else .10) for v in col],1);q.inputs['Roughness'].default_value=.12;q.inputs['Coat Weight'].default_value=.6
    if lit:q.inputs['Emission Color'].default_value=(*col,1);q.inputs['Emission Strength'].default_value=.75;q.inputs['Emission Color'].default_value=(col[0],col[1]*.75,col[2]*.4,1)
    ball(*c,4,5.3,m,(1,1,.62))
jewel('jo',(1,.45,.08),False);jewel('jn',(1,.45,.08),True);jewel('jr',(1,.10,.03),True)
for k,l in(('flo',0),('fln',1)):
    x,y,w,h=PL[k];slab([rr(x+.6,y+.6,18.8,10.8,2.4),rr(x+3,y+3,14,6,1.4)[::-1]],0,6,frame,1.,4);m=mat('fl'+k,(.9,.36,.03) if l else (.030,.024,.016),.3,emit=(1,.34,.03) if l else None,es=.6,coat=.4,bump=.2);slab(rr(x+3,y+3,14,6,1.4),1,4,m,1.)
# ---- 6 armament panel (nine slices of 26), drum windows, counter, toggles
x,y,w,h=PL['panel'];Z=12;slab(rr(x+1,y+1,w-2,h-2,6,9),0,Z,flat,2.6,6);loft([(rr(x+5,y+5,w-10,h-10,4.5,9),Z+.05),(rr(x+5.8,y+5.8,w-11.6,h-11.6,4,9),Z-.7),(rr(x+6.6,y+6.6,w-13.2,h-13.2,3.6,9),Z+.05)],wall)
for a,b in((14,14),(w-14,14),(14,h-14),(w-14,h-14)):stud(x+a,y+b,Z,5.0)
for a,b in((52,9.5),(w-52,9.5),(52,h-9.5),(w-52,h-9.5)):rivet(x+a,y+b,Z,1.7)
def well(k,sl=4.5,fr=3.6,d=9,z=10):x,y,w,h=PL[k];slab([rr(x+.8,y+.8,w-1.6,h-1.6,3.4,9),rr(x+fr,y+fr,w-2*fr,h-2*fr,2.2,9)[::-1]],0,z,frame,1.5,5);window(x+fr,y+fr,w-2*fr,h-2*fr,z,d,sl,2.2,None,k,False,False)
well('drw',3.2,4.4,9,12);well('win',2.2,3.2,7,9);well('count',3,4.6,9,12)
Z0=0;toggle(PL['up'][0]+17,PL['up'][1]+22,True);toggle(PL['down'][0]+17,PL['down'][1]+18,False)
# ---- 7 square push buttons in a deep collar: dark, lit, pushed in
def button(k,lit,down):
    x,y,w,h=PL[k];slab([rr(x+1,y+1,w-2,h-2,6,9),rr(x+8,y+8,w-16,h-16,3.5,9)[::-1]],0,13,frame,2.2,6);window(x+8,y+8,w-16,h-16,13,12,1.6,3.5,None,k,False,False);s=8;W,H=int((w-22)*s),int((h-22)*s);yy,xx=T.grid(W,H);u,v=xx/W,yy/H;C=np.array((.86,.47,.09) if lit else (.036,.034,.030));b=np.ones((H,W,3))*C
    if lit:b*=(.42+.72*np.exp(-(((u-.5)/.42)**2+((v-.5)/.50)**2)))[...,None]
    d=np.minimum(np.minimum(xx,W-xx),np.minimum(yy,H-yy))/s;n=T.cloud(rng,W,H,9*s,4);b=T.cover(b,T.ss(.25,.8,T.scan('Scratches005','Opacity',W,H,600,(97,41)))*.40,np.clip(C*1.5+.06,0,1));b*=(1-.20*T.scan('Fingerprints002','Opacity',W,H,820,(300,60)))[...,None];b=T.cover(b,np.exp(-d/2.0)*np.clip(.5+.7*n,0,1)*.75,(.045,.036,.026));b*=(1+.05*n)[...,None]
    z=3.5 if down else 9.5;m=picture('b'+k,save(b,'b'+k),None,.40,coat=.25)
    if lit:N=m.node_tree;q=N.nodes['Principled BSDF'];t=[n for n in N.nodes if n.type=='TEX_IMAGE'][0];N.links.new(t.outputs[0],q.inputs['Emission Color']);q.inputs['Emission Strength'].default_value=.34
    slab(rr(x+9.6,y+9.6,w-19.2,h-19.2,3.4,9),0,z+4,knob,2.4,6);plane(x+12,y+12,w-24,h-24,z+4.08,m)
    if lit:l=bpy.data.lights.new('l','POINT');l.energy=.30;l.color=(1,.5,.12);l.shadow_soft_size=.2;o=bpy.data.objects.new('l',l);o.location=P(x+w/2,y+h/2,z+30);link(o)
button('key',True,False);button('keyo',False,False);button('keyd',True,True)
# ---- 8 plate for messages and lists, round buttons for thumbs, the strip for the kill marks, a legend plate with a tab
x,y,w,h=PL['plate'];slab([rr(x+1,y+1,w-2,h-2,6,9),rr(x+9,y+9,w-18,h-18,4,9)[::-1]],0,13,cast,2.4,6);window(x+9,y+9,w-18,h-18,13,9,5,4,((1,.55,.15),.4),'plate')
for k,l in(('kn',0),('knd',1)):
    x,y,w,h=PL[k];c=x+36,y+36;cyl(*c,0,35,5,frame,1.6,96);cyl(*c,4.4,30.5,1.,dark,.1,96);z=2.5 if l else 6;cyl(*c,z,29,8,knob,3.,96);torus(*c,z+8,25,.8,frame);cyl(*c,z+7.6,24,1.2,mat('kf',(.60,.26,.03),.5,emit=(1,.42,.06),es=.28,bump=.3,grime=.6) if l else dead('kb',(.016,.016,.016),.55,.8,bump=.25,bs=40,seed=5),.5,96)
x,y,w,h=PL['rail'];slab(rr(x+.5,y+.5,w-1,h-1,3),0,8,flat,1.6,5);loft([(rr(x+5,y+5,w-10,h-10,2,9),8.05),(rr(x+5.6,y+5.6,w-11.2,h-11.2,1.8,9),7.4),(rr(x+6.2,y+6.2,w-12.4,h-12.4,1.6,9),8.05)],wall)
for a in(9.5,w-9.5):
    for b in(9,h-9):rivet(x+a-(0 if a<20 else 0),y+b,8,1.6)
x,y,w,h=PL['card'];slab([(x+1,y+3),(x+3,y+1),(x+126,y+1),(x+129,y+4),(x+131,y+33),(x+w-4,y+33),(x+w-1,y+36),(x+w-1,y+h-4),(x+w-4,y+h-1),(x+4,y+h-1),(x+1,y+h-4)],0,10,flat,2.2,6);slab(rr(x+10,y+4.5,108,20,1.6),9.6,1.2,frame,.5);slab(rr(x+13,y+6.5,102,16,1.2),10.5,.5,wall,.2);scr(x+w-12,y+44,10,3.4);scr(x+w-12,y+h-11,10,3.4)
# ---- the photograph's clip: spring steel, over the print; the rest of that layer is painted
x,y,w,h=PL['pho'];q=x+50;slab(rr(q-17,y+3,34,17,2.5),16,2.4,steel,.9);slab(rr(q-19,y+16,38,5,2),17,4.5,bright,1.8);tube([(q-9,y+15,20),(q-11,y+5,22),(q-5,y+1.5,23),(q+5,y+1.5,23),(q+11,y+5,22),(q+9,y+15,20)],1.4,bright)
# ---- light: a sodium lamp low on the left, a cold window on the right, the sky hardly there; what the metal mirrors is a street at night
c=V((A/200,-B/200,0))
# LIT=l, r or b in the environment: the same things with everything dark but one white light, from the left, the right or the street below. src/steel-light.js fades these layers by the light that is really there
LIT=os.environ.get('LIT','')
def lamp(loc,size,e,col):LIT or area(c+V(loc),c,size,e,col)
lamp((-11,5.5,4.6),3.2,620,(1,.74,.50));lamp((12,-2.0,4.6),3.0,420,(.56,.74,1));lamp((1.5,7,12),6,820,(.86,.92,1))
wo=bpy.data.worlds.new('w');bpy.context.scene.world=wo;wo.use_nodes=True;N=wo.node_tree.nodes;K=wo.node_tree.links.new;co=N.new('ShaderNodeTexCoord');sp=N.new('ShaderNodeSeparateXYZ');K(co.outputs['Generated'],sp.inputs[0]);r=N.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.12;r.color_ramp.elements[0].color=(.24,.15,.08,1);r.color_ramp.elements[1].position=.88;r.color_ramp.elements[1].color=(.07,.10,.15,1);e=r.color_ramp.elements.new(.48);e.color=(.040,.040,.046,1);mr=N.new('ShaderNodeMapRange');mr.inputs[1].default_value=-1;K(sp.outputs[0],mr.inputs[0]);K(mr.outputs[0],r.inputs[0]);K(r.outputs[0],N['Background'].inputs[0]);N['Background'].inputs[1].default_value=0 if LIT else .8
if LIT:
    for o in list(bpy.data.objects):
        if o.type=='LIGHT':bpy.data.objects.remove(o)
        elif o.type=='MESH' and not o.visible_camera:bpy.data.objects.remove(o)
    for m in bpy.data.materials:
        for n in (m.node_tree.nodes if m.node_tree else ()):
            if n.type=='BSDF_PRINCIPLED':
                for l in list(n.inputs['Emission Strength'].links):m.node_tree.links.remove(l)
                n.inputs['Emission Strength'].default_value=0
    area(c+V(dict(l=(-11,2.5,4.2),r=(11,2.5,4.2),b=(0,-10,4.2))[LIT]),c,3.4,2300,(1,1,1))
# ---- painted layers
def drums():                                                 # figures on the drums: cream paint, rubbed thin where they turn, each set by hand
    s=16;W,H=20*s,300*s;im=Image.new('L',(W,H));f=F(BA,int(27*s));g=ImageDraw.Draw(im)
    for i in range(10):g.text((W/2+rng.normal(0,.25)*s,(i*30+15+rng.normal(0,.3))*s),str(i),font=f,fill=255,anchor='mm')
    im=im.resize((W//2,H//2),Image.LANCZOS);W//=2;H//=2;s//=2;b=np.ones((H,W,3))*np.array([.026,.026,.025]);b*=(1+.5*T.cloud(rng,W,H,12*s,4)+.2*T.cloud(rng,W,H,1.4*s,2))[...,None];wr=np.clip(T.cloud(rng,W,H,2.2*s,4)-.95,0,1)*1.6;b=T.cover(b,T.ss(.3,.85,T.scan('Scratches005','Opacity',W,H,900))*.4,(.14,.135,.12));b=T.cover(b,np.clip(np.asarray(im,float)/255*(.95+.08*T.cloud(rng,W,H,7*s,3))-wr,0,1),(.90,.86,.72));yy,xx=T.grid(W,H);b*=(1-.7*np.exp(-np.minimum(xx,W-xx)/s/.9))[...,None];save(b,'dig')
def pane():                                                  # the glass over the lit words: clear in the middle
    x,y,w,h=PL['gls'];s=5;W,H=w*s,h*s;yy,xx=T.grid(W,H);u,v=xx/W,yy/H;d=np.minimum(np.minimum(xx,W-xx),np.minimum(yy,H-yy))/s;rim=T.ss(20,0,d);n=T.cloud(rng,W,H,60*s,4)
    al=.012+T.ss(.35,.85,T.scan('Scratches005','Opacity',W,H,190*s))*(.10+.22*rim)+T.ss(.35,.85,T.scan('Scratches005','Opacity',W,H,330*s,(90,40),True))*.10+T.scan('Fingerprints002','Opacity',W,H,150*s)*(.05+.16*rim)*np.clip(.6+n,0,1)+T.ss(.35,.9,T.scan('SurfaceImperfections013','Opacity',W,H,170*s))*(.05+.42*rim)
    c_=np.ones((H,W,3))*np.array([.46,.42,.34]);save(np.dstack([c_,np.clip(al*(.6+.4*T.ss(0,2,d)),0,.8)]),'gls','RGBA')
def creases():                                               # over the print: two folds, a lifted corner, yellow tape at the foot
    x,y,w,h=PL['pho'];s=8;W,H=w*s,h*s;yy,xx=T.grid(W,H);X,Y=xx/s,yy/s;col=np.zeros((H,W,3));al=np.zeros((H,W));ph=(X>9)&(X<87)&(Y>12)&(Y<90)
    def over(m,c):
        nonlocal col,al;m=np.clip(m,0,1);na=m+al*(1-m);col=np.where(na[...,None]>0,(np.array(c)*m[...,None]+col*(al*(1-m))[...,None])/np.maximum(na,1e-5)[...,None],0);al=na
    n=T.cloud(rng,W,H,6*s,4)
    for (a,b,c) in((.32,-1,62),(-1.1,-1,133)):
        q=(a*X+b*Y+c+n*.5)/math.hypot(a,b);brk=np.clip(.6+.7*T.cloud(rng,W,H,5*s,3),0,1);over(np.exp(-((q-1.1)/1.6)**2)*.34*ph,(0,0,0));over(np.exp(-((q+1.0)/1.3)**2)*.16*ph,(1,1,1));over(np.exp(-(q/.30)**2)*brk*.85*ph,(.86,.83,.74))
    e=np.minimum(np.minimum(X-9,87-X),np.minimum(Y-12,90-Y));over(np.exp(-e/2.6)*.38*ph*np.clip(.6+.5*n,0,1),(.20,.13,.06));over(T.ss(.3,.85,T.scan('Scratches005','Opacity',W,H,130*s))*.22*ph,(.9,.88,.8));over(T.scan('Fingerprints002','Opacity',W,H,170*s)*.10*ph,(.8,.78,.7))
    q=math.radians(-24);tx,ty=X-78,Y-84;a=tx*math.cos(q)+ty*math.sin(q);b=-tx*math.sin(q)+ty*math.cos(q);m=np.clip((17+.5*np.sin(b*4.1)-np.abs(a))*s*.7,0,1)*np.clip((6.2-np.abs(b))*s*.7,0,1);over(T.blur(m,1.2*s)*.35*(1-m),(0,0,0));over(m*(.66+.10*n),(.50,.41,.24));over(m*np.exp(-((np.abs(b)-5.6)/.6)**2)*.35,(.75,.66,.46));over(m*np.clip(T.cloud(rng,W,H,3*s,3)-.6,0,1)*.5,(.12,.09,.05));save(np.dstack([col,al]),'pho','RGBA')
def street():                                                # what stands behind the pilot, mirrored in the glass: signs and windows as soft upright bands; the ends meet, it slides with the heading
    x,y,w,h=PL['rfl'];s=5;W,H=w*s,h*s;yy,xx=T.grid(W,H);C=np.zeros((H,W,3));g=np.random.default_rng(89);P=[(1,.62,.28),(1,.86,.62),(.80,.95,1),(.30,.80,1),(1,.20,.08),(1,.74,.40)]
    for i in range(26):
        x0,wd,y0,y1=g.uniform(0,W),g.uniform(1.2,7)*s,g.uniform(-.1,.45),g.uniform(.6,1.1);d=np.abs((xx+(yy-H/2)*.16-x0+W/2)%W-W/2);C+=(T.ss(wd*.5+.9*s,wd*.5,d)*T.ss(y0-.06,y0+.06,yy/H)*T.ss(y1+.06,y1-.06,yy/H)*g.uniform(.25,1)*(.8+.2*np.sin(yy/s*g.uniform(.5,1.1))))[...,None]*np.array(P[g.integers(6)])
    a=np.clip(C.max(-1),0,1);save(np.dstack([C/np.maximum(C.max(-1),1e-3)[...,None],a*.9]),'rfl','RGBA')
def ringglass():D=146*6;glass('ringp',D,73,5)
drums();pane();creases();ringglass();street();json.dump(PL,open(f'{wk}/s_pl.json','w'))
if sm>0:
    crop=tuple(map(int,sys.argv[5].split(','))) if len(sys.argv)>5 else None;shoot(out,A,B,sc,sm,.0,crop,view='Standard' if LIT else 'AgX')
