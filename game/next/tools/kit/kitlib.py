# Shared bench for the kit stills: one Blender unit is 100 css pixels, x right, y down on the sheet, z up to the lens.
import bpy,math,random,glob,sys
from mathutils import Vector as V
def fresh(seed=5):
    random.seed(seed);bpy.ops.wm.read_factory_settings(use_empty=True);return bpy.context.scene
P=lambda x,y,z=0:V((x/100,-y/100,z/100))
link=lambda o:(bpy.context.scene.collection.objects.link(o),o)[1]
def img(p,data=False):
    i=bpy.data.images.load(p,check_existing=True)
    if data:i.colorspace_settings.name='Non-Color'
    return i
# paint/plastic/metal with noise relief, scratches, and paint worn off at the edges (difference of a bevelled and the true normal)
def mat(n,col=(.5,.5,.5),ro=.5,me=0,wear=0,wcol=(.42,.42,.40),bump=0,bs=60,tex=None,ts=1.,nor=None,ns=.4,coat=0,emit=None,es=0,alpha=1,trans=0,sheen=0,grime=0,mapping='Object',mul=1.):
    m=bpy.data.materials.new(n);m.use_nodes=True;t=m.node_tree;N=t.nodes;b=N['Principled BSDF'];k=t.links.new
    b.inputs['Roughness'].default_value=ro;b.inputs['Metallic'].default_value=me;b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=.12;b.inputs['Sheen Weight'].default_value=sheen;b.inputs['Alpha'].default_value=alpha;b.inputs['Transmission Weight'].default_value=trans
    if emit:b.inputs['Emission Color'].default_value=(*emit,1);b.inputs['Emission Strength'].default_value=es
    co=N.new('ShaderNodeTexCoord').outputs[mapping];c=N.new('ShaderNodeRGB');c.outputs[0].default_value=(*col,1);C=c.outputs[0]
    if tex:
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(ts,)*3;k(co,mp.inputs[0]);i=N.new('ShaderNodeTexImage');i.image=img(tex);i.projection='BOX' if mapping=='Object' else 'FLAT';k(mp.outputs[0],i.inputs[0]);x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;k(i.outputs[0],x.inputs[6]);x.inputs[7].default_value=(*[q*mul for q in col],1);C=x.outputs[2]
    if grime:
        q=N.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=2.6;q.inputs['Detail'].default_value=8;k(co,q.inputs['Vector']);r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=.35;r.inputs[2].default_value=.75;r.inputs[3].default_value=1;r.inputs[4].default_value=1-grime;k(q.outputs[0],r.inputs[0]);x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;k(C,x.inputs[6]);k(r.outputs[0],x.inputs[7]);C=x.outputs[2]
    if wear:
        bv=N.new('ShaderNodeBevel');bv.inputs[0].default_value=.018;bv.samples=6;ge=N.new('ShaderNodeNewGeometry');d=N.new('ShaderNodeVectorMath');d.operation='DOT_PRODUCT';k(bv.outputs[0],d.inputs[0]);k(ge.outputs['Normal'],d.inputs[1]);q=N.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=9;q.inputs['Detail'].default_value=9;q.inputs['Roughness'].default_value=.7;k(co,q.inputs['Vector'])
        a=N.new('ShaderNodeMath');a.operation='MULTIPLY_ADD';a.inputs[1].default_value=-1;a.inputs[2].default_value=1;k(d.outputs['Value'],a.inputs[0]);e=N.new('ShaderNodeMath');e.operation='MULTIPLY_ADD';e.inputs[1].default_value=9;k(a.outputs[0],e.inputs[0]);k(q.outputs[0],e.inputs[2]);r=N.new('ShaderNodeMapRange');r.inputs[1].default_value=1.0-wear*.5;r.inputs[2].default_value=1.08-wear*.45;k(e.outputs[0],r.inputs[0])
        x=N.new('ShaderNodeMix');x.data_type='RGBA';k(r.outputs[0],x.inputs[0]);k(C,x.inputs[6]);x.inputs[7].default_value=(*wcol,1);C=x.outputs[2];k(r.outputs[0],b.inputs['Metallic'])
    k(C,b.inputs['Base Color']);nn=None
    if nor:
        mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(ts,)*3;k(co,mp.inputs[0]);i=N.new('ShaderNodeTexImage');i.image=img(nor,True);i.projection='BOX' if mapping=='Object' else 'FLAT';k(mp.outputs[0],i.inputs[0]);nm=N.new('ShaderNodeNormalMap');nm.inputs[0].default_value=ns;k(i.outputs[0],nm.inputs[1]);nn=nm.outputs[0]
    if bump:
        q=N.new('ShaderNodeTexNoise');q.inputs['Scale'].default_value=bs;q.inputs['Detail'].default_value=3;k(co,q.inputs['Vector']);bu=N.new('ShaderNodeBump');bu.inputs['Strength'].default_value=bump;bu.inputs['Distance'].default_value=.02;k(q.outputs[0],bu.inputs['Height'])
        if nn:k(nn,bu.inputs['Normal'])
        nn=bu.outputs[0]
    if nn:k(nn,b.inputs['Normal'])
    return m
