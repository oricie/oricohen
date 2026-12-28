# THE COVER, layer by layer: the game's own Apache in flight (Cycles) and a fireball (the gas of fireball.py, a Cycles volume), seen by the camera of the street plate (cover.js); cover-mix.py lays them together.
#   python tools/start/cover.py craft|fire|both <plate.png> <out.png> <samples> <width> [balls]
# The frame: camera at the origin, looks along +y, the road 14 m below; lens and tilt as in the plate (fov 46, up 3.2 deg, roll).
import sys,os,math,json
D=os.path.dirname(os.path.abspath(__file__));KIND,PLATE,OUT,SAMP,W=sys.argv[1],sys.argv[2],sys.argv[3],int(sys.argv[4]),int(sys.argv[5]);BALL=sys.argv[6] if len(sys.argv)>6 else ''
ROLL=float(os.environ.get('ROLL','4'));FOV=46;UP=3.2
src=open(os.path.join(D,'scene.py')).read();src=src[:src.index('# ------------------------------------------------------------------ the pad')]
src=src.replace('wear=1.0,wet=True','wear=1.0,wet=False')
if KIND=='fire':src=src.replace('ROT=math.radians(52);aircraft()','')
sys.argv=['scene.py',OUT,str(SAMP),str(W)];__file__=os.path.join(D,'scene.py');exec(compile(src,__file__,'exec'))
import bpy;from mathutils import Vector,Euler,Matrix
from bpy_extras.object_utils import world_to_camera_view as wc
s.render.threads_mode='FIXED';s.render.threads=3;s.render.film_transparent=True;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.render.image_settings.color_depth='16';s.view_settings.look='AgX - Medium High Contrast';s.cycles.use_denoising=True
link=bpy.context.collection.objects.link;rad=math.radians
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));link(cam);s.camera=cam;cam.data.sensor_width=36;cam.data.lens=36*9/16/2/math.tan(rad(FOV/2));cam.data.clip_end=500
cam.matrix_world=Matrix.Rotation(rad(90+UP),4,'X')@Matrix.Rotation(rad(ROLL),4,'Z')
def look(o,a,b):o.location=a;o.rotation_euler=(Vector(b)-Vector(a)).to_track_quat('-Z','Y').to_euler()
def light(at,to,size,col,e):
    l=bpy.data.lights.new('l','AREA');l.shape='RECTANGLE';l.size,l.size_y=size;l.color=col;l.energy=e;o=bpy.data.objects.new('l',l);link(o);look(o,at,to);return o
class Net:   # a few words for volume shaders
    def __init__(q,name):q.m=bpy.data.materials.new(name);q.m.use_nodes=True;q.t=q.m.node_tree;q.t.nodes.clear()
    def N(q,k,**a):
        n=q.t.nodes.new(k);[setattr(n,i,v) for i,v in a.items()];return n
    def put(q,v,i):
        if isinstance(v,(int,float)):i.default_value=v
        else:q.t.links.new(v,i)
    def M(q,op,a,b=0,cl=False):n=q.N('ShaderNodeMath',operation=op,use_clamp=cl);q.put(a,n.inputs[0]);q.put(b,n.inputs[1]);return n.outputs[0]
    def R(q,v,a,b,x=0,y=1):n=q.N('ShaderNodeMapRange');[q.put(p,n.inputs[i]) for i,p in enumerate((v,a,b,x,y))];return n.outputs[0]
    def out(q,o,where='Volume'):q.t.links.new(o,q.N('ShaderNodeOutputMaterial').inputs[where]);return q.m
