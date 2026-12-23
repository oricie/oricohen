// embedded data is decoded in place: the published page may not fetch data: addresses
export const buf=async p=>{const a=window.__ASSETS&&window.__ASSETS[p];if(a){const s=atob(a.slice(a.indexOf(',')+1)),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);if(a.startsWith('data:application/x-packed'))return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();return u.buffer;}return(await fetch(p)).arrayBuffer();};
export const vcol=(m,extra)=>{const p=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{p(s,r);extra(s);};return m;};