# flat shape with bevelled edge from outlines in sheet pixels; holes are further outlines
def slab(outs,z,h,m,bev=1.5,res=4,smooth=True):
    c=bpy.data.curves.new('s','CURVE');c.dimensions='2D';c.fill_mode='BOTH';c.extrude=max(.0005,h/200-bev/100);c.bevel_depth=bev/100;c.bevel_resolution=res
    for o in outs if isinstance(outs[0][0],(tuple,list)) else [outs]:
        s=c.splines.new('POLY');s.points.add(len(o)-1);s.use_cyclic_u=True
        for a,q in zip(s.points,o):a.co=(q[0]/100,-q[1]/100,0,1)
    o=bpy.data.objects.new('s',c);o.location=(0,0,(z+h/2)/100);link(o);c.materials.append(m);return o
def rr(x,y,w,h,r=4,n=7):
    r=min(r,w/2,h/2);L=[]
    for cx,cy,a0 in((x+w-r,y+r,-90),(x+w-r,y+h-r,0),(x+r,y+h-r,90),(x+r,y+r,180)):
        for k in range(n+1):a=math.radians(a0+k*90/n);L.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return L
circ=lambda x,y,r,n=72:[(x+r*math.cos(i/n*math.tau),y+r*math.sin(i/n*math.tau)) for i in range(n)]
def cyl(x,y,z,r,h,m,bev=1,n=64,top=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,location=P(x,y,z+h/2),radius=r/100,depth=h/100);o=bpy.context.object;o.data.materials.append(m)
    if top:
        for v in o.data.vertices:
            if v.co.z>0:v.co.x*=top;v.co.y*=top
    if bev:b=o.modifiers.new('b','BEVEL');b.width=bev/100;b.segments=4;b.limit_method='ANGLE'
    for p in o.data.polygons:p.use_smooth=True
    return o
def ball(x,y,z,r,m,sc=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,location=P(x,y,z),radius=r/100);o=bpy.context.object;o.scale=sc;o.rotation_euler=rot;o.data.materials.append(m)
    for p in o.data.polygons:p.use_smooth=True
    return o
def tube(pts,r,m,cyc=False,order=4):
    c=bpy.data.curves.new('t','CURVE');c.dimensions='3D';c.bevel_depth=r/100;c.bevel_resolution=6;c.resolution_u=16;s=c.splines.new('NURBS');s.points.add(len(pts)-1);s.use_cyclic_u=cyc;s.order_u=order;s.use_endpoint_u=True
    for a,q in zip(s.points,pts):a.co=(*P(*q),1)
    o=bpy.data.objects.new('t',c);link(o);c.materials.append(m);c.use_fill_caps=True;return o
