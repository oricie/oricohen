# THE COVER, layer by layer: the game's own Apache in flight (Cycles) and a fireball (a Cycles volume), to be laid over a street of the game (cover.js) by cover-mix.py.
#   python tools/start/cover.py craft|fire <plate.png> <out.png> <samples> <width>
import sys,os,math,re
D=os.path.dirname(os.path.abspath(__file__));KIND,PLATE,OUT,SAMP,W=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5])
src=open(os.path.join(D,'scene.py')).read();src=src[:src.index('# ------------------------------------------------------------------ the pad')]
src=src.replace('wear=1.0,wet=True','wear=1.0,wet=False')
if KIND=='fire':src=src.replace('ROT=math.radians(52);aircraft()','')
sys.argv=['scene.py',OUT,str(SAMP),str(W)];__file__=os.path.join(D,'scene.py');exec(compile(src,__file__,'exec'))
import bpy;from mathutils import Vector,Euler,Matrix
s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.view_settings.look='AgX - Medium High Contrast';s.cycles.use_denoising=True
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));bpy.context.collection.objects.link(cam);s.camera=cam;cam.data.lens=26
def look(o,a,b):o.location=a;o.rotation_euler=(Vector(b)-Vector(a)).to_track_quat('-Z','Y').to_euler()
def light(kind,at,to,size,col,e):
    l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size,l.size_y=size;l.color=col;l.energy=e;o=bpy.data.objects.new('l',l);bpy.context.collection.objects.link(o);look(o,at,to);return o
if KIND=='craft':
    root=bpy.data.objects.new('root',None);bpy.context.collection.objects.link(root)
    hub=Vector((HUB[0],-HUB[2],HUB[1]+GROUND));sp=bpy.data.objects.new('spin',None);bpy.context.collection.objects.link(sp);sp.location=hub;bpy.context.view_layer.update()
    for o in [o for o in bpy.data.objects if o.type=='MESH']:
        if o.name.startswith('rotor'):o.parent=sp;o.matrix_parent_inverse=sp.matrix_world.inverted()
        else:o.parent=root
    sp.parent=root;sp.rotation_mode='XYZ'
    for f,a in((0,-.17),(2,.17)):sp.rotation_euler=(0,0,a);sp.keyframe_insert('rotation_euler',frame=f)
    s.frame_set(1);s.render.use_motion_blur=True;s.render.motion_blur_shutter=1.0
    root.rotation_euler=Euler((math.radians(-7),math.radians(-15),math.radians(0)),'XYZ')
    look(cam,(-6.1,12.4,-1.0),(-2.35,0,2.0))
    # the city as it stands round the aircraft: in the glass and on the paint
    w=s.world or bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;t=w.node_tree;e=t.nodes.new('ShaderNodeTexEnvironment');e.image=bpy.data.images.load(os.path.abspath(PLATE));bg=t.nodes['Background'];t.links.new(e.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=1.0
    C=(0,1,2)
    light('A',(9,-13,5),C,(9,9),(1,.36,.09),9000)      # the fireball behind, on the right
    light('A',(3,-15,12),C,(8,5),(1,.42,.13),4200)
    light('A',(-9,3,6),C,(1.0,9),(.20,1,.62),900)       # green neon on the left
    light('A',(-8,10,3),C,(1.2,7),(.35,.72,1),620)      # blue in front
    light('A',(8,9,4),C,(1.0,8),(1,.80,.30),520)        # yellow signs on the right
    light('A',(0,4,-9),C,(10,16),(1,.78,.55),420)       # the street below
else:
    look(cam,(-6.1,12.4,-1.0),(-2.35,0,2.0));s.cycles.volume_bounces=1;s.cycles.volume_step_rate=1.0;s.cycles.volume_max_steps=256
    import random;random.seed(4)
    def fire(c,r,seed,heat,dens):
        import bpy
        bpy.ops.mesh.primitive_cube_add(size=2,location=c);o=bpy.context.object;o.scale=(r*1.7,)*3
        m=bpy.data.materials.new('f');m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;L=t.links.new
        def M(op,a,b=0,c=0,cl=False):
            n=N('ShaderNodeMath');n.operation=op;n.use_clamp=cl
            for i,v in enumerate((a,b,c)):
                if isinstance(v,(int,float)):n.inputs[i].default_value=v
                else:L(v,n.inputs[i])
            return n.outputs[0]
        def R(v,a,b,x=0,y=1):
            n=N('ShaderNodeMapRange');n.interpolation_type='SMOOTHSTEP';L(v,n.inputs[0]);[setattr(n.inputs[i+1],'default_value',q) for i,q in enumerate((a,b,x,y))];return n.outputs[0]
        g=N('ShaderNodeTexCoord');sc=N('ShaderNodeVectorMath');sc.operation='SCALE';sc.inputs['Scale'].default_value=1.7;L(g.outputs['Object'],sc.inputs[0]);P=sc.outputs[0]   # in radii
        def noise(sz,det,ro,dist,off):
            mp=N('ShaderNodeMapping');mp.inputs['Location'].default_value=(off,off*.37,off*.71);L(P,mp.inputs[0]);n=N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sz;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=ro;n.inputs['Distortion'].default_value=dist;L(mp.outputs[0],n.inputs['Vector']);return n.outputs['Fac']
        le=N('ShaderNodeVectorMath');le.operation='LENGTH';L(P,le.inputs[0]);d=le.outputs['Value']
        big=noise(1.5,2,.5,.3,seed);cau=M('ABSOLUTE',M('SUBTRACT',noise(3.2,7,.60,.25,seed+9),.5));fine=noise(9,5,.65,.5,seed+20)
        h=M('ADD',d,M('ADD',M('MULTIPLY',M('SUBTRACT',big,.5),-1.5),M('ADD',M('MULTIPLY',cau,-1.5),M('MULTIPLY',M('SUBTRACT',fine,.5),-.35))))   # billows: round outside, sharp creases
        dn=R(h,.72,.58);hot=R(M('ADD',h,M('MULTIPLY',cau,3.4)),.95*heat,.18*heat);hot=M('MULTIPLY',hot,hot)
        v=N('ShaderNodeVolumePrincipled');v.inputs['Color'].default_value=(.10,.085,.075,1);L(M('MULTIPLY',dn,dens/r),v.inputs['Density'])
        bb=N('ShaderNodeBlackbody');L(R(hot,0,1,1100,2700),bb.inputs[0]);L(bb.outputs[0],v.inputs['Emission Color']);L(M('MULTIPLY',M('MULTIPLY',dn,hot),dens/r*7.5),v.inputs['Emission Strength'])
        u=N('ShaderNodeOutputMaterial');L(v.outputs[0],u.inputs['Volume']);o.data.materials.append(m)
    fire((9.5,-17,4.5),6.6,3.1,1.12,22);fire((15.5,-19,10.5),6.2,17.4,.86,20);fire((6.5,-21,13.5),5.0,31.7,.62,17);fire((13,-24,18.5),7.0,44.2,.40,15);fire((3.5,-18,1.5),3.0,52.3,1.05,24)
    light('A',(-12,6,14),(9,-18,8),(8,8),(.35,.6,.9),2600)
s.render.filepath=os.path.abspath(OUT);bpy.ops.render.render(write_still=True)
