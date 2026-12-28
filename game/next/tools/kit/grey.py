# THE LOOK, shared by every piece of kit in the game: matt grey aircraft paint, edges worn to bare metal, dust in the corners, ONE hard slanted strip of light, one orange arc.
# Import it from other Blender tools (bpy 5.3.1):  import grey as G; G.reset(); m=G.paint(); G.strip(...)
# Reference sheet: python3 tools/kit/grey.py <out.png> [samples] [width]
import bpy,sys,math
from mathutils import Vector
PAINT=(.052,.056,.057);DARK=(.022,.023,.024);RED=(.36,.018,.010);ORANGE=(1.0,.17,.008);WHITE=(.80,.79,.75);LAMP=(1.0,.90,.76)   # linear colours
def reset(samples=64,w=1200,h=800,alpha=False,view='AgX',look='AgX - Medium High Contrast'):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';c=s.cycles;c.device='CPU';c.samples=samples;c.use_denoising=True;c.max_bounces=6;c.caustics_reflective=c.caustics_refractive=False
    s.render.resolution_x=w;s.render.resolution_y=h;s.render.resolution_percentage=100;s.render.film_transparent=alpha;s.view_settings.view_transform=view
    try:s.view_settings.look=look
    except Exception:pass
    W=bpy.data.worlds.new('w');s.world=W;W.use_nodes=True;b=W.node_tree.nodes['Background'];b.inputs[0].default_value=(.30,.40,.62,1);b.inputs[1].default_value=.045;return s
def _n(t,k,**a):
    n=t.nodes.new(k)
    for x,v in a.items():setattr(n,x,v)
    return n
