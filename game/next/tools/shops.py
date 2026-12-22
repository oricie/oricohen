# Models and path-traces the shop interiors (Blender/Cycles): colour + depth seen from 5 m in front of a 5.0 x 2.89 m opening.
# python shops.py <work dir with ph/ (Poly Haven gltf) and ads/ (posters)> <people.bin> <samples> <scale %> [names]
# x right, y into the shop, z up. The facade plane is y=0.
import bpy,sys,os,math,random,json,struct,colorsys
import numpy as np
from mathutils import Matrix,Vector,Euler
from PIL import Image,ImageDraw,ImageFont
W,PEOPLE,SPP,PCT=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]);only=sys.argv[5].split(',') if len(sys.argv)>5 else None
os.chdir(W);os.makedirs('shop',exist_ok=True);os.makedirs('tmp',exist_ok=True)
FD=os.path.expanduser('~/.fonts/');G=FD+'NotoSansJP_900Black.ttf';GB=FD+'NotoSansJP_700Bold.ttf';S=FD+'NotoSerifJP_900Black.ttf'
rnd=random.Random(1989);U=rnd.uniform
hsv=lambda h,s,v:tuple(int(c*255) for c in colorsys.hsv_to_rgb(h%1,s,v))
def fnt(p,s):return ImageFont.truetype(p,int(s))
def fit(d,t,w,h,p):
    s=h
    while s>7 and d.textlength(t,font=fnt(p,s))>w:s*=.93
    return fnt(p,s)
def tate(d,t,cx,y,s,p,col,lead=1.06):
    f=fnt(p,s)
    for ch in t:
        if ch in 'ー〜':
            im=Image.new('L',(int(s*1.3),)*2,0);ImageDraw.Draw(im).text((s*.65,s*.65),ch,font=f,fill=255,anchor='mm');im=im.rotate(-90);d._image.paste(Image.new('RGB',im.size,col),(int(cx-s*.65),int(y-s*.15)),im)
        elif ch!=' ':d.text((cx,y+s*.5),ch,font=f,fill=col,anchor='mm')
        y+=s*lead
# ---------- packaging and print, one atlas per kind ----------
NAMES={'drug':['カゼピタン','胃腸薬','目薬','ビタミンC','シャンプー','石けん','歯みがき','湿布','のど飴','頭痛錠','洗剤','化粧水','入浴剤','包帯','トニック','ドリンク'],
 'food':['カップ麺','ポテト','せんべい','チョコ','カレー','コーヒー','緑茶','みそ','醤油','クッキー','あめ','のり','ラーメン','スープ','ガム','シリアル'],
 'book':['夜の街','東京','経済学','旅','海の記憶','写真集','映画','英語','料理','歴史','詩集','宇宙','将棋','建築','音楽','地図'],
 'mag':['週刊トウキョウ','MEN\'S CITY','映画通信','CAR LIFE','歌劇','マネー','LADY','山と旅','ゲーム誌','FMステージ','住まい','釣り'],
 'lp':['Blue Hotel','雨の首都高','MIDNIGHT','夏の扉','City Lights','涙の港','KAZE','Bay Side','SUNSET','銀河','Tokyo Rain','白い朝'],
 'elec':['ビデオデッキ','CDラジカセ','ワープロ','電子手帳','ヘッドホン','カメラ','ステレオ','乾電池','テープ','電話機','計算機','ゲーム機']}
def atlas(kind,n=8,px=192):
    im=Image.new('RGB',(n*px,n*px));d=ImageDraw.Draw(im)
    for i in range(n*n):
        x,y=(i%n)*px,(i//n)*px;t=NAMES[kind][rnd.randrange(len(NAMES[kind]))];h=rnd.random();c=Image.new('RGB',(px,px));q=ImageDraw.Draw(c)
        if kind in('drug','food','elec'):
            base=hsv(h,rnd.choice([.05,.75,.85,.6]),rnd.choice([.95,.85,.7]));al=hsv(h+rnd.choice([.5,.12,.6]),.85,.8);q.rectangle((0,0,px,px),fill=base);k=rnd.randrange(4)
            if k==0:q.rectangle((0,px*.55,px,px),fill=al)
            elif k==1:q.polygon([(0,px*.2),(px,0),(px,px*.5),(0,px*.75)],fill=al)
            elif k==2:q.ellipse((px*.12,px*.3,px*.88,px*1.05),fill=al)
            else:q.rectangle((px*.08,px*.08,px*.92,px*.92),outline=al,width=9)
            lum=sum(base)/3;q.text((px/2,px*.27),t,font=fit(q,t,px*.9,px*.3,G),fill='#b3121c' if lum>170 else '#fff',anchor='mm',stroke_width=2,stroke_fill='#fff' if lum>170 else '#222')
            for j in range(4):q.rectangle((px*.2,px*(.66+j*.07),px*U(.5,.8),px*(.68+j*.07)),fill=(240,240,235) if j%2 else (40,40,50))
        elif kind=='book':
            s=rnd.random()<.75;base=hsv(h,rnd.choice([.08,.3,.55,.7]),rnd.choice([.9,.75,.45,.3]));q.rectangle((0,0,px,px),fill=base);col='#f6f0e0' if sum(base)<360 else '#22201e'
            tate(q,t[:4],px/2,px*.1,px*.17,S if s else G,col);q.rectangle((0,px*.86,px,px*.9),fill=hsv(h+.5,.5,.6))
        else:
            ph=rnd.choice(ADS);a=ph.width;cx,cy=rnd.randrange(0,max(1,ph.width//3)),rnd.randrange(0,max(1,ph.height//3));s=min(ph.width-cx,ph.height-cy)
            if rnd.random()<.6:c=ph.crop((cx,cy,cx+s,cy+s)).resize((px,px)).convert('RGB');q=ImageDraw.Draw(c)
            else:
                q.rectangle((0,0,px,px),fill=hsv(h,.6,.7));[q.ellipse((U(-.3,.8)*px,U(0,.8)*px,U(.8,1.3)*px,U(.8,1.4)*px),fill=hsv(h+U(-.1,.15),U(.3,.8),U(.4,.95))) for _ in range(4)]
                q.ellipse((px*.33,px*.32,px*.67,px*.7),fill=(224,186,160));q.pieslice((px*.28,px*.24,px*.72,px*.68),180,360,fill=(24,18,18));q.rounded_rectangle((px*.18,px*.68,px*.82,px*1.2),30,fill=hsv(h+.4,.7,.6))
            q.text((px/2,px*.12),t,font=fit(q,t,px*.9,px*.2,G if kind=='mag' else S),fill=rnd.choice(['#fff','#ffe14a','#ff3a3a']),anchor='mm',stroke_width=2,stroke_fill='#111')
        im.paste(c,(x,y))
    p=f'tmp/{kind}.png';im.save(p);return p
ADS=[Image.open('ads/'+f).convert('RGB') for f in sorted(os.listdir('ads')) if f.startswith('AP')]
def art(name,w,h,fn):
    im=Image.new('RGB',(w,h));d=ImageDraw.Draw(im);d._image=im;fn(d,w,h);p=f'tmp/{name}.png';im.save(p);return p
# ---------- scene kit ----------
MC={}
def mat(col=(.5,.5,.5),rough=.6,metal=0,em=0,img=None,noise=0,trans=0,emi=None):
    k=(col,rough,metal,em,img,noise,trans)
    if k in MC:return MC[k]
    m=bpy.data.materials.new('m');m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*[c**2.2 for c in col],1);b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal;b.inputs['Transmission Weight'].default_value=trans
    if img:
        t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.abspath(img),check_existing=True);t.interpolation='Cubic';nt.links.new(t.outputs[0],b.inputs['Base Color'])
        if em:nt.links.new(t.outputs[0],b.inputs['Emission Color'])
    if em:
        if not img:b.inputs['Emission Color'].default_value=(*[c**2.2 for c in col],1)
        b.inputs['Emission Strength'].default_value=em
    if noise:
        n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=5;n.inputs['Detail'].default_value=8;mx=nt.nodes.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs['Factor'].default_value=noise
        src=b.inputs['Base Color'].links[0].from_socket if img else None;mx.inputs[6].default_value=b.inputs['Base Color'].default_value
        if src:nt.links.new(src,mx.inputs[6])
        nt.links.new(n.outputs[1],mx.inputs[7]);nt.links.new(mx.outputs[2],b.inputs['Base Color']);bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.12;nt.links.new(n.outputs[0],bp.inputs['Height']);nt.links.new(bp.outputs[0],b.inputs['Normal'])
    MC[k]=m;return m
def tiles(c1,c2,s,rough=.25,grout=(.35,.35,.35),rat=1.):
    m=bpy.data.materials.new('t');m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF'];br=nt.nodes.new('ShaderNodeTexBrick');g=nt.nodes.new('ShaderNodeNewGeometry');co=nt.nodes.new('ShaderNodeVectorRotate')
    L=lambda c:(*[v**2.2 for v in c],1);br.inputs['Color1'].default_value=L(c1);br.inputs['Color2'].default_value=L(c2);br.inputs['Mortar'].default_value=L(grout);br.inputs['Scale'].default_value=1/s;br.inputs['Brick Width'].default_value=rat;br.inputs['Row Height'].default_value=1;br.inputs['Mortar Size'].default_value=.02;br.offset=0 if rat==1 else .5
    nt.links.new(g.outputs['Position'],co.inputs['Vector']);nt.links.new(co.outputs[0],br.inputs['Vector']);nt.links.new(br.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=rough;return m,co
def ftile(*a,**k):return tiles(*a,**k)[0]
def wtile(*a,**k):   # for walls facing the camera: map x,z
    m,co=tiles(*a,**k);co.rotation_type='X_AXIS';co.inputs['Angle'].default_value=-math.pi/2;return m
class B:            # many boxes in one mesh; front face takes a cell of an n x n atlas
    def __init__(s,m,n=8):s.v=[];s.f=[];s.u=[];s.m=m;s.n=n;s.sm=False
    def box(s,x,y,z,w,d,h,cell=None,rz=0,rx=0):    # x,y centre, z bottom
        i=len(s.v);R=Euler((rx,0,rz)).to_matrix()
        for a in(-.5,.5):
            for b_ in(-.5,.5):
                for c in(-.5,.5):p=R@Vector((a*w,b_*d,c*h));s.v.append((x+p.x,y+p.y,z+h/2+p.z))
        for k,f in enumerate([(0,4,5,1),(4,6,7,5),(6,2,3,7),(2,0,1,3),(1,5,7,3),(0,2,6,4)]):
            s.f.append(tuple(i+j for j in f))
            if cell is None:s.u+=[(0,0),(1,0),(1,1),(0,1)]
            else:
                n=s.n;cx,cy=cell%n,n-1-cell//n;e=.01
                s.u+=[((cx+e)/n,(cy+e)/n),((cx+1-e)/n,(cy+e)/n),((cx+1-e)/n,(cy+1-e)/n),((cx+e)/n,(cy+1-e)/n)] if k==0 else [((cx+.04)/n,(cy+.5)/n),((cx+.06)/n,(cy+.5)/n),((cx+.06)/n,(cy+.7)/n),((cx+.04)/n,(cy+.7)/n)]
        return s
    def lathe(s,x,y,z,prof,n=14):
        i=len(s.v);s.sm=True
        for r,h in prof:
            for k in range(n):a=k/n*2*math.pi;s.v.append((x+math.cos(a)*r,y+math.sin(a)*r,z+h))
        for j in range(len(prof)-1):
            for k in range(n):q=(k+1)%n;s.f.append((i+j*n+k,i+j*n+q,i+j*n+n+q,i+j*n+n+k));s.u+=[(k/n,j/(len(prof)-1)),((k+1)/n,j/(len(prof)-1)),((k+1)/n,(j+1)/(len(prof)-1)),(k/n,(j+1)/(len(prof)-1))]
        return s
    def done(s,bev=0):
        me=bpy.data.meshes.new('b');me.from_pydata(s.v,[],s.f);u=me.uv_layers.new();u.data.foreach_set('uv',[c for q in s.u for c in q]);me.materials.append(s.m);o=bpy.data.objects.new('b',me);bpy.context.collection.objects.link(o)
        if s.sm:me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
        if bev:b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=2;b.limit_method='ANGLE'
        return o
def box(x,y,z,w,d,h,m,bev=0,rz=0,rx=0):return B(m).box(x,y,z,w,d,h,rz=rz,rx=rx).done(bev)
def pic(x,y,z,w,h,img,em=0,rz=0,rx=0,rough=.4):return B(mat(img=img,em=em,rough=rough),1).box(x,y,z,w,.012,h,0,rz=rz,rx=rx).done()
LIB={}
def model(n,x,y,z,s=1,rz=0,parts=None,h=None,skip=None):
    key=(n,str(parts),str(skip))
    if key not in LIB:
        before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'ph/{n}/{n}.gltf');new=[o for o in bpy.data.objects if o not in before];ms=[o for o in new if o.type=='MESH' and (not parts or any(p in o.name for p in parts)) and not(skip and any(p in o.name for p in skip))]
        bpy.context.view_layer.update();c=bpy.data.collections.new(n);lo=Vector((1e9,)*3);hi=-lo
        for o in ms:
            for q in o.bound_box:w=o.matrix_world@Vector(q);lo=Vector(map(min,lo,w));hi=Vector(map(max,hi,w))
        T=Matrix.Translation(-Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z)))
        for o in ms:mw=o.matrix_world.copy();o.parent=None;o.matrix_world=T@mw;c.objects.link(o)
        for o in new:
            if o not in ms:bpy.data.objects.remove(o)
            else:
                for q in list(o.users_collection):
                    if q!=c:q.objects.unlink(o)
        LIB[key]=(c,hi.z-lo.z)
    c,H=LIB[key];o=bpy.data.objects.new(n,None);o.instance_type='COLLECTION';o.instance_collection=c;k=h/H if h else s;o.matrix_world=Matrix.Translation((x,y,z))@Euler((0,0,rz)).to_matrix().to_4x4()@Matrix.Diagonal((k,k,k,1));bpy.context.collection.objects.link(o);return o
