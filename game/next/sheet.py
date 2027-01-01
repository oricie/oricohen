# python3 sheet.py <out.png> <columns> <width of one> files...: pictures on one sheet
import sys;from PIL import Image
o,c,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);I=[Image.open(f).convert('RGB') for f in sys.argv[4:]];I=[i.resize((w,i.height*w//i.width)) for i in I];h=max(i.height for i in I);s=Image.new('RGB',(w*c,h*-(-len(I)//c)))
for k,i in enumerate(I):s.paste(i,(k%c*w,k//c*h))
s.save(o)
