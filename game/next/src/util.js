// embedded data is decoded in place: the published page may not fetch data: addresses
export const buf=async p=>{const a=window.__ASSETS&&window.__ASSETS[p];if(a){const s=atob(a.slice(a.indexOf(',')+1)),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);if(a.startsWith('data:application/x-packed'))return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();return u.buffer;}const F=window.__FILES;if(F&&p in F){const s=atob(JSON.parse(await(await file(F[p])).text())),u=Uint8Array.from(s,c=>c.charCodeAt(0));return p.endsWith('.bin')&&u[0]===31&&u[1]===139&&F[p].endsWith('.z.json')?new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():u.buffer;}return(await fetch(p)).arrayBuffer();};
// the published page is small and its files lie beside it (pack.js): __FILES says where. Binary files are not served to visitors, so those are base64 inside .json. All are asked for at once (fetchAll), each kept until it is used; a failed one is asked for twice more.
const got=new Map(),ask=async(u,n=2)=>{try{const r=await fetch(u);if(!r.ok)throw new Error(u+' '+r.status);return await r.blob();}catch(e){if(!n)throw e;await new Promise(r=>setTimeout(r,700));return ask(u,n-1);}};
const file=u=>{const b=got.get(u)||ask(u);got.delete(u);return b;};
export const fetchAll=()=>{for(const u of Object.values(window.__FILES||{})){const b=ask(u);b.catch(()=>{});got.set(u,b);}};
// where a picture is: inside the page, or fetched and given as a blob, so that a canvas may read it back
export const pic=async p=>{const F=window.__FILES;return F&&p in F?URL.createObjectURL(await file(F[p])):(window.__asset||(q=>q))(p);};
// a render target back as bytes; on WebGPU that takes a moment, so always wait for it
export const readPx=async(ren,rt,w,h,a)=>{const g=ren.getContext();if(!g.isGPU){ren.readRenderTargetPixels(rt,0,0,w,h,a);return a;}a.set(await g.readAsync(ren.properties.get(rt).__webglFramebuffer,0,0,w,h));return a;};
export const vcol=(m,extra)=>{const p=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{p(s,r);extra(s);};return m;};
