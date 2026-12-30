// embedded data is decoded in place: the published page may not fetch data: addresses
export const buf=async p=>{const a=window.__ASSETS&&window.__ASSETS[p];if(a){const s=atob(a.slice(a.indexOf(',')+1)),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);if(a.startsWith('data:application/x-packed'))return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();return u.buffer;}return(await fetch(p)).arrayBuffer();};
// a render target back as bytes; on WebGPU that takes a moment, so always wait for it
export const readPx=async(ren,rt,w,h,a)=>{const g=ren.getContext();if(!g.isGPU){ren.readRenderTargetPixels(rt,0,0,w,h,a);return a;}a.set(await g.readAsync(ren.properties.get(rt).__webglFramebuffer,0,0,w,h));return a;};
export const vcol=(m,extra)=>{const p=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{p(s,r);extra(s);};return m;};
