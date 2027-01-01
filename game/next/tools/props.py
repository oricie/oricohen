# Street props: Poly Haven scans simplified hard into one atlas, plus path-traced tiles (vending machines, foliage) and painted plates.
# python props.py <work dir> <out assets dir>   ->  props.webp (2048 atlas with alpha), props.bin (json head + quantised meshes)
import bpy,sys,os,math,random,json,struct
import numpy as np
from mathutils import Matrix,Vector
from PIL import Image,ImageDraw,ImageFont,ImageFilter
OUT=sys.argv[2];os.chdir(sys.argv[1]);os.makedirs('tile',exist_ok=True);rnd=random.Random(24);U=rnd.uniform
FD=os.path.expanduser('~/.fonts/');G=FD+'NotoSansJP_900Black.ttf';S=FD+'NotoSerifJP_900Black.ttf';f=lambda p,s:ImageFont.truetype(p,int(s))
AT=Image.new('RGBA',(2048,2048),(128,128,128,255));RC={};cur=[0,0,0]
def put(n,im,pad=3):
    im=im.convert('RGBA');w,h=im.size
    if cur[0]+w+2*pad>2048:cur[0]=0;cur[1]+=cur[2];cur[2]=0
    x,y=cur[0]+pad,cur[1]+pad;assert y+h+pad<=2048,n
    a=np.asarray(im).astype(float);k=a[...,3:]/255
    if k.min()<1:   # carry the colour of the edge into the empty part, so that filtering does not darken outlines
        fl=(a[...,:3]*k).reshape(-1,3).sum(0)/max(1,k.sum());b=np.asarray(Image.fromarray(np.concatenate([a[...,:3]*k,k*255],2).astype('uint8')).filter(ImageFilter.GaussianBlur(4))).astype(float);bk=b[...,3:]/255;c=(b[...,:3]+fl*.02)/(bk+.02);im=Image.fromarray(np.concatenate([a[...,:3]*k+c*(1-k),k*255],2).clip(0,255).astype('uint8'))
    e=np.pad(np.asarray(im),((pad,pad),(pad,pad),(0,0)),'edge');AT.paste(Image.fromarray(e),(x-pad,y-pad));RC[n]=[x/2048,1-(y+h)/2048,w/2048,h/2048];cur[0]+=w+2*pad;cur[2]=max(cur[2],h+2*pad)
def reset():bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(c,r=.5,em=0,metal=0,img=None):
    m=bpy.data.materials.new('m');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*[v**2.2 for v in c],1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=metal
    if em:b.inputs['Emission Color'].default_value=(*[v**2.2 for v in c],1);b.inputs['Emission Strength'].default_value=em
    if img:t=m.node_tree.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.abspath(img));m.node_tree.links.new(t.outputs[0],b.inputs['Base Color'])
    return m
def mesh(v,fs,m,smooth=False):
    me=bpy.data.meshes.new('q');me.from_pydata(v,[],fs);me.materials.append(m);o=bpy.data.objects.new('q',me);bpy.context.collection.objects.link(o)
    if smooth:me.polygons.foreach_set('use_smooth',[True]*len(fs))
    return o
def box(x,y,z,w,d,h,m,bev=0):
    v=[(x+a*w/2,y+b*d/2,z+c*h) for a in(-1,1) for b in(-1,1) for c in(0,1)];o=mesh(v,[(0,4,5,1),(4,6,7,5),(6,2,3,7),(2,0,1,3),(1,5,7,3),(0,2,6,4)],m)
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=3
    return o
def lathe(x,y,z,prof,m,n=16):
    v=[];fs=[]
    for r,h in prof:v+=[(x+math.cos(k/n*6.2832)*r,y+math.sin(k/n*6.2832)*r,z+h) for k in range(n)]
    for j in range(len(prof)-1):fs+=[(j*n+k,j*n+(k+1)%n,j*n+n+(k+1)%n,j*n+n+k) for k in range(n)]
    return mesh(v,fs,m,True)
