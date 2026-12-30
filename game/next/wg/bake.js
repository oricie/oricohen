// node wg/bake.js <prog.json> [...]  -> assets/wgsl.bin: every shader of the game in WGSL, lines shared between them kept once, gzip. Adds to what is there; FRESH=1 starts over
const fs=require('fs'),Z=require('zlib'),{execFileSync}=require('child_process'),O=__dirname+'/../assets/wgsl.bin',T=require('os').tmpdir()+'/wg-bake.json',{hash}=require('./translate.js');
const book={L:[],S:{}};if(!process.env.FRESH&&fs.existsSync(O))Object.assign(book,JSON.parse(Z.gunzipSync(fs.readFileSync(O))));
let P=process.argv.slice(2).flatMap(f=>JSON.parse(fs.readFileSync(f)));const seen=new Set(Object.keys(book.S));P=P.filter(p=>{const k=hash(p[0]+'\0'+p[1]);return !seen.has(k)&&seen.add(k);});
if(P.length){fs.writeFileSync(T+'.in',JSON.stringify(P));console.log(execFileSync('node',[__dirname+'/translate.js',T+'.in',T],{maxBuffer:1<<28}).toString());const R=JSON.parse(fs.readFileSync(T)),at=new Map(book.L.map((l,i)=>[l,i])),put=s=>s.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{let i=at.get(l);if(i===undefined){i=book.L.length;book.L.push(l);at.set(l,i);}return i;});
  for(const k in R)book.S[k]={...R[k],v:put(R[k].v),f:put(R[k].f)};}
const z=Z.gzipSync(JSON.stringify(book),{level:9});fs.writeFileSync(O,z);console.log(Object.keys(book.S).length,'shaders,',Math.round(z.length/1024),'KB');
