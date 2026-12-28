// The name of the next place, and the stages of the night as a list.
const CSS=`
#sg { left:30px; top:24px; transform-origin:0 0; transform:scale(var(--k)); visibility:hidden; font:700 18px/22px var(--go); color:var(--wh); text-shadow:var(--edge); } #sg.on { visibility:visible; } #sg b { display:block; font-size:30px; line-height:32px; letter-spacing:.05em; }
.touch #sg { left:50%; top:calc(206px*var(--k)); transform:translateX(-50%) scale(var(--k)); transform-origin:50% 0; text-align:center; } body:has(#tk.on) #sg { visibility:hidden; }
.stl { list-style:none; margin:2px 0 8px; padding:0; font:700 12.5px/1.25 var(--tw); } .stl li { display:flex; gap:7px; padding:2px 0; color:#4a463c; } .stl li i { flex:none; width:15px; height:15px; box-sizing:border-box; border:1.5px solid currentColor; border-radius:50%; font:700 10px/12px var(--f); text-align:center; } .stl li.ok { color:#2f6b3c; } .stl li.ok i { background:#2f6b3c; color:#fff; } .stl li.now { color:#c81e2a; } .stl.row { display:flex; flex-wrap:wrap; gap:3px 9px; } .stl.row span { display:none; } .stl.row li.now span { display:inline; }
`;
export function createMini(){const st=document.createElement('style');st.textContent=CSS;document.head.append(st);const card=document.createElement('div');card.id='sg';card.innerHTML='<b></b><span></span>';document.getElementById('hud').append(card);
  let hold=0;const q=[];return{
    // the name of the next place, plain words in the upper left for a moment; a line that counts something done is never dropped
    say(name,line,id){if(id&&!q.some(o=>o[2]))hold=Math.min(hold,.1);if(!id&&q.length&&!q[q.length-1][2])q.pop();q.push([name,line,id]);if(q.length>5)q.shift();},clear(){q.length=0;hold=0;card.className='';},
    tick(dt){if(hold>0){hold-=dt;if(hold<=0)card.className='';return;}if(!q.length)return;const [a,c,id]=q.shift();card.children[0].textContent=a;card.children[1].textContent=c;card.className='on';hold=id?2.5:3.2;}};}
// the stages as a list, for the paper map and the pause sheet
export const stageList=(L,row)=>'<ul class="stl'+(row?' row':'')+'">'+L.map(s=>`<li class="${s.done?'ok':s.now?'now':''}"><i>${s.done?'\u2713':s.n}</i>${row?`<span>${s.name}</span>`:s.name+', '+s.place}</li>`).join('')+'</ul>';