def shoot(n,w,h,ow,oh,cx=0,cz=0,transp=False,spp=96,sun=0,world=.6,wc=(1,1,1),exp=0):
    sc=bpy.context.scene;wd=bpy.data.worlds.new('w');sc.world=wd;wd.use_nodes=True;b=wd.node_tree.nodes['Background'];b.inputs[0].default_value=(*wc,1);b.inputs[1].default_value=world
    c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(ow,oh);o=bpy.data.objects.new('c',c);o.location=(cx,-6,cz);o.rotation_euler=(math.pi/2,0,0);sc.collection.objects.link(o);sc.camera=o
    if sun:l=bpy.data.lights.new('s','SUN');l.energy=sun;l.angle=.4;q=bpy.data.objects.new('s',l);q.rotation_euler=(.7,.3,0);sc.collection.objects.link(q)
    r=sc.render;r.engine='CYCLES';sc.cycles.samples=spp;sc.cycles.use_denoising=True;r.resolution_x,r.resolution_y=w,h;r.film_transparent=transp;r.image_settings.color_mode='RGBA' if transp else 'RGB';sc.view_settings.view_transform='Standard';sc.view_settings.exposure=exp;r.filepath=os.path.abspath(f'tile/{n}.png');bpy.ops.render.render(write_still=True);return Image.open(r.filepath)
# ---------- vending machines, lit from inside ----------
def vend(n,body,kind):
    p=f'tile/{n}.png'
    if os.path.exists(p):return Image.open(p)
    reset();bm=mat(body,.35);box(0,.4,0,1.0,.7,1.83,bm,.02);box(0,.04,.82,.9,.06,.92,mat((.95,.97,.95),.6,.9));fr=mat((.8,.8,.8),.3,0,1);[box(s*.455,-.0,.8,.03,.1,.96,fr) for s in(-1,1)];[box(0,0,z,.92,.1,.03,fr) for z in(.8,1.74)]
    C=[(.85,.08,.1),(.1,.25,.7),(.95,.8,.1),(.9,.9,.88),(.1,.5,.25),(.45,.22,.1),(.95,.45,.1),(.15,.12,.12)]
    for r in range(3):
        z=.86+r*.29;box(0,-.03,z-.03,.88,.1,.03,mat((.9,.9,.88),.4))
        for i in range(9):
            c=C[(i*3+r*2+rnd.randrange(2))%8];x=-.385+i*.096
            if kind=='can':
                q=art('c%d%d%s'%(r,i,n),c);lathe(x,-.03,z,[(.026,0),(.033,.008),(.033,.112),(.027,.122),(0,.122)],mat((1,1,1),.25,img=q),20);bb=mat((.95,.2,.15),.3,2) if (i+r)%4==0 else mat((.35,.9,.5),.3,1.4);box(x,-.085,z-.026,.04,.01,.016,bb)
            else:box(x,-.03,z,.055,.03,.088,mat(c,.4));box(x,-.046,z+.05,.055,.002,.02,mat((.95,.95,.92)));box(x,-.046,z+.018,.03,.002,.012,mat((.8,.65,.2)));box(x,-.085,z-.026,.045,.01,.016,mat((.95,.95,.9),.3,1.2))
    im=Image.new('RGB',(720,180),tuple(int(v*255) for v in body));d=ImageDraw.Draw(im);wh=sum(body)>1.9;d.text((360,90),{'v1':'つめた〜い','v2':'COLA & COFFEE','v3':'たばこ'}[n],font=f(G,100 if n!='v2' else 74),fill='#c01018' if wh else '#fff',anchor='mm');im.save('tile/_t.png')
    o=box(0,.045,.56,.8,.002,.2,mat((1,1,1),.5,img='tile/_t.png'));u=o.data.uv_layers.new();[setattr(u.data[i],'uv',c) for i,c in enumerate([(0,0),(1,0),(1,1),(0,1)]*6)]
    box(-.12,.03,.18,.56,.03,.24,mat((.06,.06,.07),.3),.01);box(-.12,.0,.2,.5,.01,.18,mat((.2,.2,.22),.15));box(.34,.02,.38,.14,.05,.16,mat((.75,.75,.76),.25,0,1),.006);box(.34,-.01,.47,.03,.02,.012,mat((.02,.02,.02)));box(.34,-.01,.42,.06,.02,.02,mat((.9,.2,.1),.4,2));box(.34,.02,.2,.12,.03,.1,mat((.7,.7,.7),.3,0,1),.01);box(0,.03,0,.98,.04,.1,mat((.12,.12,.13)))
    return shoot(n,280,512,1.0,1.8286,0,.9143,spp=160,world=.35,exp=.1)
