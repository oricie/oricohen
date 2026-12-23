# python3 tools/pit-slim.py : makes the first person files lighter, same format. Run once after pit-pack.py and rig-pack.py.
# Places and texture coordinates keep 14 of 16 bits (a tenth of a millimetre, an eighth of a texel); the pictures are written a little harder.
import zlib,struct,json,os,io,numpy as np
from PIL import Image
A=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/assets/';tot=0
for n in ('pit','rig'):
    z=zlib.decompress(open(A+n+'.bin','rb').read());l=struct.unpack('<I',z[:4])[0];nv=json.loads(z[4:4+l])['nv'];o=4+l;out=[z[:o]]
    for c in range(5):
        r=np.frombuffer(z[o:o+2*nv],np.uint8);v=np.cumsum(r[:nv].astype(np.int64)+r[nv:].astype(np.int64)*256)&65535;o+=2*nv
        v=np.minimum((v+2)//4*4,65532)if c<3 else np.minimum((v+2)//4*4,65532);d=np.diff(v,prepend=0)&65535;out+=[(d&255).astype(np.uint8).tobytes(),(d>>8).astype(np.uint8).tobytes()]
    b=zlib.compress(b''.join(out)+z[o:],9);open(A+n+'.bin','wb').write(b);tot+=len(b);print(n,len(b)//1024)
for n,q in (('pit-c',74),('pit-l',80),('rig-c',74),('rig-l',80)):
    s=os.path.getsize(A+n+'.webp');i=Image.open(A+n+'.webp').convert('RGB');b=io.BytesIO();i.save(b,'webp',quality=q,method=6)
    if len(b.getvalue())<s:open(A+n+'.webp','wb').write(b.getvalue())
    tot+=os.path.getsize(A+n+'.webp');print(n,os.path.getsize(A+n+'.webp')//1024)
print('all',(tot+os.path.getsize(A+'visor-rim.webp'))//1024,'KB')
