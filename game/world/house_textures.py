# Files of the geisha house, beside the page: python house_textures.py <bake dir> <poly haven textures> <models> <art> <microsoft-rocketbox/Assets>   -> walk/house/
import sys,os,json,gzip,glob,base64;from PIL import Image
B,T,Mo,A,RB=sys.argv[1:6];H=os.path.dirname(os.path.abspath(__file__));O=H+'/walk/house';AS=H+'/walk/assets';os.makedirs(O,exist_ok=True)
J=json.load(open(B+'/street.json'));json.dump(J,open(O+'/house.json','w'),separators=(',',':'));json.dump(base64.b64encode(gzip.compress(open(B+'/street.bin','rb').read(),9)).decode(),open(O+'/geo.json','w'))   # as text: the artifact site hands binary files only to the owner
sv=lambda im,n,q,s=1024:(im.thumbnail((s,s),3),im.save(f'{O}/{n}.webp',quality=q,method=6))
for m in {p['m'] for p in J['parts']}:
    if m.startswith('art:'):
        n=m.split(':')[1]
        if not os.path.exists(f'{AS}/a-{n}.webp'):sv(Image.open(f'{A}/{n}.jpg').convert('RGB'),'a-'+n,86 if 'head' in n else 80,1024 if any(k in n for k in('head','silk_red','silk_purple','sol','fusuma','tatami','tiles')) else 512)
    elif m.startswith('p:'):
        n=m[2:]
        if not os.path.exists(f'{AS}/p-{n}-d.webp'):print('missing prop',n)
g=lambda d,k:Image.open(sorted(glob.glob(f'{RB}/Avatars/{d}/Textures/*{k}*.tga'))[0])
b,h='Professions/Construction_Male_02','Adults/Male_Adult_16';c=Image.new('RGB',(2048,1024));[c.paste(Image.open(f'{A}/{n}.jpg').convert('RGB').resize((1024,1024)),(i*1024,0)) for i,n in enumerate(('sol_body','sol_head'))];c.save(O+'/f-sol-c.webp',quality=84,method=6)
m=Image.new('RGB',(2048,1024))
for i,(d,k) in enumerate(((b,'body'),(h,'head'))):q=g(d,k+'_normal').convert('RGB').resize((1024,1024),3);r,gg,_=q.split();s=g(d,k+'_specular').convert('L').resize((1024,1024),3).point(lambda v:v//2);m.paste(Image.merge('RGB',(r,gg,s)),(i*1024,0))
m.save(O+'/f-sol-n.webp',quality=80,method=6)
o=glob.glob(f'{RB}/Avatars/{h}/Textures/*opacity_color*');print('opacity',o[:1]);
if o:Image.open(o[0]).convert('RGBA').resize((512,512),3).save(O+'/f-sol-h.webp',quality=80,method=6)
print(len(os.listdir(O)),sum(os.path.getsize(O+'/'+f) for f in os.listdir(O))//1024,'KB',os.path.getsize(O+'/geo.json')//1024)