def art(n,c):
    im=Image.new('RGB',(256,128),tuple(int(v*255) for v in c));d=ImageDraw.Draw(im);w=sum(c)>1.9;k='#b3121c' if w else '#fff'
    for x in(0,128,256):d.text((x,58),rnd.choice(['COFFEE','COLA','緑茶','CIDER','ORANGE','珈琲']),font=f(G,27),fill=k,anchor='mm');d.rectangle((x-30,84,x+30,89),fill=k);d.ellipse((x-14,14,x+14,38),fill=k)
    p=f'tile/_{n}.png';im.save(p);return p
# lathe() has no uvs: generate cylindrical ones for the cans
_l=lathe
def lathe(x,y,z,prof,m,n=16):
    o=_l(x,y,z,prof,m,n);u=o.data.uv_layers.new();H=max(h for _,h in prof)
    for p in o.data.polygons:
        k=p.index%n;j=p.index//n;a,b=prof[j][1]/H,prof[j+1][1]/H
        for i,c in zip(p.loop_indices,[(k/n,a),((k+1)/n,a),((k+1)/n,b),(k/n,b)]):u.data[i].uv=c
    return o
# ---------- foliage cards ----------
def leaves(n,kind,cnt,size):
    p=f'tile/{n}.png'
    if os.path.exists(p):return Image.open(p)
    reset();tw=mat((.2,.15,.11),.9);V=[];F=[]
    def tube(a,b,r0,r1):
        a,b=Vector(a),Vector(b);d=(b-a).normalized();s=d.cross(Vector((0,1,.01))).normalized();t=d.cross(s);i=len(V)
        for q,r in((a,r0),(b,r1)):V.extend([tuple(q+(s*math.cos(k*1.0472)+t*math.sin(k*1.0472))*r) for k in range(6)])
        F.extend([(i+k,i+(k+1)%6,i+6+(k+1)%6,i+6+k) for k in range(6)])
    ends=[]
    def grow(p,d,l,r,dep):
        q=(p[0]+d[0]*l,p[1]+d[1]*l,p[2]+d[2]*l);tube(p,q,r,r*.7);ends.extend([tuple(p[i]+(q[i]-p[i])*t for i in range(3)) for t in(.3,.6,1)])
        if dep:
            for _ in range(3 if kind!='twig' else 3):a=U(-.75,.75);v=Vector((d[0]*math.cos(a)-d[2]*math.sin(a),U(-.5,.5),d[0]*math.sin(a)+d[2]*math.cos(a))).normalized();grow(q if rnd.random()<.6 else tuple(p[i]+(q[i]-p[i])*.55 for i in range(3)),v,l*U(.6,.85),r*.62,dep-1)
    for s in(-.5,0,.5):grow((s*.15,0,-1.0),Vector((s*1.1,0,1)).normalized(),.62,.022 if kind!='twig' else .026,3 if kind!='twig' else 4)
    mesh(V,F,tw);cols={'ginkgo':[(.93,.74,.13),(.88,.66,.08),(.97,.83,.28),(.78,.68,.16)],'green':[(.13,.25,.09),(.18,.31,.11),(.1,.19,.08),(.24,.34,.13)],'cedar':[(.1,.2,.1),(.08,.15,.07),(.14,.24,.11)],'maple':[(.7,.13,.06),(.8,.25,.08),(.55,.08,.06)]}.get(kind)
    if cols:
        ms=[mat(c,.6) for c in cols];VV=[[] for _ in cols];FF=[[] for _ in cols]
        for _ in range(cnt):
            e=rnd.choice(ends);p0=Vector(e)+Vector((U(-1,1),U(-1,1),U(-1,1)))*.07;R=Matrix.Rotation(U(0,6.3),3,'Y')@Matrix.Rotation(U(-.9,.9),3,'X')@Matrix.Rotation(U(-.6,.6),3,'Z');s=size*U(.7,1.2);k=rnd.randrange(len(cols))
            if kind=='ginkgo':sh=[(0,-.5),(.62,.25),(.45,.52),(.06,.42),(0,.2),(-.06,.42),(-.45,.52),(-.62,.25)]
            elif kind=='cedar':sh=[(-.1,-.6),(.1,-.6),(.16,.2),(0,.8),(-.16,.2)]
            elif kind=='maple':sh=[(0,-.5),(.5,-.3),(.3,0),(.6,.3),(.2,.25),(0,.7),(-.2,.25),(-.6,.3),(-.3,0),(-.5,-.3)]
            else:sh=[(0,-.6),(.24,-.2),(.26,.15),(0,.62),(-.26,.15),(-.24,-.2)]
            i=len(VV[k]);VV[k]+=[tuple(p0+R@Vector((a*s,abs(a)*s*.25,b*s))) for a,b in sh];FF[k].append(tuple(range(i,i+len(sh))))
        for m,v,q in zip(ms,VV,FF):mesh(v,q,m)
    return shoot(n,256,256,2,2,0,0,True,64,sun=3.4,world=1.15)
