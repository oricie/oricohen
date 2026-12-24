# subsets the open fonts of the kit into src/kit-fonts.js: python fonts.py <npm folder> <out.js>
import sys,base64,io
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.merge import Merger
npm,out=sys.argv[1:3]
L=[('Kit Gothic','archivo-narrow','latin-700'),('Kit Grease','covered-by-your-grace','latin-400'),('Kit Stencil','stardos-stencil','latin-700')]
T=''.join(map(chr,range(32,127)))+'\u00d7\u00b0\u2019\u00b7\u00a5\u00f8\u00c5\u00d6\u00dc'
r=[]
for name,p,f in L:
    t=TTFont(f'{npm}/{p}/package/files/{p}-{f}-normal.woff2');o=subset.Options();o.flavor='woff2';o.layout_features=['kern'];o.hinting=False;s=subset.Subsetter(o);s.populate(text=T);s.subset(t);b=io.BytesIO();t.flavor='woff2';t.save(b);r.append((name,base64.b64encode(b.getvalue()).decode()));print(name,len(b.getvalue()))
# the lit characters of the step display: Handjet, one weight, round lamps left out for legibility
from fontTools.varLib import instancer
F_=f'{npm}/handjet/package/files/handjet-latin%s-full-normal.woff2';parts=[]
for e in('','-ext'):
    t=instancer.instantiateVariableFont(TTFont(F_%e),{a:v for a,v in dict(wght=790,ELGR=1,ELSH=2).items()});t.flavor=None;q=f'/tmp/_hj{e}.ttf';o=subset.Options();o.layout_features=['kern'];o.hinting=False;s=subset.Subsetter(o);s.populate(text=T+'\u014c\u014d\u016a\u016b\u2026\u201c\u201d\u2212');s.subset(t);t.save(q);parts.append(q)
t=Merger().merge(parts);t.flavor='woff2';b=io.BytesIO();t.save(b);r.append(('Kit Lamp',base64.b64encode(b.getvalue()).decode()));print('Kit Lamp',len(b.getvalue()))
open(out,'w').write('// made by tools/kit/fonts.py: Latin subsets of Archivo Narrow, Covered By Your Grace, Stardos Stencil, Handjet (all OFL 1.1)\nexport const FONTS='+repr([list(q) for q in r]).replace("'",'"')+';\n')