_pb=None
def person(k,x,y,rz,fr=12,suit=(.12,.13,.17),h=1.68,z=0):
    global _pb
    if _pb is None:_pb=open(PEOPLE,'rb').read()
    hl=struct.unpack('<I',_pb[:4])[0];H=json.loads(_pb[4:4+hl])[k];o=4+hl;n,F=H['n'],H['f'];fr=min(fr,F-1)
    P=np.frombuffer(_pb,'<i2',n*F*3,o+H['fr']).reshape(F,n,3)[fr]/1000.;I=np.frombuffer(_pb,'<u2',H['t'],o+H['ix']).reshape(-1,3);C=np.frombuffer(_pb,'u1',n*3,o+H['co']).reshape(n,3)/255.
    s=h/(P[:,1].max()-P[:,1].min());V=np.stack([P[:,0],-P[:,2],P[:,1]-P[:,1].min()],1)*s;me=bpy.data.meshes.new('p');me.from_pydata(V.tolist(),[],I.tolist());a=me.color_attributes.new('c','FLOAT_COLOR','POINT')
    t=V[:,2]/h;fx=-V[:,1]/s;sk=np.array([.78,.6,.5])**2.2;hr=np.array([.05,.04,.04])**2.2;L=np.tile(np.power(np.array(suit),2.2),(n,1))   # dressed by height: hair, face, jacket, trousers, shoes
    hd=t>.865;fc=hd&(t<.955)&(fx>.045);L[hd]=hr;L[fc]=sk;L[(t>.835)&(t<=.865)]=sk;cl=(np.abs(V[:,0])<.045)&(t>.70)&(t<=.835)&(fx>.03);L[cl]=(.7,.7,.68);L[t<.47]=np.power(np.array(suit)*.6+.02,2.2);L[t<.04]=(.01,.01,.01)
    if k in(4,5,6,8,9):L[(t<.26)&(t>.04)]=sk*.7
    L[(np.abs(V[:,0])>.17)&(t<.5)&(t>.42)]=sk
    a.data.foreach_set('color',np.concatenate([L,np.ones((n,1))],1).ravel());me.polygons.foreach_set('use_smooth',[True]*len(me.polygons))
    m=bpy.data.materials.new('p');m.use_nodes=True;nt=m.node_tree;v=nt.nodes.new('ShaderNodeVertexColor');v.layer_name='c';nt.links.new(v.outputs[0],nt.nodes['Principled BSDF'].inputs['Base Color']);nt.nodes['Principled BSDF'].inputs['Roughness'].default_value=.75;me.materials.append(m)
    ob=bpy.data.objects.new('p',me);ob.location=(x,y,z);ob.rotation_euler=(0,0,rz);sd=ob.modifiers.new('s','SUBSURF');sd.levels=sd.render_levels=1;bpy.context.collection.objects.link(ob)
WHITE=(.93,.93,.9);CREAM=(.86,.8,.66);ALU=(.62,.63,.64)
def room(wall,floor,ceil=WHITE,D=4.2,H=2.75,back=None,zf=.12):
    wm=wall if not isinstance(wall,tuple) else mat(wall,.7,noise=.25);fm=floor if not isinstance(floor,tuple) else mat(floor,.35,noise=.3);cm=mat(ceil,.9)
    box(0,D/2,zf-.1,5.0,D,.1,fm);box(0,D/2,H,5.0,D,.05,cm);box(0,D+.05,0,5.2,.1,2.9,back or wm);box(-2.55,D/2,0,.1,D,2.9,wm);box(2.55,D/2,0,.1,D,2.9,wm)
def tubes(xs,ys,H=2.75,col=(.93,1.,.97),e=9,L=1.25,ax='x'):
    for x in xs:
        for y in ys:box(x,y,H-.06,L if ax=='x' else .22,.22 if ax=='x' else L,.05,mat(WHITE,.5));box(x,y,H-.10,L*.96 if ax=='x' else .05,.05 if ax=='x' else L*.96,.035,mat(col,.5,em=e*2.2))
def lamp(x,y,z,p,col=(1,.72,.42),r=.06):
    d=bpy.data.lights.new('l','POINT');d.energy=p;d.color=[c**2.2 for c in col];d.shadow_soft_size=r;o=bpy.data.objects.new('l',d);o.location=(x,y,z);bpy.context.collection.objects.link(o)
def area(x,y,z,p,w,h,col=(1,1,1),rx=0,rz=0):
    d=bpy.data.lights.new('a','AREA');d.energy=p;d.color=[c**2.2 for c in col];d.shape='RECTANGLE';d.size=w;d.size_y=h;o=bpy.data.objects.new('a',d);o.location=(x,y,z);o.rotation_euler=(rx,0,rz);bpy.context.collection.objects.link(o)
