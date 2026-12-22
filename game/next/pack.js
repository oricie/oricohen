// node game/next/pack.js  ->  game/next/page.html : one self-contained page (code + every asset the code names)
const fs=require('fs'),D=__dirname+'/';const js=fs.readFileSync(D+'bundle.js','utf8');const M={webp:'image/webp',json:'application/json',bin:'application/octet-stream'};const A={};
for(const n of new Set([...js.matchAll(/assets\/[\w-]+\.(?:webp|json|bin)/g)].map(m=>m[0])))A[n]='data:'+M[n.split('.').pop()]+';base64,'+fs.readFileSync(D+n).toString('base64');
let h=fs.readFileSync(D+'index.html','utf8');h=h.replace('<script>',()=>'<script>window.__ASSETS='+JSON.stringify(A)+';</script>\n<script>').replace('<script src="bundle.js"></script>',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>');
fs.writeFileSync(D+'page.html',h);console.log(Object.keys(A).length,'assets',(h.length/1048576).toFixed(1),'MB');if(h.length>15.5*1048576)process.exit(1);
