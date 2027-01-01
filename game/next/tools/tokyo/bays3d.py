# The bays of facades.py as real geometry, for the walls near the camera (src/bays3d.js).  python bays3d.py <assets/bays.bin>
# Per bay: count, w, h; per box: x0 x1 z0 z1 d0 d1 (mm, int16), r g b (linear, sqrt coded) and material id, 16 bytes.
import sys,struct,os
dst=sys.argv[1];sys.argv=[sys.argv[0],'/tmp'];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import facades as F
q=lambda v:max(-32000,min(32000,round(v*1000)));o=[struct.pack('<I',len(F.T))]
for n,t in F.T:
    o.append(struct.pack('<IHH',len(t.b),q(t.w),q(t.h)))
    for x0,x1,z0,z1,d0,d1,c,i in t.b:o.append(struct.pack('<6h4B',*(q(v) for v in(max(x0,0),min(x1,t.w),max(z0,0),min(z1,t.h),d0,d1)),*(round(min(1,max(0,v))**.5*255) for v in c),[0,85,170,255][[F.W1,F.W2,F.FX,F.GL].index(i)]))
open(dst,'wb').write(b''.join(o));print(len(F.T),sum(len(t.b) for _,t in F.T),os.path.getsize(dst))
