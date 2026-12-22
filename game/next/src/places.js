// Who lives in this city, where they stand, what they say, and how the camera looks at them.
// Every place is found in the district as built: a real ramen shop, the scramble, the shrine hall, the building site, a pachinko front, the roof of DENKI-DO.
import {SHOPS} from './signs.js';
export const WHO={
  GENZO:{jp:'大山 源造',name:'ŌYAMA GENZŌ',role:'Ramen, forty years',who:'SPARKS',late:'Your friend with the moustache told me: six bowls, on the house, for life. I said two.',stamp:'麺',model:'a11_chef',where:'the ramen shop',ask:'Ask the ramen cook about SPARKS',lead:'Three people say the ramen cook hid an American.',
    meet:['Irasshai! ...You have parked a helicopter on my street. In forty years, this is new.','Your friend with the moustache? He hid behind my soup pot. He ate six bowls. Six!','Dragon men came sniffing, so I sent him up, over the roofs. I know which roof.','But my delivery boy ran away, and twelve bowls are getting cold. Onegai. The mah-jong club is waiting.'],
    a:['Twelve bowls. I will fly gently.','Deliver the soup. He remembers this tonight.'],b:['No time. Just point at the roof.','You know at once. So does whoever is watching.'],
    ra:'No sharp turns! They pay only for what is still in the bowl.',rb:'That one. There! ...Ah. They saw me point. Gomen.',
    after:'GENZO sent twelve bowls to the hangar. Eleven arrived. Nobody blames DUSTY.'},
  KEN:{jp:'佐々木 健',name:'SASAKI KEN',role:'Taxi, night shift',who:'ROSIE',late:'You took the singing lady home. I heard. Everyone heard.',stamp:'車',model:'a03_coat',where:'the scramble crossing',ask:'Ask the taxi driver about ROSIE',lead:'A cab driver keeps calling in the same black van.',
    meet:['Konbanwa. Narita airport, sir? Joke. I drive, you fly. Same traffic.','Black van, no plates, round and round all evening. A lady in the back, singing to annoy them. She is very good at it.','I can follow her. But a gun van is following me. Since Ginza! And my meter is running.'],
    a:['Drive. I will keep them off you.','Guard his cab. He pays his debts.'],b:['Stay off the street. Just tell me her route.','You know the route. Nobody blocks the road for you.'],
    ra:'Yosh! Seat belts, please. Oh. You are up there.',rb:'Down the avenue, east, round the block, back again. Bring her home, ne?',
    after:'KEN charged the United States Army ¥48,200. The meter was running. It was paid.'},
  MINA:{jp:'水野 ミナ',name:'MIZUNO MINA',role:'Radio repairs, DENKI-DŌ',who:'BULL',late:'Bull is safe? Good. He still has my spoon. They keep talking on a hidden channel, about you, and my aerial is too low to hear all of it.',stamp:'電',model:'a18_girl',where:'the roof of DENKI-DŌ',ask:'Land on the roof of DENKI-DŌ',lead:'A girl on our frequency says BULL mended her radio.',
    meet:['Sugoi. A real Apache. Is it true the radio is worse than a Walkman? ...Sorry. Professional interest.','Big man, red moustache? He fixed my oscilloscope with a spoon. Then the Dragon men came and he ran, so they would chase him and not me.','They talk about him on a hidden channel. My aerial is too low to find it. You are a very tall aerial.','While you climb I can tune one thing of yours. One. Solder needs time.'],
    a:['Tune the missile lock.','Locks in half the time, for good.'],b:['Tune the radio.','Shows every hunter, and slows their aim.'],
    ra:'Lock, then. Now climb, and turn your nose until it sings.',rb:'Radio, then. Now climb, and turn your nose until it sings.',
    after:'MINA now sells a radio that hears everything. BULL sends her spoons.'},
  SAYO:{jp:'藤原 小夜',name:'FUJIWARA SAYO',role:"The priest's daughter",stamp:'鈴',model:'a20_kimono',where:'the shrine park',ask:"Visit the priest's daughter at the shrine",lead:'The shrine bell rings when no one should be ringing it.',
    meet:['Welcome. Please mind the gravel. Your wind is moving all of it.','That black machine circles us every night. Father says it is an evil spirit. I say it is a Bell 209.','If it goes away I can ring the great bell when more of them come. And there are hanabi left from the summer festival. Large ones.','Only, please, no shooting over the shrine. It is four hundred years old and has no insurance.'],
    a:['I will lead it away. Not one shot here.','Lure it off. The bell will warn you all night.'],b:['Cover your ears.','Shoot it down here. Fireworks, but no bell.'],
    ra:'Arigatō. Fly close to it, then run. Men in helicopters always follow.',rb:'...I will tell the roof you are sorry.',
    after:'SAYO has kept every rotor-blown leaf off the gravel since. She rings the bell for you at New Year.'},
  KURODA:{jp:'黒田 鉄男',name:'KURODA TETSUO',role:'Foreman, tower nine',stamp:'工',model:'a14_worker',where:'the building site',ask:'See the foreman at the building site',lead:'The building site has welding gear, a crane and no crane man.',
    meet:['Oi! Hard hats only! ...Fine. You are wearing a very big one.','My crane man went home when the shooting started. One girder still on the ground, and the inspector comes at seven.','You put it up there, and you get my nails. Fifteen centimetres. We pack them in your rocket pod. Pon! No more small helicopters.'],
    a:['Hook it on.','Hang the girder on the frame. Full pod, and a favour.'],b:['Keep the girder. Sell me the nails.','A small pod for 500 points. He owes you nothing.'],
    ra:'Slowly! She swings. Like my mother-in-law.',rb:'Business is business. Do not tell the union.',
    after:'KURODA passed inspection at seven. The girder is two centimetres off. He tells everyone who hung it.'},
  ONIZUKA:{jp:'鬼塚 竜次',name:'ONIZUKA RYŪJI',role:'Pachinko. Formerly Black Dragon',stamp:'玉',model:'a02_boss',where:'the pachinko parlour',ask:'Talk to the pachinko boss',lead:'A man who left the Black Dragon runs a pachinko parlour.',
    meet:['Sit. ...You cannot. Then hover.','Twenty years I was Black Dragon. Then I discovered pachinko. Same noise, better hours.','Their flagship has armour here, here and here. Not everywhere. I paid for that aircraft. I read the manual.','She sleeps on the tallest tower. So does a thin man with thick glasses. Information has a price, sensei.'],
    a:['Name it.','Costs 3,000 points. He stays out of it.'],b:['I would rather do you a favour.','Put out the three searchlights on his door.'],
    ra:'A pleasure. Break her pods, then her tail. Then she is only a helicopter.',rb:'Hm! Three lights watch my door. Bad for business. Good evening, lights.',
    after:'ONIZUKA sent flowers, a crate of whisky, and one steel ball. Nobody asked.'}};
