# The few real things on the glass in flight, for assets/kit-hud.webp:  python3 tools/kit/dash.py <work dir> <out.webp> [samples] [only]
# Two dials on a bracket, the weapon plate with its switches, one caution lamp, one push button. Look, paint and light: grey.py. Straight from the front; 60 units of the page to one unit here, twice the size.
# Places on the sheet: PL below = CUT in src/kneeboard.js. What moves (needle, arc, figures) is drawn by the game.
import sys,os,math;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import bpy,grey as G
from PIL import Image
U,Z=60,2
PL=dict(gauges=[0,0,312,164],plug=[0,168,228,164],up=[232,168,228,164],down=[464,168,228,164],off=[316,0,72,72],lit=[392,0,72,72],press=[468,0,72,72],ldark=[316,76,48,48],lamber=[368,76,48,48],lred=[420,76,48,48],hub=[472,76,24,24])
SHEET=(692,332)
wk,out=sys.argv[1:3];N=int(sys.argv[3]) if len(sys.argv)>3 else 40;only=sys.argv[4].split(',') if len(sys.argv)>4 else None
def shot(name,w,h,build,span=None):
    """w,h: size on the page; span: width in units here"""
    if only and name not in only:return
    span=span or w/U;s=G.reset(N,w*Z,h*Z,True,*(('Standard','None') if name[0]=='l' and name!='lit' else ()));build();s.world.node_tree.nodes['Background'].inputs[1].default_value=.17;G.camera((0,0,12),(0,0,0),ortho=span);s.render.image_settings.color_mode='RGBA';s.render.filepath=f'{wk}/{name}.png';bpy.ops.render.render(write_still=True)
def mats():
    return dict(P=G.paint(wear=.72),B=G.plain('face',(.003,.003,.0034),.9,spec=.12),W=G.plain('white',G.WHITE,.6),M=G.paint('metal',(.30,.30,.29),.9,.02,3,.4),D=G.paint('dark',G.DARK,.6),S=G.plain('slot',(.01,.01,.01),.9))
def dial(m,x,y,r,marks):G.dial((x,y,.12),r,'','',0,(m['P'],m['B'],m['W'],None,None,m['M']),marks=marks,live=False)
def light(x=0,y=0,**k):
    a=dict(width=1.5,power=4000,az=-68,el=40,turn=24,dist=6);a.update(k);G.strip((x,y,0),**a)
def plate(m,pts):
    """the bracket: a thick casting whose edge follows the dials and runs on out of the picture at the corner of the glass"""
    n=len(pts);me=bpy.data.meshes.new('plate');me.from_pydata([(x,y,-.26) for x,y in pts]+[(x,y,0) for x,y in pts],[],[tuple(range(n))[::-1],tuple(range(n,2*n))]+[(i,(i+1)%n,n+(i+1)%n,n+i) for i in range(n)]);o=G.obj(me,'plate',m['P']);G.bevel(o,.075,4);return o
def bow(x,y,r,a0,a1,n=40):return[(x+r*math.cos(math.radians(a0+(a1-a0)*i/n)),y+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
R1=1.27   # of the casting round a dial
def gauges():
    m=mats();v=.30;q=math.degrees(math.acos((1.27-v)/R1))   # the dip between the two dials is a fillet, not a notch
    k=R1*math.sin(math.radians(q))-.02;plate(m,[(2.54,-3),(2.54,-.02)]+bow(1.27,-.02,R1,0,180-q)+bow(0,k+.10,v,-20,-160,14)+bow(-1.27,-.02,R1,q,90)+[(-3.4,1.25),(-3.4,-3)])
    for x in(-1.27,1.27):dial(m,x,-.02,.94,8)
    for x,y in((0,.50),(0,-.98)):G.screw((x,y,0),.09,m['M'],m['S'],.5+y)
    light(-.1,.05)
ROW=[(.80-i*.48) for i in range(5)]
def weapons(state):
    def f():
        m=mats();plate(m,[(3,-3),(3,1.25)]+bow(.62,-.02,R1,90,100,6)+bow(-1.12,.80,.45,90,180,16)+[(-1.57,-3)]);dial(m,.62,-.02,.94,8)
        for i,y in enumerate(ROW):
            if state=='plug':G.lathe([(0,.035),(.07,.03),(.092,.012),(.096,0)],m['M'],(-1.02,y,0),n=40,name='plug')
            else:G.toggle((-1.02,y,0),m['M'],m['M'],.95 if state=='up' else -.95,.86)
        light(-.25,-.12,width=1.75)
    return f
def button(state):
    def f():
        m=mats();z=-.10 if state=='press' else 0;G.lathe([(1.0,-.3),(1.0,.10),(.95,.16),(.83,.16),(.79,.12),(.79,-.3)],m['P'],n=128,name='collar');G.lathe([(0,-.12),(.80,-.12)],m['S'],name='well')
        c=G.paint('cap',(.10,.105,.105) if state=='off' else (.74,.72,.67),.25,.03,2,.55,.25,(.4,.4,.4));G.lathe([(0,.20+z),(.60,.20+z),(.70,.18+z),(.745,.10+z),(.745,-.12)],c,n=128,name='cap');light(-.05,.12,width=1.25,power=6000 if state!='press' else 4500)
        if state!='off':
            for p in c.node_tree.nodes:
                if p.type=='BSDF_PRINCIPLED':p.inputs['Emission Color'].default_value=(1,.92,.80,1);p.inputs['Emission Strength'].default_value=.34 if state=='lit' else .20
    return f
def lamp(state):
    def f():
        m=mats();G.lathe([(1.0,-.3),(1.0,.12),(.93,.20),(.78,.20),(.72,.10),(.72,-.3)],m['P'],n=128,name='collar')
        col={'ldark':(.030,.012,.009),'lamber':(1.0,.13,.004),'lred':(.80,.008,.004)}[state];e={'ldark':0,'lamber':.62,'lred':.75}[state]
        G.lathe([(0,.40),(.22,.385),(.42,.33),(.58,.24),(.69,.11),(.71,-.1)],G.plain('lens',col,.16,0,e),n=96,name='lens');light(-.1,.15,width=1.1,power=1500)
    return f
def hub():
    m=mats();G.lathe([(0,.5),(.55,.48),(.82,.36),(.92,0)],m['M'],n=64,name='hub');light(0,.1,width=1.2,power=3500)
shot('gauges',312,164,gauges)
for s in('plug','up','down'):shot(s,228,164,weapons(s))
for s in('off','lit','press'):shot(s,72,72,button(s),2.12)
for s in('ldark','lamber','lred'):shot(s,48,48,lamp(s),2.12)
shot('hub',24,24,hub,2.1)
S=Image.new('RGBA',(SHEET[0]*Z,SHEET[1]*Z))
for k,(x,y,w,h) in PL.items():S.paste(Image.open(f'{wk}/{k}.png').convert('RGBA'),(x*Z,y*Z))
S.save(out,quality=82,method=6,alpha_quality=80);print(S.size,os.path.getsize(out))
