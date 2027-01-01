// The page before each mission: one still, what has happened, what to do. The night waits until the pilot goes on.
const P=[
 ['A gang, the Black Dragon, stole a gunship: KUROTATSU. Only DOC can arm her, so they took DOC. Dusty saw their faces.','Now he hides at the far end of a back lane in Ginza, and four gun trucks in an empty lot close it off.','Destroy the trucks, land in the lot, get out and walk into the lane. Bring him back to the helicopter.'],
 ['Sparks cut their radio, and now every one of them knows his roof.','He is alone up there. Eleven rounds left, and boots on the stairs.','Hold the roof. Then take him off it.'],
 ['They keep Bull in a tea house under the Toranomon towers, so full of smoke that he cannot run.','People pay to look at the American.','Stay out of the lights. Land on the roof, go down on foot and bring him out.'],
 ['Ken saw it from his cab: a black van, guns in front and guns behind. Rosie is in the back.','It is heading for the tunnel. Once it is inside, she is gone.','Break the escort. Stop the van. Do not hit it.'],
 ['Somebody followed you home.','Everyone you saved tonight is standing on that roof.','Defend them.'],
 ['KUROTATSU is armed. At five she flies over a city that is asleep.','Between her and them there is one aircraft. Yours.','Break her rocket pods. Follow her when she runs. Finish her at the tower.'],
 ['Doc armed her, and left one screw loose. That is Doc.','Now he hangs on a broken platform, 150 metres up. It will not hold for long.','Hold the hover. Winch him up.']];
// Behind the words stands the city itself, live, never a picture: where the lens begins, where it ends, what it looks at, its angle. [from, to, at, fov] in metres from the place (game.js gives the places)
export const VIEW=[
 ['ALLEY',[-38,30,44],[-24,21,30],[0,3,0],58],
 ['ROOF',[-44,30,40],[-30,17,29],[0,3,0],54],
 ['CLUB',[-46,26,76],[-34,15,58],[0,-6,0],58],
 ['KEN',[-4,2.4,34],[-2.5,3,26],[0,7,-20],64],
 ['home',[38,20,40],[27,11,29],[0,2,0],52],
 ['TOWER',[260,-95,330],[225,-84,285],[0,-16,0],52],
 ['TOWER',[62,40,52],[50,32,42],[0,4,0],58]];
const CSS=`
#story { position:fixed; inset:0; z-index:40; background:linear-gradient(90deg,rgba(3,4,6,.93),rgba(3,4,6,.82) 30%,rgba(3,4,6,.25) 62%,rgba(3,4,6,.05)),linear-gradient(0deg,rgba(3,4,6,.5),transparent 30%); color:var(--wh); visibility:hidden; opacity:0; transition:opacity .5s,visibility 0s .5s; cursor:pointer; overflow:hidden; } #story.on { visibility:visible; opacity:1; transition:opacity .25s; }
#story .tx { position:absolute; left:6vw; bottom:11vh; width:min(620px,56vw); } #story .k { font:600 max(15px,calc(17px*var(--k)))/1.2 var(--f); letter-spacing:.12em; color:var(--gr); }
#story h2 { margin:10px 0 18px; font:800 clamp(40px,6.2vw,104px)/.95 var(--d); letter-spacing:.03em; color:var(--gr); } #story p { margin:0 0 10px; font:500 clamp(16px,1.55vw,22px)/1.5 var(--f); max-width:30em; }
#story .do { margin:26px 0 0; padding-top:16px; border-top:1px solid rgba(222,218,207,.28); font:500 clamp(16px,1.5vw,21px)/1.45 var(--f); color:var(--am); } #story .go { margin-top:26px; font:700 max(15px,calc(17px*var(--k)))/1.3 var(--f); letter-spacing:.1em; color:var(--am); }
#story.on .tx>* { animation:stt .7s cubic-bezier(.1,.8,.2,1) both; } #story.on .tx>:nth-child(2) { animation-delay:.12s; } #story.on .tx>:nth-child(3) { animation-delay:.45s; } #story.on .tx>:nth-child(4) { animation-delay:.9s; } #story.on .tx>:nth-child(5) { animation-delay:1.35s; } #story.on .tx>:nth-child(6) { animation-delay:1.7s; } @keyframes stt { from { opacity:0; transform:translateY(16px); } }
@media (max-width:760px) { #story { background:linear-gradient(0deg,rgba(3,4,6,.95),rgba(3,4,6,.82) 48%,rgba(3,4,6,.1) 76%); } #story .tx { width:88vw; bottom:6vh; } }
@media (max-height:520px) { #story .tx { bottom:14px; } #story h2 { font-size:42px; margin:4px 0 8px; } #story p { font-size:15px; line-height:1.35; margin-bottom:6px; } #story .do { margin-top:8px; padding-top:8px; font-size:15px; line-height:1.35; } #story .go { margin-top:10px; } }
@media (prefers-reduced-motion:reduce) { #story * { animation:none!important; } }`;
export function createStory(done,look){const s=document.createElement('style');s.textContent=CSS;document.head.append(s);const E=document.createElement('div');E.id='story';E.setAttribute('role','dialog');E.innerHTML='<div class="tx"><div class="k"></div><h2></h2><p></p><p></p><div class="do"></div><div class="go"></div></div>';document.body.append(E);
  const q=c=>E.querySelector(c),[a,b]=E.querySelectorAll('p');let on=false,t=0;const shut=()=>{if(!on||performance.now()-t<600)return;on=false;E.classList.remove('on');done();};
  addEventListener('keydown',e=>{if(!on)return;e.stopImmediatePropagation();e.preventDefault();if(!e.repeat&&/^(Space|Enter|Escape|NumpadEnter)$/.test(e.code))shut();},true);E.addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();shut();});
  return{get on(){return on;},get age(){return performance.now()-t;},show(i,stage){on=true;t=performance.now();const m=stage.clk;q('.k').textContent='MISSION '+(i+1)+' OF 7    '+String(m/60|0).padStart(2,'0')+':'+String(m%60).padStart(2,'0');q('h2').textContent=stage.title;a.textContent=P[i][0];b.textContent=P[i][1];q('.do').textContent=P[i][2];q('.go').textContent=document.body.classList.contains('touch')?'TAP TO FLY':'SPACE TO FLY';look(i);E.classList.remove('on');void E.offsetWidth;E.classList.add('on');}};}