def front(kind='slide',m=None,top=2.35,kick=.12,door=0,glass=True):   # shop window framing at the facade plane
    m=m or mat(ALU,.35,.8);k=.05;box(0,.05,2.84,5,.12,.06,m);box(0,.05,top,5,.07,.06,m);box(0,.05,.0,5,.1,kick,m)
    for x in(-2.47,2.47):box(x,.05,0,.07,.12,2.89,m)
    if kind=='slide':
        for x in(-1.25,0,1.25):box(x,.05,0,k,.07,2.89,m)
    if kind=='door':
        for x in(door-.95,door+.95):box(x,.05,0,.07,.08,2.89,m)
        box(door,.05,0,.05,.06,top,m);[box(door+s*.1,0.0,.95,.03,.04,.4,mat((.8,.8,.8),.15,1)) for s in(-1,1)]
    if kind=='wide':
        for x in(-1.66,1.66):box(x,.05,0,k,.07,2.89,m)
def shelf(x,y,w,zs,d=.35,m=None,sides=True,kind='drug',cell=None,hh=(.1,.26),ww=(.05,.16),depth=.9,cards=True,rz=0,face=None,tight=.004):
    m=m or mat((.88,.88,.86),.5);sh=B(m);pk=B(mat(img=PK[kind],rough=.38));cd=B(mat(img=PK['price'],rough=.6),4)
    for i,z in enumerate(zs):
        sh.box(x,y,z-.025,w,d,.025);gap=(zs[i+1]-z-.04) if i+1<len(zs) else .3;a=x-w/2+.02
        while a<x+w/2-.05:
            t=rnd.randrange(64);bw=U(*ww);bh=min(gap-.02,U(*hh));n=max(1,int(U(1,5)))
            for _ in range(n):
                if a+bw>x+w/2-.01:break
                pk.box(a+bw/2,y-d/2+.03+U(0,.02)+d*depth/2,z,bw-tight,d*depth-.05,bh,t if cell is None else cell);a+=bw
            a+=U(0,.012)
        if cards:
            a=x-w/2+.1
            while a<x+w/2-.1:
                if rnd.random()<.6:cd.box(a,y-d/2-.012,z-.055,.11,.005,.07,rnd.randrange(16))
                a+=U(.16,.4)
    if sides:
        for s in(-1,1):sh.box(x+s*w/2,y,0.12,.03,d,zs[-1]+.3-.12)
    return [q.done() for q in(sh,pk,cd) if q.v]
PK={}
def sidewalls(kind,zs,D,y0=.35,**k):  # the same shelving turned along both side walls
    for s in(-1,1):
        L=D-y0;os_=shelf(0,0,L,zs,kind=kind,**k)
        for o in os_:o.rotation_euler=(0,0,-s*math.pi/2);o.location=(s*(2.5-.18),y0+L/2,0)
def strips_(x0,x1,y,z,items,bg='#f3ead2',fg='#1a1210',red=False,w=.13,h=.62,rx=0):
    n=len(items)
    for i,t in enumerate(items):
        t,pr=(t+' ').split(' ')[:2];im=art(f'st_{abs(hash((t,bg)))%99999}',90,430,lambda d,W_,H_:(d.rectangle((0,0,W_,H_),fill=bg),tate(d,t,W_/2,14,min(62,300/len(t)),S,'#b3121c' if red and i%3==0 else fg),tate(d,pr,W_/2,350,34,S,'#b3121c')));pic(x0+(x1-x0)*(i+.5)/n,y,z,w,h,im,rough=.8)
def noren(txt,x,w,z,h,col,fg='#f3ead8',y=.03,n=None):
    n=n or len(txt);hh=int(512*h/(w/n))
    for i in range(n):
        im=art(f'nr{txt}{i}',512,hh,lambda d,W_,H_:(d.rectangle((0,0,W_,H_),fill=col),d.text((W_/2,H_*.52),txt[i] if i<len(txt) else '',font=fnt(S,W_*.72),fill=fg,anchor='mm')));q=pic(x-w/2+(i+.5)*w/n,y+U(-.012,.012),z,w/n*.965,h,im,rough=.95,rz=U(-.06,.06),rx=U(-.05,.05))
    box(x,y,z+h-.01,w+.12,.03,.03,mat((.3,.2,.12),.6))
def lantern(x,y,z,txt='酒',s=1.,col=(.85,.1,.06)):
    im=art('lt'+txt+str(col[0]),512,256,lambda d,W_,H_:(d.rectangle((0,0,W_,H_),fill=tuple(int(c*255) for c in col)),[d.line((0,j,W_,j),fill=tuple(int(c*190) for c in col),width=2) for j in range(0,H_,14)],[d.text((W_*(k+.5)/3,H_/2),txt,font=fnt(S,150 if len(txt)<2 else 80),fill='#160805' if col[1]<.5 else '#b3121c',anchor='mm') for k in range(3)]))
    B(mat(img=im,em=.75,rough=.7)).lathe(x,y,z,[(.10*s,0),(.155*s,.05*s),(.18*s,.14*s),(.185*s,.22*s),(.18*s,.3*s),(.155*s,.39*s),(.10*s,.44*s)],24).done();bk=mat((.03,.03,.03),.5);B(bk).lathe(x,y,z-.03*s,[(.0,0),(.105*s,0),(.105*s,.035*s),(0,.035*s)]).lathe(x,y,z+.435*s,[(0,0),(.105*s,0),(.105*s,.035*s),(0,.035*s)]).done()
def poster(x,y,z,h,i,em=0,rz=0,rx=0):f=sorted(q for q in os.listdir('ads') if q.startswith('AP'));return pic(x,y,z,h/1.414,h,'ads/'+f[i%len(f)],em,rz,rx)
def dish(b,x,y,z,r,c):b.lathe(x,y,z,[(0,.0),(r*.55,.0),(r,.035),(r*.97,.04),(r*.5,.012),(0,.01)],16)
def goods_mound(n,x,y,z,w,d,cnt,s,h=.12):
    for _ in range(cnt):a,b=U(-.5,.5),U(-.5,.5);model(n,x+a*w,y+b*d,z+h*(1-(2*a)**2*.6)*(1-(2*b)**2*.4)-s*.02+U(0,.02),s,U(0,6.3))
def crt(x,y,z,w,img,on=2.4):
    h=w*.78;box(x,y+.2,z,w,.4,h,mat((.035,.035,.04),.4),.012);pic(x-w*.06,y-.005,z+h*.1,w*.76,h*.8,img,em=on,rough=.1);b=B(mat((.4,.4,.42),.4))
    for j in range(5):b.box(x+w*.41,y-.004,z+h*(.2+j*.13),w*.07,.012,.018)
    b.done()
