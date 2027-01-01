// Who lives in this city, where they stand, what they say, and how the camera looks at them.
// Every place is a true one: a ramen front behind Shimbashi station, the Ginza 4-chome crossing under the clock, the great hall of Zojo-ji with the Tower behind it, the empty freight yard of Shiodome.
import {SHOPS} from './signs.js';
export const WHO={
  GENZO:{jp:'大山 源造',name:'ŌYAMA GENZŌ',role:'Ramen, forty years',who:'SPARKS',late:'Your friend with the moustache told me: six bowls, on the house, for life. I said two.',stamp:'麺',model:'a11_chef',where:'the ramen shop',ask:'Ask the ramen cook about SPARKS',lead:'Three people say the ramen cook hid an American.',
    meet:['Irasshai! ...You have parked a helicopter on my street. In forty years, this is new.','Your friend with the moustache? He hid behind my soup pot. He ate six bowls. Six!','Dragon men came sniffing, so I sent him up, over the roofs. I know which roof.','But my delivery boy ran away, and twelve bowls are getting cold. Onegai. The mah-jong club is waiting.'],
    a:['Twelve bowls. I will fly gently.','Deliver the soup. He remembers this tonight.'],b:['No time. Just point at the roof.','You know at once. So does whoever is watching.'],
    ra:'No sharp turns! They pay only for what is still in the bowl.',rb:'That one. There! ...Ah. They saw me point. Gomen.',
    after:'GENZO sent twelve bowls to the hangar. Eleven arrived. Nobody blames DUSTY.'},
  KEN:{jp:'佐々木 健',name:'SASAKI KEN',role:'Taxi, night shift',who:'ROSIE',late:'You took the singing lady home. I heard. Everyone heard.',stamp:'車',model:'a03_coat',where:'the Ginza crossing',ask:'Ask the taxi driver about ROSIE',lead:'A cab driver keeps calling in the same black van.',
    meet:['Konbanwa. Narita airport, sir? Joke. I drive, you fly. Same traffic.','Black van, no plates, round and round all evening. A lady in the back, singing to annoy them. She is very good at it.','I can follow her. But a gun van is following me. Since Ginza! And my meter is running.'],
    a:['Drive. I will keep them off you.','Guard his cab. He pays his debts.'],b:['Stay off the street. Just tell me her route.','You know the route. Nobody blocks the road for you.'],
    ra:'Yosh! Seat belts, please. Oh. You are up there.',rb:'Down Chūō-dōri, round Shimbashi station, up Sotobori, back by Harumi. Bring her home, ne?',
    after:'KEN charged the United States Army ¥48,200. The meter was running. It was paid.'},
  MINA:{jp:'水野 ミナ',name:'MIZUNO MINA',role:'Radio repairs, DENKI-DŌ',who:'BULL',late:'Bull is safe? Good. He still has my spoon. They keep talking on a hidden channel, about you, and my aerial is too low to hear all of it.',stamp:'電',model:'a18_girl',where:'the roof of DENKI-DŌ',ask:'Land on the roof of DENKI-DŌ',lead:'A girl on our frequency says BULL mended her radio.',
    meet:['Sugoi. A real Apache. Is it true the radio is worse than a Walkman? ...Sorry. Professional interest.','Big man, red moustache? He fixed my oscilloscope with a spoon. Then the Dragon men came and he ran, so they would chase him and not me.','They talk about him on a hidden channel. My aerial is too low to find it. You are a very tall aerial.','While you climb I can tune one thing of yours. One. Solder needs time.'],
    a:['Tune the missile lock.','Locks in half the time, for good.'],b:['Tune the radio.','Shows every hunter, and slows their aim.'],
    ra:'Lock, then. Now climb, and turn your nose until it sings.',rb:'Radio, then. Now climb, and turn your nose until it sings.',
    after:'MINA now sells a radio that hears everything. BULL sends her spoons.'},
  SAYO:{jp:'藤原 小夜',name:'FUJIWARA SAYO',role:"The priest's daughter",stamp:'鈴',model:'a20_kimono',where:'Zōjō-ji temple',ask:"Visit the priest's daughter at Zōjō-ji",lead:'The great bell of Zōjō-ji rings when no one should be ringing it.',
    meet:['Welcome. Please mind the gravel. Your wind is moving all of it.','That black machine circles us every night. Father says it is an evil spirit. I say it is a Bell 209.','If it goes away I can ring the great bell when more of them come. And there are hanabi left from the summer festival. Large ones.','Only, please, no shooting over the temple. It is six hundred years old and has no insurance.'],
    a:['I will lead it away. Not one shot here.','Lure it off. The bell will warn you all night.'],b:['Cover your ears.','Shoot it down here. Fireworks, but no bell.'],
    ra:'Arigatō. Fly close to it, then run. Men in helicopters always follow.',rb:'...I will tell the roof you are sorry.',
    after:'SAYO has kept every rotor-blown leaf off the gravel since. She rings the bell for you at New Year.'},
  KURODA:{jp:'黒田 鉄男',name:'KURODA TETSUO',role:'Foreman, Shiodome yard',stamp:'工',model:'a14_worker',where:'the Shiodome yard',ask:'See the foreman in the Shiodome yard',lead:'The first frame in the old freight yard has welding gear, a crane and no crane man.',
    meet:['Oi! Hard hats only! ...Fine. You are wearing a very big one.','My crane man went home when the shooting started. One girder still on the ground, and the inspector comes at seven.','You put it up there, and you get my nails. Fifteen centimetres. We pack them in your rocket pod. Pon! No more small helicopters.'],
    a:['Hook it on.','Hang the girder on the frame. Full pod, and a favour.'],b:['Keep the girder. Sell me the nails.','A small pod for 500 points. He owes you nothing.'],
    ra:'Slowly! She swings. Like my mother-in-law.',rb:'Business is business. Do not tell the union.',
    after:'KURODA passed inspection at seven. The girder is two centimetres off. He tells everyone who hung it.'},
  ONIZUKA:{jp:'鬼塚 竜次',name:'ONIZUKA RYŪJI',role:'Pachinko. Formerly Black Dragon',stamp:'玉',model:'a02_boss',where:'the pachinko parlour',ask:'Talk to the pachinko boss',lead:'A man who left the Black Dragon runs a pachinko parlour.',
    meet:['Sit. ...You cannot. Then hover.','Twenty years I was Black Dragon. Then I discovered pachinko. Same noise, better hours.','KUROTATSU has armour here, here and here. Not everywhere. I paid for that aircraft. I read the manual.','She sleeps by Tokyo Tower. So does a thin man with thick glasses. Information has a price, sensei.'],
    a:['Name it.','Costs 3,000 points. He stays out of it.'],b:['I would rather do you a favour.','Put out the three searchlights on his door.'],
    ra:'A pleasure. Break her pods, then her tail. Then she is only a helicopter.',rb:'Hm! Three lights watch my door. Bad for business. Good evening, lights.',
    after:'ONIZUKA sent flowers, a crate of whisky, and one steel ball. Nobody asked.'}};
