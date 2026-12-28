# Blender (bpy) scene of the street: materials from scans, light only from the real sources. 
#   ATLAS=.. TEX=.. MDL=.. python scene.py render <out.png> <view> [samples]      python scene.py bake <outdir> [samples]
import sys,os,math,json
import bpy,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import ginza,street
from street import *
E=os.environ;LAY=['concrete_wall_008','rectangular_facade_tiles_02','rectangular_facade_tiles','long_white_tiles','rounded_square_tiled_wall','granite_tile_03','marble_01','dirty_concrete','painted_metal_shutter','rusty_metal_02','white_stucco','grey_plaster_02','asphalt_02','granite_tile','metal']
SIZE=[2.4,2.,2.4,1.1,1.0,1.4,2.4,3.,1.6,2.,2.,2.6,3.4,1.2,1.]                                      # metres per tile
GAINS=[1.35,2.2,1.5,.95,1.35,1.5,1.0,1.,1.6,.8,1.0,1.1,1.,2.2,1.]                                   # brings every scan near a mean of 0.5, so that the tint decides
B2=lambda p:(p[0],-p[2],p[1])
def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';C=S.cycles;C.device='CPU';C.use_light_tree=True;C.max_bounces=6;C.diffuse_bounces=4;C.glossy_bounces=3;C.transparent_max_bounces=12;C.sample_clamp_indirect=6;C.caustics_reflective=C.caustics_refractive=False;C.use_fast_gi=False
    w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.034,.028,.045,1);S.view_settings.view_transform='Standard'
    q,props,streaks,wires=ginza.build();n=len(q.P);V=np.array(q.P,np.float32).reshape(-1,3);V=np.stack([V[:,0],-V[:,2],V[:,1]],1);M=np.array(q.M,int)
    me=bpy.data.meshes.new('street');me.vertices.add(4*n);me.vertices.foreach_set('co',V.ravel());me.loops.add(4*n);me.loops.foreach_set('vertex_index',np.arange(4*n));me.polygons.add(n);me.polygons.foreach_set('loop_start',np.arange(n)*4)
    uv=me.uv_layers.new(name='m');D=np.array(q.UV,np.float32);D2=D.copy()
    for i in np.where(M[:,4]==ROOM)[0]:r=M[i,0];D2[i]=(np.array([r%4,3-r//4])+.25+.5*np.clip(D[i]%1.0001,0,1))/4
    uv.data.foreach_set('uv',D2.ravel());lm=me.uv_layers.new(name='lm');L=pack(np.array(q.S),M);lm.data.foreach_set('uv',L.ravel())
    col=me.color_attributes.new('tint','FLOAT_COLOR','CORNER');c=np.ones((n,4),np.float32);c[:,:3]=M[:,1:4]/255;c[:,3]=np.where(M[:,4]==LAMP,M[:,5]/4,np.where(M[:,4]==SIGN,M[:,5]/40,np.where(M[:,4]==ROOM,M[:,5]/255,1)))
    col.data.foreach_set('color',np.repeat(c,4,0).ravel());mi=np.where(M[:,4]==SOLID,M[:,0],np.where(M[:,4]==ROAD,20+M[:,5],14+M[:,4]));mi=np.where(M[:,4]==ROAD,20+M[:,5],mi)
    for m in mats():me.materials.append(m)
    me.polygons.foreach_set('material_index',mi);me.update();me.validate();o=bpy.data.objects.new('street',me);S.collection.objects.link(o)
    return S,o,q,L,props,streaks,wires
LMS,LMH=2048,4096
def pack(S,M):                                                                                      # every quad its own rectangle, shelf by shelf
    dens=np.full(len(S),9.);area=S[:,0]*S[:,1];k=M[:,4];dens[k==ROAD]=9;dens[(k!=SOLID)&(k!=ROAD)&(k!=PRINT)]=0;dens[M[:,0]==DIRTY]=3
    w=np.clip(np.ceil(S[:,0]*dens),2,900).astype(int);h=np.clip(np.ceil(S[:,1]*dens),2,400).astype(int);tiny=(dens==0);w[tiny]=h[tiny]=2
    od=np.lexsort((-w,-h));x=y=row=0;L=np.zeros((len(S),4,2),np.float32)
    for i in od:
        a,b=w[i]+2,h[i]+2
        if x+a>LMS:x=0;y+=row;row=0
        row=max(row,b);u0,v0,u1,v1=x+1,y+1,x+1+w[i],y+1+h[i];L[i]=[(u0,v0),(u1,v0),(u1,v1),(u0,v1)];x+=a
    print('light map rows used',y+row,'of',LMH,flush=True);assert y+row<=LMH;return L/np.array([LMS,LMH],np.float32)
def mats():
    T=E['TEX'];im=lambda p,cs:(lambda i:(setattr(i.colorspace_settings,'name',cs),i)[1])(bpy.data.images.load(p,check_existing=True))
    def new(nm):m=bpy.data.materials.new(nm);m.use_nodes=True;t=m.node_tree;t.nodes.clear();o=t.nodes.new('ShaderNodeOutputMaterial');return m,t,o
    def nd(t,k,**a):
        x=t.nodes.new('ShaderNode'+k)
        for p,v in a.items():setattr(x,p,v)
        return x
    def surf(i,rmul=1.,wet=0):
        m,t,o=new(LAY[i]);b=nd(t,'BsdfPrincipled');l=t.links.new;u=nd(t,'UVMap',uv_map='m');s=nd(t,'VectorMath',operation='SCALE');s.inputs[3].default_value=1/SIZE[i];l(u.outputs[0],s.inputs[0]);a=nd(t,'VertexColor',layer_name='tint')
        if i<14:
            c=nd(t,'TexImage',image=im(f'{T}/{LAY[i]}_c.jpg','sRGB'));l(s.outputs[0],c.inputs[0]);g=nd(t,'HueSaturation');g.inputs['Saturation'].default_value=.35;g.inputs['Value'].default_value=GAINS[i];l(c.outputs[0],g.inputs['Color']);x=nd(t,'MixRGB',blend_type='MULTIPLY');x.inputs[0].default_value=1;l(g.outputs[0],x.inputs[1]);l(a.outputs[0],x.inputs[2]);l(x.outputs[0],b.inputs['Base Color'])
            r=nd(t,'TexImage',image=im(f'{T}/{LAY[i]}_r.jpg','Non-Color'));l(s.outputs[0],r.inputs[0]);q=nd(t,'Math',operation='MULTIPLY');q.inputs[1].default_value=rmul;l(r.outputs[0],q.inputs[0]);l(q.outputs[0],b.inputs['Roughness'])
            k=nd(t,'TexImage',image=im(f'{T}/{LAY[i]}_n.jpg','Non-Color'));l(s.outputs[0],k.inputs[0]);y=nd(t,'NormalMap',uv_map='m');y.inputs[0].default_value=.8;l(k.outputs[0],y.inputs[1]);l(y.outputs[0],b.inputs['Normal'])
            if wet:                                                                                 # a film of rain: puddles where the noise is low
                p=nd(t,'NewGeometry');z=nd(t,'TexNoise');z.inputs['Scale'].default_value=.33;z.inputs['Detail'].default_value=6;l(p.outputs['Position'],z.inputs[0]);w=nd(t,'MapRange');w.inputs[1].default_value=.44;w.inputs[2].default_value=.60;l(z.outputs[0],w.inputs[0])
                e=nd(t,'MixRGB');l(w.outputs[0],e.inputs[0]);e.inputs[1].default_value=(.03,)*3+(1,);e.inputs[2].default_value=(.24,)*3+(1,);l(e.outputs[0],b.inputs['Roughness']);d=nd(t,'MixRGB',blend_type='MULTIPLY');d.inputs[0].default_value=1;l(x.outputs[0],d.inputs[1]);d.inputs[2].default_value=(.55,)*3+(1,);l(d.outputs[0],b.inputs['Base Color']);l(w.outputs[0],y.inputs[0])
        else:l(a.outputs[0],b.inputs['Base Color']);b.inputs['Metallic'].default_value=.35;b.inputs['Roughness'].default_value=.38
        l(b.outputs[0],o.inputs[0]);return m
    out=[surf(i) for i in range(15)]
    def emit(nm,img=None,k=1.):
        m,t,o=new(nm);e=nd(t,'Emission');l=t.links.new;a=nd(t,'VertexColor',layer_name='tint');q=nd(t,'Math',operation='MULTIPLY');q.inputs[1].default_value=k;l(a.outputs[1],q.inputs[0]);l(q.outputs[0],e.inputs[1])
        if img:c=nd(t,'TexImage',image=im(img,'sRGB'));u=nd(t,'UVMap',uv_map='m');l(u.outputs[0],c.inputs[0]);l(c.outputs[0],e.inputs[0])
        else:l(a.outputs[0],e.inputs[0])
        l(e.outputs[0],o.inputs[0]);m.cycles.emission_sampling='FRONT';return m
    out+=[emit('sign',E['ATLASPNG'])];r=emit('room',E['ROOMS'],1.5);out+=[r,emit('lamp')]
    m,t,o=new('print');b=nd(t,'BsdfPrincipled');c=nd(t,'TexImage',image=im(E['ATLASPNG'],'sRGB'));u=nd(t,'UVMap',uv_map='m');t.links.new(u.outputs[0],c.inputs[0]);t.links.new(c.outputs[0],b.inputs['Base Color']);b.inputs['Roughness'].default_value=.6;t.links.new(b.outputs[0],o.inputs[0]);out.append(m)
    m,t,o=new('glass');a=nd(t,'BsdfTransparent');g=nd(t,'BsdfGlossy');g.inputs['Roughness'].default_value=.02;f=nd(t,'Fresnel');x=nd(t,'MixShader');t.links.new(f.outputs[0],x.inputs[0]);t.links.new(a.outputs[0],x.inputs[1]);t.links.new(g.outputs[0],x.inputs[2]);t.links.new(x.outputs[0],o.inputs[0]);out.append(m)
    out+=[surf(ASPHALT,wet=1),surf(PAVE,.45)];return out
VIEWS={'drive':((985.5,1.7+14.3,-849.),(948.,8,-801.),62),'street':((984.5,1.75,-842.),(960.,6.,-800.),66),'walk':((956.,1.7,-828.),(975,5.2,-848.),66),'wall':((973.,9.,-822.),(966.,11.5,-842),58)}
def place(props,S):
    lib={}
    for name in {p[0] for p in props}:
        with bpy.data.libraries.load(f"{E['MDL']}/{name}/{name}.blend") as (a,b):b.objects=list(a.objects)
        lib[name]=[o for o in b.objects if o and o.type=='MESH']
        if name in('plastic_crate_01','plastic_crate_02','trashbag','cardboard_box_01'):lib[name]=lib[name][:1]
    for name,p,ry,sc in props:
        for o in lib[name]:
            c=o.copy();c.location=(0,0,0);from mathutils import Matrix as X
            c.parent=None;c.matrix_world=X.Translation(B2(p))@X.Rotation(ry,4,'Z')@X.Scale(sc,4)@(X.Diagonal((*o.scale,1)));S.collection.objects.link(c)
def dirt(streaks,S):
    n=len(streaks);me=bpy.data.meshes.new('dirt');me.from_pydata([B2(p) for q in streaks for p in q[0]],[],[tuple(range(i*4,i*4+4)) for i in range(n)]);uv=me.uv_layers.new(name='m');uv.data.foreach_set('uv',np.array([(x+(k),y) for q in streaks for k,x,y in((q[1],0,0),(q[1],1,0),(q[1],1,1),(q[1],0,1))],np.float32).__truediv__(np.array([8,1],np.float32)).ravel())
    c=me.color_attributes.new('tint','FLOAT_COLOR','CORNER');c.data.foreach_set('color',np.repeat([q[2] for q in streaks],16).astype(np.float32));m=bpy.data.materials.new('dirt');m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;l=t.links.new;o=N('ShaderNodeOutputMaterial');a=N('ShaderNodeBsdfTransparent');d=N('ShaderNodeBsdfDiffuse');d.inputs[0].default_value=(.02,.017,.013,1);x=N('ShaderNodeMixShader');i=N('ShaderNodeTexImage');i.image=bpy.data.images.load(E['GRIME']);i.image.colorspace_settings.name='Non-Color';v=N('ShaderNodeVertexColor');v.layer_name='tint';q=N('ShaderNodeMath');q.operation='MULTIPLY';l(i.outputs[0],q.inputs[0]);l(v.outputs[0],q.inputs[1]);l(q.outputs[0],x.inputs[0]);l(a.outputs[0],x.inputs[1]);l(d.outputs[0],x.inputs[2]);l(x.outputs[0],o.inputs[0])
    me.materials.append(m);S.collection.objects.link(bpy.data.objects.new('dirt',me))
if __name__=='__main__':
    S,o,q,L,props,streaks,wires=scene();cmd=sys.argv[1]
    if cmd=='render':
        place(props,S);dirt(streaks,S);v=VIEWS[sys.argv[3]];cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);S.collection.objects.link(co);S.camera=co;from mathutils import Vector
        a,b=Vector(B2(v[0])),Vector(B2(v[1]));co.location=a;co.rotation_euler=(b-a).to_track_quat('-Z','Y').to_euler();cam.sensor_fit='VERTICAL';cam.angle=math.radians(v[2]);cam.clip_end=900
        S.render.resolution_x,S.render.resolution_y=1280,720;S.render.resolution_percentage=int(E.get('PCT','75'));S.cycles.samples=int(sys.argv[4]);S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE';S.render.image_settings.file_format='OPEN_EXR';S.render.filepath=sys.argv[2]+'.exr';bpy.ops.render.render(write_still=True)
    if cmd=='bake':
        out,spp=sys.argv[2],int(sys.argv[3]);os.makedirs(out,exist_ok=True);place(props,S);dirt(streaks,S)
        if E.get('NEON'):pass
        # a cage of small light meters through the street: six sides each, for everything that moves and for the grain of the walls
        nu,nv,ny=45,16,14;pts=[(a,b,c) for c in range(ny) for b in range(nv) for a in range(nu)];V=[];F=[];r=.02;D=[(1,0,0),(-1,0,0),(0,1,0),(0,-1,0),(0,0,1),(0,0,-1)]
        for a,b,c in pts:
            x,z=O+U*(-36+2*a)+N*(-13.6+1.75*b);y=.5+3*c
            for d in D:                                                                              # d in the game's axes
                d=np.array(d,float);t=np.array([0,1,0] if abs(d[1])<.5 else [1,0,0],float);s=np.cross(t,d);p=np.array([x,y,z])+d*r
                k=len(V);V+=[B2(p-s*r-t*r),B2(p+s*r-t*r),B2(p+s*r+t*r),B2(p-s*r+t*r)];F.append((k,k+1,k+2,k+3))
        g=bpy.data.meshes.new('grid');g.from_pydata(V,[],F);u=g.uv_layers.new(name='lm');GW,GH=1080,512;n=len(F);i=np.arange(n);cx=(i%(GW//4))*4;cy=(i//(GW//4))*2
        L2=np.stack([np.stack([cx+a,cy+b],1) for a,b in((0,0),(2,0),(2,2),(0,2))],1)/np.array([GW,GH]);assert (cy.max()+2)<=GH;u.data.foreach_set('uv',L2.astype(np.float32).ravel());m=bpy.data.materials.new('grid');m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.5,.5,.5,1);g.materials.append(m);go=bpy.data.objects.new('grid',g);S.collection.objects.link(go);go.visible_diffuse=go.visible_glossy=go.visible_shadow=go.visible_transmission=False
        def target(ob,w,h):
            im=bpy.data.images.new('t',w,h,float_buffer=True,alpha=False)
            for m in ob.data.materials:
                t=m.node_tree;x=t.nodes.new('ShaderNodeTexImage');x.image=im;t.nodes.active=x
                for b in[b for b in t.nodes if b.type=='BSDF_PRINCIPLED']:
                    b.inputs['Metallic'].default_value=0;[t.links.remove(k) for k in list(b.inputs['Normal'].links)]
            return im
        S.cycles.samples=spp;S.cycles.use_denoising=False;B=S.render.bake;B.use_pass_direct=B.use_pass_indirect=True;B.use_pass_color=False;B.margin=1;S.cycles.use_adaptive_sampling=False
        import time
        for ob,w,h,nm in((go,GW,GH,'grid'),(o,LMS,LMH,'lm')):
            t=time.time();im=target(ob,w,h);ob.data.uv_layers.active=ob.data.uv_layers['lm']
            for x in bpy.data.objects:x.select_set(x is ob)
            bpy.context.view_layer.objects.active=ob;bpy.ops.object.bake(type='DIFFUSE');a=np.array(im.pixels[:],np.float32).reshape(h,w,-1)[...,:3];np.save(f'{out}/{nm}.npy',a);print(nm,round(time.time()-t),'s  mean',a.mean(),'max',a.max(),flush=True)
        grid=np.load(f'{out}/grid.npy');grid=np.array([grid[cy[k]:cy[k]+2,cx[k]:cx[k]+2].mean((0,1)) for k in range(n)]).reshape(ny,nv,nu,6,3);np.save(f'{out}/cage.npy',grid)
        P=np.array(q.P,np.float32);np.savez_compressed(f'{out}/mesh.npz',P=P,UV=np.array(q.UV,np.float32),M=np.array(q.M,np.uint8),L=L);json.dump(dict(props=[(a,list(map(float,p)),float(r),float(s)) for a,p,r,s in props],streaks=[([list(map(float,p)) for p in a],k,s) for a,k,s in streaks],wires=[[list(map(float,p)) for p in w] for w in wires]),open(f'{out}/rest.json','w'))