def paint(name='grey',col=PAINT,wear=.6,edge=.045,scale=1.0,rough=.62,dust=.35,metal=(.55,.54,.52)):
    """Painted metal. wear 0..1: how far the bare edge reaches. edge: its width in scene units. scale: size of the noise (raise it for small parts)."""
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;L=t.links.new;p=t.nodes['Principled BSDF'];tc=_n(t,'ShaderNodeTexCoord');geo=_n(t,'ShaderNodeNewGeometry')
    bv=_n(t,'ShaderNodeBevel',samples=6);bv.inputs['Radius'].default_value=edge;d=_n(t,'ShaderNodeVectorMath',operation='DOT_PRODUCT');L(bv.outputs[0],d.inputs[0]);L(geo.outputs['Normal'],d.inputs[1])
    inv=_n(t,'ShaderNodeMath',operation='SUBTRACT');inv.inputs[0].default_value=1;L(d.outputs['Value'],inv.inputs[1])
    def noise(s,det=8,r=.62):
        n=_n(t,'ShaderNodeTexNoise');n.inputs['Scale'].default_value=s*scale;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=r;L(tc.outputs['Object'],n.inputs['Vector']);return n.outputs[0]
    # only the outer edges: pointiness keeps the inner corners painted
    pt=_n(t,'ShaderNodeMapRange');L(geo.outputs['Pointiness'],pt.inputs[0]);pt.inputs[1].default_value=.495;pt.inputs[2].default_value=.52
    a=_n(t,'ShaderNodeMath',operation='MULTIPLY');L(inv.outputs[0],a.inputs[0]);a.inputs[1].default_value=9.0
    b=_n(t,'ShaderNodeMath',operation='MULTIPLY_ADD');L(noise(9),b.inputs[0]);b.inputs[1].default_value=1.5;b.inputs[2].default_value=-1.12+wear*.78
    c=_n(t,'ShaderNodeMath',operation='ADD');L(a.outputs[0],c.inputs[0]);L(b.outputs[0],c.inputs[1])
    k=_n(t,'ShaderNodeMapRange');L(c.outputs[0],k.inputs[0]);k.inputs[1].default_value=.46;k.inputs[2].default_value=.54
    g=_n(t,'ShaderNodeMath',operation='MULTIPLY');L(k.outputs[0],g.inputs[0]);st=_n(t,'ShaderNodeMapRange');L(a.outputs[0],st.inputs[0]);st.inputs[1].default_value=.05;st.inputs[2].default_value=.2;L(st.outputs[0],g.inputs[1])
    ao=_n(t,'ShaderNodeAmbientOcclusion',samples=6);ao.inputs['Distance'].default_value=edge*6
    dm=_n(t,'ShaderNodeMapRange');L(ao.outputs['AO'],dm.inputs[0]);dm.inputs[1].default_value=.75;dm.inputs[2].default_value=.25;dm.inputs[4].default_value=dust
    va=_n(t,'ShaderNodeMapRange');L(noise(2.2,4),va.inputs[0]);va.inputs[1].default_value=.3;va.inputs[2].default_value=.7;va.inputs[3].default_value=.86;va.inputs[4].default_value=1.12
    base=_n(t,'ShaderNodeVectorMath',operation='SCALE');base.inputs[0].default_value=col;L(va.outputs[0],base.inputs['Scale'])
    m1=_n(t,'ShaderNodeMix',data_type='RGBA');L(dm.outputs[0],m1.inputs['Factor']);L(base.outputs[0],m1.inputs[6]);m1.inputs[7].default_value=(.20,.185,.155,1)
    m2=_n(t,'ShaderNodeMix',data_type='RGBA');L(g.outputs[0],m2.inputs['Factor']);L(m1.outputs[2],m2.inputs[6]);m2.inputs[7].default_value=(*metal,1);L(m2.outputs[2],p.inputs['Base Color']);L(g.outputs[0],p.inputs['Metallic'])
    r=_n(t,'ShaderNodeMapRange');L(g.outputs[0],r.inputs[0]);r.inputs[3].default_value=rough;r.inputs[4].default_value=.30;L(r.outputs[0],p.inputs['Roughness'])
    # paint has thickness and a fine orange peel
    h=_n(t,'ShaderNodeMath',operation='MULTIPLY_ADD');L(g.outputs[0],h.inputs[0]);h.inputs[1].default_value=-1;L(noise(120,2,.5),h.inputs[2]);bu=_n(t,'ShaderNodeBump');bu.inputs['Strength'].default_value=.22;bu.inputs['Distance'].default_value=edge*.25;L(h.outputs[0],bu.inputs['Height']);L(bu.outputs[0],p.inputs['Normal']);return m
def plain(name,col,rough=.5,metal=0,emit=0,spec=.5):
    m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    if emit:p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=emit
    return m
def glass(name='glass',rough=.02):
    m=bpy.data.materials.new(name);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=_n(t,'ShaderNodeOutputMaterial');x=_n(t,'ShaderNodeMixShader');f=_n(t,'ShaderNodeFresnel');f.inputs[0].default_value=1.45;a=_n(t,'ShaderNodeBsdfTransparent');b=_n(t,'ShaderNodeBsdfGlossy');b.inputs['Roughness'].default_value=rough
    t.links.new(f.outputs[0],x.inputs[0]);t.links.new(a.outputs[0],x.inputs[1]);t.links.new(b.outputs[0],x.inputs[2]);t.links.new(x.outputs[0],o.inputs[0]);return m
def obj(me,name,mat,loc=(0,0,0),rot=(0,0,0)):
    o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=rot
    if mat:me.materials.append(mat)
    return o
def bevel(o,w,seg=3):
    b=o.modifiers.new('b','BEVEL');b.width=w;b.segments=seg;b.limit_method='ANGLE';b.angle_limit=.6
    for p in o.data.polygons:p.use_smooth=True
    n=o.modifiers.new('n','WEIGHTED_NORMAL');n.keep_sharp=True;return o
def box(size,mat,loc=(0,0,0),rot=(0,0,0),bev=.02,name='box'):
    x,y,z=[v/2 for v in size];me=bpy.data.meshes.new(name);me.from_pydata([(a*x,b*y,c*z) for a in(-1,1) for b in(-1,1) for c in(-1,1)],[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]);o=obj(me,name,mat,loc,rot);return bevel(o,bev) if bev else o
