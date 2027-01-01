// GLSL as three.js hands it to WebGL -> WGSL for our own WebGPU layer (src/wgl.js).  node wg/translate.js <prog.json> <out.json> [only index]
// prog.json: [[vertex, fragment], ...]. Needs glslangValidator, spirv-opt (apt: glslang-tools, spirv-tools) and naga (cargo install naga-cli; NAGA=<path>)
// What changes on the way: every plain uniform goes into one block per program (offsets are worked out here and written down), a sampler becomes a texture and a sampler,
// matrices among the attributes become columns, points become quads, clip space is turned so that a row in memory is the row OpenGL would have written.
const fs=require('fs'),os=require('os'),path=require('path'),{execFile}=require('child_process'),crypto=require('crypto');
const NAGA=process.env.NAGA||'naga',TMP=fs.mkdtempSync(path.join(os.tmpdir(),'wgsl-'));
const sh=(c,a)=>new Promise((ok,no)=>execFile(c,a,{maxBuffer:1<<28},(e,o,r)=>e?no(new Error((o+r).slice(0,1500)||String(e))):ok(o)));
const hash=s=>{let a=0x811c9dc5,b=0x1b873593;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b+c,2654435761)^(b>>>13);}return (a>>>0).toString(36)+(b>>>0).toString(36);};
const close=(s,i,o='(',c=')')=>{let d=0;for(;i<s.length;i++){if(s[i]===o)d++;else if(s[i]===c&&!--d)return i;}return -1;};
const args=s=>{const r=[];let d=0,a='';for(const c of s){if('([{'.includes(c))d++;if(')]}'.includes(c))d--;if(c===','&&!d){r.push(a);a='';}else a+=c;}r.push(a);return r;};
const SAMP=/^(u|i)?sampler(2D|3D|Cube|2DArray)(Shadow)?$/,Q='(?:(?:highp|mediump|lowp|flat|smooth|centroid)\\s+)*';
const TEX=t=>{const m=t.match(SAMP);return{glsl:(m[1]||'')+'texture'+m[2],smp:m[3]?'samplerShadow':'sampler',dim:{'2D':'2d','3D':'3d',Cube:'cube','2DArray':'2d-array'}[m[2]],kind:m[3]?'depth':m[1]==='u'?'uint':m[1]==='i'?'sint':'float'};};
const SZ={float:[4,4],int:[4,4],uint:[4,4],bool:[4,4],vec2:[8,8],vec3:[12,16],vec4:[16,16],ivec2:[8,8],ivec3:[12,16],ivec4:[16,16],uvec2:[8,8],uvec4:[16,16],mat3:[48,16],mat4:[64,16]};
const up=(x,a)=>Math.ceil(x/a)*a;
async function pre(src,stage,n){const f=`${TMP}/${n}.pre.${stage}`;fs.writeFileSync(f,src.replace(/^#extension.*$/gm,''));let s=await sh('glslangValidator',['-E','-S',stage,f]);
  return s.replace(/^\s*#(line|version|extension|pragma).*$/gm,'').replace(/\n\s*\n+/g,'\n');}
// declarations at the top level only: walk the text and cut it into statements
function cut(s){const out=[];let d=0,p=0,st=0;for(let i=0;i<s.length;i++){const c=s[i];if(c==='(')p++;else if(c===')')p--;else if(c==='{')d++;else if(c==='}'){d--;if(!d&&!p&&!/^\s*(struct|uniform|const)\b/.test(s.slice(st,i))&&!/=\s*\{?/.test(s.slice(st,s.indexOf('{',st)))){out.push(s.slice(st,i+1));st=i+1;}}else if(c===';'&&!d&&!p){out.push(s.slice(st,i+1));st=i+1;}}if(s.slice(st).trim())out.push(s.slice(st));return out;}
function parse(s){const P={structs:{},uni:[],tex:[],io:[],body:[]};
  for(let t of cut(s)){const x=t.trim();let m;
    if((m=x.match(/^struct\s+(\w+)\s*\{([\s\S]*)\}\s*;$/))){P.structs[m[1]]=m[2].split(';').map(l=>l.trim()).filter(Boolean).flatMap(l=>{const k=l.replace(/\b(highp|mediump|lowp)\s+/g,'').match(/^(\w+)\s+([\s\S]+)$/);return k[2].split(',').map(n=>{const q=n.trim().match(/^(\w+)\s*(?:\[\s*(\d+)\s*\])?$/);return{type:k[1],name:q[1],n:q[2]?+q[2]:0};});});P.body.push(t);continue;}
    if((m=x.match(new RegExp('^(layout\\s*\\([^)]*\\)\\s*)?((?:(?:highp|mediump|lowp|flat|smooth|centroid|invariant)\\s+)*)(uniform|in|out)\\s+('+Q+')(\\w+)\\s+([\\s\\S]*);$')))){
      const flat=/flat/.test(m[2]+m[4]),loc=m[1]&&m[1].match(/location\s*=\s*(\d+)/);
      for(const n of args(m[6])){const q=n.trim().match(/^(\w+)\s*(?:\[\s*([^\]]+?)\s*\])?$/);if(!q)throw new Error('declaration: '+x.slice(0,200));const v={name:q[1],type:m[5],n:q[2]!==undefined?+q[2]:-1,flat,loc:loc?+loc[1]:-1};if(q[2]!==undefined&&!Number.isInteger(v.n))throw new Error('array size: '+x.slice(0,200));
        if(m[3]==='uniform')(SAMP.test(m[5])?P.tex:P.uni).push(v);else P.io.push({...v,dir:m[3]});}
      continue;}
    P.body.push(t);}
  return P;}
// a sampler can only be put together where it is used, so functions that take one take two
function samplers(code,tex){const names=new Map(tex.map(t=>[t.name,t.type]));
  const fn=new Map();const rx=/\b(\w+)\s+(\w+)\s*\(([^(){};]*)\)\s*\{/g;let m;const heads=[];while((m=rx.exec(code))){if(/^(else|return)$/.test(m[1])||!/sampler/.test(m[3]))continue;heads.push(m[0]);const a=args(m[3]).map(x=>x.match(/(\w*sampler\w+)\s+(\w+)\s*$/));if(!fn.has(m[2]))fn.set(m[2],new Set());a.forEach((x,i)=>x&&SAMP.test(x[1])&&fn.get(m[2]).add(i));}
  const one=(txt,N)=>{let out='',i=0;const id=/[A-Za-z_]\w*/y;
    while(i<txt.length){id.lastIndex=i;const w=/\w/.test(txt[i-1]||'')?null:id.exec(txt);if(!w){out+=txt[i++];continue;}const t=w[0],j=i+t.length;
      let k=j;while(/\s/.test(txt[k]||''))k++;
      if(txt[k]==='('&&(fn.has(t)||/^(texelFetch|textureSize|texelFetchOffset)$/.test(t))){const e=close(txt,k),a=args(txt.slice(k+1,e)),S=fn.get(t);const r=a.map((x,q)=>{const nm=x.trim().replace(/\s*\[\s*0\s*\]$/,'');if(S?S.has(q)&&N.has(nm):q===0&&N.has(nm))return S?nm+'_T,'+nm+'_S':nm+'_T';return one(x,N);});out+=t+'('+r.join(',')+')';i=e+1;continue;}
      if(N.has(t)&&txt[i-1]!=='.'){let e=j;if(txt[k]==='['){e=close(txt,k,'[',']')+1;}out+=N.get(t)+'('+t+'_T,'+t+'_S)';i=e;continue;}
      out+=t;i=j;}
    return out;};
  let out='';for(const st of cut(code)){const h=st.match(/^(\s*(?:\w+\s+)*?\w+\s+\w+\s*)\(([^(){};]*)\)(\s*[;{])/);
    if(h&&/sampler/.test(h[2])){const N=new Map(names);const ps=args(h[2]).map(a=>{const x=a.match(/(\w*sampler\w+)\s+(\w+)\s*$/);if(!x)return a;N.set(x[2],x[1]);const T=TEX(x[1]);return `highp ${T.glsl} ${x[2]}_T,highp ${T.smp} ${x[2]}_S`;});out+=h[1]+'('+ps.join(',')+')'+one(st.slice(h[0].length-h[3].length),N);}
    else{const N=new Map(names);if(h)for(const a of args(h[2])){const x=a.trim().match(/(\w+)$/);x&&N.delete(x[1]);}out+=one(st,N);}}
  return out;}
function layout(uni,structs){let o=0;const R=[],lines=[];
  const put=(t,n)=>{if(structs[t]){const s=ssize(t);return s;}const z=SZ[t];if(!z)throw new Error('uniform type '+t);return z;};
  const ssize=t=>{let q=0;for(const f of structs[t]){const z=SZ[f.type]||ssize(f.type),k=f.n?[up(z[0],16)*f.n,16]:z;q=up(q,k[1])+k[0];}return[up(q,16),16];};
  for(const u of uni){if(u.n===0)continue;const arr=u.n>0,z=put(u.type),st=arr?up(z[0],16):z[0],al=arr||structs[u.type]?16:z[1];o=up(o,al);
    const pad=arr&&z[0]<12;   // WGSL has no small array steps: each element takes four numbers
    lines.push(`highp ${pad?{f:'vec4',v:'vec4',i:'ivec4',u:'uvec4',b:'ivec4'}[u.type[0]]:u.type} ${pad?u.name+'_A':u.name}${arr?`[${u.n}]`:''};`);
    if(structs[u.type]){for(let i=0;i<(arr?u.n:1);i++){let q=0;for(const f of structs[u.type]){const fz=SZ[f.type];if(f.n||!fz)throw new Error('struct in struct');q=up(q,fz[1]);if(!f.name.startsWith('pad_'))R.push([`${u.name}${arr?`[${i}]`:''}.${f.name}`,f.type,1,o+i*st+q,0]);q+=fz[0];}}}
    else R.push([u.name+(arr?'[0]':''),u.type,arr?u.n:1,o,st]);
    if(pad)R[R.length-1].pad=true;o+=arr?st*u.n:st;}
  return{R,lines,size:up(o,16)};}
// an image that is compared with a depth is a depth texture: naga leaves them all as plain ones
function deep(w,stage){const P=new Map();const parts=w.split(/^(?=(?:@\w+(?:\([^)]*\))?\s*)*fn )/m);
  const heads=parts.map(p=>{const m=p.match(/fn (\w+)\(([\s\S]*?)\)(?: ->| \{)/);return m?{n:m[1],a:args(m[2]).map(x=>x.split(':')[0].trim())}:null;});const need=new Map(),glob=new Set();let more=true;
  while(more){more=false;parts.forEach((p,i)=>{const h=heads[i];if(!h)return;const hit=x=>{x=x.trim();const k=h.a.indexOf(x);if(k>=0){const s=need.get(h.n)||new Set();if(!s.has(k)){s.add(k);need.set(h.n,s);more=true;}}else if(!glob.has(x)){glob.add(x);more=true;}};
      for(const m of p.matchAll(/textureSampleCompare(?:Level)?\((\w+),\s*(\w+),/g)){hit(m[1]);hit(m[2]);}for(const [f,s] of need)for(const m of p.matchAll(new RegExp('\\b'+f+'\\(','g'))){if(/fn $/.test(p.slice(0,m.index)))continue;const b=m.index+f.length,a=args(p.slice(b+1,close(p,b)));for(const k of s)hit(a[k]);}});}
  const D=t=>t.replace(/texture_(2d|cube|2d_array)<f32>/,'texture_depth_$1').replace(/: sampler$/,': sampler_comparison');
  return parts.map((p,i)=>{const h=heads[i];if(!i||!h){for(const g of glob)p=p.replace(new RegExp('var '+g+': (?:texture_\\w+<f32>|sampler\\b)'),D);return p;}for(const k of need.get(h.n)||[])p=p.replace(new RegExp('\\b'+h.a[k]+': (?:texture_\\w+<f32>|sampler\\b)'),D);return p;}).join('');}
const index=(code,name,sw)=>{const rx=new RegExp('\\b'+name+'\\s*\\[','g');let m,out='',p=0;while((m=rx.exec(code))){const b=code.indexOf('[',m.index),e=close(code,b,'[',']');out+=code.slice(p,m.index)+name+'_A['+index(code.slice(b+1,e),name,sw)+']'+sw;p=e+1;rx.lastIndex=p;}return out+code.slice(p);};
async function one(vs,fs_,n){
  const V=parse(await pre(vs,'vert',n)),F=parse(await pre(fs_,'frag',n)),structs={...V.structs,...F.structs};
  const uni=[],seen=new Map();for(const u of [...V.uni,...F.uni]){if(seen.has(u.name)){const w=seen.get(u.name);if(w.type!==u.type||w.n!==u.n)throw new Error('two uniforms '+u.name);continue;}seen.set(u.name,u);uni.push(u);}
  const points=/\bgl_PointSize\b/.test(V.body.join(''))&&/\bgl_PointCoord\b/.test(F.body.join(''));
  // attributes
  const attr=[];let al=0,adecl='',ainit='';for(const a of V.io.filter(a=>a.dir==='in')){const c=a.type==='mat4'?4:a.type==='mat3'?3:1,int=/^(u?int|[ui]vec\d)$/.test(a.type);attr.push({name:a.name,type:a.type,loc:al,int});
      if(c>1){for(let i=0;i<c;i++)adecl+=`layout(location=${al+i}) in highp vec${c} ${a.name}_c${i};\n`;adecl+=`highp ${a.type} ${a.name};\n`;ainit+=`${a.name}=${a.type}(${[...Array(c)].map((_,i)=>a.name+'_c'+i)});`;}
      else if(int)adecl+=`layout(location=${al}) in highp ${a.type} ${a.name};\n`;
      else{adecl+=`layout(location=${al}) in highp ${a.type} ${a.name}_i;\nhighp ${a.type} ${a.name};\n`;ainit+=`${a.name}=_as[${al>>2}][${al&3}]>1.?floor(${a.name}_i*_as[${al>>2}][${al&3}]+.5):${a.name}_i;`;}
      al+=c;}
  uni.push({name:'_as',type:'vec4',n:4},{name:'_vp',type:'vec4',n:-1});
  // naga writes the block without its offsets, so WGSL's own packing must give the same ones: whole sixteens first, structs filled up to sixteens
  for(const t of new Set(uni.map(u=>u.type).filter(t=>structs[t]))){let q=0;for(const f of structs[t]){q=up(q,SZ[f.type][1])+SZ[f.type][0];}if(!structs[t].some(f=>f.name==='pad_0'))for(let i=0;q%16;q+=4,i++)structs[t].push({type:'float',name:'pad_'+i,n:0});}
  const rank=u=>structs[u.type]||u.n>0||SZ[u.type][0]%16===0?0:u.type.endsWith('3')?1:SZ[u.type][0]===8?2:3;uni.sort((a,b)=>rank(a)-rank(b));
  const L=layout(uni,structs);{let q=0;for(const u of uni){if(u.n===0)continue;const at=up(q,structs[u.type]?Math.max(...structs[u.type].map(f=>SZ[f.type][1])):u.n>0?16:SZ[u.type][1]),m=L.R.find(r=>r[0].split(/[\[.]/)[0]===u.name)[3];if(at!==m)throw new Error(`packing of ${u.name}: ${at} is not ${m}`);
    const z=structs[u.type]?up(structs[u.type].reduce((q,f)=>up(q,SZ[f.type][1])+SZ[f.type][0],0),16):SZ[u.type][0];q=at+(u.n>0?up(z,16)*u.n:z);}}
  // varyings
  const vary=new Map();let vl=0;const W={float:1,vec2:1,vec3:1,vec4:1,mat3:3,mat4:4,mat2:2,int:1,uint:1};
  for(const v of [...V.io.filter(v=>v.dir==='out'),...F.io.filter(v=>v.dir==='in')])if(!vary.has(v.name)){vary.set(v.name,{...v,l:vl});vl+=(W[v.type]||1)*Math.max(1,v.n);}
  // what the fragment shader reads and the vertex shader never wrote: zero, as in OpenGL
  for(const v of F.io.filter(v=>v.dir==='in'))if(!V.io.some(o=>o.dir==='out'&&o.name===v.name))V.io.push({...v,dir:'out'});const vzero=V.io.filter(o=>o.dir==='out'&&o.n<0).map(o=>`${o.name}=${o.type}(0);`).join('');
  const vdecl=(io,dir)=>{let s='',pre='',post='';for(const x of io){const v=vary.get(x.name),w=W[v.type]||1,k=v.n>0?v.n:1,fl=v.flat||/^(u|i)/.test(v.type)?'flat ':'';
      if(w>1||v.n>0){const ct=w>1?'vec'+w:v.type;s+=`highp ${v.type} ${v.name}${v.n>0?`[${v.n}]`:''};\n`;for(let a=0;a<k;a++)for(let c=0;c<w;c++){const q=`${v.name}_v${a}_${c}`,e=v.name+(v.n>0?`[${a}]`:'')+(w>1?`[${c}]`:'');s+=`layout(location=${v.l+a*w+c}) ${fl}${dir} highp ${ct} ${q};\n`;if(dir==='in')pre+=`${e}=${q};`;else post+=`${q}=${e};`;}}
      else s+=`layout(location=${v.l}) ${fl}${dir} highp ${v.type} ${v.name};\n`;}return{s,pre,post};};
  const vo=vdecl(V.io.filter(v=>v.dir==='out'),'out'),fi=vdecl(F.io.filter(v=>v.dir==='in'),'in'),FO=F.io.filter(v=>v.dir==='out');
  const tex=[],bind=new Map();for(const t of [...V.tex,...F.tex]){if(t.n===0||bind.has(t.name))continue;if(t.n>1)throw new Error('sampler array '+t.name);bind.set(t.name,2+tex.length*2);tex.push(t);}
  const build=(P,extra,stage)=>{let b=P.body.join('\n');b=samplers(b,tex);
    for(const u of uni)if(u.n>0&&SZ[u.type]&&SZ[u.type][0]<12)b=index(b,u.name,u.type==='float'||u.type==='int'||u.type==='uint'?'.x':'.xy');
    b=b.replace(/\bgl_VertexID\b/g,points?'gl_InstanceIndex':'gl_VertexIndex').replace(/\bgl_InstanceID\b/g,'gl_InstanceIndex').replace(/\bvoid\s+main\s*\(\s*(void)?\s*\)/,'void main_()');
    if(points)b=b.replace(/\bgl_PointSize\b/g,'_ps').replace(/\bgl_PointCoord\b/g,'_pc');else b=b.replace(/\bgl_PointSize\b/g,'_ps');
    const T=tex.map(t=>{const k=TEX(t.type),i=bind.get(t.name);return `layout(set=0,binding=${i}) uniform highp ${k.glsl} ${t.name}_T;layout(set=0,binding=${i+1}) uniform highp ${k.smp} ${t.name}_S;\n`;}).join('');
    const st=[...new Set(uni.filter(u=>structs[u.type]).map(u=>u.type))].map(s=>`struct ${s}{${structs[s].map(f=>`highp ${f.type} ${f.name};`).join('')}};\n`).join('');for(const s of uni.filter(u=>structs[u.type]).map(u=>u.type))b=b.replace(new RegExp('struct\\s+'+s+'\\s*\\{[^}]*\\}\\s*;'),'');
    const head='#version 310 es\n#extension GL_EXT_samplerless_texture_functions : require\n#extension GL_OES_shader_io_blocks : enable\n'+'#define average average_\n#define smooth_ smooth\nprecision highp float;precision highp int;'+['texture2D','texture3D','textureCube','texture2DArray','utexture2D','sampler2D','sampler3D','samplerCube','sampler2DArray','usampler2D','sampler2DShadow','sampler2DArrayShadow','samplerCubeShadow','usampler3D'].map(t=>`precision highp ${t};`).join('')+'\n';
    const nan='bool isnan_(highp float x){return (floatBitsToUint(x)&0x7fffffffu)>0x7f800000u;}bool isinf_(highp float x){return (floatBitsToUint(x)&0x7fffffffu)==0x7f800000u;}\n'+[2,3,4].map(n=>['isnan','isinf'].map(f=>`bvec${n} ${f}_(highp vec${n} x){return bvec${n}(${[...'xyzw'].slice(0,n).map(c=>`${f}_(x.${c})`).join()});}`).join('')).join('')+'\n';b=b.replace(/\b(isnan|isinf|modf)\s*\(/g,'$1_(');const mo=['float','vec2','vec3','vec4'].map(t=>`highp ${t} modf_(highp ${t} x,out highp ${t} i){i=trunc(x);return x-i;}`).join('')+'\n';
    return head+(/\bis(nan|inf)_/.test(b)?nan:'')+(/\bmodf_/.test(b)?mo:'')+st+`layout(std140,set=0,binding=0) uniform _U{${L.lines.join('')}};\n`+T+extra+b;};
  const pc=vl;
  const v=build(V,'highp float _ps;\n'+adecl+vo.s+(points?`layout(location=${pc}) out highp vec2 _pcO;\n`:''),'vert')+`\nvoid main(){_ps=1.;${vzero}${ainit}main_();${vo.post}${points?`highp vec2 q=vec2(float(gl_VertexIndex&1),float(gl_VertexIndex>>1));_pcO=q;gl_Position.xy+=(vec2(q.x,1.-q.y)-.5)*_ps*2./_vp.xy*gl_Position.w;`:''}gl_Position.y=-gl_Position.y;gl_Position.z=(gl_Position.z+gl_Position.w)*.5;}`;
  const f=build(F,fi.s+(points?`layout(location=${pc}) in highp vec2 _pc;\n`:'')+FO.map((o,i)=>`layout(location=${o.loc>=0?o.loc:i}) out highp ${o.type} ${o.name};\n`).join(''),'frag')+`\nvoid main(){${fi.pre}main_();}`;
  const comp=async(src,stage)=>{const b=`${TMP}/${n}.${stage}`;src=src.replace(/\bhighp\s+(bool|void|[A-Z]\w*)\b(?=\s)/g,'$1');fs.writeFileSync(b,src);await sh('glslangValidator',['-V','--target-env','vulkan1.0','-S',stage,'-o',b+'.spv',b]);await sh('spirv-opt',['--eliminate-dead-functions','--eliminate-dead-variables','--eliminate-dead-const','--strip-debug',b+'.spv','-o',b+'.o.spv']);await sh(NAGA,['--validate','0','--keep-coordinate-space',b+'.o.spv',b+'.wgsl']);return deep(fs.readFileSync(b+'.wgsl','utf8'),stage);};
  const wv=await comp(v,'vert'),wf=await comp(f,'frag');
  const has=(w,i)=>new RegExp(`@binding\\(${i}\\)`).test(w);
  const T=tex.map(t=>{const i=bind.get(t.name),k=TEX(t.type);return{name:t.name+(t.n===1?'[0]':''),type:t.type,b:i,dim:k.dim,kind:k.kind,t:(has(wv,i)?1:0)|(has(wf,i)?2:0),s:(has(wv,i+1)?1:0)|(has(wf,i+1)?2:0)};}).filter(t=>t.t);
  const txt=v+f,al2=L.R.filter(r=>r[0].startsWith('_')||new RegExp('\\b'+r[0].split(/[\[.]/)[0]+'(_A)?\\b').test(txt.replace(/uniform _U\{[\s\S]*?\};/g,'')));
  return{v:wv,f:wf,size:L.size,u:al2.map(r=>[r[0],r[1],r[2],r[3],r[4]]),tex:T,attr,points,ub:(has(wv,0)?1:0)|(has(wf,0)?2:0),out:FO.length};}
module.exports={one,hash};
if(require.main===module)(async()=>{const [,,inp,out,only]=process.argv,P=JSON.parse(fs.readFileSync(inp)),R={},bad=[];let i=0;const N=only!==undefined?[+only]:P.map((_,i)=>i);
  await Promise.all([...Array(4)].map(async()=>{while(i<N.length){const k=N[i++];const [a,b]=P[k];try{R[hash(a+'\0'+b)]=await one(a,b,k);}catch(e){bad.push([k,e.message]);}}}));
  fs.writeFileSync(out,JSON.stringify(R));console.log(Object.keys(R).length+' of '+N.length+' shaders translated');const g={};for(const [k,m] of bad){const s=(m.match(/(ERROR:.*|error.*|Error.*)/)||[m])[0].replace(/\d+/g,'#').slice(0,160);(g[s]??=[]).push(k);}for(const s in g)console.log(g[s].length+'x',s,'e.g.',g[s].slice(0,3).join());if(only!==undefined&&bad[0])console.log(bad[0][1],TMP);else fs.rmSync(TMP,{recursive:true});})();