info={}
AT=Vector([float(v) for v in os.environ.get('AT','4.3,12.6,2.0').split(',')])      # where the hub hangs
if KIND in('craft','both'):
    root=bpy.data.objects.new('root',None);link(root)
    hub=Vector((0,-HUB[2],HUB[1]+GROUND));tl=Vector((TAIL[0],-TAIL[2],TAIL[1]+GROUND))
    def spin(name,c):
        e=bpy.data.objects.new(name,None);link(e);e.location=c;e.rotation_mode='XYZ';bpy.context.view_layer.update()
        for o in [o for o in bpy.data.objects if o.type=='MESH' and o.name.startswith(name[5:])]:o.parent=e;o.matrix_parent_inverse=e.matrix_world.inverted()
        return e
    sp,st=spin('spin-rotor',hub),spin('spin-tail',tl)
    for o in bpy.data.objects:
        if o.type=='MESH' and o.parent is None:o.parent=root
    sp.parent=st.parent=root
    for f,a in((0,-1),(2,1)):
        sp.rotation_euler=(0,0,a*.26);sp.keyframe_insert('rotation_euler',frame=f);st.rotation_euler=(a*.9,0,0);st.keyframe_insert('rotation_euler',frame=f)
    s.frame_set(1);s.render.use_motion_blur=True;s.render.motion_blur_shutter=1.0
    yaw,nose,bank=[float(v) for v in os.environ.get('POSE','147,-9,-20').split(',')]
    root.rotation_mode='YXZ';root.rotation_euler=Euler((rad(nose),rad(bank),rad(yaw)),'YXZ');bpy.context.view_layer.update();root.location=AT-root.matrix_world.to_3x3()@hub;bpy.context.view_layer.update();T=root.matrix_world.copy()
    # the missile that has just left the near wing, its flame and its trail
    a0=T@Vector((2.35,1.0,1.55));d=(T.to_3x3()@Vector((.05,1,.02))).normalized();fly=float(os.environ.get('FLY','3.7'));tip=a0+d*fly
    qt=d.to_track_quat('Z','Y').to_euler()
    def cone(r1,r2,l,at,mat):
        bpy.ops.mesh.primitive_cone_add(vertices=40,radius1=r1,radius2=r2,depth=l,location=at,rotation=qt);o=bpy.context.object;o.data.materials.append(mat);[setattr(p,'use_smooth',True) for p in o.data.polygons];return o
    dark=flat('mis',(.035,.04,.03),.45);cone(.089,.089,1.25,tip,dark);cone(.089,.03,.30,tip+d*.77,flat('mis2',(.02,.02,.02),.2))
    for k in range(4):
        bpy.ops.mesh.primitive_cube_add(size=1,location=tip-d*.5,rotation=qt);o=bpy.context.object;o.scale=(.33 if k%2 else .012,.012 if k%2 else .33,.22);o.data.materials.append(dark)
    q=Net('flame');co=q.N('ShaderNodeTexCoord').outputs['Object'];xs=q.N('ShaderNodeSeparateXYZ');q.put(co,xs.inputs[0]);e=q.N('ShaderNodeVolumePrincipled');e.inputs['Density'].default_value=0;e.inputs['Emission Color'].default_value=(1,.55,.22,1);q.put(q.M('MULTIPLY',q.R(xs.outputs[2],-.9,.9,0,1),260),e.inputs['Emission Strength']);cone(.015,.10,1.7,tip-d*1.5,q.out(e.outputs[0]))
    q=Net('trail');co=q.N('ShaderNodeTexCoord').outputs['Object'];xs=q.N('ShaderNodeSeparateXYZ');q.put(co,xs.inputs[0]);n=q.N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=3.6;n.inputs['Detail'].default_value=6;n.inputs['Roughness'].default_value=.62;q.put(co,n.inputs['Vector'])
    rr=q.M('SQRT',q.M('ADD',q.M('MULTIPLY',xs.outputs[0],xs.outputs[0]),q.M('MULTIPLY',xs.outputs[1],xs.outputs[1])));L=fly+3.4;w=q.R(xs.outputs[2],-L/2,L/2,.46,.07)
    dn=q.R(q.M('ADD',q.M('DIVIDE',rr,w),q.M('MULTIPLY',q.M('SUBTRACT',n.outputs[0],.5),2.6)),1.0,.35);dn=q.M('MULTIPLY',dn,q.R(xs.outputs[2],-L/2,L/2-1,1.6,8));e=q.N('ShaderNodeVolumePrincipled');e.inputs['Color'].default_value=(.82,.82,.84,1);q.put(dn,e.inputs['Density']);cone(1.1,.30,L,tip-d*(L/2+1.15),q.out(e.outputs[0]))
    l=bpy.data.lights.new('mf','POINT');l.energy=900;l.color=(1,.6,.28);l.shadow_soft_size=.15;o=bpy.data.objects.new('mf',l);link(o);o.location=tip-d*1.3
    # the city in the glass and on the paint, then the lights of the scene
    w=s.world or bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;t=w.node_tree;e=t.nodes.new('ShaderNodeTexEnvironment');e.image=bpy.data.images.load(os.path.abspath(PLATE));bg=t.nodes.get('Background') or t.nodes.new('ShaderNodeBackground');t.links.new(e.outputs[0],bg.inputs[0]);bg.inputs[1].default_value=1.1;s.view_settings.exposure=0
    A=AT-Vector((0,0,1.5))
    light((17,33,3),A,(12,14),(1,.36,.09),19000)      # the fire, behind on the right
    light((9,30,13),A,(10,6),(1,.42,.13),6000)
    light((17,10,-2),A,(3,9),(1,.42,.14),700)        # and from the wall it lights on the right
    light((-9,17,4),A,(2,10),(.10,1,.70),2600)        # green neon on the left
    light((-5,2,7),A,(3,9),(.30,.62,1),4600)          # blue white in front
    light((4,15,-12),A,(12,18),(1,.78,.55),500)       # the street below
    pt=lambda v:(lambda q:[round(100*q.x,2),round(100-100*q.y,2),round(q.z,1)])(wc(s,cam,v))
    b=stand(BEACON)[0];info.update(beacon=pt(T@Vector((b[0],-b[2],b[1]+GROUND))),missile=pt(tip),nozzle=pt(tip-d*.7),nose=pt(T@Vector((0,5,1.4))),hub=pt(AT),wing=pt(a0))
