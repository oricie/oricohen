# The pilot's helmet, seen from the front: olive shell, visor cover with stickers and a strip of tape for the call sign, boom mike.
#   python helmet.py <work> <out.png> <up|down> [px] [samples]
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import kitlib;from kitlib import *;import numpy as np,truth as T
from PIL import Image,ImageDraw,ImageFont,ImageFilter
wk,out,st=sys.argv[1:4];px=int(sys.argv[4]) if len(sys.argv)>4 else 560;sm=int(sys.argv[5]) if len(sys.argv)>5 else 48;fresh(6);kitlib.TX[0]=T.TX=wk+'/tx';kitlib.LOCAL[0]=True;D=math.radians
# radius of the shell in direction (x right, y up, z to the front)
def rad(d):
    x,y,z=d;a=1.0;b=1.10 if y>0 else 1.02;c=1.14 if z>0 else 1.24;r=1/math.sqrt((x/a)**2+(y/b)**2+(z/c)**2)
    e=math.exp(-(((y+.36)/.36)**2+((z+.02)/.42)**2))*min(1,abs(x)*1.3);return r+.13*e
W=lambda d,k:V((d[0]*k,-d[2]*k,d[1]*k))                         # to Blender: z up, front is -y
ae=lambda a,e:(math.sin(D(a))*math.cos(D(e)),math.sin(D(e)),math.cos(D(a))*math.cos(D(e)))
def grid(f,nu,nv,m,wrap=False,sol=0,uv=True,rim=None):
    vs=[];uvs=[]
    for j in range(nv+1):
        for i in range(nu+(0 if wrap else 1)):vs.append(f(i/nu,j/nv));uvs.append((i/nu,1-j/nv))
    n=nu if wrap else nu+1;fs=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(nv) for i in range(nu)]
    me=bpy.data.meshes.new('g');me.from_pydata(vs,[],fs);l=me.uv_layers.new()
    for p in me.polygons:
        p.use_smooth=True
        for k in p.loop_indices:l.data[k].uv=uvs[me.loops[k].vertex_index]
    o=link(bpy.data.objects.new('g',me));me.materials.append(m)
    if rim:me.materials.append(rim)
    if sol:s=o.modifiers.new('s','SOLIDIFY');s.thickness=sol;s.offset=0;s.material_offset_rim=1 if rim else 0;b=o.modifiers.new('b','BEVEL');b.width=min(.016,sol*.3);b.segments=3;b.limit_method='ANGLE'
    return o
od=paint('od',(.060,.066,.038),.66,chip=.42,scr=.65,dust=.42,oil=.55,r=.03,tooth=.5,ts=95,prim=(.20,.18,.12),bare=(.30,.27,.19),seed=2);od2=paint('od2',(.048,.053,.031),.60,chip=.60,scr=.8,dust=.5,oil=.6,r=.03,tooth=.4,ts=95,prim=(.20,.18,.12),bare=(.30,.27,.19),seed=5);rub=dead('rub',(.014,.014,.013),.68,.6,bump=.12,bs=60);foam=mat('foam',(.020,.018,.015),.95,bump=.25,bs=70);met=bare('met',(.40,.39,.36),.36,.8,.6);strap=dead('strap',(.050,.054,.034),.9,.6,.2,.5,90)
PH=[-90,-62,-35,-12,12,34,58,76,90,104,122,146,168,192,215,242,270];TM=[66,74,92,103,108,117,140,154,157,154,140,117,108,103,92,74,66];N0=len(PH)-1;SL=[(TM[(i+1)%N0]-TM[i-1 if i else N0-1])/((PH[i+1]-PH[i])+(PH[i]-PH[i-1] if i else PH[N0]-PH[N0-1])) for i in range(N0)];SL.append(SL[0])
def cs(p):
    i=max(0,min(N0-1,int(np.searchsorted(PH,p,'right'))-1));h=PH[i+1]-PH[i];t=(p-PH[i])/h;return TM[i]*(1+2*t)*(1-t)**2+SL[i]*h*t*(1-t)**2+TM[i+1]*t*t*(3-2*t)+SL[i+1]*h*t*t*(t-1)
def shell(k,sh=0):
    def f(u,v):
        p=-90+u*360;t=D(float(cs(p))-sh)*v;d=(math.sin(t)*math.cos(D(p)),math.sin(t)*math.sin(D(p)),-math.cos(t));return W(d,rad(d)*k)
    return f
