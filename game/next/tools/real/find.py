import json,gzip,glob,re,sys
from multiprocessing import Pool
K={'excavator':r'excavator|hitachi ex|komatsu|kobelco|power shovel|backhoe','bulldozer':r'bulldozer|dozer','roadsign':r'japan.*sign|sign.*japan|traffic sign|road sign','cone':r'traffic cone|safety cone','vending':r'vending','keitruck':r'kei truck|kei van|hijet|suzuki carry|subaru sambar|acty','crown':r'toyota crown|japan.*taxi|nissan cedric|crown comfort','pole':r'utility pole|japan.*pole|power pole|electric pole','barric':r'barricade|jersey barrier|guard ?rail','phone':r'phone booth|public phone|telephone booth','bike':r'mamachari|city bike|super cub|honda cub','japan':r'tokyo|shinjuku|izakaya|japanese (street|house|shop|building|alley)|konbini','drum':r'oil drum|oil barrel','trafficlight':r'traffic light|traffic signal','postbox':r'japan.*post ?box|japan.*mailbox','truck':r'isuzu|hino |mitsubishi fuso|dump truck','roller':r'road roller|generator|site office|portable toilet'}
R={k:re.compile(v,re.I) for k,v in K.items()}
def f(p):
    o=[]
    for u,m in json.load(gzip.open(p)).items():
        n=m.get('name','');t=n+' '+' '.join(x['name'] for x in m.get('tags',[]))
        for k,r in R.items():
            if r.search(n if k not in('japan',) else t):
                th=[i['url'] for i in m.get('thumbnails',{}).get('images',[]) if 200<=i.get('width',0)<=800]
                o.append((k,u,n[:60],m.get('license'),m.get('faceCount',0),m.get('likeCount',0),m.get('user',{}).get('username',''),(m.get('archives',{}).get('glb')or{}).get('textureCount',0),th[:1]))
    return o
if __name__=='__main__':
    A=[x for l in Pool(4).map(f,glob.glob('meta/*.gz')) for x in l];json.dump(A,open('hits.json','w'))
    ok={'by','cc0','by-sa'}
    for k in K:
        L=sorted([a for a in A if a[0]==k and a[3] in ok and a[4]>300],key=lambda a:-a[5]);print('##',k,len(L))
        for a in L[:14]:print(a[1],a[3],a[4],a[5],a[7],a[2],'|',a[6])