if KIND in('fire','both') and BALL:
    s.cycles.volume_bounces=2;s.cycles.volume_max_steps=512
    # each ball: file:x,y,z,size,turn:density,power,heat,cut
    for one in BALL.split(';'):
      fi,pos,mix=one.split(':');B=[float(x) for x in pos.split(',')];k,power,hot,cut=[float(x) for x in mix.split(',')]
      bpy.ops.object.volume_import(filepath=os.path.abspath(fi));v=bpy.context.object
      v.rotation_euler=(0,0,rad(B[4]));v.scale=(B[3],)*3;v.location=Vector((B[0],B[1],B[2]))-Matrix.Rotation(rad(B[4]),3,'Z')@Vector((B[3]/2,B[3]/2,0))
      q=Net('gas');de=q.N('ShaderNodeAttribute',attribute_name='density').outputs['Fac'];he=q.N('ShaderNodeAttribute',attribute_name='heat').outputs['Fac']
      e=q.N('ShaderNodeVolumePrincipled');e.inputs['Color'].default_value=(.16,.14,.13,1);e.inputs['Density Attribute'].default_value='';q.put(q.M('MULTIPLY',de,k),e.inputs['Density'])
      # finer folds than the grid can hold: two noises that eat into the heat, and the thin outer gas already cold and black
      co=q.N('ShaderNodeTexCoord').outputs['Object']
      def noise(sc,dt,o):
          n=q.N('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=dt;n.inputs['Roughness'].default_value=.62;n.inputs['Distortion'].default_value=.7;mp=q.N('ShaderNodeMapping');mp.inputs['Location'].default_value=(o,o,o);q.put(co,mp.inputs[0]);q.put(mp.outputs[0],n.inputs['Vector']);return n.outputs[0]
      ab=q.M('ABSOLUTE',q.M('SUBTRACT',noise(15,6,3.1),.5));crease=q.R(ab,0,.16)
      h2=q.M('MAXIMUM',q.M('SUBTRACT',he,q.M('MULTIPLY',q.M('SUBTRACT',1.25,crease),cut)),0);h2=q.M('MULTIPLY',h2,q.R(de,.15,.75))
      q.put(q.M('MULTIPLY',q.M('MULTIPLY',de,k),q.R(crease,0,1,1.5,.8)),e.inputs['Density'])
      bb=q.N('ShaderNodeBlackbody');q.put(q.R(h2,0,.55,1050,2500),bb.inputs[0]);q.put(bb.outputs[0],e.inputs['Emission Color']);q.put(q.M('MULTIPLY',q.M('POWER',h2,power),9*hot),e.inputs['Emission Strength'])
      v.data.materials.clear();v.data.materials.append(q.out(e.outputs[0]))
    # the fronts of the houses on the right hide what is behind them
    me=bpy.data.meshes.new('wall');f=lambda y:.159*y+15.3;me.from_pydata([(f(3),3,-40),(f(160),160,-40),(f(160),160,60),(f(3),3,60)],[],[(0,1,2,3)]);o=bpy.data.objects.new('wall',me);link(o);o.is_holdout=True;me.materials.append(flat('wall',(.2,.2,.2),.8))
    if KIND=='fire':light((-20,20,14),(15,46,0),(14,14),(.45,.7,1),9000);light((15,46,-13),(15,46,10),(14,14),(1,.45,.15),2500);light((-14,38,20),(12,56,14),(10,10),(.35,.6,1),18000)
json.dump(info,open(OUT.rsplit('.',1)[0]+'.json','w'));print(info)
if KIND=='fire':s.render.image_settings.file_format='OPEN_EXR';OUT=OUT.rsplit('.',1)[0]+'.exr'
s.render.filepath=os.path.abspath(OUT);bpy.ops.render.render(write_still=True)
if KIND=='fire':   # scene light as numbers, for the grade in cover-mix.py
    im=bpy.data.images.load(os.path.abspath(OUT));im.alpha_mode='PREMUL';a=np.empty(len(im.pixels),np.float32);im.pixels.foreach_get(a);np.save(OUT[:-4]+'.npy',a.reshape(im.size[1],im.size[0],4)[::-1].astype(np.float16));os.remove(OUT)
