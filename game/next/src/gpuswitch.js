// The choice between the WebGL game and the same game on WebGPU, on the start screen. WebGL until the player asks for the other one.
// 'try' is written before the start and 'on' once the game stands: a start that never got there finds 'try' and goes back to WebGL by itself.
const KEY='onit-gpu';
export function gpuSwitch(){let v='';try{v=localStorage.getItem(KEY)||'';}catch(e){}const asked=window.__gpu||/[?&]gpu\b/.test(location.search),put=x=>{try{localStorage.setItem(KEY,x);return localStorage.getItem(KEY)===x;}catch(e){return false;}};
  const bot=window.__shot||window.__bot,fell=!asked&&v==='try';if(fell)put('fell');const on=!!(asked||v==='on'||v==='ask');if(on&&!asked)put('try');
  const fail=m=>{if(asked)return;put('fell');location.reload();};
  return{on,fail,up(gpu){if(on&&!asked)put(gpu?'on':'fell');if(gpu&&!bot)document.body.classList.add('fps');const d=document.getElementById('bfGpu');if(!d)return;const b=d.querySelector('button'),n=d.querySelector('small');d.hidden=false;if(!navigator.gpu){n.textContent='GRAPHICS: STANDARD. NO WEBGPU IN THIS BROWSER';b.hidden=true;b.style.display='none';return;}n.textContent=gpu?'GRAPHICS: WEBGPU (TEST)':v==='try'||v==='fell'||on?'GRAPHICS: STANDARD. WEBGPU DID NOT START':'GRAPHICS: STANDARD';b.textContent=gpu?'BACK TO STANDARD':on||v==='try'||v==='fell'?'TRY WEBGPU AGAIN':'TRY WEBGPU (TEST)';
    b.onclick=()=>{if(put(gpu?'off':'ask'))location.reload();else b.textContent='NEEDS BROWSER STORAGE';};}};}
