// The geisha house: BULL sits in the back room of a cellar in Toranomon, full of opium so that he cannot run, and people pay to look at him.
// Red lantern, three steps down, through the hall where everybody has seen everything, two men beside him, the lights, the rope, and out again with a man who walks on clouds.
export function houseActs({st,A,J,P,S,T,task,line,arm,reload,dark,send,seat,vanish,dead,pu,cl,R,men,sol,time,near,took,black,over}){const{tanaka,mori,goro,ken}=men,part=(n,on)=>{const g=J.G.get(n);if(g)g.visible=on;},gate={to:[.35,1.6,1.1],nm:'THE STAIRS'};
  // the cloth in the door gives way to whoever walks through it
  const cloth=J.G.get(20);if(cloth){const u=-3.895,h=1.44;for(const m of cloth.children)m.geometry.translate(0,-h,-u);cloth.position.set(0,h,u);}let sw=0,sv=0,wasZ=0;
  st.each=dt=>{const u=pu();if(cloth){const d=u-3.9,on=Math.abs(P.x+.67)<1&&Math.abs(d)<.8,t=on?(d<0?-1:1)*0+(wasZ-P.z>=0?1:-1)*1.35*Math.exp(-d*d*3.2):0;sv+=((t-sw)*46-sv*5.5)*dt;sw+=sv*dt;cloth.rotation.x=sw+.018*Math.sin(time.value*1.1);}if(Math.abs(wasZ-P.z)>.002)wasZ=P.z;};
  sol.on=false;const come=(e,x,u,tx,tu,hp,wait)=>{send(e,1,8,hp,wait);Object.assign(e,{x,u,tx,tu});return e;};let f=0;
  // from where they are, they get up and mean it
  const turn=(e,tx,tu)=>Object.assign(e,{foe:true,on:true,hp:2,fall:0,tx,tu,wait:0,aim:1.5+R()*.4,stag:0,shots:0,face:true,aiming:false,look:false});
  // he follows on the way you took, not through the tables
  const trail=[];const follow=dt=>{const l=trail.at(-1);if(!l||Math.hypot(P.x-l[0],P.z+l[1])>.22)trail.push([P.x,-P.z]);const d=Math.hypot(P.x-sol.x,P.z+sol.u);let v=0;if(d>1.35&&trail.length){const t=trail[0],dx=t[0]-sol.x,du=t[1]-sol.u,m=Math.hypot(dx,du);v=Math.min(1.45,.62+(d-1.35)*.7);if(m<.12)trail.shift();else{const k=Math.min(m,v*dt)/m;sol.x+=dx*k;sol.u+=du*k;const w=Math.atan2(dx,-du)+.16*Math.sin(time.value*1.7),q=Math.atan2(Math.sin(w-sol.ry),Math.cos(w-sol.ry));sol.ry+=q*Math.min(1,dt*5);}}sol.sp=v;sol.clip=v?'slow':'nervous';sol.face=!v;};
  const all=st.each;st.each=dt=>{all(dt);if(sol.lead)follow(dt);};
  const still=()=>{seat(ken,-.02,15.35,-2.0,'crouch');seat(mori,.72,16.9,-2.45,'cool');ken.face=mori.face=false;};
  return[
   {go:{to:[-.35,1.25,-3.9],nm:'THE RED LANTERN'},on(){task('FIND BULL');still();line('YOU','No name on any map. A red lantern, and three steps down.');line('DUSTY','Cotton Tree House. Half of Tokyo has been in there. Nobody admits it.');},tick:()=>pu()>4.35},
   {at:4.6,x:-.4,go:{to:[-1.7,1.5,-13.2],nm:'THE BACK ROOM'},on(){line('MADAM','Shoes, pilot.',1.6);line('MADAM','You are here for the American. Everybody comes to look at the American.');},tick:()=>pu()>8.9},
   {at:7,x:-.4,go:{to:[-1.7,1.5,-13.2],nm:'THE BACK ROOM'},on(){still();line('OLD MAN','He smiles at the ceiling all day. The guests like it.');line('OLD MAN','Go in. Looking is free.',2);},tick:()=>pu()>13.55},
   {at:13.2,x:-1.7,on(){f=0;still();part(24,true);task('STAY ALIVE');ken.face=mori.face=true;ken.look=mori.look=true;line('MAN','Looking is free, pilot. Touching is not.',2);arm();},tick(t){
      if(!f&&t>1.7){f=1;dark(4,.25,.9);dark(3,.02,.7);dark(2,.02,1.1);turn(ken,.15,15.0);turn(mori,.8,16.6);S.clack();}
      if(f===1&&t>2.6){f=2;part(21,false);part(22,false);dark(4,.7,.5);}return f===2&&t>2.8&&dead();}},
   {at:14,x:-1.7,go:{to:[-.93,1.0,-16.6],nm:'BULL',take:'CUT THE ROPE'},on(){f=0;part(24,true);task('GET TO BULL');line('BULL','Hey, kid. Did you see the fish? There were fish in the ceiling.');},tick(t){const d=Math.hypot(P.x+.93,P.z+16.1);near(!f&&d<2.0);
      if(!f&&d<2.0&&(took()||t>9)){f=1;near(false);black(1);S.mag();st.held=true;setTimeout(()=>{part(24,false);seat(sol,-.45,15.6,-2.2,'nervous');sol.face=true;P.set(-1.75,0,-15.0);trail.length=0;black(0);st.held=false;f=2;},1000);}return f===2;}},
   {at:14,x:-1.7,go:{...gate,walk:'WALK HIM OUT, UP TO '},on(){f=0;sol.lead=true;sol.x=-.8;sol.u=15.4;trail.length=0;reload();task('TAKE HIM UP TO THE STREET');dark(2,.35,.6);dark(3,.45,.4);line('BULL','I can walk. It is the floor that is having trouble.');},tick(t){if(!f&&pu()<12.9){f=1;line('BULL','Two more. Or four. I would count them again.',2);come(goro,-.4,4.9,-.75,8.6,4,.2);come(tanaka,-.2,5.0,.35,9.6,2,1.6);}return f&&t>1&&dead();}},
   {at:9,x:-.4,go:{...gate,walk:'WALK HIM OUT, UP TO '},on(){sol.lead=true;dark(2,.8,.8);dark(3,.8,.8);line('OLD MAN','Take him. He was bad for business.');line('BULL','He says that to all the girls.');},tick:()=>pu()<.55},
   {on(){task('');line('BULL','Air. Oh, that is good. Which one of you is flying?',1.6);black(1);S.clack();over();},tick:()=>false}];}
