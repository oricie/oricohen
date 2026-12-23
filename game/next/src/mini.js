// Always know where to fly: a small live map (nose up), the route to the next place, and the cards that count the stages of the night.
const CSS=`
#mn { left:20px; bottom:122px; width:168px; } #mn canvas { display:block; width:168px; height:168px; border-radius:50%; box-shadow:0 0 0 1.5px rgba(241,237,226,.45),0 4px 18px rgba(0,0,0,.6); } #mn p { margin:7px 0 0; font-size:14px; line-height:1.2; white-space:nowrap; color:var(--am); } #mn p b { color:var(--ui); font-weight:600; margin-left:7px; } .fp #mn { display:none; }
#sg { left:50%; top:27%; transform:translate(-50%,8px); text-align:center; white-space:nowrap; opacity:0; transition:opacity .3s,transform .3s; } #sg.on { opacity:1; transform:translate(-50%,0); } #sg::before { content:''; position:absolute; inset:-26px -110px; background:radial-gradient(closest-side,rgba(6,6,9,.72),rgba(6,6,9,0)); z-index:-1; } #sg small { display:block; font-size:14px; letter-spacing:.2em; color:var(--am); } #sg b { display:block; font-size:44px; line-height:1.08; letter-spacing:.05em; } #sg span { font-size:17px; } #sg.ok small { color:#8fe0a0; } #sg.ok b { font-size:26px; }
.stl { list-style:none; margin:2px 0 8px; padding:0; font:700 12.5px/1.25 var(--tw); } .stl li { display:flex; gap:7px; padding:2px 0; color:#4a463c; } .stl li i { flex:none; width:15px; height:15px; box-sizing:border-box; border:1.5px solid currentColor; border-radius:50%; font:700 10px/12px var(--f); text-align:center; } .stl li.ok { color:#2f6b3c; } .stl li.ok i { background:#2f6b3c; color:#fff; } .stl li.now { color:#c81e2a; } .stl.row { display:flex; flex-wrap:wrap; gap:3px 9px; } .stl.row span { display:none; } .stl.row li.now span { display:inline; }
.touch #mn { left:146px; bottom:auto; top:12px; width:84px; } .touch #mn canvas { width:84px; height:84px; } .touch #mn p { font-size:11px; margin-top:3px; }
@media (max-width:600px) { .touch #mn { left:auto; right:14px; top:270px; width:110px; } .touch #mn canvas { width:110px; height:110px; } #sg { top:38%; } #sg b { font-size:32px; } }
@media (max-height:430px) { #sg b { font-size:30px; } }`;
const R=460,Q=1,N=192,SEE=175;   // half the sheet and its pixels per metre; canvas size; metres from the centre to the rim
export function createMini({buildings}){const el=(t,p,id)=>{const e=document.createElement(t);if(id)e.id=id;p.append(e);return e;};el('style',document.head).textContent=CSS;const hud=document.getElementById('hud');
  const box=el('div',document.getElementById('kl')||hud,'mn'),cv=el('canvas',box),tx=el('p',box);tx.innerHTML='<span></span><b></b>';cv.width=cv.height=N;const g=cv.getContext('2d'),card=el('div',hud,'sg');card.innerHTML='<small></small><b></b><span></span>';
  // the city from above, drawn once from the buildings themselves: whatever is not a building is street
  const B=document.createElement('canvas');B.width=B.height=2*R*Q;{const c=B.getContext('2d');c.fillStyle='#6d6857';c.fillRect(0,0,B.width,B.width);for(const b of buildings){if(b.y0)continue;c.fillStyle=b.h>95?'#0e1018':b.h>42?'#171a24':'#22252f';c.fillRect((b.x0+R)*Q,(b.z0+R)*Q,(b.x1-b.x0)*Q,(b.z1-b.z0)*Q);}}
  let wait=0,hold=0,lt='',ld=-1;const q=[],K=N/2/SEE,dot=(x,z,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x*K,z*K,r,0,7);g.fill();};
  const api={
    // p, yaw: us. d: {x,z,name,dist} or null. people: [{x,z}]. foes: G.foes
    draw(dt,p,yaw,d,people,foes){wait-=dt;if(wait>0)return;wait=.05;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,N,N);g.save();g.beginPath();g.arc(N/2,N/2,N/2,0,7);g.clip();g.fillStyle='#22252f';g.fillRect(0,0,N,N);g.translate(N/2,N/2);g.rotate(yaw);
      g.drawImage(B,(-R-p.x)*K,(-R-p.z)*K,2*R*K,2*R*K);
      if(d){let x=d.x-p.x,z=d.z-p.z;const l=Math.hypot(x,z),far=l>SEE*.86;if(far){x*=SEE*.86/l;z*=SEE*.86/l;}g.strokeStyle='#ffb43a';g.lineWidth=3.4;g.setLineDash([8,6]);g.beginPath();g.moveTo(0,0);g.lineTo(x*K,z*K);g.stroke();g.setLineDash([]);
        for(let i=0;i<people.length;i++){const o=people[i],a=o.x-p.x,b=o.z-p.z;if(a*a+b*b<SEE*SEE)dot(a,b,4,'#f1ede2');}
        if(far){g.save();g.translate(x*K,z*K);g.rotate(Math.atan2(z,x));g.fillStyle='#ffb43a';g.beginPath();g.moveTo(11,0);g.lineTo(-7,-9);g.lineTo(-7,9);g.fill();g.restore();}else{dot(x,z,8,'#14100a');dot(x,z,6,'#ffb43a');}}
      for(let i=0;i<foes.length;i++){const e=foes[i];if(e.hp<=0||e.gone||e.k==='part'||e.k==='lamp')continue;const a=e.p.x-p.x,b=e.p.z-p.z;if(a*a+b*b<SEE*SEE)dot(a,b,4.6,'#ff4a3c');}
      g.save();g.fillStyle='#f1ede2';g.font='700 15px sans-serif';g.textAlign='center';g.translate(0,-N/2+13);g.rotate(-yaw);g.fillText('N',0,5);g.restore();
      g.rotate(-yaw);g.fillStyle='#f1ede2';g.strokeStyle='#14100a';g.lineWidth=2;g.beginPath();g.moveTo(0,-11);g.lineTo(8,9);g.lineTo(0,5);g.lineTo(-8,9);g.closePath();g.stroke();g.fill();g.restore();
      const t=d?d.name:'',m=d?Math.round(d.dist/5)*5:-1;if(t!==lt){lt=t;tx.firstChild.textContent=t;}if(m!==ld){ld=m;tx.lastChild.textContent=m<0?'':m+' m';}},
    say(a,b,c,ok){if(ok){q.length=0;hold=0;}q.push([a,b,c,ok]);if(q.length>2)q.shift();},clear(){q.length=0;hold=0;card.className='';},
    tick(dt){if(hold>0){hold-=dt;if(hold<=.35)card.classList.remove('on');return;}if(!q.length)return;const [a,b,c,ok]=q.shift();card.children[0].textContent=a;card.children[1].textContent=b;card.children[2].textContent=c;card.className='on'+(ok?' ok':'');hold=ok?1.9:3.4;}};return api;}
// the stages as a list, for the paper map and the pause sheet
export const stageList=(L,row)=>'<ul class="stl'+(row?' row':'')+'">'+L.map(s=>`<li class="${s.done?'ok':s.now?'now':''}"><i>${s.done?'\u2713':s.n}</i>${row?`<span>${s.name}</span>`:s.name+', '+s.place}</li>`).join('')+'</ul>';