grid(shell(1),160,70,od,True,.05,rim=rub);grid(shell(.90,2),120,40,foam,True,.04)
f=shell(1.0);e=[f(i/160,1) for i in range(160)];c=bpy.data.curves.new('e','CURVE');c.dimensions='3D';c.bevel_depth=.036;c.bevel_resolution=6;s=c.splines.new('POLY');s.points.add(159);s.use_cyclic_u=True
for q,v in zip(s.points,e):q.co=(*v,1)
link(bpy.data.objects.new('e',c));c.materials.append(rub)
# visor cover: a second shell over the brow, centre track with a knob
def patch(a0,a1,e0,e1,k,sink=0,pw=10):
    def f(u,v):
        a=a0+(a1-a0)*u;q=e1+(e0-e1)*v;d=ae(a,q);s=1-max(abs(2*u-1)**pw,abs(2*v-1)**pw);return W(d,rad(d)*(k-sink*(1-s)))
    return f
def cover(u,v):
    a=-72+144*u;top=66-10*(abs(a)/72)**2;bot=17+6*(abs(a)/72)**3;q=top+(bot-top)*v;d=ae(a,q);s=1-max(abs(2*u-1)**14,(1-v)**10);return W(d,rad(d)*(1.035+.055*s))
grid(cover,90,40,od2,sol=.03,rim=rub)
def rail(u,v):
    a=-3.2+6.4*u;q=84-40*v;d=ae(a,q);s=1-abs(2*u-1)**6;return W(d,rad(d)*(1.055+.055*s))
grid(rail,12,50,rub,sol=.01)
def at(a,e,k):d=ae(a,e);return W(d,rad(d)*k),V(W(d,1)).normalized()
def knob(a,e,r,h,m,k=1.1,n=48):
    p,nn=at(a,e,k);bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=h,location=p+nn*h/2);o=bpy.context.object;o.rotation_euler=nn.to_track_quat('Z','Y').to_euler();o.data.materials.append(m);b=o.modifiers.new('b','BEVEL');b.width=h*.2;b.segments=3
    for q in o.data.polygons:q.use_smooth=True
knob(0,48,.085,.07,rub);knob(0,48,.045,.085,met)
for s in(-1,1):knob(s*70,32,.045,.022,met,1.05);knob(s*40,57,.028,.018,met,1.085);knob(s*84,-2,.05,.03,met,1.03)
# visor
if st=='down':
    vm=mat('visor',(.010,.012,.014),.05,.0,coat=1.);vm.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.9
    def vis(u,v):
        a=-68+136*u;bot=-27+4*(abs(a)/68)**4*3+15*math.exp(-(a/12)**2);q=24+(bot-24)*v;d=ae(a,q);return W(d,rad(d)*1.045)
    grid(vis,120,50,vm,sol=.022,rim=rub)
else:
    def lip(u,v):a=-60+120*u;q=19-5.5*v;d=ae(a,q);return W(d,rad(d)*1.035)
    grid(lip,80,6,mat('visor',(.012,.014,.016),.06,coat=1.),sol=.02)
# ear cups, strap, boom mike
for s in(-1,1):
    ball(0,0,0,30,foam);o=bpy.context.object;o.location=(s*.76,-.24,-.40);o.scale=(.55,1.0,1.25)
    torus(0,0,0,24,8.5,rub);o=bpy.context.object;o.location=(s*.64,-.30,-.40);o.rotation_euler=(0,D(90+s*12),D(-s*16));o.scale=(1.2,.95,1)
def wire(P,r,m):
    c=bpy.data.curves.new('w','CURVE');c.dimensions='3D';c.bevel_depth=r;c.bevel_resolution=5;c.resolution_u=20;s=c.splines.new('NURBS');s.points.add(len(P)-1);s.order_u=4;s.use_endpoint_u=True
    for q,v in zip(s.points,P):q.co=(*v,1)
    link(bpy.data.objects.new('w',c));c.materials.append(m)
wire([(1.12,-.28,-.42),(1.16,-.62,-.52),(.98,-1.05,-.66),(.62,-1.28,-.70),(.24,-1.32,-.66)],.020,met);wire([(1.13,-.24,-.40),(1.15,-.62,-.56),(.96,-1.03,-.71),(.6,-1.25,-.745),(.24,-1.30,-.69)],.011,rub);p=V((1.12,-.26,-.42));bpy.ops.mesh.primitive_cylinder_add(radius=.10,depth=.07,location=p,rotation=(0,D(90),D(-14)));o=bpy.context.object;o.data.materials.append(rub);b=o.modifiers.new('b','BEVEL');b.width=.02;b.segments=3
ball(0,0,0,11,foam);o=bpy.context.object;o.location=(.14,-1.31,-.655);o.scale=(1.35,.8,.8)
def sp(u,v):a=(u-.5)*math.pi;return V((.70*math.sin(a),-.30-.26*math.cos(a)+(v-.5)*.14,-.62-.62*math.cos(a)**.8))
grid(sp,60,3,strap,sol=.022);grid(lambda u,v:sp(.55+u*.05,v*1.3-.15)*1.012,6,4,met,sol=.02)
# stickers: a print on a piece of the cover
def dec(img_,a0,a1,e0,e1,k=1.104,ro=.55):
    m=mat('d'+img_[-9:],(1,1,1),ro,tex=img_,mapping='UV');N=m.node_tree;i=[n for n in N.nodes if n.type=='TEX_IMAGE'][0];N.links.new(i.outputs['Alpha'],N.nodes['Principled BSDF'].inputs['Alpha']);grid(patch(a0,a1,e0,e1,k),30,24,m)