def torus(x,y,z,R,r,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(location=P(x,y,z),major_radius=R/100,minor_radius=r/100,major_segments=96,minor_segments=20,rotation=rot);o=bpy.context.object;o.data.materials.append(m)
    for p in o.data.polygons:p.use_smooth=True
    return o
def screw(x,y,z,r,m,slot,a=None,cross=False):
    cyl(x,y,z,r,r*.45,m,r*.22);a=random.uniform(0,math.pi) if a is None else a
    for q in ([a,a+math.pi/2] if cross else [a]):
        c,s=math.cos(q),math.sin(q);l,w=r*.86,r*.17;slab([(x+c*u-s*v,y+s*u+c*v) for u,v in((-l,-w),(l,-w),(l,w),(-l,w))],z+r*.42,.25,slot,.05,1)
def plane(x,y,w,h,z,m,nx=1,ny=1,f=None,rot=0):
    vs=[];fs=[];uv=[];a=math.radians(rot);ca,sa=math.cos(a),math.sin(a);cx,cy=x+w/2,y+h/2
    for j in range(ny+1):
        for i in range(nx+1):
            u,v=i/nx,j/ny;X,Y=(u-.5)*w,(v-.5)*h;vs.append(P(cx+X*ca-Y*sa,cy+X*sa+Y*ca,z+(f(u,v) if f else 0)));uv.append((u,1-v))
    for j in range(ny):
        for i in range(nx):q=j*(nx+1)+i;fs.append((q,q+nx+1,q+nx+2,q+1))
    me=bpy.data.meshes.new('p');me.from_pydata(vs,[],fs);l=me.uv_layers.new()
    for p in me.polygons:
        p.use_smooth=True
        for k in p.loop_indices:l.data[k].uv=uv[me.loops[k].vertex_index]
    o=bpy.data.objects.new('p',me);link(o);me.materials.append(m);return o
def text(s,x,y,z,size,m,font,al='CENTER',ext=0,sp=1,rot=0):
    c=bpy.data.curves.new('t','FONT');c.body=s;c.size=size/100;c.font=bpy.data.fonts.load(font,check_existing=True);c.align_x=al;c.align_y='CENTER';c.extrude=ext/100;c.space_character=sp;o=bpy.data.objects.new('t',c);o.location=P(x,y,z);o.rotation_euler=(0,0,-math.radians(rot));link(o);c.materials.append(m);return o
def area(loc,to,size,e,col):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=e;l.color=col;o=bpy.data.objects.new('a',l);o.location=loc;o.rotation_euler=(V(to)-V(loc)).to_track_quat('-Z','Y').to_euler();link(o);return o
# the city that lights everything you carry: sodium from the upper left, wet green-white from above, cyan from the right
def city(w,h,k=1.):
    c=V((w/200,-h/200,0));s=max(w,h)/100
    area(c+V((-.75*s,.8*s,.95*s)),c,.22*s,34*s*s*k,(1,.80,.55));area(c+V((1.0*s,-.35*s,.55*s)),c,.35*s,9*s*s*k,(.45,.80,1));area(c+V((0,.1*s,1.8*s)),c,1.2*s,26*s*s*k,(.93,1,.93))
    wo=bpy.data.worlds.new('w');bpy.context.scene.world=wo;wo.use_nodes=True;b=wo.node_tree.nodes['Background'];b.inputs[0].default_value=(.07,.08,.085,1)
def shoot(out,w,h,scale=2,samples=48,exp=0.,crop=None,shadow=True,view='AgX'):
    sc=bpy.context.scene;r=sc.render;c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=max(w,h)/100;o=bpy.data.objects.new('c',c);o.location=(w/200,-h/200,20);link(o);sc.camera=o
    r.engine='CYCLES';C=sc.cycles;C.samples=samples;C.use_denoising=True;C.denoiser='OPENIMAGEDENOISE';C.max_bounces=5;C.transparent_max_bounces=12;r.film_transparent=True;r.resolution_x=int(w*scale);r.resolution_y=int(h*scale);r.threads_mode='FIXED';r.threads=2
    if crop:r.use_border=True;r.use_crop_to_border=True;x,y,cw,ch=crop;r.border_min_x=x/w;r.border_max_x=(x+cw)/w;r.border_min_y=1-(y+ch)/h;r.border_max_y=1-y/h
    v=sc.view_settings;v.view_transform=view;v.look='AgX - Medium High Contrast' if view=='AgX' else 'None';v.exposure=exp;r.image_settings.file_format='PNG';r.image_settings.color_mode='RGBA';r.filepath=out;bpy.ops.render.render(write_still=True)

# ---- true surfaces: paint over primer over aluminium, worn where hands and tools reach it, with dust in the corners and grease where it is touched
TX=['']                                                      # folder with the scans
def tex(n,k):return glob.glob(f'{TX[0]}/{n}/*_{k}.*')[0]
class G:                                                     # short hand for node graphs
    def __init__(s,m):s.t=m.node_tree;s.N=s.t.nodes;s.k=s.t.links.new;s.co=s.N.new('ShaderNodeTexCoord').outputs['Object'];s.b=s.N['Principled BSDF']
    def math(s,op,a,b=0,c=0,clamp=False):
        n=s.N.new('ShaderNodeMath');n.operation=op;n.use_clamp=clamp
        for i,v in enumerate((a,b,c)):
            if hasattr(v,'node'):s.k(v,n.inputs[i])
            else:n.inputs[i].default_value=v
        return n.outputs[0]
    def noise(s,sc,det=6,ro=.6,vec=None):
        n=s.N.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=sc;n.inputs['Detail'].default_value=det;n.inputs['Roughness'].default_value=ro;s.k(vec or s.co,n.inputs['Vector']);return n.outputs[0]
    def step(s,x,a,b,lo=0,hi=1):
        n=s.N.new('ShaderNodeMapRange');n.interpolation_type='SMOOTHSTEP';s.k(x,n.inputs[0])
        for i,v in enumerate((a,b,lo,hi)):n.inputs[i+1].default_value=v
        return n.outputs[0]
    def scan(s,n,k='Opacity',sc=.5,at=(0,0,0),rot=0,box=True):
        m=s.N.new('ShaderNodeMapping');m.inputs['Scale'].default_value=(sc,)*3;m.inputs['Location'].default_value=at;m.inputs['Rotation'].default_value=(0,0,rot);s.k(s.co,m.inputs[0]);i=s.N.new('ShaderNodeTexImage');i.image=img(tex(n,k),True)
        if box:i.projection='BOX';i.projection_blend=.2
        s.k(m.outputs[0],i.inputs[0]);return i.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        x=s.N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type=mode
        for i,v in ((0,f),(6,a),(7,b)):
            if hasattr(v,'node'):s.k(v,x.inputs[i])
            else:x.inputs[i].default_value=v if i==0 else (*v,1)
        return x.outputs[2]
    def edge(s,r,n=8,hi=.22):                                       # 1 on an edge, 0 on the flat
        b=s.N.new('ShaderNodeBevel');b.inputs[0].default_value=r;b.samples=n;g=s.N.new('ShaderNodeNewGeometry');d=s.N.new('ShaderNodeVectorMath');d.operation='DOT_PRODUCT';s.k(b.outputs[0],d.inputs[0]);s.k(g.outputs['Normal'],d.inputs[1]);return s.step(s.math('SUBTRACT',1,d.outputs['Value']),.0,hi)
    def ao(s,dist,n=6):
        a=s.N.new('ShaderNodeAmbientOcclusion');a.inputs['Distance'].default_value=dist;a.samples=n;a.only_local=LOCAL[0];return s.math('SUBTRACT',1,a.outputs['AO'])
LOCAL=[False]                                                # True: dust does not gather under stickers
PRIM=(.33,.36,.10);ALU=(.62,.62,.60)                         # zinc chromate, bare aluminium
def paint(n,col,ro=.62,chip=.5,scr=.4,dust=.35,oil=.35,prim=PRIM,bare=ALU,r=.022,tooth=.18,ts=130,fade=.35,crinkle=0,seed=0,coat=0,dcol=(.20,.17,.115),eg=.22):
    m=bpy.data.materials.new(n);m.use_nodes=True;g=G(m);o=(seed*1.7,seed*.9,seed*.4);mp=g.N.new('ShaderNodeMapping');mp.inputs['Location'].default_value=o;g.k(g.co,mp.inputs[0]);g.co=mp.outputs[0]
    fine=g.noise(13,10,.72);mid=g.noise(3.1,6,.6);big=g.noise(.8,3);e=g.edge(r,8,eg)
    v=g.math('ADD',g.math('MULTIPLY',e,.62),g.math('ADD',g.math('MULTIPLY',fine,.55),g.math('MULTIPLY',mid,.42)))   # where the edge meets the noise, paint is gone
    lim=1.06-.30*chip;A=g.step(v,lim,lim+.025);Pm=g.step(v,lim-.05,lim-.03)
    sc=g.math('MULTIPLY',g.step(g.scan('Scratches005','Opacity',.42,rot=.5+seed),.22,.62),g.step(mid,.42,.66));sd=g.math('MULTIPLY',g.math('SUBTRACT',1,g.scan('PaintedMetal004','Metalness',.33,rot=seed*.7)) if 0 else g.scan('PaintedMetal004','Metalness',.33,rot=seed*.7),g.step(g.math('ADD',mid,g.math('MULTIPLY',big,.6)),.98-.25*scr,1.10-.25*scr))
    A=g.math('MAXIMUM',A,g.math('MULTIPLY',sd,min(1,scr*1.6)));Pm=g.math('MAXIMUM',Pm,A)
    f=g.mix(g.math('MULTIPLY',g.step(big,.35,.7),fade),col,[min(1,c*1.55+.012) for c in col]);f=g.mix(g.math('MULTIPLY',g.step(mid,.45,.72),.55),f,[c*.55 for c in col]);f=g.mix(g.math('MULTIPLY',sc,scr*.8),f,[min(1,c*2.2+.05) for c in col])
    f=g.mix(Pm,f,prim);f=g.mix(A,f,g.mix(fine,[c*.45 for c in bare],bare))
    d=g.math('MULTIPLY',g.math('MULTIPLY',g.step(g.ao(.12),.10,.62),g.step(fine,.30,.62)),dust);d=g.math('MAXIMUM',d,g.math('MULTIPLY',g.step(g.scan('SurfaceImperfections013','Opacity',.30,rot=1+seed),.30,.8),dust*.55));f=g.mix(d,f,dcol)
    w=g.math('MULTIPLY',g.math('MAXIMUM',g.scan('Fingerprints002','Opacity',.42,rot=seed),g.step(g.noise(1.4,4),.52,.72)),oil);f=g.mix(g.math('MULTIPLY',w,.45),f,[c*.4 for c in col])
    g.k(f,g.b.inputs['Base Color']);R=g.math('SUBTRACT',g.math('ADD',ro,g.math('MULTIPLY',fine,.14)),g.math('ADD',.07,g.math('MULTIPLY',w,.34)));R=g.math('ADD',R,g.math('MULTIPLY',d,.3),clamp=True);x=g.N.new('ShaderNodeMix');g.k(A,x.inputs[0]);g.k(R,x.inputs[2]);x.inputs[3].default_value=.38;g.k(x.outputs[0],g.b.inputs['Roughness']);g.k(A,g.b.inputs['Metallic'])
    h=g.math('SUBTRACT',g.math('MULTIPLY',g.noise(ts,3,.6),tooth),g.math('ADD',g.math('MULTIPLY',Pm,.9),g.math('MULTIPLY',A,.5)));h=g.math('SUBTRACT',h,g.math('MULTIPLY',sc,.25*scr))
    if crinkle:
        q=g.N.new('ShaderNodeTexVoronoi');q.feature='SMOOTH_F1';q.inputs['Scale'].default_value=crinkle;q.inputs['Smoothness'].default_value=.6;va=g.N.new('ShaderNodeVectorMath');va.operation='ADD';nn=g.N.new('ShaderNodeTexNoise');nn.inputs['Scale'].default_value=crinkle*.7;g.k(g.co,nn.inputs['Vector']);sm=g.N.new('ShaderNodeVectorMath');sm.operation='SCALE';sm.inputs[3].default_value=1.2/crinkle;g.k(nn.outputs[1],sm.inputs[0]);g.k(g.co,va.inputs[0]);g.k(sm.outputs[0],va.inputs[1]);g.k(va.outputs[0],q.inputs['Vector']);h=g.math('ADD',h,g.math('MULTIPLY',q.outputs[0],1.3))
    b=g.N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.55;b.inputs['Distance'].default_value=.012;g.k(h,b.inputs['Height']);g.k(b.outputs[0],g.b.inputs['Normal']);g.b.inputs['Coat Weight'].default_value=coat;return m
def bare(n,col=(.55,.55,.53),ro=.34,dirt=.6,scr=.5,rust=0,seed=0,brush=None,dcol=(.05,.045,.035)):   # unpainted metal: tarnish in the hollows, bright on the edges, hairlines
    m=bpy.data.materials.new(n);m.use_nodes=True;g=G(m);g.b.inputs['Metallic'].default_value=1;mid=g.noise(4+seed*.3,8,.65);e=g.edge(.02,6);s1=g.step(g.scan('Scratches005','Opacity',.8,rot=seed),.15,.6);s2=g.step(g.scan('Scratches003','Opacity' if glob.glob(f'{TX[0]}/Scratches003/*_Opacity*') else 'Color',.7,rot=seed+1),.2,.8)
    f=g.mix(g.step(mid,.35,.75),[c*.78 for c in col],col);f=g.mix(e,f,[min(1,c*1.25) for c in col]);h=g.math('MULTIPLY',g.math('MAXIMUM',g.step(g.ao(.07),.08,.5),g.math('MULTIPLY',g.step(mid,.5,.8),.55)),dirt);f=g.mix(h,f,dcol);f=g.mix(g.math('MULTIPLY',g.math('MAXIMUM',s1,s2),scr*.7),f,[min(1,c*1.35) for c in col])
    if rust:u=g.math('MULTIPLY',g.step(g.math('ADD',g.noise(7,9,.7),g.math('MULTIPLY',g.ao(.1),.5)),.72-.2*rust,.85-.2*rust),rust);f=g.mix(u,f,(.20,.075,.025));g.k(g.math('SUBTRACT',1,g.math('ADD',g.math('MULTIPLY',u,.9),g.math('MULTIPLY',h,.55),0,True),0,True),g.b.inputs['Metallic'])
    else:g.k(g.math('SUBTRACT',1,g.math('MULTIPLY',h,.6)),g.b.inputs['Metallic'])
    g.k(f,g.b.inputs['Base Color']);g.k(g.math('ADD',ro,g.math('ADD',g.math('MULTIPLY',h,.35),g.math('MULTIPLY',g.scan('Fingerprints002','Opacity',.6,rot=2),.16)),0,True),g.b.inputs['Roughness'])
    hh=g.math('MULTIPLY',g.math('MAXIMUM',s1,s2),-.5*scr)
    if brush:q=g.N.new('ShaderNodeMapping');q.inputs['Scale'].default_value=brush;g.k(g.co,q.inputs[0]);hh=g.math('ADD',hh,g.math('MULTIPLY',g.noise(1,4,.7,q.outputs[0]),.6))
    b=g.N.new('ShaderNodeBump');b.inputs['Strength'].default_value=.35;b.inputs['Distance'].default_value=.006;g.k(hh,b.inputs['Height']);g.k(b.outputs[0],g.b.inputs['Normal']);return m
def dead(n,col=(.02,.02,.02),ro=.7,dust=.5,sheen=0,bump=.3,bs=60,seed=0):   # rubber, plastic, webbing: dull, grey with chalk on the high places, dust below
    m=bpy.data.materials.new(n);m.use_nodes=True;g=G(m);mid=g.noise(3+seed,8,.7);f=g.mix(g.math('MULTIPLY',g.step(mid,.4,.75),.5),col,[min(1,c*2.1+.02) for c in col]);f=g.mix(g.math('MULTIPLY',g.edge(.03,6),.45),f,[min(1,c*2.6+.05) for c in col]);f=g.mix(g.math('MULTIPLY',g.math('MAXIMUM',g.step(g.ao(.1),.1,.6),g.step(g.scan('SurfaceImperfections013','Opacity',.35),.25,.8)),dust*.6),f,(.20,.175,.125));g.k(f,g.b.inputs['Base Color']);g.b.inputs['Roughness'].default_value=ro;g.b.inputs['Sheen Weight'].default_value=sheen
    b=g.N.new('ShaderNodeBump');b.inputs['Strength'].default_value=bump;b.inputs['Distance'].default_value=.02;g.k(g.noise(bs,4),b.inputs['Height']);g.k(b.outputs[0],g.b.inputs['Normal']);return m
def picture(n,rgb,height=None,ro=.8,alpha=None,rough=None,coat=0,dist=.01,strength=.6,sheen=0):   # a painted plane: colour, relief, alpha from files, laid by uv
    m=bpy.data.materials.new(n);m.use_nodes=True;g=G(m);uv=g.N.new('ShaderNodeTexCoord').outputs['UV']
    def im(p,data):i=g.N.new('ShaderNodeTexImage');i.image=img(p,data);i.interpolation='Cubic';g.k(uv,i.inputs[0]);return i
    i=im(rgb,False);g.k(i.outputs[0],g.b.inputs['Base Color']);g.b.inputs['Roughness'].default_value=ro;g.b.inputs['Coat Weight'].default_value=coat;g.b.inputs['Sheen Weight'].default_value=sheen
    if alpha:g.k(i.outputs['Alpha'],g.b.inputs['Alpha'])
    if rough:g.k(im(rough,True).outputs[0],g.b.inputs['Roughness'])
    if height:b=g.N.new('ShaderNodeBump');b.inputs['Strength'].default_value=strength;b.inputs['Distance'].default_value=dist;g.k(im(height,True).outputs[0],b.inputs['Height']);g.k(b.outputs[0],g.b.inputs['Normal'])
    return m
def dzus(x,y,z,r,m,slot,a=None):                             # quarter turn fastener: domed head, wide slot
    cyl(x,y,z-.6,r*1.28,.9,slot,.2);cyl(x,y,z,r,r*.34,m,r*.3);a=random.uniform(-.5,.5)+.785 if a is None else a;c,s=math.cos(a),math.sin(a);l,w=r*.98,r*.21;slab([(x+c*u-s*v,y+s*u+c*v) for u,v in((-l,-w),(l,-w),(l,w),(-l,w))],z+r*.30,.3,slot,.05,1)
def engrave(t,x,y,h,m,z,w=None,al=.5,font='futural',sp=1.):  # cut legend with paint in it: single strokes, round ends
    import truth;S,L=truth.strokes(t,h,font,sp);x-=L*al;w=w or h*.13
    for P in S:
        c=bpy.data.curves.new('e','CURVE');c.dimensions='3D';c.bevel_depth=w/200;c.bevel_resolution=3;q=c.splines.new('POLY');q.points.add(len(P)-1)
        for a,(u,v) in zip(q.points,P):a.co=(*V((( x+u)/100,-(y+v)/100,z/100)),1)
        c.use_fill_caps=True;o=bpy.data.objects.new('e',c);link(o);c.materials.append(m)