export const LOCALS=Object.keys(WHO);
// where each of them stands, and the composed shot: x,y,z person, cam, look, fov; hi = how low you must be to be heard
export function findPlaces({shops,SHOP,HOME,top,SX,SZ,ave}){
  const shop=(t,cost)=>{const i=SHOPS.indexOf(t);let b=null,bc=1e9;for(const s of shops){if(s.t!==i||Math.abs(s.x)>380||Math.abs(s.z)>380)continue;const c=cost(s);if(c<bc){bc=c;b=s;}}return b;};
  const front=(s,out,side)=>{const tx=s.nz,tz=-s.nx,x=s.x+s.nx*out+tx*.5*side,z=s.z+s.nz*out+tz*.5*side;return{x,y:.16,z,mx:x+s.nx*6,mz:z+s.nz*6,cam:[x+s.nx*2.75-tx*1.5*side,1.62,z+s.nz*2.75-tz*1.5*side],look:[x-tx*.5*side-s.nx*.6,1.38,z-tz*.5*side-s.nz*.6],fov:44};};
  const P={},wide=v=>SX.some(q=>q!==ave&&q.w>5&&Math.abs(v-q.p)<q.w+q.s+1);
  P.GENZO=front(shop('ramen',s=>Math.abs(s.x-196)*.6+Math.abs(s.z-215)*.6+(wide(s.x)&&s.nx?0:160)),1.15,1);
  P.ONIZUKA=front(shop('pachinko',s=>Math.abs(s.z+310)),1.3,-1);
  const jz=SZ.reduce((a,q)=>q.w>5&&Math.abs(q.p-14)<Math.abs(a.p-14)?q:a),kx=ave.p+ave.w,kz=jz.p+jz.w+jz.s;
  P.KEN={x:kx+1.15,y:.16,z:kz+5.4,mx:kx-5,mz:kz+5.4,cam:[kx+3.6,1.5,kz+8.4],look:[kx+.35,1.34,kz+4.4],fov:46,cab:[kx-1.05,kz+7.4,0]};
  {const e=SHOP.s/2;P.MINA={x:SHOP.x+e-1.7,y:SHOP.y,z:SHOP.z+e-2.6,cam:[SHOP.x+e-4.5,SHOP.y+1.6,SHOP.z+e-1.4],look:[SHOP.x+e-1.2,SHOP.y+1.42,SHOP.z+e-3.6],fov:46,deck:1};}
  {const a=SX[2],b=SX[3],c=SZ[4],cx=(a.p+a.w+a.s+b.p-b.w-b.s)/2,z0=c.p+c.w+c.s;P.SAYO={x:cx+.75,y:.16,z:z0+23.5,cam:[cx-.75,1.52,z0+26.2],look:[cx+.35,1.42,z0+22],fov:46,cx,cz:z0+18};}
  {const a=SX[5],b=SX[6],c=SZ[2],d=SZ[3],cx=(a.p+a.w+a.s+b.p-b.w-b.s)/2,cz=(c.p+c.w+c.s+d.p-d.w-d.s)/2;P.KURODA={x:cx+18.5,y:.16,z:cz+28.4,cam:[cx+20.4,1.25,cz+31.3],look:[cx+17.6,1.72,cz+26.6],fov:50,cx,cz,frame:{x:cx-4,y:28.3,z:cz},pick:{x:cx+12,y:.16,z:cz+20}};}
  for(const k in P){const p=P[k],w=WHO[k];p.id=k;p.r=9;if(p.mx===undefined){p.mx=p.x;p.mz=p.z;}p.hi=p.deck?p.y+4.4:Math.max(20,Math.min(34,top(p.x,p.z,10)*.6+8));p.ry=Math.atan2(p.cam[0]-p.x,p.cam[2]-p.z);p.w=w;
    // where the aircraft waits while you talk: up and behind the lens
    const dx=p.cam[0]-p.x,dz=p.cam[2]-p.z,l=Math.hypot(dx,dz);p.park=p.deck?{x:p.x-9,y:p.y+1.95,z:p.z-1}:{x:p.cam[0]+dx/l*7,y:0,z:p.cam[2]+dz/l*7};if(!p.deck)p.park.y=Math.max(17,top(p.park.x,p.park.z,7)+5);}
  return P;}

// The night in stages, in the order we would fly it. ask = the local who knows the way to that friend; finding the friend yourself settles both.
export const STAGES=[{id:'DUSTY',place:'a dead end off the avenue'},{id:'GENZO',ask:'SPARKS',place:'the ramen shop'},{id:'SPARKS',place:'a roof in the north-east'},{id:'MINA',ask:'BULL',place:'the roof of DENKI-DŌ'},{id:'BULL',place:'the foot of the big towers'},{id:'KEN',ask:'ROSIE',place:'the scramble crossing'},{id:'ROSIE',place:'a black van on the move'},{id:'DOC',place:'the tallest tower. BLACK DRAGON'}];
// streets the Black Dragon holds tonight
export const ZONES=[{x:250,z:-40,r:62,kind:'ship'},{x:-205,z:226,r:58,kind:'vans'},{x:20,z:-215,r:56,kind:'light'},{x:196,z:122,r:54,kind:'mix'}];