white=Image.new('RGBA',(16,16),(255,255,255,255));put('w',white)
for n,b,k in(('v1',(.78,.06,.08),'can'),('v2',(.92,.93,.94),'can'),('v3',(.2,.28,.45),'cig')):put(n,vend(n,b,k))
for n,k,c,s in(('ginkgo','ginkgo',750,.105),('green','green',900,.12),('cedar','cedar',900,.13),('maple','maple',800,.09),('twig','twig',0,0)):put(n,leaves(n,k,c,s))
# ---------- scans ----------
SCAN=[('phone','korean_public_payphone_01',None,None,520,192),('crate2','plastic_crate_02',None,None,360,160),('carton','cardboard_box_01',None,None,110,160),('planter','planter_box_01',None,None,180,192),('pot','planter_pot_clay',None,None,110,96),('bag','trashbag',None,None,260,160),('bin','metal_trash_can',['metal_trash_can','handle','lid'],['rust'],420,224),('barrel','Barrel_01',None,None,320,256),('lpg','propane_tank',None,None,260,160),('ubox','utility_box_01',None,None,240,192),('tyre','old_tyre',None,None,220,96),('chair','plastic_monobloc_chair_01',None,None,420,96),('truck','hand_truck',None,None,520,160),('wcrate','wooden_crate_02',['crate'],None,260,192),('stool','metal_stool_03',None,None,300,96),]
HEAD={};BIN=b''
for n,src,inc,exc,tri,px in SCAN:
    reset();bpy.ops.import_scene.gltf(filepath=f'ph/{src}/{src}.gltf');ob=[o for o in bpy.data.objects if o.type=='MESH' and (not inc or any(q in o.name for q in inc)) and not(exc and any(q in o.name for q in exc))]
    if n=='pinsul':ob=[o for o in ob if o.name.endswith('large_02')][:1]
    img=None
    for l in ob[0].data.materials[0].node_tree.links:
        if l.to_socket.name=='Base Color':
            nd=l.from_node
            while nd.type!='TEX_IMAGE':nd=[k.from_node for k in ob[0].data.materials[0].node_tree.links if k.to_node==nd][0]
            img=nd.image
    im=Image.open(bpy.path.abspath(img.filepath)).convert('RGB').resize((px,px),Image.LANCZOS);put(n,im);tot=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in ob);P,N,T,I=[],[],[],[];bpy.context.view_layer.update()
    for o in ob:
        w=o.modifiers.new('w','WELD');w.merge_threshold=.008 if n in('aircon','crate1','crate3','meter') else .0004;d=o.modifiers.new('d','DECIMATE');d.ratio=min(1,tri/tot);d.use_collapse_triangulate=True;bpy.context.view_layer.update();e=o.evaluated_get(bpy.context.evaluated_depsgraph_get());me=e.to_mesh();me.calc_loop_triangles();uv=me.uv_layers.active.data;M=o.matrix_world;NM=M.to_3x3().inverted().transposed();cn=me.corner_normals;key={}
        for t in me.loop_triangles:
            for li,vi in zip(t.loops,t.vertices):
                p=M@me.vertices[vi].co;q=(NM@Vector(cn[li].vector)).normalized();u=uv[li].uv;k=(vi,round(u[0],3),round(u[1],3),round(q.x,1),round(q.y,1),round(q.z,1))
                if k not in key:key[k]=len(P);P.append((p.x,p.z,-p.y));N.append((q.x,q.z,-q.y));T.append((min(1,max(0,u[0])),min(1,max(0,u[1]))))
                I.append(key[k])
    P=np.array(P);lo,hi=P.min(0),P.max(0);P-=np.array([(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]);sc=np.abs(P).max();r=RC[n];T=np.array(T)*[r[2],r[3]]+[r[0],r[1]]
    HEAD[n]=dict(n=len(P),t=len(I),o=len(BIN),s=round(float(sc),5));BIN+=(P/sc*32767).round().astype('<i2').tobytes();BIN+=(T*65535).round().astype('<u2').tobytes();BIN+=np.array(I,'<u2').tobytes();BIN+=(np.array(N)*127).round().astype('i1').tobytes();BIN+=b'\0'*(-len(BIN)%4);print(n,tot,'->',len(I)//3,'tris',len(P),'verts',(hi-lo).round(2),flush=True)
# ---------- flat plates ----------
def pl(n,w,h,fn,k=2,mask=None):
    im=Image.new('RGBA',(w*k,h*k),(0,0,0,0));d=ImageDraw.Draw(im);fn(d,w*k,h*k);put(n,im.resize((w,h),Image.LANCZOS))
mh=Image.open('ph/water_manhole_cover/textures/'+[x for x in os.listdir('ph/water_manhole_cover/textures') if 'diff' in x][0]).convert('RGB');mh.save('v_mh.png')
def manhole(d,w,h):
    d.ellipse((0,0,w-1,h-1),fill='#3c3a37');d.ellipse((w*.03,h*.03,w*.97,h*.97),fill='#57534d');c=w/2
    for r in range(1,9):
        for k in range(r*6):a=k/(r*6)*6.283+r*.2;x,y=c+math.cos(a)*r*w*.05,c+math.sin(a)*r*w*.05;d.rounded_rectangle((x-w*.016,y-w*.016,x+w*.016,y+w*.016),w*.005,fill='#77716a' if (k+r)%2 else '#2f2c29')
    d.ellipse((w*.34,h*.34,w*.66,h*.66),fill='#4a4640',outline='#8a847a',width=6);d.text((c,c),'下水',font=f(G,w*.11),fill='#8a847a',anchor='mm')
pl('manhole',160,160,manhole)
pl('drain',128,64,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#4c4a46'),[d.rounded_rectangle((w*(.05+i*.08),h*.12,w*(.09+i*.08),h*.88),4,fill='#0a0a0a') for i in range(12)]))
def sign(col,txt,shape='o',fg='#fff',bar=False):
    def g(d,w,h):
        if shape=='o':d.ellipse((2,2,w-2,h-2),fill='#fff');d.ellipse((w*.04,h*.04,w*.96,h*.96),fill=col)
        if shape=='r':d.ellipse((2,2,w-2,h-2),fill='#d0101c');d.ellipse((w*.13,h*.13,w*.87,h*.87),fill=col)
        if shape=='v':d.polygon([(2,2),(w-2,2),(w/2,h*.95)],fill='#fff');d.polygon([(w*.07,h*.05),(w*.93,h*.05),(w/2,h*.88)],fill=col)
        if shape=='s':d.rounded_rectangle((2,2,w-2,h-2),w*.08,fill='#fff');d.rounded_rectangle((w*.04,h*.04,w*.96,h*.96),w*.06,fill=col)
        if bar:d.rectangle((w*.16,h*.42,w*.84,h*.58),fill='#fff')
        if txt:
            s=w*.8/max(1.25,len(txt)*.62 if txt.isdigit() else len(txt));d.text((w/2,h*(.3 if shape=='v' else .5)),txt,font=f(G,s*(.75 if shape=='v' else 1)),fill=fg,anchor='mm')
    return g
pl('noentry',96,96,sign('#d0101c','','o',bar=True));pl('sp40',96,96,sign('#fff','40','r','#1030a0'));pl('stop',96,96,sign('#d0101c','止まれ','v'));pl('park',96,96,sign('#1040b0','P','s'))
def nopark(d,w,h):d.ellipse((2,2,w-2,h-2),fill='#d0101c');d.ellipse((w*.12,h*.12,w*.88,h*.88),fill='#1040b0');d.line((w*.2,h*.2,w*.8,h*.8),fill='#d0101c',width=int(w*.1))
pl('nopark',96,96,nopark)
pl('guide',384,160,lambda d,w,h:(d.rounded_rectangle((0,0,w,h),16,fill='#fff'),d.rounded_rectangle((6,6,w-6,h-6),12,fill='#0c3c9c'),d.text((w*.3,h*.3),'新宿',font=f(G,h*.27),fill='#fff',anchor='mm'),d.text((w*.3,h*.52),'Shinjuku',font=f(G,h*.11),fill='#fff',anchor='mm'),d.text((w*.74,h*.3),'渋谷',font=f(G,h*.27),fill='#fff',anchor='mm'),d.text((w*.74,h*.52),'Shibuya',font=f(G,h*.11),fill='#fff',anchor='mm'),d.polygon([(w*.3,h*.64),(w*.25,h*.78),(w*.35,h*.78)],fill='#fff'),d.rectangle((w*.285,h*.76,w*.315,h*.93),fill='#fff'),d.polygon([(w*.84,h*.8),(w*.77,h*.7),(w*.77,h*.9)],fill='#fff'),d.rectangle((w*.64,h*.775,w*.78,h*.825),fill='#fff')))
def bus(d,w,h):d.rectangle((0,0,w,h),fill='#f2f0e8');d.ellipse((w*.08,h*.02,w*.92,h*.36),fill='#e07a10');d.text((w/2,h*.19),'都バス',font=f(G,w*.25),fill='#fff',anchor='mm');d.text((w/2,h*.42),'一丁目',font=f(G,w*.24),fill='#111',anchor='mm');[d.line((w*.1,h*(.52+i*.035),w*.9,h*(.52+i*.035)),fill='#555',width=2) for i in range(12)];d.rectangle((w*.1,h*.5,w*.9,h*.53),fill='#1040a0')
pl('bus',96,192,bus)
def tate(d,t,cx,y,s,p,col):
    for ch in t:
        if ch=='ー':d.rectangle((cx-s*.05,y+s*.12,cx+s*.05,y+s*.88),fill=col)
        else:d.text((cx,y+s/2),ch,font=f(p,s),fill=col,anchor='mm')
        y+=s*1.06
for i,(t,c,k) in enumerate((('大売出し','#d8121c','#fff'),('ラーメン','#d8121c','#ffe11a'),('営業中','#1a3a8a','#fff'),('やきとり','#f4ecd8','#b3121c'),('カラオケ','#ffd21a','#b3121c'))):
    pl(f'nobori{i}',80,320,lambda d,w,h:(d.rectangle((0,0,w,h),fill=c),d.rectangle((w*.06,h*.015,w*.94,h*.985),outline=k,width=4),tate(d,t,w/2,h*.07,h*.86/len(t)*.92 if len(t)>3 else h*.25,G if i%2 else S,k)))
    # lit pavement signs on castors
for i,(t,s_,c,k) in enumerate((('スナック','藍 B1','#2a1848','#ffd9f0'),('麻雀','白龍 3F','#0d6b3c','#fff'),('喫茶','ロマン 2F','#5a2408','#ffe0b0'),('居酒屋','鳥よし','#fff4dc','#b3121c'),('焼肉','大将 2F','#b3121c','#fff'),('BAR','青 B1','#0a1430','#8fd0ff'))):
    pl(f'stand{i}',112,224,lambda d,w,h:(d.rectangle((0,0,w,h),fill=c),d.rectangle((0,h*.72,w,h),fill=k),tate(d,t,w/2,h*.05,min(w*.74,h*.62/len(t)),S if i%2==0 else G,k) if t!='BAR' else d.text((w/2,h*.36),t,font=f(S,w*.4),fill=k,anchor='mm'),d.text((w/2,h*.86),s_,font=f(G,w*.78/len(s_)*1.05),fill=c,anchor='mm')))
def lan(t,c,k):return lambda d,w,h:(d.rectangle((0,0,w,h),fill=c),[d.line((0,j,w,j),fill=k if c!='#c81a10' else '#8a0c08',width=1) for j in range(0,h,16)],[tate(d,t,w*(q+.5)/3,h*.5-len(t)*h*.13,h*.25 if len(t)>1 else h*.4,S,k) for q in range(3)])
pl('lant0',192,96,lan('酒','#c81a10','#120402'));pl('lant1',192,96,lan('祭','#f6ead0','#b3121c'));pl('lant2',192,96,lan('奉納','#f6ead0','#1a1210'))
pl('hoard',256,128,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#e8e6de'),d.rectangle((0,0,w,h*.12),fill='#1a7a48'),d.text((w/2,h*.4),'安全第一',font=f(G,h*.3),fill='#1a7a48',anchor='mm'),d.ellipse((w*.06,h*.28,w*.18,h*.52),fill='#1a7a48'),d.text((w/2,h*.75),'ご迷惑をおかけします 鹿田建設',font=f(G,h*.1),fill='#333',anchor='mm'),[d.line((w*q/8,0,w*q/8,h),fill='#c8c6be',width=3) for q in range(9)]))
def mesh_(d,w,h):
    for i in range(-8,9):d.line((i*w/8,0,i*w/8+w,h),fill=(190,192,190,255),width=7);d.line((i*w/8+w,0,i*w/8,h),fill=(170,172,170,255),width=7)
pl('fence',64,64,mesh_)
def leafs(d,w,h):
    for _ in range(330):
        a=U(0,6.3);r=abs(rnd.gauss(0,.2));x,y=w/2+math.cos(a)*r*w,h/2+math.sin(a)*r*h;s=U(7,13);a=U(0,360);d.pieslice((x-s,y-s,x+s,y+s),a,a+110,fill=rnd.choice(['#e8b820','#d8a010','#f0cc48','#a88020']))
pl('fallen',160,160,leafs)
def litter(d,w,h):
    for _ in range(16):x,y,a,s=U(.1,.9)*w,U(.1,.9)*h,U(0,3.1),U(5,16);c=rnd.choice(['#d8d4c8','#c8c0a8','#a02020','#e8e4dc','#8a8a80','#2a4a8a']);d.polygon([(x+math.cos(a+q)*s*k,y+math.sin(a+q)*s*k) for q,k in((.3,1),(2.8,1),(3.44,1),(5.9,1))],fill=c)
pl('litter',128,128,litter)
def tlight(d,w,h):d.rounded_rectangle((0,0,w,h),h//2,fill='#2c3a34');[d.ellipse((w*(.05+i*.32),h*.14,w*(.05+i*.32)+h*.72,h*.86),fill=c) for i,c in enumerate(('#0fae7a','#c88a10','#c01818'))]
pl('laundry0',96,96,lambda d,w,h:[d.polygon([(x,8),(x+44,8),(x+44+rnd.randrange(-4,4),h-rnd.randrange(10,90)),(x+rnd.randrange(-3,4),h-rnd.randrange(10,90))],fill=c) for x,c in zip(range(4,w-40,48),['#e8e8e4','#8aa4c4','#e4d8c4','#c46a6a'])])
print('atlas used to',cur[1]+cur[2])
AT.save(f'{OUT}/props.webp',quality=84,method=6,alpha_quality=90,exact=True);AT.save('v_atlas.png');h=json.dumps(dict(m=HEAD,r={k:[round(v,5) for v in r] for k,r in RC.items()}),separators=(',',':')).encode();h+=b' '*(-len(h)%4);open(f'{OUT}/props.bin','wb').write(struct.pack('<I',len(h))+h+BIN)
print(os.path.getsize(f'{OUT}/props.webp'),os.path.getsize(f'{OUT}/props.bin'))
