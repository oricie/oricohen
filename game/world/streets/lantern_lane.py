# LANTERN LANE, the first street of the city: a drinking lane three metres wide.  python streets/lantern_lane.py <textures> <art> <what> <out>
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/..')
from kit import *
def lane(ph,art,U=18.):
    k=Kit('lantern_lane',ph,art,3);k.ground(-1.5,U)
    # left: a glazed front, then the open grill with its curtains, then more fronts
    k.timber(-1,-1.5,1.9);k.timber(-1,.4,1.75);k.box('post',-1,2.15,2.35,-.05,.14,0,2.7,.006);k.pic('stickers',-1,2.17,2.33,.142,.6,2.3)
    k.room(-1,2.35,5.2,1.5);k.box('cedar',-1,2.5,4.9,-.25,.12,.86,.90,.006,'u');k.box('dark',-1,2.5,4.9,-.10,-.06,0,.86);k.box('post',-1,5.2,5.32,-.05,.08,0,2.7,.006)
    k.curtain(-1,2.62,.16,seed=2);k.curtain(-1,3.10,.20,seed=5,w=.46);k.curtain(-1,5.0,.16,seed=7)
    k.timber(-1,5.35,1.8);k.timber(-1,7.2,2.2);k.timber(-1,9.5,1.9);k.shutter(-1,11.45,1.7);k.timber(-1,13.2,2.1);k.noren(-1,13.4,15.1,art='noren_navy');k.timber(-1,15.35,2.6);k.noren(-1,7.4,9.2,art='noren_red')
    # right: wall of offers, a dark door, the shutter, a bar
    k.posters(1,-1.5,2.75);k.timber(1,1.3,1.3,lamp=.0);k.shutter(1,2.75,1.75);k.box('post',1,4.55,4.7,-.05,.1,0,2.7,.006);k.timber(1,4.75,2.0);k.noren(1,4.9,6.6,art='noren_navy');k.shutter(1,6.95,1.6,m='tin');k.timber(1,8.7,2.6);k.posters(1,11.35,1.4);k.timber(1,12.8,2.2);k.noren(1,13.0,14.8,art='noren_red');k.shutter(1,15.05,1.6,up=.0);k.timber(1,16.7,1.3);k.noren(1,8.9,11.1,art='noren_white')
    for s in(-1,1):
        u=-1.5
        while u<U:
            w=k.R.choice([1.9,2.3,2.7]);e=min(U,u+w)
            k.upper(s,u,e,m=k.R.choice(['wall','tin','plaster','wall']),lit=.3)
            if e-u>.5:k.eaves(s,u,e,z=2.50+k.R.uniform(-.06,.10),out=k.R.uniform(.42,.66),m=k.R.choice(['tin','rust']))
            u=e
        for j,z in enumerate((2.86,3.2,2.62)):k.wires(s,-1.5,U,z,7,seed=j+s*7,d=.10)
    k.slabs(1,2.2,2);k.slabs(1,3.1,2);k.slabs(1,1.2,3);k.slabs(-1,5.6,4,.12);k.drain(3.6);k.drain(8.2)
    for y in(1.4,2.6,3.1,6.0):k.prop('water_manhole_cover',(.60,y,.016),y,.42)
    # light: the row of paper globes down the middle, long lanterns at the doors
    for i in range(16):k.lantern((-.02+.10*sin(i*2.1),2.9+i*.95,3.05+.05*sin(i*1.7)),'lan_plain',.19,.40,7,'round',w=9,rot=i*.13)
    k.rope('cable',(0,1.5,3.25),(0,U,3.25),.05,.007);k.lantern(k.P(-1,3.35,.42,2.28),'lan_teppan',.165,.52,7,rot=.0);k.lantern(k.P(-1,4.15,.50,2.14),'lan_yakitori',.17,.54,6,rot=.02);k.lantern(k.P(-1,4.75,.42,1.98),'lan_oden',.15,.42,7)
    k.lantern(k.P(-1,6.9,.42,2.2),'lan_motsu',.15,.48,6);k.lantern(k.P(1,4.7,.40,2.2),'lan_sake',.16,.42,6);k.lantern(k.P(1,8.6,.42,2.2),'lan_teppan',.165,.52,7);k.lantern(k.P(1,6.8,.42,2.15),'lan_maru',.15,.42,6)
    k.lightbox(-1,2.75,.60,yaw=.30);k.board(1,4.9,2.55,'bd_maruyoshi',.86,.43,1.6);k.board(1,7.0,2.75,'bd_sushi',.72,.48,2.2);k.board(-1,6.2,2.7,'bd_sakaba',.36,1.2,1.6);k.board(1,9.3,2.75,'bd_tsuki',.36,1.03,1.0);k.board(-1,9.2,2.8,'bd_ramen',.34,1.04,2.0);k.board(-1,1.3,2.62,'bd_snack',.6,.2,.8)
    k.branch((-.95,3.6,2.62),(.25,4.3,2.95),'blossom',330,.28,.050);k.branch((-.7,5.2,2.8),(.6,5.9,2.7),'maple',300,.30,.06);k.branch((1.1,5.3,2.6),(.2,5.9,2.55),'maple',220,.26)
    # further in
    k.lantern(k.P(-1,11.3,.42,2.2),'lan_teppan',.165,.52,7);k.lantern(k.P(1,12.7,.42,2.2),'lan_yakitori',.17,.54,6);k.lantern(k.P(-1,13.1,.42,2.15),'lan_sake',.16,.42,6);k.lantern(k.P(1,15.0,.42,2.2),'lan_motsu',.15,.48,6);k.lantern(k.P(-1,15.3,.42,2.2),'lan_oden',.15,.42,7)
    k.board(-1,12.2,2.7,'bd_tsuki',.36,1.03,1.2);k.board(1,14.0,2.7,'bd_sakaba',.36,1.2,1.6);k.board(-1,16.2,2.6,'bd_maruyoshi',.86,.43,1.6);k.lightbox(1,12.55,.55,yaw=-.25);k.curtain(1,14.95,.16,seed=9);k.branch((-1.0,10.6,2.7),(.3,11.4,2.9),'maple',300,.30,.06);k.branch((1.0,13.6,2.7),(-.2,14.3,2.85),'blossom',300,.28,.05)
    k.slabs(-1,9.6,4,.12);k.slabs(1,11.4,4,.12);k.drain(13.4)
    # what people leave outside
    P=k.P;k.prop('exterior_aircon_unit',P(1,3.6,.22,2.78),-pi/2,.8);k.prop('exterior_aircon_unit',P(-1,.6,.22,2.85),pi/2,.8);k.prop('exterior_aircon_unit',P(-1,7.9,.22,2.8),pi/2,.8);k.prop('exterior_aircon_unit',P(1,8.0,.22,2.8),-pi/2,.8)
    k.prop('metal_trash_can',P(1,4.35,.27,.01),.4,.78);k.prop('trashbag',P(1,4.95,.22,.0),.8,.9)
    for y in(3.35,3.8,4.3):k.prop('metal_stool_01',P(-1,y,.38,.01),y,.72)
    k.prop('standing_chalkboard_01',P(-1,2.05,.33,.0),pi/2+.35,.62);k.prop('plastic_crate_01',P(-1,5.45,.24,.0),.1);k.prop('plastic_crate_01',P(-1,5.47,.24,.262),.2);k.prop('plastic_crate_02',P(1,6.85,.26,0),1.5,.85);k.prop('plastic_broom',P(1,1.25,.10,0),pi/2,.95,None,(-.12,0));k.prop('wooden_bucket_02',P(-1,6.85,.25,0),0,.6)
    k.prop('utility_box_01',P(1,8.6,.18,0),-pi/2,.7);k.prop('small_lpg_tank',P(-1,7.15,.2,0),0,.9);k.prop('industrial_wall_lamp',P(1,1.25,.09,2.02),-pi/2,.8);k.prop('security_camera_01',P(1,2.65,.25,2.42),pi/2,.8);k.prop('power_box_01',P(-1,2.25,.17,1.62),pi/2,.6)
    k.light(P(1,1.25,.24,1.98),(1,.72,.42),10,.04)
    for s,u in((-1,.30),(1,2.68),(1,6.88),(-1,7.12)):k.pipe(s,u,0,5.5)
    k.pic('menu_a',-1,1.75,2.1,.06,1.0,1.4);k.pic('menu_b',1,4.56,4.69,.102,1.1,1.32)
    for j in range(14):
        a=k.P(-1,k.R.uniform(0,U),-.02,k.R.uniform(3.1,4.6));b=k.P(1,k.R.uniform(0,U),-.02,k.R.uniform(3.1,4.6));k.rope('cable',a,b,k.R.uniform(.1,.35),k.R.choice([.005,.008,.011]))
    k.end(U,-1);k.end(-1.5,1,'tin');q=V((0,U,0))
    k.board(1,U-.25,2.35,'bd_snack',1.6,.5,2.2,out=.7,t=.1)
    k.lantern((-.75,U-.35,2.15),'lan_oden',.17,.46,7);k.lantern((.75,U-.35,2.15),'lan_sake',.17,.46,6);k.lantern((0,U-.3,2.2),'lan_maru',.17,.46,6)
    # what a body cannot walk through: x0, y0, x1, y1
    k.col=[[*c] for c in((-1.3,2.45,-.72,3.0),(-1.5,1.7,-.95,2.3),(-1.5,3.15,-.95,4.5),(1.0,4.1,1.5,4.65),(1.05,4.7,1.5,5.2),(-1.5,5.25,-1.05,5.7),(1.05,6.6,1.5,7.1),(1.1,8.3,1.5,8.9),(-1.5,6.6,-1.02,7.4))]
    return k
if __name__=='__main__':
    ph,art,what,out=sys.argv[1:5];k=lane(ph,art);k.build();print('tris',sum(len(f)-2 for _,(v,F,_) in k.g.items() for f in F),'mats',len(k.g))
    if what=='bake':
        from bake import bake;bake(k,out,int(sys.argv[5]))
    if what=='shot':k.shot(out,(.18,.05,1.52),(-.02,5,1.42),30,(860,860),40,float(sys.argv[5]) if len(sys.argv)>5 else 0)
