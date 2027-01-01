// The name of the next place, and the stages of the night as a list.
const CSS=`.stl { list-style:none; margin:2px 0 8px; padding:0; font:600 14px/1.25 var(--f); letter-spacing:.04em; } .stl li { display:flex; gap:7px; padding:2px 0; } .stl li i { flex:none; min-width:15px; font-style:normal; font-weight:700; } .stl li.ok { opacity:.62; } .stl li.now { color:var(--am); } .stl.row { display:flex; flex-wrap:wrap; gap:3px 9px; } .stl.row span { display:none; } .stl.row li.now span { display:inline; }`;
// the place as a sign in Tokyo would write it, small over the name
const JA={DUSTY:'銀座の裏通り',SPARKS:'数寄屋橋の屋上',BULL:'虎ノ門の茶屋',ROSIE:'黒いバン','HOME IS BURNING':'屋上を守れ',KUROTATSU:'黒龍',DOC:'東京タワー'};
export function createMini(){const st=document.createElement('style');st.textContent=CSS;document.head.append(st);const mom=()=>window.__hud.kit.mom;
  return{say(name,line,id){mom()({t:name,s:line,jp:JA[name],big:!!JA[name]});},clear(){mom().clear();},tick(){}};}
// the stages as a list, for the paper map and the pause sheet
export const stageList=(L,row)=>'<ul class="stl'+(row?' row':'')+'">'+L.map(s=>`<li class="${s.done?'ok':s.now?'now':''}"><i>${s.done?'\u2713':s.n}</i>${row?`<span>${s.name}</span>`:s.name+', '+s.place}</li>`).join('')+'</ul>';