def lathe(prof,mat,loc=(0,0,0),rot=(0,0,0),n=96,name='lathe'):
    """prof: list of (radius, z), turned round z."""
    v=[];f=[]
    for r,z in prof:
        for i in range(n):a=2*math.pi*i/n;v.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(prof)-1):
        for i in range(n):f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.validate();o=obj(me,name,mat,loc,rot)
    for p in me.polygons:p.use_smooth=True
    e=o.modifiers.new('e','EDGE_SPLIT');e.split_angle=.6;return o
def arc(r0,r1,a0,a1,z,mat,loc=(0,0,0),n=90,name='arc'):
    """Flat ring segment, degrees clockwise from the top."""
    v=[];f=[]
    for i in range(n+1):
        a=math.radians(90-(a0+(a1-a0)*i/n));c,s=math.cos(a),math.sin(a);v+=[(r0*c,r0*s,z),(r1*c,r1*s,z)]
        if i:f.append((2*i-2,2*i-1,2*i+1,2*i))
    me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);return obj(me,name,mat,loc)
def text(s,size,mat,loc,rot=(0,0,0),font=None,align='CENTER'):
    c=bpy.data.curves.new('t','FONT');c.body=s;c.size=size;c.align_x=align;c.align_y='CENTER';c.extrude=.001
    if font:c.font=bpy.data.fonts.load(font)
    return obj(c,'t',mat,loc,rot)
def screw(loc,r,mat,slot,turn=.5,rot=(0,0,0)):
    a=lathe([(0,r*.42),(r*.72,r*.40),(r*.94,r*.26),(r,0)],mat,loc,rot,n=40,name='screw');b=box((r*1.9,r*.26,r*.12),slot,(loc[0],loc[1],loc[2]+r*.40),(0,0,turn),bev=0,name='slot');return a,b
def toggle(loc,mat,base,tilt=.5,s=1.0):
    q=Vector(loc);lathe([(0,.07*s),(.075*s,.07*s),(.105*s,.05*s),(.105*s,0)],base,loc,n=6,name='nut');lathe([(.028*s,0),(.036*s,.16*s),(.052*s,.25*s),(.046*s,.29*s),(0,.30*s)],mat,(q.x,q.y,q.z+.05*s),(-tilt,0,0),n=40,name='bat')
def strip(target=(0,0,0),dist=6,az=-52,el=38,width=.9,length=9,turn=24,power=900,size=.035,col=LAMP):
    """The one light: a small hard lamp behind a slot, so that a narrow slanted band of light with sharp edges falls on the target. width: of the band on the target."""
    t=Vector(target);a,e=math.radians(az),math.radians(el);d=Vector((math.cos(e)*math.sin(a),-math.cos(e)*math.cos(a),math.sin(e)));l=bpy.data.lights.new('key','SPOT');l.energy=power;l.color=col;l.shadow_soft_size=size/2;l.spot_size=math.radians(100);l.spot_blend=.1
    o=bpy.data.objects.new('key',l);bpy.context.collection.objects.link(o);o.location=t+d*dist;q=(-d).to_track_quat('-Z','Y');o.rotation_euler=q.to_euler()
    k=.45;p=t+d*dist*(1-k*.5);w=width*k*.5;L=length;blk=plain('gobo',(0,0,0),1)
    for s in(-1,1):
        g=box((L*4,L*4,.004),blk,bev=0,name='gobo');from mathutils import Matrix;g.matrix_world=Matrix.Translation(p)@q.to_matrix().to_4x4()@Matrix.Rotation(math.radians(turn),4,'Z')@Matrix.Translation((0,s*(L*2+w/2),0))
        g.visible_camera=g.visible_glossy=g.visible_diffuse=g.visible_transmission=False
    return o
