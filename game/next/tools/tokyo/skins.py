# The skins of the walls: eight surfaces MODELLED in true size (photographs are only looked at, none is used) and rendered straight on in Cycles.
#   python skins.py <dir> [first] [last]    builds each surface as a relief of real depth and renders shade and normal
#   python skins.py <dir> pack <assets>     -> skins.webp, 4 x 2 tiles of 1024. Red = brightness (mean .5), green and blue = normal. src/facade.js, tK
# Every surface repeats without a seam. The sizes (metres a tile) stand in the shader too: ks.
import sys,os
import numpy as np
D=sys.argv[1];os.makedirs(D,exist_ok=True);N=1536;Z=1024
SIZE=[2.4,1.8,1.6,1.2,.9,1.0,1.175,1.6]
def fr(R,a,b,p=1.):                                    # seamless noise with waves from a to b per tile, steepness p
    k=np.fft.fftfreq(N)*N;r=np.hypot(k[:,None],k[None]);f=np.fft.fft2(R.randn(N,N))*np.where((r>=a)&(r<=b),1/np.maximum(r,1)**p,0);q=np.fft.ifft2(f).real;return q/q.std()
def st(R,a,b,c,p=1.):                                  # the same, drawn out downwards: what rain and trowels leave
    k=np.fft.fftfreq(N)*N;y,x=np.meshgrid(k,k,indexing='ij');r=np.hypot(y*c,x);f=np.fft.fft2(R.randn(N,N))*np.where((r>=a)&(r<=b),1/np.maximum(r,1)**p,0);q=np.fft.ifft2(f).real;return q/q.std()
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def dots(R,s,n,r0,r1,at=None):                         # round holes: (depth 0..1, rim) ; r in metres
    o=np.zeros((N,N));P=at if at is not None else [(R.rand()*s,R.rand()*s) for _ in range(n)]
    for x,y in P:
        r=r0+(r1-r0)*R.rand()**3;q=int(r/s*N)+3;cx,cy=x/s*N,y/s*N;I=np.arange(int(cy)-q,int(cy)+q+1);J=np.arange(int(cx)-q,int(cx)+q+1);d=np.hypot((I[:,None]+.5-cy),(J[None]+.5-cx))*s/N
        ix=np.ix_(I%N,J%N);o[ix]=np.maximum(o[ix],1-sm(r*.75,r*1.05,d))
    return o
def tiles(R,s,w,h,g,bond=0,b=.0035,th=.007):           # tiles w x h pitch, joint g; every one its own height, lean and tone
    a=(np.arange(N)+.5)/N*s;x,y=np.meshgrid(a,a);j=np.floor(y/h).astype(int);X=x+(j%2)*bond*w;i=np.floor(X/w).astype(int);nc,nr=round(s/w),round(s/h);i%=nc;j%=nr
    u=(X/w)%1*w;v=(y/h)%1*h;wob=fr(R,8,60,1.2)*.00022;e=np.minimum(np.minimum(u,w-u),np.minimum(v,h-v))-g/2+wob;t=sm(0,b,e);T=lambda k:R.uniform(-1,1,(nr,nc))[j,i]*k
    z=t*(th+T(.0007)+(u-w/2)/w*T(.0011)+(v-h/2)/h*T(.0011))-(1-t)*(.0008+.0005*fr(R,40,400,.6));c=np.where(e>0,.62+T(.045),.40+.03*fr(R,20,200,.8));return z,c,t
def make(k):
    R=np.random.RandomState(40+k);s=SIZE[k]
    if k==0:   # raw concrete: plywood grain, air holes, streaks
        z=fr(R,2,12,1.6)*.0012+st(R,20,500,9,.9)*.00035+fr(R,90,700,.5)*.00016;h=dots(R,s,900,.0015,.007);z-=h*.004;c=.60+.045*fr(R,2,30,1.3)+.045*st(R,6,120,14,1.)+.02*fr(R,60,500,.4)-.16*h
    elif k==1: # cast against panels: joints with a fin, tie holes, air holes
        a=(np.arange(N)+.5)/N*s;x,y=np.meshgrid(a,a);dx=np.abs((x+.45)%.9-.45);dy=np.abs((y+.9)%1.8-.9);e=np.minimum(dx,dy)+fr(R,4,40,1.2)*.0006;z=fr(R,2,9,1.6)*.0009+fr(R,100,700,.5)*.00012+st(R,20,400,7,.9)*.00016+(np.floor(x/.9)%2)*.0012
        z-=(1-sm(.002,.006,e))*.004;H=dots(R,s,0,.0155,.0155,[(p,q) for p in(.225,.675,1.125,1.575) for q in(.3,.9,1.5)]);h=dots(R,s,420,.0012,.0055);z-=H*.02+h*.0035;c=.61+.035*fr(R,2,24,1.3)+.03*st(R,6,90,12,1.)+.015*fr(R,60,500,.4)+(np.floor(x/.9)%2-.5)*.03-.12*h-.18*H-.16*(1-sm(.002,.007,e))
    elif k==2: # painted render: orange peel, hair cracks, old mending
        w=np.abs(fr(R,3,26,1.5));cr=(1-sm(.0,.012,w))*sm(.5,1.2,fr(R,2,7,1.3));z=fr(R,2,14,1.6)*.0008+fr(R,70,260,.3)*.00030-cr*.0018;c=.62+.025*fr(R,2,20,1.2)+.02*st(R,5,60,12,1.)-.13*cr
    elif k==3: # sprayed mortar: grain on grain
        g=np.maximum(fr(R,60,200,.2),0);z=g*.0011+fr(R,150,600,.2)*.00035+fr(R,2,10,1.5)*.0008;c=.58+.035*np.clip(g,0,2.5)+.025*fr(R,2,20,1.2)
    elif k==4:z,c,t=tiles(R,s,.05,.15,.006);z+=t*fr(R,3,60,1.4)*.00012
    elif k==5:z,c,t=tiles(R,s,.05,.05,.005,b=.004);z+=t*fr(R,3,60,1.4)*.0001
    elif k==6:z,c,t=tiles(R,s,.235,s/18,.008,bond=.5);z+=t*(st(R,60,600,.12,.4)*.00022+fr(R,3,60,1.4)*.0001);c=c+t*.02*fr(R,30,300,.6)
    else:      # profiled sheet: upright ribs, a lap, screws with their washers
        a=(np.arange(N)+.5)/N*s;x,y=np.meshgrid(a,a);u=(x%.1);z=.018*(sm(.012,.026,u)-sm(.062,.076,u))+fr(R,2,8,1.6)*.0005;l=(y%.8);z+=.0016*sm(0,.002,l)*(1-l/.8);P=[(q*.2+.044,p) for q in range(8) for p in(.06,.86)];h=dots(R,s,0,.009,.009,P);m=dots(R,s,0,.005,.005,P);z+=h*.0022+m*.004;c=.60+.02*fr(R,2,20,1.2)+.03*st(R,8,120,16,1.)-.10*(1-sm(0,.006,l))-.06*h
    return z.astype(np.float32),np.clip(c,.12,.95).astype(np.float32)
