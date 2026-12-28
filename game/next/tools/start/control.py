# The one control of the start screen: a round push button in a grey plate, same paint and same strip of light as all the kit. Two pictures side by side: dark, lit.
#   python3 tools/start/control.py assets/start-btn.webp [samples] [size of one picture]
# The orange arc is not in the picture: the page draws it in the black groove, radius .374 of the picture (index.html, .bf-d path). Also writes start-mist.webp beside it.
import bpy,sys,os,math,tempfile
import numpy as np
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','kit'))
import grey as G
OUT=os.path.abspath(sys.argv[1]);N=int(sys.argv[2]) if len(sys.argv)>2 else 96;S=int(sys.argv[3]) if len(sys.argv)>3 else 384;T=tempfile.mkdtemp()
def shot(on):
    s=G.reset(N,S,S,True);P=G.paint(scale=1.6,edge=.03);M=G.paint('metal',(.30,.30,.29),.9,.016,4,.4);D=G.paint('ring',G.DARK,.75,.028,2,.5,.1);B=G.plain('groove',(.003,.003,.0034),.8);slot=G.plain('slot',(.003,.003,.003),.9);K=1.496   # groove radius: .374 of a picture 4 units wide
    G.box((3.72,3.72,.22),P,(0,0,-.13),bev=.05)
    for x in(-1,1):
        for y in(-1,1):G.screw((x*1.62,y*1.62,-.02),.105,M,slot,x*1.3+y*.7)
    G.lathe([(1.72,-.02),(1.72,.09),(1.68,.13),(1.62,.13),(1.60,.10),(1.60,-.01)],P,n=160);G.lathe([(1.60,.0),(1.38,.0)],B,n=160);G.lathe([(1.38,-.01),(1.38,.10),(1.36,.13),(1.20,.15),(1.12,.15),(1.09,.12),(1.09,-.05)],D,n=160)
    G.lathe([(1.09,.0),(.98,.0)],B,n=120)
    for i in range(48):a=math.pi*2*i/48;G.box((.07,.05,.10),D,(math.cos(a)*1.36,math.sin(a)*1.36,.07),(0,0,a),bev=.008)
    # the cap: dull white glass, slightly hollow for the finger
    m=bpy.data.materials.new('cap');m.use_nodes=True;t=m.node_tree;p=t.nodes['Principled BSDF'];p.inputs['Base Color'].default_value=((.34,.32,.27,1) if on else (.013,.013,.0125,1));p.inputs['Roughness'].default_value=.34;p.inputs['Coat Weight'].default_value=.5
    if on:
        g=G._n(t,'ShaderNodeTexCoord');v=G._n(t,'ShaderNodeVectorMath',operation='LENGTH');t.links.new(g.outputs['Object'],v.inputs[0]);r=G._n(t,'ShaderNodeMapRange');t.links.new(v.outputs['Value'],r.inputs[0]);[setattr(r.inputs[i],'default_value',x) for i,x in((1,.1),(2,1.0),(3,.85),(4,.16))];t.links.new(r.outputs[0],p.inputs['Emission Strength']);p.inputs['Emission Color'].default_value=(1,.86,.62,1)
    G.lathe([(0,.17),(.45,.185),(.80,.23),(.90,.235),(.955,.21),(.975,.15),(.975,-.05)],m,n=140)
    G.strip((.0,.1,.1),dist=12,az=-52,el=40,width=2.0,length=14,turn=24,power=26000,size=.05);c=G.camera((0,-1.6,12),(0,0,0),50,4.0);s.render.image_settings.color_mode='RGBA';f=f'{T}/{on}.png';s.render.filepath=f;bpy.ops.render.render(write_still=True);return f
a=[shot(0),shot(1)];from PIL import Image
im=[Image.open(f).convert('RGBA') for f in a];o=Image.new('RGBA',(S*2,S));o.paste(im[0],(0,0));o.paste(im[1],(S,0));o.save(OUT,quality=88,method=6)
# thin mist for the page: soft noise that repeats sideways
r=np.random.default_rng(4);w,h=512,128;f=np.zeros((h,w))
for k,amp in((2,1),(4,.7),(9,.45),(20,.22)):
    g=r.random((max(2,k//2)+1,k));xs=np.arange(w)/w*k;ys=np.arange(h)/h*(g.shape[0]-1);i=xs.astype(int);j=ys.astype(int);u=xs-i;v=(ys-j)[:,None];u=u*u*(3-2*u);v=v*v*(3-2*v);A=g[:,i%k]*(1-u)+g[:,(i+1)%k]*u;f+=amp*(A[j]*(1-v)+A[j+1]*v)
f=(f-f.min())/np.ptp(f);x=np.zeros((h,w,4),np.uint8);x[...,:3]=(150,166,186);x[...,3]=np.clip((f-.42)*1.5,0,1)*120;Image.fromarray(x).save(os.path.join(os.path.dirname(OUT),'start-mist.webp'),quality=70,method=6)
