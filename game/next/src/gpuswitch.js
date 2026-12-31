// Which graphics the game runs on. WebGPU is the default on a computer (owner, 31 Dec 2026); WebGL when the browser has no WebGPU, on phones, or by the button on the start screen.
// 'try' is written before the start and 'on' once the game stands. Two starts in a row that never got there mean it does not work here: then WebGL by itself (one may simply be a page closed early).
const KEY='onit-gfx';
export function gpuSwitch(){let v='';try{v=localStorage.getItem(KEY)||'';}catch(e){}const asked=window.__gpu||/[?&]gpu\b/.test(location.search),put=x=>{try{localStorage.setItem(KEY,x);return localStorage.getItem(KEY)===x;}catch(e){return false;}};
  const bot=window.__shot||window.__bot,hand=matchMedia('(pointer:coarse)').matches;if(v==='try2'&&!asked)put(v='fell');const on=!!(asked||navigator.gpu&&!bot&&(v==='on'||v==='ask'||v==='try'||v===''&&!hand));if(on&&!asked)put(v==='try'?'try2':'try');
  const fail=m=>{if(asked)return;put('fell');location.reload();};
  return{on,fail,up(gpu){if(on&&!asked)put(gpu?'on':'fell');const d=document.getElementById('bfGpu');if(!d)return;const b=d.querySelector('button'),n=d.querySelector('small');d.hidden=false;if(!navigator.gpu){n.textContent='GRAPHICS: STANDARD. NO WEBGPU IN THIS BROWSER';b.hidden=true;b.style.display='none';return;}
    n.textContent=gpu?'GRAPHICS: WEBGPU':v==='fell'||on?'GRAPHICS: STANDARD. WEBGPU DID NOT START':'GRAPHICS: STANDARD';b.textContent=gpu?'SWITCH TO STANDARD':v==='fell'||on?'TRY WEBGPU AGAIN':'SWITCH TO WEBGPU';
    b.onclick=()=>{if(put(gpu?'off':'ask'))location.reload();else b.textContent='NEEDS BROWSER STORAGE';};}};}