def render(a,b):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.samples=40;S.cycles.use_denoising=False;S.cycles.max_bounces=0;S.render.resolution_x=S.render.resolution_y=Z;v=S.view_layers[0];v.use_pass_ambient_occlusion=True;v.use_pass_normal=True;w=bpy.data.worlds.new('w');S.world=w
    if os.environ.get('TH'):S.render.threads_mode='FIXED';S.render.threads=int(os.environ['TH'])
    cd=bpy.data.cameras.new('c');cd.type='ORTHO';cam=bpy.data.objects.new('c',cd);S.collection.objects.link(cam);S.camera=cam;S.render.image_settings.media_type='MULTI_LAYER_IMAGE';S.render.image_settings.file_format='OPEN_EXR_MULTILAYER'
    m=bpy.data.materials.new('m');m.use_nodes=True
    for k in range(a,b):
        z,c=make(k);s=SIZE[k];np.save(f'{D}/{k}.npy',c);M=N//32;zz=np.pad(z,M,mode='wrap')[:N+2*M+1,:N+2*M+1];n=zz.shape[0];q=(np.arange(n)-M+.5)/N*s;x,y=np.meshgrid(q,q);V=np.stack([x,s-y,zz],-1).reshape(-1,3).astype(np.float32)
        i=np.arange(n*n).reshape(n,n);F=np.stack([i[1:,:-1],i[1:,1:],i[:-1,1:],i[:-1,:-1]],-1).reshape(-1,4)
        me=bpy.data.meshes.new('s');me.vertices.add(len(V));me.vertices.foreach_set('co',V.ravel());me.loops.add(F.size);me.loops.foreach_set('vertex_index',F.ravel().astype(np.int32));me.polygons.add(len(F));me.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype=np.int32));me.polygons.foreach_set('use_smooth',np.ones(len(F),bool));me.materials.append(m);me.update()
        o=bpy.data.objects.new('s',me);S.collection.objects.link(o);cd.ortho_scale=s;cam.location=(s/2,s/2,2);w.light_settings.distance=.05;S.render.filepath=f'{D}/{k}.exr';bpy.ops.render.render(write_still=True);bpy.data.objects.remove(o);bpy.data.meshes.remove(me);print('skin',k,flush=True)
def read(k):                                            # brightness (mean .5), slope to the right, slope up
    import OpenEXR
    from PIL import Image
    ch={}
    for p in OpenEXR.File(f'{D}/{k}.exr',separate_channels=True).parts:ch.update({a:np.asarray(v.pixels,np.float32) for a,v in p.channels.items()})
    g=lambda f:next(v for a,v in ch.items() if f(a));ao=g(lambda a:'Occlusion' in a and a.endswith('.R'));c=np.asarray(Image.fromarray(np.load(f'{D}/{k}.npy'),'F').resize((Z,Z),Image.LANCZOS))*(.25+.75*ao);return c*.5/c.mean(),g(lambda a:a.endswith('Normal.X')),g(lambda a:a.endswith('Normal.Y'))
def pack(dst):
    from PIL import Image
    O=np.zeros((Z*2,Z*4,3),np.uint8)
    for k in range(8):
        c,nx,ny=read(k);y,x=k//4*Z,k%4*Z;O[y:y+Z,x:x+Z]=(np.clip(np.stack([c,nx*.5+.5,ny*.5+.5],-1),0,1)*255).round()
    Image.fromarray(O).save(dst+'/skins.webp',quality=72,method=4);print(os.path.getsize(dst+'/skins.webp'));Image.fromarray(O[...,0]).resize((2048,1024),Image.LANCZOS).save(D+'/look.jpg',quality=90)
if __name__!='__main__':pass
elif sys.argv[2:3]==['pack']:pack(sys.argv[3])
else:render(int(sys.argv[2]) if len(sys.argv)>2 else 0,int(sys.argv[3]) if len(sys.argv)>3 else 8)
