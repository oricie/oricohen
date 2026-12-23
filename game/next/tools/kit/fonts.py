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
open(out,'w').write('// made by tools/kit/fonts.py: Latin subsets of Archivo Narrow, Covered By Your Grace, Stardos Stencil (all OFL 1.1)\nexport const FONTS='+repr([list(q) for q in r]).replace("'",'"')+';\n')