# ---------- the shops ----------
def ramen():
    room(CREAM,(.35,.1,.08),D=3.6,back=wtile((.88,.88,.84),(.8,.8,.76),.11,rough=.2));tubes([-1.2,1.2],[1.1,2.7],col=(1,.93,.78),e=7)
    r=mat((.62,.05,.04),.25);w=mat((.45,.26,.13),.4,noise=.5);box(0,1.55,.12,4.4,.12,.9,r);box(0,1.45,1.02,4.5,.48,.05,w,.01);box(0,1.72,1.3,4.5,.3,.04,w)
    for i in range(6):model('metal_stool_01',-1.95+i*.78,.85,.12,h=.62)
    st=mat((.75,.75,.74),.25,1);box(-.9,2.9,.12,2.2,.65,.85,st,.01);box(1.4,2.95,.12,1.6,.6,.85,st,.01);b=B(st)
    for x in(-1.6,-.85):b.lathe(x,2.85,.97,[(.24,0),(.25,.42),(.27,.43),(.27,.45),(0,.44)],24)
    b.done();model('brass_pot_02',1.1,2.85,.97,1.1);model('brass_pot_01',1.8,2.85,.97,1);box(-1.2,2.95,2.0,2.4,.7,.5,st)
    bowls=B(mat((.75,.12,.08),.2));wh=B(mat((.9,.9,.87),.2))
    for i in range(6):x=-1.95+i*.78+U(-.08,.08);(bowls if i%2 else wh).lathe(x,1.42,1.07,[(.05,0),(.1,.05),(.115,.085),(.105,.082),(.0,.06)],18)
    for k in range(9):
        for j in range(5):wh.lathe(.55+k*.2-(k//5)*0,3.35,1.62+j*.045,[(.05,0),(.09,.04),(.085,.04),(0,.01)],14)
    bowls.done();wh.done();box(1.35,3.38,1.58,2,.3,.03,w);cd=B(mat((.6,.05,.05),.4));yl=B(mat((.95,.85,.3),.4))
    for i in range(5):x=-1.6+i*.78;cd.lathe(x,1.68,1.34,[(.03,0),(.03,.12),(.012,.15),(0,.16)],10);yl.lathe(x+.08,1.68,1.34,[(.025,0),(.025,.1),(0,.11)],10)
    cd.done();yl.done();strips_(-2.3,2.3,3.5,1.98 if False else 2.05,['ラーメン 四百円','チャーシュー麺 六百円','味噌 五百円','塩 四百円','ワンタン 五百円','餃子 三百円','炒飯 五百円','ビール 四百円','冷奴 二百円','メンマ 二百円','ライス 百円','野菜炒め 四百円'],red=True,w=.2,h=.62)
    person(7,.4,2.35,0,12,(.55,.6,.68));person(2,-1.17,.78,math.pi,12,(.16,.17,.22),h=1.4,z=-.02);person(3,1.17,.78,math.pi,12,(.3,.27,.22),h=1.4,z=-.02);front('door',mat((.32,.18,.09),.45,noise=.4),door=-1.3);noren('ラーメン',-1.3,1.7,1.78,.5,'#a01218');lamp(-2,1,2.3,25);lamp(1,1.2,2.4,25)
def izakaya():
    wd=mat((.33,.19,.1),.45,noise=.5);dk=mat((.16,.09,.05),.5,noise=.5);room(wd,(.22,.16,.12),(.3,.2,.12),D=4,H=2.6)
    for x in(-1.9,-.7,.5,1.7):lamp(x,1.2,2.0,16,(1,.62,.3));lantern(x,1.3,1.95,'酒' if x<0 else '串',.75)
    box(.4,2.2,.12,4,.4,.95,dk);box(.4,2.05,1.07,4.1,.55,.05,mat((.55,.34,.17),.3,noise=.5),.01);shelf(.3,3.75,4.2,[1.35,1.8],d=.3,m=dk,kind='food',cards=False,hh=(.01,.02));bt=['alsace','bordeaux','burgundy','champagne']
    gl=[mat((.1,.22,.1),.08),mat((.25,.12,.04),.08),mat((.75,.82,.8),.1),mat((.12,.2,.3),.08)];lab=mat((.92,.9,.82),.7);B_=[B(g) for g in gl];LB=B(lab);RB=B(mat((.7,.08,.06),.6))
    for z in(1.35,1.8):
        for i in range(34):x=-1.7+i*.121;q=B_[rnd.randrange(4)];q.lathe(x,3.7,z,[(.05,0),(.05,.24),(.018,.31),(.018,.37),(0,.37)],12);(LB if rnd.random()<.75 else RB).lathe(x,3.7,z+.06,[(.0515,0),(.0515,.13)],12)
    for q in B_+[LB,RB]:q.done()
    for i in range(5):model('wooden_stool_01',-1.2+i*.8,1.45,.12,h=.62)
    strips_(-2.2,2.2,3.93,2.16 if False else 2.12,['やきとり 百円','もつ煮 三百円','おでん 四百円','刺身 六百円','枝豆 二百円','冷奴 二百円','熱燗 三百円','生ビール 四百円','焼酎 三百円','お新香 二百円'],w=.17,h=.45)
    model('round_wooden_table_01',-1.6,.8,.12,.65);pl=B(mat((.85,.83,.78),.2));[dish(pl,-.9+i*.55,2.0,1.12,.1,0) for i in range(6)];[dish(pl,-1.6+U(-.25,.25),.8+U(-.2,.2),.78,.09,0) for i in range(3)];pl.done();mg=B(mat((.95,.7,.2),.08));[mg.lathe(-.7+i*.8,1.95,1.12,[(.035,0),(.038,.12),(0,.12)],12) for i in range(5)];mg.done()
    person(1,1.1,2.65,.2,12,(.1,.15,.35));person(0,-.4,1.35,math.pi+.2,12,(.13,.14,.18),h=1.45);person(3,.4,1.35,math.pi-.3,12,(.2,.2,.2),h=1.45);front('door',dk,door=.9,top=2.2);noren('やきとり',.9,1.8,1.65,.52,'#1b2f5c');lantern(-1.9,.25,1.3,'酒',1.25)
def record():
    room((.82,.82,.8),ftile((.18,.18,.2),(.75,.75,.74),.4),D=4.2);tubes([-1.3,1.3],[1,2.4,3.6],e=5);lp=mat(img=PK['lp'],rough=.3)
    b=B(lp)
    for r in range(3):
        for i in range(13):b.box(-2.2+i*.365,4.12,1.15+r*.42,.33,.02,.33,rnd.randrange(64),rx=-.06)
    for s in(-1,1):
        for r in range(3):
            for i in range(8):q=B(lp).box(0,0,0,.33,.02,.33,rnd.randrange(64)).done();q.rotation_euler=(0,0,-s*math.pi/2);q.location=(s*2.47,.6+i*.42,1.15+r*.42)
    wd=mat((.62,.45,.27),.5,noise=.4)
    for x,y in((-1.35,1.3),(.1,1.3),(-1.35,2.7),(.1,2.7),(1.6,2.7)):
        box(x,y,.12,1.25,.8,.66,wd);
        for row in(-.2,.2):
            for c in range(3):
                for k in range(14):b.box(x-.4+c*.4,y+row-.15+k*.022,.72,.32,.006,.32,rnd.randrange(64),rx=-.22)
        for c in range(4):box(x-.6+c*.4,y,.75,.015,.8,.16,wd)
    b.done();box(1.75,1.1,.12,.9,.6,.95,mat((.2,.2,.22),.4));model('CashRegister_01',1.75,1.1,1.07,.65,math.pi*0);person(8,1.8,1.65,0,12,(.6,.15,.15));person(4,-.6,.85,math.pi+.4,12,(.55,.5,.4));person(1,.6,2.0,math.pi-.3,12)
    for i,x in enumerate((-2.0,-.95,2.05)):poster(x,.12,1.45,.8,[0,9,0][i]+i)
    ban=art('recb',1024,110,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#d8121c'),d.text((w/2,h/2),'新譜 輸入盤 CD ニューミュージック',font=fnt(G,62),fill='#fff',anchor='mm')));pic(0,3.0,2.4,4.2,.42,ban,em=.8);front('door',door=.55)
def pharmacy():
    room(WHITE,ftile((.9,.9,.88),(.84,.86,.84),.45),D=3.8);tubes([-1.5,0,1.5],[.6,1.7,2.8],e=6);z=[.3,.62,.94,1.26,1.58,1.9];shelf(0,3.6,4.8,z,kind='drug');sidewalls('drug',z,3.4)
    for x in(-1.1,.9):shelf(x,2.0,1.3,[.3,.62,.94,1.2],d=.55,kind='drug');
    pk=B(mat(img=PK['drug'],rough=.4))
    for x,w in((-1.75,1.2),(1.75,1.2)):
        box(x,.45,.12,w,.6,.4,mat((.85,.85,.83),.5))
        for i in range(8):
            for j in range(4):
                for k in range(rnd.randrange(1,4)):pk.box(x-w/2+.09+i*w/8.2,.25+j*.14,.52+k*.12,.13,.12,.115,(i//2*5+k)%64)
    pk.done()
    ys=['激安!','大特価','本日限り','¥198','¥98','2割引','新発売']
    for i in range(7):t=ys[i];im=art('ph'+str(i),256,180,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#ffe11a' if i%2 else '#fff'),d.rectangle((5,5,w-5,h-5),outline='#d8121c',width=9),d.text((w/2,h/2),t,font=fit(d,t,w*.84,h*.6,G),fill='#d8121c',anchor='mm')));pic(-2.1+i*.7,.9+(i%3)*.5,2.05,.5,.35,im,em=.25)
    person(6,.1,2.9,0,12,(.7,.74,.8));person(8,-.2,1.2,math.pi+.5,12,(.6,.2,.22));front('door',mat((.8,.8,.78),.4),door=0,top=2.5)
def pachinko():
    room((.75,.12,.2),ftile((.5,.08,.1),(.55,.1,.12),.5),(.8,.75,.7),D=4.6);tubes([-1.6,0,1.6],[.8,2,3.2],col=(1,.96,.9),e=6)
    im=[]
    for v in range(4):
        def mk(d,w,h,v=v):
            d.rectangle((0,0,w,h),fill=hsv(.05+v*.23,.8,.35));cx=w/2
            for q in range(26,0,-1):d.ellipse((cx-q*w*.017,h*.44-q*h*.0135,cx+q*w*.017,h*.44+q*h*.0135),fill=hsv(v*.27+q*.012,.75,.35+.02*(26-q)))
            for _ in range(170):a,r=U(0,6.3),U(.1,.42);x,y=cx+math.cos(a)*r*w,h*.44+math.sin(a)*r*h*.78;d.ellipse((x-2,y-2,x+2,y+2),fill='#ffe9a0')
            for _ in range(16):a=U(0,6.3);x,y=cx+math.cos(a)*w*.3,h*.44+math.sin(a)*h*.24;d.ellipse((x-9,y-9,x+9,y+9),fill=rnd.choice(['#ff3050','#30e0ff','#fff060','#50ff90']))
            d.rectangle((w*.3,h*.34,w*.7,h*.5),fill='#0a0a18');d.text((cx,h*.42),'777',font=fnt(G,w*.17),fill='#ff4030',anchor='mm');d.rectangle((0,h*.78,w,h),fill='#c8ccd0');d.rectangle((w*.1,h*.83,w*.75,h*.9),fill='#50555a');d.ellipse((w*.78,h*.83,w*.96,h*.93),fill='#24262a');d.rectangle((0,0,w,h*.07),fill='#ffd84a');d.text((cx,h*.035),['フィーバー','大当り','ドラゴン','ビッグ'][v],font=fnt(G,w*.1),fill='#c01020',anchor='mm')
        im.append(art(f'pk{v}',300,470,mk))
    mq=art('pkm',1200,140,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#c01028'),[d.text((w*(i+.5)/4,h*.5),t,font=fnt(G,78),fill='#ffe14a',anchor='mm') for i,t in enumerate(['大当り','777','出玉','大開放'])]));cr=mat((.8,.8,.82),.12,1)
    for s in(-1,1):
        for i in range(7):y=.5+i*.56;q=pic(0,0,0,.52,.82,im[(i+(s>0))%4],em=1.15,rough=.08);q.rotation_euler=(0,0,-s*math.pi/2);q.location=(s*2.2,y,1.0-.0);model('metal_stool_01',s*1.6,y,.12,h=.55)
        box(s*2.36,2.4,.12,.3,4.2,.85,cr);box(s*2.36,2.4,1.86,.3,4.2,.5,mat(img=mq,em=.7))
    for i in range(5):pic(-.96+i*.48 if False else -1.0+i*.5,3.6,1.0,.46,.8,im[i%4],em=1.15,rough=.08)
    box(0,3.75,.12,2.6,.25,.85,cr);box(0,3.75,1.84,2.6,.25,.5,mat(img=mq,em=.7));ban=art('pkb',900,170,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#fff3c0'),d.text((w/2,h/2),'本日 大開放!',font=fnt(G,120),fill='#e01020',anchor='mm')));pic(0,1.4,2.3,2.6,.42,ban,em=1.4)
    for i in range(4):model('metal_stool_01',-.75+i*.5,3.15,.12,h=.55)
    for x,y,r,k in((-1.45,1.05,-1.57,0),(-1.45,2.2,-1.57,3),(1.45,1.6,1.57,1),(1.45,2.7,1.57,2),(.25,3.05,math.pi,0)):person(k,x,y,r,12,(.15+k*.06,.16,.2),h=1.38)
    front('door',mat((.85,.65,.25),.2,1),door=0,top=2.45);bul=B(mat((1,.85,.5),.4,em=9))
    for i in range(34):bul.lathe(-2.4+i*.1455,.0,2.62,[(0,0),(.022,.015),(.022,.03),(0,.045)],8)
    bul.done()
def electronics():
    room((.88,.88,.88),(.5,.5,.52),D=3.6);tubes([-1.5,0,1.5],[.7,1.9,3],e=5);A=['ads/AP_beer.png']+['ads/'+f for f in sorted(os.listdir('ads')) if f.startswith('AW')]
    sh=mat((.2,.2,.22),.4)
    for r in range(4):
        for i in range(6):crt(-2.05+i*.82,3.0,.35+r*.6,.68,A[1+(r*2+i*(1+r%2))%6])
        box(0,3.25,.31+r*.6,4.95,.5,.03,sh)
    for x in(-1.5,1.5):
        box(x,1.0,.12,1.5,.7,.5,mat((.9,.9,.9),.4));
        for i in range(2):model('boombox' if x<0 else 'television_02',x-.38+i*.76,.95,.62,1.,0 if x<0 else math.pi*0)
        for i in range(3):model(['cassette_player','portable_cassette_player','vintage_video_camera'][i],x-.45+i*.45,.72,.62,1.3,U(-.3,.3))
    sidewalls('elec',[.4,.9,1.4,1.9],3.0,ww=(.2,.45),hh=(.2,.4));ys=['大安売','決算','ビデオ','新製品','超特価']
    for i in range(5):t=ys[i];im=art('el'+str(i),160,420,lambda d,w,h:(d.rectangle((0,0,w,h),fill=['#e01020','#ffe11a'][i%2]),tate(d,t,w/2,24,min(118,370/len(t)),G,['#fff','#e01020'][i%2])));pic(-2+i*1.0,1.6,1.98,.27,.7,im,em=.35)
    person(3,.1,1.7,math.pi+.1,12,(.2,.22,.3));person(0,.75,2.3,.4,12,(.1,.2,.45));front('door',door=0,top=2.5)
def conveni():
    room(WHITE,ftile((.92,.92,.9),(.88,.89,.88),.45,rough=.12),D=5);tubes([-1.6,-.3,1.0,2.2],[.7,1.9,3.1,4.3],e=5.5);z=[.3,.62,.94,1.26,1.58]
    for x in(-1.55,-.35,.85):
        shelf(x,1.7,.95,z[:4],d=.6,kind='food');shelf(x,3.0,.95,z[:4],d=.6,kind='food')
    fr=mat((.85,.9,.92),.3,em=1.0);box(-.3,4.9,.12,4.2,.1,2.1,fr);shelf(-.3,4.75,4.2,[.35,.7,1.05,1.4,1.75],d=.3,kind='food',hh=(.18,.28),ww=(.06,.09),cards=False)
    for i in range(8):box(-2.4+i*.6,4.56,.2,.04,.04,2,mat(ALU,.3,1))
    box(1.95,2.3,.12,.7,1.9,.95,mat((.9,.9,.88),.35));model('CashRegister_01',1.95,1.9,1.07,.6,-1.2);person(5,2.3,2.2,-.9,12,(.15,.45,.3));person(1,.25,2.2,2.5,12);mg=B(mat(img=PK['mag'],rough=.25));box(-1.2,.45,.12,2.4,.35,.5,mat((.8,.8,.8),.4))
    for r in range(3):
        for i in range(10):mg.box(-2.3+i*.235,.36+r*.09,.62+r*.24,.21,.012,.28,rnd.randrange(64),rx=-.2)
    mg.done();person(4,-1.6,.95,math.pi*0+.1,12,(.5,.45,.35));front('door',mat((.85,.85,.85),.3),door=.75,top=2.5);bn=art('cv',1400,80,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#0a7a48'),d.rectangle((0,h*.62,w,h*.8),fill='#ff8a1a'),d.text((w/2,h*.32),'酒 たばこ おにぎり 雑誌 年中無休 24時間',font=fnt(G,40),fill='#fff',anchor='mm')));pic(0,.03,2.53,4.85,.29,bn,em=1.4)
def books():
    room((.85,.8,.7),(.42,.3,.2),D=4);tubes([-1.3,1.3],[.8,2,3.2],e=5.5);z=[.3,.62,.94,1.26,1.58,1.9];wd=mat((.42,.27,.15),.5,noise=.4);shelf(0,3.8,4.8,z,m=wd,kind='book',ww=(.018,.045),hh=(.2,.27),cards=False,tight=.001);sidewalls('book',z,3.6,m=wd,ww=(.018,.045),hh=(.2,.27),cards=False,tight=.001)
    for x in(-.95,.95):
        shelf(x,2.45,1.2,z[:4],d=.5,m=wd,kind='book',ww=(.018,.045),hh=(.2,.27),cards=False,tight=.001);box(x,1.3,.12,1.5,.8,.6,wd);b=B(mat(img=PK['mag'],rough=.25))
        for i in range(6):
            for j in range(3):
                h=rnd.randrange(3,12)
                for k in range(h):b.box(x-.6+i*.24+U(-.004,.004),1.02+j*.27,.72+k*.012,.21,.25,.011,(i*7+j*3)%64)
                b.box(x-.6+i*.24,1.02+j*.27+.05,.72+h*.012,.2,.01,.26,(i*7+j*3)%64,rx=-1.1)
        b.done()
    m=B(mat(img=PK['mag'],rough=.25))
    for r in range(4):
        for i in range(20):m.box(-2.3+i*.24,.32+r*.1,.42+r*.24,.215,.012,.28,rnd.randrange(64),rx=-.25)
    m.done();box(0,.5,.12,4.8,.4,.3,wd);person(3,-1.6,.95,0,12,(.18,.18,.2));person(6,-.4,.95,.1,12,(.5,.2,.2));person(0,.6,.95,-.1,12);person(2,1.2,3.1,math.pi,12);front('wide',top=2.5)
def kissa():
    wd=mat((.36,.2,.1),.35,noise=.5);room(wd,(.35,.08,.08),(.55,.42,.3),D=4,H=2.65,back=mat((.45,.26,.14),.5,noise=.4))
    for x,y in((-1.5,1.2),(.1,1.2),(1.6,1.2),(-1.5,2.8),(.1,2.8)):
        lamp(x,y,1.7,9,(1,.66,.36));B(mat((1,.5,.15),.5,em=1.3)).lathe(x,y,1.75,[(.17,0),(.13,.12),(.05,.19),(0,.2)],20).done();box(x,y,1.95,.012,.012,.7,mat((.6,.45,.2),.3,1));B(mat((.25,.13,.07),.2)).lathe(x,y,.12,[(.18,0),(.18,.02),(.03,.04),(.03,.6),(.33,.62),(.33,.65),(0,.65)],28).done()
        v=mat((.42,.05,.08),.9)
        for s in(-1,1):box(x+s*.6,y,.3,.42,.55,.18,v,.05);box(x+s*.82,y,.3,.12,.55,.75,v,.05)
        model('tea_set_01',x-.1,y,.77,1,parts=['cup_small_01','saucer_circular_03']);model('tea_set_01',x+.14,y+.05,.77,1,parts=['cup_small_02','saucer_circular_04'])
    box(1.7,3.2,.12,1.4,.4,.95,wd);shelf(1.6,3.85,1.6,[1.3,1.7],d=.25,m=wd,kind='food',hh=(.05,.08),cards=False);model('potted_plant_01',-2.05,.6,.12,1.1);model('pachira_aquatica_01',2.1,.55,.12,1.1,parts=['_c']);model('ClassicConsole_01',-1.2,3.7,.12,1);person(6,1.7,3.55,0,12,(.9,.9,.88));person(4,-1.0,2.2,2.2,12,(.6,.5,.35))
    gl=mat((.55,.28,.1),.25);front('wide',mat((.3,.17,.09),.4,noise=.4),top=2.25);im=art('ks',900,150,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#3a1a0c'),d.text((w/2,h/2),'珈琲 & 洋菓子',font=fnt(S,100),fill='#e8c070',anchor='mm')));pic(0,.02,2.36,3.0,.4,im,em=.8)
    b=B(mat((.9,.88,.82),.2));[dish(b,-2.0+i*.32,.32,.72,.11,0) for i in range(4)];b.done();box(-1.5,.32,.12,1.5,.35,.6,wd);[model(['carrot_cake','strawberry_chocolate_cake','croissant','carrot_cake'][i],-2.0+i*.32,.32,.74,.75) for i in range(4)];area(-1.5,.2,1.5,12,1.2,.2,(1,.85,.6))
def greengrocer():
    room((.8,.82,.76),(.4,.4,.38),D=3.4);tubes([-1.4,1.4],[2.6],e=6);cr=mat((.62,.47,.3),.7,noise=.4)
    for i in range(9):x=-2.1+i*.52;lamp(x,.75,2.2,7,(1,.8,.5),.05);B(mat((1,.85,.55),.4,em=12)).lathe(x,.75,2.16,[(0,0),(.04,.04),(.03,.09),(0,.1)],12).done();box(x,.75,2.26,.01,.01,.5,mat((.05,.05,.05)))
    it=[('food_apple_01',1),('lemon',1),('food_lime_01',1.1),('yellow_onion',1.1),('sweet_potato',1.6),('food_pears_asian_01',1.5),('bananas',1.1),('food_apple_01',1.05),('food_lychee_01',1.4)]
    for r in range(3):
        for c in range(8):
            x=-2.12+c*.605;y=.45+r*.55;z=.35+r*.27;b=B(cr);b.box(x,y,z,.57,.5,.02);[b.box(x+s*.28,y,z,.02,.5,.12) for s in(-1,1)];[b.box(x,y+s*.25,z,.57,.02,.12) for s in(-1,1)];b.done();n,s=it[(c*2+r*3)%9]
            if n=='bananas':[model(n,x+U(-.15,.15),y+U(-.12,.12),z+.03,1.3,U(0,6),parts=['bunch']) for _ in range(4)]
            else:
                pt=['_a'] if 'pears' in n else None
                for i in range(6):
                    for j in range(5):model(n,x-.23+i*.092,y-.19+j*.09,z+.02+U(0,.012),s,U(0,6),parts=pt)
                for i in range(5):
                    for j in range(4):model(n,x-.18+i*.092,y-.145+j*.09,z+.085+U(0,.012),s,U(0,6),parts=pt)
            t=rnd.choice(['百円','二百円','特売','九八円','甘い!','青森産']);im=art('gg'+t,200,120,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#fbf6e6'),d.text((w/2,h/2),t,font=fit(d,t,w*.9,h*.66,S),fill='#c01018',anchor='mm')));pic(x,y-.26,z+.12,.24,.15,im,rx=-.15)
    box(0,1.0,.12,4.9,1.6,.22,mat((.3,.4,.45),.6));shelf(0,3.2,4.8,[1.3,1.65,2.0],kind='food');person(2,.6,2.4,.1,12,(.15,.3,.55));model('hand_truck',-2.1,2.7,.12)
    for s in(-1,1):box(s*2.47,.05,0,.08,.12,2.89,mat((.5,.5,.5),.5))
def garment(x,y,z,col,w=.42,h=.85,rz=0):
    m=mat(col,.9);b=B(m);n=10;i=len(b.v);R=Matrix.Rotation(rz,3,'Z')
    for r in range(9):
        t=r/8;hw=w*(.5+.12*t if r else .32)
        for k in range(n+1):u=k/n*2-1;p=R@Vector((u*hw,math.sin(u*9+x*7)*.03*t-.05*(1-u*u),0));b.v.append((x+p.x,y+p.y,z+h*(1-t)))
    for r in range(8):
        for k in range(n):q=i+r*(n+1)+k;b.f.append((q,q+1,q+n+2,q+n+1));b.u+=[(0,0)]*4
    b.sm=True;o=b.done();s=o.modifiers.new('s','SOLIDIFY');s.thickness=.05
def boutique():
    room((.93,.91,.88),(.75,.68,.6),D=4,back=mat((.85,.78,.74),.7));sp=mat((.75,.6,.3),.2,1)
    for x in(-1.8,-.6,.6,1.8):
        for y in(.7,2.2):lamp(x,y,2.55,16,(1,.88,.74),.04);B(mat((1,.94,.8),.4,em=14)).lathe(x,y,2.72,[(0,0),(.05,.0),(.05,.03)],14).done()
    C=[(.7,.08,.12),(.1,.12,.35),(.9,.85,.75),(.08,.08,.09),(.85,.65,.2),(.35,.1,.3),(.5,.42,.3),(.15,.35,.3)]
    for s,y in((-1,2.9),(1,2.9),(-1,3.8),(1,3.8)):
        box(s*1.4,y,1.62,1.7,.025,.025,sp);[box(s*1.4+q*.84,y,.12,.025,.025,1.5,sp) for q in(-1,1)]
        for i in range(17):garment(s*1.4-.78+i*.097,y,.72+U(-.05,.05),C[rnd.randrange(8)],.42,.88,rz=1.35)
    for x,c1,h in((-1.75,(.72,.06,.12),1.35),(-.95,(.1,.1,.12),1.3),(1.55,(.85,.78,.6),1.35)):  # shop-window dress forms
        B(mat((.88,.8,.72),.45)).lathe(x,.55,.95,[(.0,0),(.15,.02),(.165,.12),(.115,.3),(.15,.48),(.17,.55),(.06,.63),(.05,.7),(0,.72)],24).done();B(mat(c1,.75)).lathe(x,.55,.52,[(.30,0),(.27,.12),(.18,.42),(.172,.55),(.122,.72),(.16,.9),(.182,.98),(.1,1.05)],32).done();B(mat((.15,.1,.08),.4)).lathe(x,.55,.12,[(.17,0),(.17,.02),(.02,.03),(.02,.85)],16).done()
    box(0,.55,.0,5,1,.12,mat((.9,.88,.85),.3));poster(.35,3.92,1.3,1.1,4);person(5,.3,2.4,.2,12,(.1,.1,.12));person(9,.95,1.8,2.7,12,(.75,.55,.5));front('door',mat((.72,.58,.3),.25,1),door=.4,top=2.4);im=art('bq',900,160,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#f7f2ea'),d.text((w/2,h/2),'WINTER 1989',font=fnt(S,90),fill='#3a1a20',anchor='mm')));pic(-1.4,2.0,2.2,1.4,.25,im,em=.3)
def restaurant():
    wd=mat((.4,.24,.13),.45,noise=.4);room(CREAM,(.4,.2,.15),D=3.6);tubes([-1.2,1.2],[2.2,3.1],col=(1,.92,.76),e=5);box(-.95,.35,.12,3.0,.5,.75,mat((.55,.08,.06),.4));gl=mat(ALU,.3,1);area(-.95,.2,2.05,22,2.8,.3,(1,.95,.85))
    cloth=mat((.9,.88,.8),.8);D=B(mat((.93,.93,.9),.15));BK=B(mat((.06,.05,.05),.15));RD=B(mat((.6,.06,.05),.15))
    for r in range(3):
        z=.87+r*.36;y=.28+r*.1;box(-.95,y+.05,z,2.95,.3,.025,cloth)
        for i in range(9):
            x=-2.25+i*.325;q=[D,BK,RD][(i+r)%3];z2=z+.03;k=(i*3+r)%5
            if k in(0,3):   # noodle and rice bowls, tilted food is convincing enough from the street
                q.lathe(x,y,z2,[(.05,0),(.11,.06),(.12,.085),(.11,.08),(0,.065)],20);B(mat([(.9,.72,.35),(.75,.42,.18)][k//3],.4)).lathe(x,y,z2+.06,[(0,.022),(.06,.02),(.105,.012)],16).done();B(mat((.85,.3,.3) if k else (.2,.5,.15),.4)).box(x+.02,y-.02,z2+.078,.05,.04,.014,rz=.6).box(x-.04,y+.01,z2+.078,.04,.05,.012,rz=.2).done()
            else:
                dish(q,x,y,z2,.13,0);c=[(.75,.4,.12),(.85,.25,.15),(.9,.8,.55)][k%3];b=B(mat(c,.35))
                for j in range(4):b.lathe(x-.05+j%2*.09,y-.03+j//2*.07,z2+.012,[(.045,0),(.05,.02),(.03,.04),(0,.045)],10)
                b.done();B(mat((.25,.55,.15),.5)).lathe(x+.06,y+.05,z2+.012,[(.05,0),(.04,.05),(0,.06)],8).done()
            t=['天丼 八百円','ラーメン 五百円','定食 七百円','カレー 五百円','海老 九百円'][(i+r)%5].split(' ');im=art('rs'+t[0],220,130,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#fbf6e6'),d.text((w/2,h*.33),t[0],font=fnt(S,48),fill='#201410',anchor='mm'),d.text((w/2,h*.74),t[1],font=fnt(S,38),fill='#c01018',anchor='mm')));pic(x,y-.13,z2-.03,.13,.075,im,rx=-.3)
    for q in(D,BK,RD):q.done()
    for x in(-2.45,-.95,.55):box(x,.12,.87,.04,.04,1.35,gl)
    box(-.95,.3,2.2,3.05,.5,.12,wd);box(-.95,.12,.84,3.05,.04,.04,gl);box(-.95,.75,.87,3,.03,1.4,mat((.8,.72,.55),.7));model('round_wooden_table_01',1.7,2.4,.12,.62);model('painted_wooden_chair_01',1.2,2.2,.12,1,1.4);person(9,1.4,1.7,.3,12,(.45,.1,.12));front('none',wd);[box(x,.05,0,.06,.08,2.89,wd) for x in(.62,2.3)];noren('御食事処',1.48,1.6,1.85,.5,'#24406a');lantern(2.2,.2,1.35,'食',1,(.95,.9,.78))
def stairwell():
    wt=wtile((.78,.72,.62),(.72,.66,.56),.1,rat=2.2,rough=.2);room(mat((.8,.74,.64),.35,noise=.2),ftile((.5,.48,.45),(.46,.44,.42),.4),D=4.4,back=wt);tubes([-1.4],[.9,2.2],e=8);tubes([1.3],[1.0,2.6],e=6)
    st=mat((.55,.54,.52),.5,noise=.3)
    for i in range(12):box(-1.35,1.3+i*.27,.12+i*.0,1.5,.28,.18*(i+1),st);box(-1.35,1.17+i*.27,.12+.18*(i+1)-.01,1.5,.03,.015,mat((.15,.15,.15),.6))
    rl=mat((.7,.7,.7),.2,1)
    for x in(-2.05,-.62):o=box(x,2.7,2.1,.04,3.6,.04,rl);o.rotation_euler=(0,0,0);[box(x,1.3+i*.54,.2+i*.36,.025,.025,.9,rl) for i in range(6)]
    box(-.5,2.8,.12,.12,3.2,2.7,mat((.8,.74,.64),.4));dr=mat((.62,.63,.62),.3,.7);box(1.35,4.32,.12,1.1,.06,2.1,dr);box(1.35,4.28,.12,.015,.06,2.1,mat((.1,.1,.1)));box(.55,4.3,1.1,.12,.05,.2,mat((.7,.7,.7),.2,1));B(mat((1,.5,.1),.4,em=8)).lathe(.55,4.27,1.17,[(0,0),(.015,.0),(.015,.02)]).done()
    T=['8F スナック 藍','7F 麻雀 白龍','6F クラブ 夜想曲','5F パブ 赤い鳥','4F 囲碁 将棋','3F 歯科クリニック','2F 喫茶 ロマン','1F ラーメン 一番星'];C=['#7a1a6a','#0d6b3c','#1a1a40','#b3121c','#f4efe2','#ffffff','#7a3a12','#fbd21a']
    for i,t in enumerate(T):im=art('tb%d'%i,560,110,lambda d,w,h:(d.rectangle((0,0,w,h),fill=C[i]),d.text((w*.03,h/2),t[:2],font=fnt(G,56),fill='#fff' if i not in(4,5,7) else '#1a1a1a',anchor='lm'),d.text((w*.6,h/2),t[3:],font=fit(d,t[3:],w*.74,70,S if i%2 else G),fill='#fff' if i not in(4,5,7) else '#1a1a1a',anchor='mm')));pic(.32,.35,.62+(7-i)*.215,1.05,.2,im,em=1.3)
    box(.32,.42,.5,1.15,.12,1.85,mat((.15,.15,.16),.3,.6),.01);mb=B(mat((.6,.62,.62),.3,.7))
    for r in range(4):
        for c in range(2):q=0;mb.box(2.42,1.0+c*.42,.9+r*.24,.1,.4,.22)
    mb.done();model('potted_plant_02',2.0,.6,.12,1);poster(2.1,4.28,1.2,.85,8);person(1,-1.2,1.05,2.9,12);box(0,.05,2.7,5,.12,.19,mat((.25,.25,.26),.4,.6));[box(s*2.44,.05,0,.12,.14,2.89,mat((.3,.3,.32),.4,.6)) for s in(-1,1)];im=art('bn',900,120,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#26282c'),d.text((w/2,h/2),'第二 桜ビル',font=fnt(S,88),fill='#e8d8a0',anchor='mm')));pic(0,.0,2.72,1.2,.16,im,em=.6)
def shutter():
    sm=mat((.58,.6,.6),.45,.5,noise=.6);b=B(sm);n=72
    for i in range(n):b.box(0,.10+(i%2)*.022,.1+i*.0375,4.8,.03,.0375)
    b.done();box(0,.06,.04,4.85,.09,.1,mat((.4,.4,.42),.4,.8));box(0,.05,2.78,5,.2,.11,mat((.45,.46,.47),.4,.7));[box(s*2.45,.05,0,.1,.16,2.89,mat((.4,.4,.42),.4,.8)) for s in(-1,1)];box(0,.05,0,.08,.14,2.8,mat((.45,.45,.46),.4,.8))
    im=art('sh',700,240,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#f6f2e4'),d.text((w/2,h*.36),'本日の営業は終了しました',font=fit(d,'本日の営業は終了しました',w*.9,70,S),fill='#1a1a1a',anchor='mm'),d.text((w/2,h*.74),'十時より 店主',font=fnt(S,44),fill='#1a1a1a',anchor='mm')));pic(-1.2,.075,1.35,.62,.22,im,rough=.9,rx=0);poster(1.0,.078,1.0,.82,6);poster(1.62,.078,1.02,.82,6);poster(2.05,.078,.6,.4,10);area(0,-.7,3.2,60,4,.3,(1,.86,.7),rx=-.5);area(1,-3,2.5,40,3,2,(.8,.7,1),rx=1.3)
def arcade():
    room((.12,.1,.25),(.15,.12,.2),(.2,.18,.3),D=4.6);scr=[]
    def mk(v):
        def f(d,w,h):
            d.rectangle((0,0,w,h),fill=['#04081a','#1a0420','#02140a','#0a1a40'][v])
            if v==0:[d.point((U(0,w),U(0,h)),fill='#fff') for _ in range(200)];[d.polygon([(30+i*36,40+j*34),(46+i*36,40+j*34),(38+i*36,58+j*34)],fill=['#ff4060','#50e0ff','#ffe040'][j%3]) for i in range(8) for j in range(4)];d.polygon([(w/2-14,h-30),(w/2+14,h-30),(w/2,h-60)],fill='#fff')
            if v==1:[d.rectangle((i*20,h-30-abs(math.sin(i))*60,i*20+16,h),fill='#6040c0') for i in range(20)];d.ellipse((w*.6,h*.4,w*.75,h*.7),fill='#ff8040');d.ellipse((w*.25,h*.4,w*.4,h*.7),fill='#40c0ff')
            if v==2:[d.rectangle((40+(i%9)*26,h-24-(i//9)*24,62+(i%9)*26,h-4-(i//9)*24),fill=hsv(rnd.random(),.8,.9)) for i in range(50) if rnd.random()<.7]
            if v==3:d.polygon([(w*.45,h*.5),(w*.55,h*.5),(w,h),(0,h)],fill='#505060');d.rectangle((0,h*.4,w,h*.5),fill='#ff9050');d.rectangle((w*.4,h*.75,w*.6,h*.92),fill='#e01020')
            d.text((8,4),'1UP 08940   HI 50000',font=fnt(G,20),fill='#fff')
        return art(f'ar{v}',320,240,f)
    scr=[mk(v) for v in range(4)]
    def cab(x,y,rz,v):
        parts=[box(0,.3,0,.62,.7,.95,mat([(.75,.12,.15),(.9,.9,.88),(.12,.2,.5),(.1,.1,.12)][v],.35),.02),box(0,.42,.95,.62,.48,.75,mat((.07,.07,.08),.4),.01),pic(0,.15,1.0,.5,.4,scr[v],em=3,rx=-.28,rough=.1),box(0,.05,.9,.62,.35,.05,mat((.2,.2,.22),.4)),pic(0,.16,1.52,.58,.17,art(f'mq{v}',400,120,lambda d,w,h:(d.rectangle((0,0,w,h),fill=hsv(v*.24,.8,.9)),d.text((w/2,h/2),['STAR WING','拳王','ブロック','HIGHWAY'][v],font=fnt(G,60),fill='#fff',anchor='mm'))),em=2.2)]
        R=Matrix.Translation((x,y,.12))@Matrix.Rotation(rz,4,'Z')
        for o in parts:o.matrix_world=R
    for i in range(5):cab(-2.1,.8+i*.75,math.pi/2,i%4);cab(2.1,.8+i*.75,-math.pi/2,(i+2)%4)
    for i in range(4):cab(-1.05+i*.7,3.7,0,(i+1)%4)
    cg=mat((.9,.15,.4),.3);box(.65,.9,.12,.85,.8,.75,cg,.02);box(.65,.9,1.75,.85,.8,.25,mat((1,.8,.2),.3,em=1.5));[box(.65+a*.41,.9+b*.38,.87,.03,.03,.9,mat((.8,.8,.8),.2,1)) for a in(-1,1) for b in(-1,1)];area(.65,.9,1.72,8,.7,.6)
    for _ in range(40):B(mat(tuple(c/255 for c in hsv(rnd.random(),.55,.9)),.95)).lathe(.65+U(-.33,.33),.9+U(-.3,.3),.88+U(0,.12),[(0,0),(.07,.03),(.075,.09),(.05,.14),(0,.16)],10).done()
    for x,c in((-1.5,(1,.2,.5)),(0,(.3,.9,1)),(1.5,(1,.8,.2))):box(x,2.2,2.6,.05,3.4,.05,mat(c,.4,em=16))
    tubes([0],[1.2,2.8],e=2);person(3,-1.35,2.3,-1.57,12);person(8,1.3,1.6,1.4,12,(.6,.2,.3));person(0,-.4,3.1,math.pi,12,(.2,.2,.25));front('door',door=-.55,top=2.45)
def florist():
    room((.85,.87,.82),ftile((.55,.55,.52),(.5,.5,.48),.3),D=3.4);tubes([-1.3,1.3],[.7,2.3],col=(1,.98,.9),e=7);bk=mat((.45,.47,.46),.35,.8);bk2=mat((.15,.3,.2),.5);C=[(.85,.1,.15),(.95,.8,.85),(.98,.85,.2),(.95,.95,.92),(.7,.3,.7),(.98,.5,.15),(.9,.35,.5)]
    fl=[B(mat(c,.8)) for c in C];gr=B(mat((.16,.33,.12),.8))
    for r in range(3):
        for i in range(9):
            x=-2.15+i*.53+U(-.04,.04);y=.4+r*.5;z=.12+r*.26;box(x,y,.0,.5,.45,z,mat((.6,.45,.3),.7,noise=.3));B(bk if i%3 else bk2).lathe(x,y,z,[(.1,0),(.15,.3),(.155,.31),(.14,.29),(0,.27)],18).done();f=fl[(i*3+r*2)%7];kind=(i+r)%2
            for _ in range(26):
                a,q=U(0,6.3),U(0,.2)**1;px,py=x+math.cos(a)*q,y+math.sin(a)*q;h=z+.36+U(.05,.25)-q*.3;gr.box(px*.6+x*.4,py*.6+y*.4,z+.2,.006,.006,h-z-.2,rz=a);s=U(.028,.045)*(1 if kind else .8);f.lathe(px,py,h,[(0,0),(s*.7,s*.25),(s,s*.8),(s*.7,s*1.1),(s*.3,s*.9),(0,s*1.2)],9)
                if rnd.random()<.6:gr.box(px,py,h-.09,.07,.002,.07,rz=U(0,3),rx=U(-.7,.7))
    for q in fl+[gr]:q.done()
    model('potted_plant_01',2.0,2.2,.12,1.3);model('pachira_aquatica_01',-1.9,2.3,.12,1.2,parts=['_d']);model('anthurium_botany_01',.7,2.3,.6,1,parts=['_01_a']);box(.4,2.5,.12,2.2,.5,.8,mat((.75,.7,.6),.5));person(5,.2,2.9,.1,12,(.2,.4,.3));front('door',mat((.2,.32,.24),.4),door=1.2,top=2.5)
def optician():
    room((.92,.92,.94),(.62,.6,.58),D=3.6);tubes([-1.5,0,1.5],[.6,1.8,3],e=5.5);w=mat((.95,.95,.95),.25);gd=mat((.8,.62,.25),.2,1);bk=mat((.06,.06,.07),.3)
    F=[B(gd),B(bk),B(mat((.4,.2,.1),.3))]
    for z in[.75+.17*i for i in range(9)]:
        box(0,3.45,z,4.7,.16,.012,w)
        for i in range(24):
            x=-2.2+i*.19;q=F[rnd.randrange(3)]
            for s in(-1,1):
                for k in range(8):a=k/8*6.283;q.box(x+s*.034+math.cos(a)*.025,3.36,z+.045+math.sin(a)*.02,.02,.006,.005 if abs(math.sin(a))<.5 else .012)
                q.box(x+s*.064,3.42,z+.05,.004,.11,.006)
            q.box(x,3.36,z+.048,.02,.006,.006)
    dial=art('dial',128,128,lambda d,w_,h:(d.ellipse((0,0,w_,h),fill='#f6f4ec'),[d.line((64+math.cos(a)*50,64+math.sin(a)*50,64+math.cos(a)*60,64+math.sin(a)*60),fill='#111',width=5) for a in[k*math.pi/6 for k in range(12)]],d.line((64,64,64,22),fill='#111',width=5),d.line((64,64,96,80),fill='#111',width=7)));DL=B(mat(img=dial,rough=.1),1)
    for r in range(3):
        for i in range(18):x=-2.2+i*.26;z=.62+r*.2;y=.35+r*.16;F[(i+r)%2].lathe(x,y,z,[(.05,0),(.055,.02),(.0,.02)],16);DL.box(x,y-.02,z+.02,.075,.012,.075,0,rx=-.5);F[1].box(x,y+.02,z-.04,.03,.02,.16,rx=-.5)
        box(0,.4+r*.16,.4+r*.2,4.7,.2,.2,mat((.35,.05,.1),.9))
    [q.done() for q in F];DL.done();box(0,.55,.12,4.8,.7,.3,w);area(0,.15,2.2,45,4.4,.2)
    for i in range(7):cl=B(mat(img=dial,rough=.2),1);cl.box(-2.1+i*.7,3.5,2.33,.34,.03,.34,0).done()
    box(1.2,2.4,.12,1.8,.5,.9,mat((.8,.85,.88),.1));person(7,1.2,2.85,.1,12,(.14,.14,.17));person(4,-.8,2.6,2.8,12,(.6,.52,.4));front('door',mat((.75,.6,.3),.2,1),door=-.6,top=2.45)
def lobby():
    room(mat((.62,.56,.5),.18,noise=.5),mat((.55,.52,.5),.08,noise=.5),(.8,.78,.74),D=5.5);tubes([-1.4,1.4],[.8,2.2,3.6],col=(1,.96,.88),e=6);wd=mat((.35,.2,.12),.25,noise=.5);box(.6,3.6,.12,2.4,.5,1.0,wd,.01);box(.6,3.5,1.12,2.6,.7,.05,mat((.2,.2,.2),.1));lft=mat((.7,.68,.62),.2,.9);[box(x,5.45,.12,.95,.06,2.1,lft) for x in(-1.7,-.55)];[box(x,5.41,.12,.012,.05,2.1,bkm) for x in(-1.7,-.55) for bkm in[mat((.05,.05,.05))]];im=art('lb',800,200,lambda d,w,h:(d.rectangle((0,0,w,h),fill='#5a5048'),d.text((w/2,h/2),'三星物産 東京支店',font=fnt(S,84),fill='#f0dca0',anchor='mm')));pic(.9,5.4,1.7,2.2,.5,im,em=.7)
    for x in(-2.0,2.0):model('potted_plant_01',x,.8,.12,1.35)
    model('modern_arm_chair_01',-1.6,2.2,.12,.9,2.6);model('modern_arm_chair_01',-.6,2.6,.12,.9,3.4);person(5,.6,4.0,0,12,(.35,.12,.2));person(0,-.2,1.4,.5,12);person(2,.25,1.55,-2.4,12,(.25,.24,.22));front('door',mat((.7,.55,.28),.2,1),door=0,top=2.4)
ALL=[ramen,izakaya,record,pharmacy,pachinko,electronics,conveni,books,kissa,greengrocer,boutique,restaurant,stairwell,shutter,arcade,florist,optician,lobby]
EXP=dict(pharmacy=-.25,conveni=-.25,electronics=-.1,books=-.1,izakaya=.9,kissa=.5,shutter=.2,arcade=.35,lobby=0)
def prices(d,w,h):
    for i in range(16):x,y=i%4*64,i//4*48;d.rectangle((x,y,x+63,y+47),fill='#fff' if i%3 else '#ffe11a');d.text((x+32,y+24),rnd.choice(['98','198','298','480','¥50','特価']),font=fnt(G,30),fill='#c81018',anchor='mm')
for fn in ALL:
    n=fn.__name__
    if only and n not in only:continue
    rnd.seed(sum(map(ord,n)));bpy.ops.wm.read_factory_settings(use_empty=True);MC.clear();LIB.clear()
    for k in NAMES:PK[k]=atlas(k)
    PK['price']=art('price',256,192,prices)
    sc=bpy.context.scene;w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.25,.22,.4,1);w.node_tree.nodes['Background'].inputs[1].default_value=.18
    fn();area(0,-3.5,3.6,150,7,2.5,(.95,.85,1.),rx=.95);c=bpy.data.cameras.new('c');c.sensor_width=36;c.lens=36;o=bpy.data.objects.new('c',c);o.location=(0,-5,1.445);o.rotation_euler=(math.pi/2,0,0);sc.collection.objects.link(o);sc.camera=o
    r=sc.render;r.engine='CYCLES';cy=sc.cycles;cy.samples=SPP;cy.use_denoising=True;cy.max_bounces=5;cy.diffuse_bounces=3;cy.sample_clamp_indirect=4;cy.adaptive_threshold=.03;r.resolution_x,r.resolution_y,r.resolution_percentage=1024,592,PCT;r.use_persistent_data=False
    sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Punchy';sc.view_settings.exposure=.95+EXP.get(n,.1);sc.view_layers[0].use_pass_z=True;r.image_settings.file_format='OPEN_EXR_MULTILAYER' if False else 'PNG'
    sc.use_nodes=True if hasattr(sc,'use_nodes') else None
    r.filepath=os.path.abspath(f'shop/{n}.png');bpy.ops.render.render(write_still=True)
    # depth by ray casting: exact, no compositor needed, one sample per pixel of a half-size grid
    dg=bpy.context.evaluated_depsgraph_get();w_,h_=512,296;D=np.zeros((h_,w_),np.float32)
    for j in range(h_):
        for i in range(w_):
            d=Vector(((i+.5)/w_*5-2.5,5,(1-(j+.5)/h_)*2.89-1.445));hit,loc,*_=sc.ray_cast(dg,(0,-5,1.445),d.normalized());D[j,i]=max(0,min(6,loc.y)) if hit else 6
    np.save(f'shop/{n}.npy',D);print('done',n,flush=True)