def camera(loc,target,lens=60,ortho=None):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler();c.lens=lens
    if ortho:c.type='ORTHO';c.ortho_scale=ortho
    bpy.context.scene.camera=o;return o
def dial(loc,r,name,val,arc_to,mats,font=None,marks=10,a0=-130,a1=130,live=True):
    """The round dial of the game: deep black face, white figures, ONE orange arc from the start of the scale to the value."""
    P,B,W,O,GL,M=mats;x,y,z=loc
    lathe([(r*1.20,0),(r*1.20,r*.12),(r*1.14,r*.17),(r*1.03,r*.17),(r*.98,r*.12),(r*.98,-r*.16)],P,loc,n=128,name='bezel');lathe([(0,0),(r,0)],B,(x,y,z-r*.10),name='face');lathe([(r*1.20,-r*.02),(r*1.20,-r*.3)],P,loc,n=128)
    for i in range(marks*2+1):
        a=math.radians(90-(a0+(a1-a0)*i/(marks*2)));L=r*(.13 if i%2==0 else .07);box((L,r*(.022 if i%2==0 else .012),.002),W,(x+math.cos(a)*(r*.90-L/2),y+math.sin(a)*(r*.90-L/2),z-r*.095),(0,0,a),bev=0)
    if not live:return   # needle, arc, figures and glass are drawn by the game
    arc(r*.62,r*.70,a0,a0+(a1-a0)*arc_to,z-r*.093,O,(x,y,0));a=math.radians(90-(a0+(a1-a0)*arc_to));box((r*.66,r*.030,r*.02),W,(x+math.cos(a)*r*.33,y+math.sin(a)*r*.33,z-r*.05),(0,0,a),bev=0);lathe([(0,r*.05),(r*.09,r*.045),(r*.11,0)],P,(x,y,z-r*.05),n=48)
    text(name,r*.15,W,(x,y-r*.72,z-r*.09),font=font);text(val,r*.30,W,(x,y-r*.42,z-r*.09),font=font);lathe([(0,r*.10),(r*.6,r*.07),(r*.99,0)],GL,(x,y,z+r*.02),name='glass')
if __name__=='__main__':
    out=sys.argv[1];n=int(sys.argv[2]) if len(sys.argv)>2 else 48;w=int(sys.argv[3]) if len(sys.argv)>3 else 1200;s=reset(n,w,int(w*.58))
    P=paint();B=plain('face',(.004,.004,.0045),.75);W=plain('white',WHITE,.6);O=plain('orange',ORANGE,.5,emit=.55);GL=glass();M=paint('metal',(.30,.30,.29),.9,.02,3,.4);D=paint('dark',DARK,.6);R=paint('red',RED,.6,.02,2);slot=plain('slot',(.004,.004,.004),.9)
    f=sys.argv[4] if len(sys.argv)>4 else None
    box((5.4,2.7,.16),P,(0,0,-.08),bev=.035);box((5.9,3.3,.3),D,(0,0,-.34),bev=.03);dial((-1.62,.12,.12),.82,'SPEED','96',.55,(P,B,W,O,GL,M),f);dial((.42,.12,.12),.82,'HEIGHT','240',.32,(P,B,W,O,GL,M),f)
    for x in(-2.55,2.55):
        for y in(-1.2,1.2):screw((x,y,0),.085,M,slot,x*1.7+y)
    for i,(t,k) in enumerate((('GUN',.5),('RKT',-.5),('HF',-.5))):y=.72-i*.62;toggle((1.92,y,0),M,M,k);text(t,.15,W,(2.27,y,.003),font=f)
    box((.36,.62,.10),R,(1.92,-1.02,.12),(.0,0,0),bev=.03) if 0 else None
    strip((-.2,.1,0),width=1.5,power=7000);camera((.35,-4.6,7.6),(0,-.05,0),48);s.render.filepath=out;bpy.ops.render.render(write_still=True)
