// Every written surface of the landmarks on one sheet (assets/lm-signs.webp, painted by tools/landmarks/signs.mjs from this list). All businesses are invented; road and station names are real.
// [key, width, height, kind, text, second line, colours...]
export const SHEET=1024;
export const SIGNS=[
 ['bar0',256,64,'bar','やきとり 鳥ひさ',0,'#c8180e','#fff6e0'],['bar1',256,64,'bar','大衆酒場 まるふく',0,'#fff1cf','#16100c'],['bar2',256,64,'bar','串焼 げんさん',0,'#101c4a','#ffffff'],['bar3',256,64,'bar','おでん たぬき',0,'#f7d9a0','#a01208'],
 ['bar4',256,64,'bar','もつ焼 三平',0,'#e08a10','#1a0c04'],['bar5',256,64,'bar','中華そば 栄楽',0,'#d01c10','#ffe14a'],['bar6',256,64,'bar','酒蔵 霧の里',0,'#f4efe2','#0c0c10'],['bar7',256,64,'bar','ビヤホール 銀星',0,'#0e5a34','#ffe9a8'],
 ['bar8',256,64,'bar','立ち飲み 五郎八',0,'#fff1cf','#b01408'],['bar9',256,64,'bar','喫茶 シグナル',0,'#5a2a12','#ffdf9c'],['bar10',256,64,'bar','ホルモン 赤とんぼ',0,'#c01010','#ffffff'],['bar11',256,64,'bar','天ぷら はせ村',0,'#e9e0c8','#222018'],
 ['stShimbashi',256,96,'station','新橋','しんばし  SHIMBASHI','はままつちょう','ゆうらくちょう'],['stYurakucho',256,96,'station','有楽町','ゆうらくちょう  YŪRAKUCHŌ','しんばし','とうきょう'],['stHamamatsucho',256,96,'station','浜松町','はままつちょう  HAMAMATSUCHŌ','たまち','しんばし'],
 ['x1',320,128,'green','都心環状線','Inner Circular Route','C1'],['x2',320,128,'green','銀座  箱崎','Ginza  Hakozaki','↑'],['x3',320,128,'green','渋谷  東名高速','Shibuya  TOMEI EXPWY','3'],
 ['x4',320,128,'green','羽田  横浜','Haneda  Yokohama','1'],['x5',320,128,'green','目黒','Meguro','2'],['x6',320,128,'green','芝公園  出口','Shibakoen  EXIT','↖'],['x7',320,128,'green','霞が関  出口','Kasumigaseki  EXIT','↖'],['x8',320,128,'green','新宿  中央道','Shinjuku  CHUO EXPWY','4'],['x9',320,128,'green','汐留  出口','Shiodome  EXIT','↖'],
 ['clock',128,128,'clock'],['clock2',128,128,'clock2'],['lantern',64,96,'lantern','歌舞伎座'],['shop',384,56,'shop','銀座コリドー通り商店街'],['depart',256,56,'shop2','西銀座ショッパーズ'],
 ['kabuki',192,128,'kanban','顔見世大歌舞伎'],['kabuki2',192,128,'kanban2','吉例'],['market',256,56,'shop3','築地市場 中央棟'],['neon',384,128,'neon','ホシノ電機','HOSHINO'],['yatai',128,56,'bar','御座船',0,'#b01208','#fff2d0'],['gate',96,128,'gate','三縁山'],['goods',256,56,'shop3','汐留駅 貨物扱所'],
];
const pack=()=>{const R={};let x=0,y=0,h=0;for(const s of SIGNS.slice().sort((a,b)=>b[2]-a[2]||b[1]-a[1])){if(x+s[1]>SHEET){x=0;y+=h;h=0;}R[s[0]]=[x,y,s[1],s[2]];x+=s[1];h=Math.max(h,s[2]);}R.end=y+h;return R;};
export const RECT=pack();
// corners for a quad given bottom left, bottom right, top right, top left (texture is not flipped)
export const signUV=k=>{const [x,y,w,h]=RECT[k],s=SHEET,i=1.5;return[[(x+i)/s,(y+h-i)/s],[(x+w-i)/s,(y+h-i)/s],[(x+w-i)/s,(y+i)/s],[(x+i)/s,(y+i)/s]];};