export const LOCALS=Object.keys(WHO);
// where each of them stands, and the composed shot: x,y,z person, cam, look, fov; hi = how low you must be to be heard
// All in metres of the true plan (geo.js). Chuo-dori runs from the Shimbashi end A to the 4-chome crossing B.
const A=[523,-296],B=[924,-782],L=Math.hypot(B[0]-A[0],B[1]-A[1]),U=[(B[0]-A[0])/L,(B[1]-A[1])/L],R=[-U[1],U[0]];   // along the avenue, and to the right of it
const face=(x,z,a,b)=>Math.atan2(x-a,z-b);   // heading from x,z to a,b
export function findPlaces(town){const {top,geo,C}=town,free=(x,z,nx,nz,d)=>{for(let k=1.2;k<=d;k+=1)if(geo.at(x+nx*k,z+nz*k)>.5)return false;return true;};
  const pad=(x,z)=>town.roof(x,z,60,8,90);
  const shop=(t,x,z,room,w=4)=>{const i=SHOPS.indexOf(t);let b=null,bc=1e9;for(const D of C.Ds)if(D&&D.slots&&Math.abs(D.B.cx-x)<260&&Math.abs(D.B.cz-z)<260)for(const s of D.slots){if(s[5]!==i||s[4]<w||!free(s[0],s[1],s[2],s[3],room))continue;const c=Math.hypot(s[0]-x,s[1]-z);if(c<bc){bc=c;b={x:s[0],z:s[1],nx:s[2],nz:s[3]};}}return b;};
  const front=(s,out,side)=>{const tx=s.nz,tz=-s.nx,x=s.x+s.nx*out+tx*.5*side,z=s.z+s.nz*out+tz*.5*side;return{x,y:.01,z,mx:x+s.nx*4,mz:z+s.nz*4,cam:[x+s.nx*2.75-tx*1.5*side,1.5,z+s.nz*2.75-tz*1.5*side],look:[x-tx*.5*side-s.nx*.6,1.3,z-tz*.5*side-s.nz*.6],fov:44};};
  const P={};
  P.GENZO=front(shop('ramen',196,-236,8.5),1.15,1);
  P.ONIZUKA=front(shop('pachinko',276,-150,9,5),1.3,-1);
  {const x=B[0]-U[0]*11.5-R[0]*12.2,z=B[1]-U[1]*11.5-R[1]*12.2,c=[x+R[0]*2.9-U[0]*2.6,z+R[1]*2.9-U[1]*2.6];P.KEN={x,y:.01,z,mx:x+R[0]*7,mz:z+R[1]*7,cam:[x-U[0]*3-R[0]*.9,1.5,z-U[1]*3-R[1]*.9],look:[x+U[0]-R[0]*.55,1.62,z+U[1]-R[1]*.55],fov:46,cab:[c[0]+U[0]*6.6,c[1]+U[1]*6.6,Math.atan2(-U[0],-U[1])]};}
  P.MINA={};   // on the deck of her own roof, once it is there: settle()
  {const x=-541,z=757,n=[.957,.29],s=[-n[1],n[0]];P.SAYO={x,y:.01,z,cam:[x+n[0]*2.9-s[0]*.9,1.5,z+n[1]*2.9-s[1]*.9],look:[x-n[0]+s[0]*.55,1.62,z-n[1]+s[1]*.55],fov:46,cx:-560,cz:752};}
  {const cx=476,cz=96;P.KURODA={x:cx+18.5,y:.02,z:cz+28.4,cam:[cx+20.4,1.25,cz+31.3],look:[cx+17.6,1.72,cz+26.6],fov:50,cx,cz,frame:{x:cx-4,y:28.3,z:cz},pick:{x:cx+12,y:.02,z:cz+20}};}
  const done=k=>{const p=P[k],w=WHO[k];p.id=k;p.r=9;if(p.mx===undefined){p.mx=p.x;p.mz=p.z;}p.hi=p.deck?p.y+4.4:Math.max(20,Math.min(34,top(p.x,p.z,10)*.6+8));p.ry=Math.atan2(p.cam[0]-p.x,p.cam[2]-p.z);p.w=w;
    // where the aircraft waits while you talk: up and behind the lens
    const dx=p.cam[0]-p.x,dz=p.cam[2]-p.z,l=Math.hypot(dx,dz);if(!p.deck){p.park={x:p.cam[0]+dx/l*7,y:0,z:p.cam[2]+dz/l*7};p.park.y=Math.max(17,top(p.park.x,p.park.z,7)+5);}};
  for(const k in P)if(k!=='MINA')done(k);
  P.settle=D=>{const e=D.s/2,q=(u,v)=>{const o=D.at(u,v);return[o.x,o.z];},a=q(e-1.7,e-2.6),c=q(e-4.5,e-1.4),l=q(e-1.2,e-3.6),h=q(-2.4,-1.4);Object.assign(P.MINA,{x:a[0],y:D.y,z:a[1],mx:D.x,mz:D.z,cam:[c[0],D.y+1.6,c[1]],look:[l[0],D.y+1.42,l[1]],fov:46,deck:1,park:{x:h[0],y:D.y+1.95,z:h[1]}});done('MINA');};
  // ---------- the friends, the roofs, the streets
  P.home=pad(393,-366);P.shop=pad(61,-521);P.ROOF=pad(548,-718);P.PAD=pad(665,-584);P.PADB=pad(-60,-104)||[90,130,180,240].reduce((o,r)=>o||town.roof(-60,-104,r,8,90),null);const cl=pad(1,-204);P.CLUB={x:cl.x,y:cl.y,z:cl.z};
  const lane=(cx,cz,dx,dz,o)=>{let hi=0;for(let k=-12;k<=12;k+=6)hi=Math.max(hi,top(cx+dx*k,cz+dz*k,8));return{x:cx-dz*o,y:0,z:cz+dx*o,cx,cz,dx,dz,hi:Math.max(24,Math.min(44,hi)+13)};};
  P.ALLEY=lane(673,-563,.652,-.758,1.4);P.FOOT=lane(-60,-104,-.344,.939,-.5);
  // in the very middle between the fronts, looking up the avenue
  const mid=d=>{const x=A[0]+U[0]*d,z=A[1]+U[1]*d,q=s=>{for(let i=0;i<34;i++)if(geo.at(x-U[1]*i*s,z+U[0]*i*s)>3)return i;return 34;},m=(q(1)-q(-1))/2;return[x-U[1]*m,z+U[0]*m];},st=mid(180),to=mid(345);
  // POSE: the start screen and a second try at DUSTY's yard. START: 215 m further back on the same avenue, in the middle of its open strip (12 m left of that line), so that there is some flying before the first trucks (owner, 31 Dec)
  {const y=Math.atan2(st[0]-to[0],st[1]-to[1]),f=[-Math.sin(y),-Math.cos(y)];P.POSE={x:st[0],y:17,z:st[1],yaw:y};P.START={x:st[0]-f[0]*215+f[1]*12,y:19,z:st[1]-f[1]*215-f[0]*12,yaw:y};}
  P.TOWER={x:-846,y:157,z:622};P.DOC={x:-835.4,y:157.05,z:611.6};P.EA=1.9;P.from={SPARKS:1.2,BULL:1.2,DOC:2.0};
  P.RL=[B,[512,-286],[454,-311],[414,-328],[406,-311],[388,-279],[350,-292],[339,-335],[334,-364],[353,-417],[381,-478],[440,-541],[592,-718],[678,-817],[756,-908],[821,-867],[880,-814]];P.vanS=260;
  P.lead={x:A[0]+U[0]*300,z:A[1]+U[1]*300};P.patrol=p=>{const t=Math.max(0,Math.min(L,(p.x-A[0])*U[0]+(p.z-A[1])*U[1])),k=t>L*.5?Math.max(40,t-170):Math.min(L-40,t+170);return{x:A[0]+U[0]*k,y:0,z:A[1]+U[1]*k};};
  // six cabs in line on the road at the foot of the Tower
  P.rank=i=>{const q=geo.road(-790,560,120,['trunk','primary','secondary','tertiary','residential','unclassified'])||{x:-790,z:560,dx:1,dz:0},s=(i-2.5)*6.4;return{x:q.x+q.dx*s,z:q.z+q.dz*s,yaw:Math.atan2(-q.dx,-q.dz)};};
  return P;}

// The night in stages, in the order we would fly it. ask = the local who knows the way to that friend; finding the friend yourself settles both.
export const STAGES=[{id:'DUSTY',title:'DUSTY',clk:10,place:'A back street in Ginza'},{id:'SPARKS',title:'SPARKS',clk:50,place:'A roof by Sukiyabashi'},{id:'BULL',title:'BULL',clk:90,place:'Toranomon, under the searchlights'},{id:'ROSIE',title:'ROSIE',clk:150,place:'A black van on the avenue'},{id:'RAID',title:'HOME IS BURNING',clk:200,place:'Your own roof'},{id:'DRAGON',title:'KUROTATSU',clk:260,place:'Tokyo Tower'},{id:'DOC',title:'DOC',clk:290,place:'Top of the Tower'}];
// streets the Black Dragon holds tonight: Yurakucho under the tracks, the station square at Shimbashi, Uchisaiwaicho, the expressway by the bay, the road to Zojo-ji
export const ZONES=[{x:700,z:-1050,r:62,kind:'ship'},{x:290,z:-60,r:58,kind:'vans'},{x:-150,z:-470,r:56,kind:'light'},{x:470,z:560,r:60,kind:'mix'},{x:-400,z:520,r:58,kind:'mix'}];
