// node game/next/pack.js  ->  game/next/page.html : one self-contained page (code + every asset the code names). Data files that shrink go in as gzip; util.js opens them.
const fs=require('fs'),Z=require('zlib'),D=__dirname+'/';const js=fs.readFileSync(D+'bundle.js','utf8');const M={webp:'image/webp',json:'application/json',bin:'application/octet-stream'};const A={};
for(const n of new Set([...js.matchAll(/assets\/[\w-]+\.(?:webp|json|bin)/g)].map(m=>m[0]))){const raw=fs.readFileSync(D+n);let b=raw;if(n.endsWith('.bin')){const z=Z.gzipSync(b,{level:9});if(z.length<b.length*.95)b=z;}A[n]='data:'+(n.endsWith('.bin')&&b!==raw?'application/x-packed':M[n.split('.').pop()])+';base64,'+b.toString('base64');}
// what the memo shows comes first in the file, so that it can be read while the rest is still on its way
let h=fs.readFileSync(D+'index.html','utf8');const E={};for(const [n] of h.matchAll(/assets\/[\w-]+\.webp/g)){E[n]=A[n]||'data:image/webp;base64,'+fs.readFileSync(D+n).toString('base64');delete A[n];}
h=h.replace('<script>',()=>'<script>window.__ASSETS='+JSON.stringify(E)+';</script>\n<script>').replace('<script src="bundle.js"></script>',()=>'<script>Object.assign(window.__ASSETS,'+JSON.stringify(A)+');</script>\n<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
// node pack.js street -> street.html : the same city, on foot
const ST=process.argv[2]==='street';if(ST)h=h.replace('<title>One Night in Tokyo</title>','<title>Tokyo Streets, 1989</title>').replace(/<meta name="claude:search"[^>]*>/,'').replace('</head>',()=>fs.readFileSync(D+'street.css.html','utf8')+'</head>');
fs.writeFileSync(D+(ST?'street.html':'page.html'),h);console.log(Object.keys(A).length,'assets',(h.length/1048576).toFixed(1),'MB');if(h.length>23*1048576)process.exit(1);