r=Image.open(wk+'/pt/raven.png').convert('RGBA');r.save(wk+'/hr.png')
import designs as Q;Q.D.wk=wk
t=Image.new('RGBA',(700,190),(222,212,184,255));q=ImageDraw.Draw(t);n=np.asarray(t).copy().astype(float);rg=np.random.default_rng(3);n[...,:3]*=rg.normal(1,.03,n.shape[:2])[...,None];n[::9,:,:3]*=.93;n[:,::9,:3]*=.95;n[...,:3]=T.tint(n[...,:3]/255,np.clip(.35+.6*T.cloud(rg,700,190,90,4),0,1)*.45,(.70,.62,.44))*255;yy_=np.abs(np.arange(190)-95)/95;n[...,:3]*=(1-.35*T.ss(.72,1.,yy_))[:,None,None]
for y in range(190):x=int(6+5*math.sin(y*.5)+rg.integers(0,4));n[y,:x,3]=0;n[y,700-x:,3]=0
Image.fromarray(n.clip(0,255).astype('uint8')).save(wk+'/ht.png')
t=Image.new('RGBA',(400,400),(0,0,0,0));q=ImageDraw.Draw(t);q.rounded_rectangle([4,4,396,396],40,fill=(196,42,28,255));q.rounded_rectangle([20,20,380,380],30,outline=(238,232,214,255),width=8);q.text((200,190),'夜',font=Q.font('jp',22),fill=(238,232,214,255),anchor='mm');t.save(wk+'/hk.png')
t=Image.new('RGBA',(500,170),(240,160,44,255));q=ImageDraw.Draw(t);q.text((250,56),'THIS SIDE',font=Q.font('b',5.6),fill=(18,16,12,255),anchor='mm');q.text((250,116),'FORWARD',font=Q.font('b',6.4),fill=(18,16,12,255),anchor='mm');t.save(wk+'/hf.png')
dec(wk+'/ht.png',-25,25,21,32.5,1.106);dec(wk+'/hr.png',-62,-34,25,53);dec(wk+'/hk.png',37,56,36,53);dec(wk+'/hf.png',34,62,24.5,33)
# light: sodium from the upper left, a cyan sign to the right, wet sky above
area((-3.6,-3.4,3.2),(0,0,0),2.6,380,(1,.80,.54));area((4.2,-1.2,.6),(0,0,-.1),2.6,160,(.36,.78,1));area((0,-1.5,5),(0,0,0),3,90,(.93,1,.95));area((-.6,-5,-1.6),(0,0,-.3),2.4,26,(1,.72,.5))
wo=bpy.data.worlds.new('w');sc=bpy.context.scene;sc.world=wo;wo.use_nodes=True;wo.node_tree.nodes['Background'].inputs[0].default_value=(.02,.024,.03,1)
c=bpy.data.cameras.new('c');c.lens=85;c.sensor_width=36;o=link(bpy.data.objects.new('c',c));o.location=(-1.9,-6.9,1.35);tg=V((0,-.1,-.02));o.rotation_euler=(tg-o.location).to_track_quat('-Z','Y').to_euler();sc.camera=o
r=sc.render;r.engine='CYCLES';C=sc.cycles;C.samples=sm;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=5;r.film_transparent=True;r.resolution_x=r.resolution_y=px;r.threads_mode='FIXED';r.threads=2;v=sc.view_settings;v.view_transform='AgX';v.look='AgX - Medium High Contrast';v.exposure=.7;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.filepath=out;bpy.ops.render.render(write_still=True)
from bpy_extras.object_utils import world_to_camera_view as w2c
for a,e in((-25,26.7),(25,26.7),(0,26.7),(0,21),(0,32.5)):p,_=at(a,e,1.106);q=w2c(sc,o,p);print('TAPE',a,e,round(q.x,3),round(1-q.y,3))
