# Sixteen rooms seen through a window, November 1989 (Blender as a module, Cycles). The camera stands one room depth in front of the
# window plane, so the back wall fills the middle half of the picture: the facade shader walks its ray through this box.
#   python rooms.py <outDir> [first] [last]     python rooms.py <outDir> pack <assets dir>
import sys,os,math,random
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);W,H,D=4.,3.,4.
N=['office','office2','meeting','archive','flat','tatami','kitchen','bedroom','bar','snack','restaurant','mahjong','hotel','stairs','salon','school']
def render(a,b):
    import bpy
    R=random.Random()
    for q,name in enumerate(N):
        if not a<=q<b:continue
        R.seed(q+5);bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=110;S.cycles.use_denoising=False
        try:S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE'
        except Exception:pass
        mats={}
        def mat(c,e=0):
            k=(c,e)
            if k not in mats:
                m=bpy.data.materials.new('m');m.use_nodes=True;n=m.node_tree;n.nodes.clear();o=n.nodes.new('ShaderNodeOutputMaterial');s=n.nodes.new('ShaderNodeEmission' if e else 'ShaderNodeBsdfDiffuse');s.inputs[0].default_value=(*c,1)
                if e:s.inputs[1].default_value=e
                n.links.new(s.outputs[0],o.inputs[0]);mats[k]=m
            return mats[k]
        def box(x0,x1,y0,y1,z0,z1,c,e=0): # x along the window, y into the room, z up
            v=[(x,y,z) for y in(y0,y1) for z in(z0,z1) for x in(x0,x1)];me=bpy.data.meshes.new('b');me.from_pydata(v,[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]);me.materials.append(mat(c,e));S.collection.objects.link(bpy.data.objects.new('b',me))
        def ball(x,y,z,r,c,e=0):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,radius=r,location=(x,y,z));bpy.context.object.data.materials.append(mat(c,e))
        def shell(wall,floor,ceil):box(-.1,0,0,D,0,H,wall);box(W,W+.1,0,D,0,H,wall);box(0,W,D,D+.1,0,H,wall);box(0,W,0,D,-.1,0,floor);box(0,W,0,D,H,H+.1,ceil)
        def tubes(k,c=(.86,1,.95),e=9):
            for i in range(k):box(.5,W-.5,.5+i*D/k,.72+i*D/k,H-.07,H-.03,c,e)
        def person(x,y,c,sit=0):
            h=1.2 if sit else 1.62;box(x-.2,x+.2,y-.12,y+.12,.45 if sit else .8,h-.22,c);box(x-.15,x+.15,y-.1,y+.1,0,.8,(.05,.05,.07));ball(x,y,h-.05,.12,(.55,.36,.26));ball(x,y+.03,h+.0,.12,(.02,.018,.015))
        def desk(x,y,w=1.2,c=(.42,.43,.42)):
            box(x,x+w,y,y+.7,.68,.72,c);box(x,x+.4,y,y+.7,0,.68,c)
            for i in range(4):z=R.uniform(.03,.3);u=x+R.random()*(w-.3);box(u,u+.25,y+.1,y+.4,.72,.72+z,(R.choice([.75,.6,.3]),R.choice([.72,.5]),R.choice([.65,.4])))
        def shelf(x0,x1,y0,z1,cols):
            box(x0,x1,y0,y0+.35,0,z1,(.3,.3,.3));z=.1
            while z<z1-.25:
                x=x0+.03
                while x<x1-.08:w=R.uniform(.04,.09);box(x,x+w-.008,y0-.02,y0,z,z+.27,R.choice(cols));x+=w
                z+=.36
        FI=[(.6,.6,.55),(.15,.25,.5),(.5,.12,.1),(.1,.35,.2),(.7,.55,.2),(.1,.1,.12)]
        if name=='office':shell((.62,.62,.58),(.22,.24,.24),(.75,.75,.72));tubes(4);[desk(.3+i*1.7,.5+j*1.3) for i in(0,1) for j in(0,1,2)];[person(.9+1.7*i,1.5+j*1.3,R.choice([(.7,.7,.72),(.12,.13,.2)]),1) for i,j in((0,0),(1,1))];shelf(.2,3.8,3.6,1.7,FI)
        elif name=='office2':shell((.55,.57,.55),(.28,.25,.2),(.75,.75,.72));tubes(3);shelf(.1,1.9,3.6,2.3,FI);box(2.2,3.8,3.55,3.98,0,1.8,(.35,.37,.37));[desk(1+j*.4,.6+j*1.4,1.5) for j in(0,1)];box(1.9,2.05,1.9,2.05,0,H,(.5,.5,.48));person(2.8,2.2,(.7,.7,.72));box(.02,.05,1.2,2.2,1.2,2.1,(.75,.73,.65))
        elif name=='meeting':shell((.58,.5,.4),(.16,.09,.07),(.7,.7,.68));tubes(2,(1,.95,.86));box(.8,3.2,1,3,.7,.76,(.26,.14,.07));[person(.55,1.3+i*.7,(.08,.09,.14),1) for i in range(3)];[person(3.45,1.3+i*.7,(.14,.13,.13),1) for i in range(3)];box(1,3,3.9,3.98,1,2.2,(.8,.8,.76))
        elif name=='archive':shell((.4,.4,.38),(.2,.2,.2),(.5,.5,.5));tubes(2,e=4);shelf(.05,3.95,3.5,2.4,FI);shelf(.05,3.95,1.8,1.4,[(.5,.38,.22),(.45,.33,.2)])
        elif name=='flat':shell((.72,.67,.56),(.42,.27,.14),(.75,.72,.66));ball(2,2,2.55,.32,(1,.86,.62),7);box(.5,2.4,3,3.7,0,.42,(.3,.13,.08));box(.5,2.4,3.6,3.8,.4,.8,(.3,.13,.08));box(2.7,3.7,3.3,3.9,0,.5,(.2,.12,.07));box(2.8,3.6,3.4,3.85,.5,1.1,(.03,.03,.04));box(2.86,3.4,3.38,3.4,.56,1.04,(.4,.6,1),3);person(1.3,2.9,(.5,.2,.2),1);box(1,1.9,3.95,3.98,1.5,2.1,(.2,.4,.5))
        elif name=='tatami':shell((.6,.52,.36),(.44,.43,.2),(.4,.27,.15));ball(2,2,2.4,.3,(1,.8,.52),7);[box(i*1.0+.02,i*1.0+.98,3.9,3.95,.0,1.95,(.82,.78,.66)) for i in range(4)];[box(i-.02,i+.02,0,D,0,.012,(.05,.1,.06)) for i in range(1,4)];box(1.3,2.7,1.5,2.5,.3,.36,(.25,.12,.06));person(1.1,2,(.1,.2,.4),1)
        elif name=='kitchen':shell((.75,.76,.7),(.5,.42,.3),(.78,.78,.74));tubes(1,(.95,1,.95),12);box(.2,3,3.4,3.95,0,.85,(.7,.68,.6));box(.2,3,3.6,3.95,1.6,2.3,(.62,.38,.2));box(3.1,3.8,3.3,3.95,0,1.8,(.8,.82,.8));person(1.4,3.1,(.75,.4,.4))
        elif name=='bedroom':shell((.6,.62,.7),(.3,.24,.2),(.7,.7,.7));ball(3.4,3.4,1,.16,(1,.7,.4),16);box(.4,2.6,2,3.9,0,.5,(.6,.6,.75));box(3.1,3.7,3.2,3.7,0,.7,(.3,.17,.09));box(1.2,2.2,3.94,3.98,1.3,2.2,(.65,.2,.3))
        elif name=='bar':shell((.20,.05,.04),(.07,.03,.03),(.08,.03,.03));box(.2,3.8,2.2,2.6,0,1.05,(.28,.1,.04));[ball(.6+i*.7,2.3,1.95,.09,(1,.45,.16),35) for i in range(5)];[box(.3+i*.12,.38+i*.12,3.8,3.9,1.2+.45*(i%2),1.5+.45*(i%2),R.choice([(.6,.25,.05),(.1,.4,.15),(.7,.6,.3)])) for i in range(28)];box(.2,3.8,3.92,3.96,1.1,1.16,(1,.35,.2),6);[person(.8+i*.9,1.9,(.07,.07,.1),1) for i in range(3)];person(2,3,(.75,.75,.75))
        elif name=='snack':shell((.32,.08,.28),(.2,.03,.08),(.15,.05,.16));box(0,W,3.9,3.95,2.3,2.4,(1,.2,.7),9);box(.05,.12,0,D,2.4,2.48,(.3,.4,1),9);ball(2,2,2.6,.2,(1,.6,.8),9);box(.3,3.7,3.2,3.8,0,.75,(.5,.05,.16));[person(.7+i*.8,3.1,R.choice([(.6,.1,.2),(.1,.1,.15),(.7,.6,.1)]),1) for i in range(4)];box(1.4,2.6,1.8,2.4,.5,.55,(.1,.1,.1))
        elif name=='restaurant':shell((.62,.42,.22),(.25,.12,.07),(.5,.36,.22));[ball(.9+i*1.1,1.2+j*1.4,2.2,.15,(1,.72,.4),14) for i in(0,1,2) for j in(0,1)];[(box(.5+i*1.2,1.3+i*1.2,1+j*1.3,1.7+j*1.3,.7,.75,(.65,.2,.12)),person(.6+i*1.2,1.8+j*1.3,R.choice([(.1,.1,.15),(.6,.55,.5)]),1)) for i in(0,1,2) for j in(0,1)];[box(.3+i*.45,.62+i*.45,3.94,3.97,1.5,2.4,(.85,.8,.65)) for i in range(8)]
        elif name=='mahjong':shell((.5,.52,.42),(.2,.17,.13),(.62,.62,.56));tubes(2,(.9,1,.88),10);[(box(.5+i*1.7,1.4+i*1.7,.8+j*1.5,1.7+j*1.5,.66,.7,(.03,.35,.14)),[person(.45+i*1.7+u,1.25+j*1.5+v,R.choice([(.7,.7,.7),(.1,.12,.2),(.4,.3,.2)]),1) for u,v in((0,0),(1,0),(.5,.55))]) for i in(0,1) for j in(0,1)]
        elif name=='hotel':shell((.6,.48,.34),(.3,.1,.08),(.7,.62,.5));ball(.5,3.5,1.1,.17,(1,.72,.42),22);ball(3.5,3.5,1.1,.17,(1,.72,.42),22);box(.8,3.2,2,3.9,0,.55,(.75,.7,.62));box(.8,3.2,3.85,3.95,.5,1.2,(.24,.11,.05))
        elif name=='stairs':shell((.52,.55,.52),(.3,.3,.3),(.6,.6,.6));tubes(1,(.8,1,.9),9);[box(.3+i*.3,.6+i*.3,2,3.6,0,.17*(i+1),(.4,.41,.4)) for i in range(11)];box(.2,3.8,1.95,2,1,1.05,(.6,.3,.1));box(3.2,3.8,3.95,3.98,1.7,2,(.1,1,.4),4)
        elif name=='salon':shell((.72,.62,.62),(.7,.7,.68),(.8,.78,.76));tubes(3,(1,.95,.92),8);[(box(.4+i*1.2,1.2+i*1.2,3.93,3.97,.9,2.2,(.5,.6,.65)),box(.55+i*1.2,1.05+i*1.2,2.7,3.2,.4,.6,(.4,.05,.08)),person(.8+i*1.2,2.9,(.8,.8,.8),i%2)) for i in range(3)]
        else:shell((.7,.72,.66),(.35,.25,.14),(.76,.76,.72));tubes(4,(.95,1,.94),8);box(.4,3.6,3.93,3.97,.9,2.1,(.04,.16,.09));[desk(.3+i*1.25,.6+j*1.0,.8,(.5,.36,.2)) for i in range(3) for j in range(3)];[person(.7+i*1.25,1.45+j*1.0,R.choice([(.08,.08,.12),(.75,.75,.75)]),1) for i in range(3) for j in range(2)];person(2.9,3.6,(.4,.35,.3))
        w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.03,.06,1)
        cd=bpy.data.cameras.new('c');cam=bpy.data.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam;cam.location=(W/2,-D,H/2);cam.rotation_euler=(math.pi/2,0,0);cd.sensor_fit='HORIZONTAL';cd.angle=2*math.atan(W/2/D);cd.clip_start=D-.02
        S.render.resolution_x=512;S.render.resolution_y=384;S.view_settings.view_transform='Standard';S.view_settings.exposure=0;S.render.image_settings.file_format='PNG';S.render.filepath=f'{OUT}/{q:02d}.png';bpy.ops.render.render(write_still=True);print(q,name,flush=True)
if len(sys.argv)>2 and sys.argv[2]=='pack':
    from PIL import Image
    o=Image.new('RGB',(1024,1024))
    for i in range(16):o.paste(Image.open(f'{OUT}/{i:02d}.png').convert('RGB').resize((256,256),Image.LANCZOS),(i%4*256,i//4*256))
    o.save(sys.argv[3]+'/rooms.webp',quality=80,method=6);print(os.path.getsize(sys.argv[3]+'/rooms.webp'))
else:render(int(sys.argv[2]) if len(sys.argv)>2 else 0,int(sys.argv[3]) if len(sys.argv)>3 else 99)
