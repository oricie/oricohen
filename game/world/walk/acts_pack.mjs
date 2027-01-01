// More recorded movement for the bystanders, from Microsoft Rocketbox (MIT, the same skeleton as folk.bin.gz) -> assets/acts.bin.gz
// NM=<node_modules with three> node acts_pack.mjs <microsoft-rocketbox>     one line per piece: name, file, from, to (seconds), pictures a second
import fs from 'fs';import z from 'zlib';import path from 'path';import {pathToFileURL,fileURLToPath} from 'url';
const at=p=>import(pathToFileURL(process.env.NM+'/three/'+p).href),{FBXLoader}=await at('examples/jsm/loaders/FBXLoader.js'),W=path.dirname(fileURLToPath(import.meta.url))+'/assets/';
globalThis.window=globalThis;globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};console.warn=()=>{};
const b=z.gunzipSync(fs.readFileSync(W+'folk.bin.gz')),hl=b.readUInt32LE(0),H=JSON.parse(b.subarray(4,4+hl)),names=H.bones.map(x=>x[0]),BODY=H.body;
const PIECES=`
i2 m_idle_neutral_02 0 15 10
i9 m_idle_neutral_09 0 21 10
i5 m_idle_neutral_05 0 25 10
iw m_idle_waiting_01 22 36 10
il m_gestic_listen_neutral_02 0 24 10
ir m_gestic_listen_relaxed_01 0 35 10
f5 f_idle_neutral_05 0 22 10
f8 f_idle_neutral_08 0 29 10
fl f_gestic_listen_neutral_01 0 21 10
fw f_idle_waiting_01 0 15 10
watch1 m_idle_neutral_07 5.5 13 15
watch2 m_idle_waiting_02 6.5 13 15
scratch3 m_idle_neutral_08 3 10 15
kick m_idle_neutral_08 11 19.5 15
fold m_idle_neutral_08 19.5 29.2 15
hips m_idle_neutral_08 30 44 12
hips2 m_idle_waiting_01 8.5 22.5 12
belly m_idle_waiting_01 35 39.8 15
fidget m_idle_waiting_02 21 31 15
step m_idle_neutral_06 21 28 15
cough1 m_idle_cough_01 0 9 15
cough2 m_idle_cough_02 0 9 15
dust m_idle_dust_01 0 9 15
scratch1 m_idle_scratch_head_01 0 9 15
scratch2 m_idle_scratch_head_02 0 9 15
face1 m_idle_touch_face_01 0 9 15
think m_idle_touch_face_02 0 10 15
chin m_gestic_thoughtful_01 0 14 12
roll m_idle_roll_head_01 0 9 15
leg m_idle_shake_leg_01 0 9 15
yawn m_idle_yawn_01 0 10 15
laugh1 m_gestic_laugh_low 0 12 15
laugh2 m_gestic_laugh_loud 0 17 15
yes1 m_gestic_listen_accept_01 0 9 15
yes2 m_gestic_listen_accept_03 0 9 15
shrug m_gestic_shrug_01 0 9 15
tr1 m_gestic_talk_relaxed_01 0 29 15
tr2 m_gestic_talk_relaxed_02 0 28 15
tx m_gestic_talk_excited_01 0 26 15
tn2 m_gestic_talk_neutral_02 5 29 15
tn3 m_gestic_talk_neutral_03 12 48 15
fhips f_idle_neutral_06 3.5 17 12
fhip1 f_idle_neutral_06 20 32 12
fhips2 f_idle_waiting_01 14.5 35.5 12
fleg f_idle_move_leg_01 0 11 15
fhair f_idle_touch_hair_01 0 9 15
fnail f_idle_finger_nail_01 0 9 15
fno f_gestic_listen_deny_02 0 9 15
fyes f_gestic_listen_accept_02 0 9 15
flaugh f_gestic_laugh_low 0 12 15
ftalk1 f_gestic_talk_neutral_01 4 26 15
ftalk2 f_gestic_talk_relaxed_01 0 27 15
fshrug f_gestic_shrug_01 0 9 15`.trim().split('\n').map(l=>l.split(' '));
const S1=4095,parts=[],J={};let off=0,sec=0;const put=a=>{const o=off,n=a.length,c=Buffer.alloc(n*2);/* low bytes, then high bytes: packs far better */for(let i=0;i<n;i++){const v=(a[i]<<1)^(a[i]>>31);c[i]=v&255;c[n+i]=v>>8;}parts.push(c);off+=n*2;return[o,n];};
const cache={};for(const[n,f,a,e,fps]of PIECES){const file=[f,f.replace('finger_nail','finger nail')].flatMap(f=>['static','xy','xyz'].map(k=>process.argv[2]+'/Assets/Animations/all_animations_max_motextr_'+k+'/'+f+'.max.fbx')).find(p=>fs.existsSync(p));const c=cache[f]||(cache[f]=(()=>{const B=fs.readFileSync(file);return new FBXLoader().parse(B.buffer.slice(B.byteOffset,B.byteOffset+B.length),'').animations[0];})());
  const t0=+a,t1=Math.min(+e,c.duration-.01),F=Math.round((t1-t0)*fps)+1,N=BODY.length,q=new Int32Array(F*N*4),r=new Int32Array(F*3),tr=Object.fromEntries(c.tracks.map(t=>[t.name,t])),ti=k=>t0+(t1-t0)*k/(F-1);sec+=t1-t0;
  // stored by joint, each number as the change since the picture before
  BODY.forEach((bn,bi)=>{const I=tr['Bip01'+(bn?'_'+names[bn]:'')+'.quaternion'].createInterpolant(),p=[0,0,0,0],l=[0,0,0,0];for(let k=0;k<F;k++){const e=I.evaluate(ti(k));let d=0;for(let x=0;x<4;x++)d+=e[x]*l[x];const s=d<0?-1:1;for(let x=0;x<4;x++){l[x]=e[x]*s;const v=Math.round(l[x]*S1);q[(bi*4+x)*F+k]=v-p[x];p[x]=v;}}});
  const I=tr['Bip01.position'].createInterpolant(),p=[0,0,0];for(let k=0;k<F;k++){const e=I.evaluate(ti(k));for(let x=0;x<3;x++){const v=Math.round(e[x]*100);r[x*F+k]=v-p[x];p[x]=v;}}   // tenths of a millimetre
  J[n]={f:F,d:+(t1-t0).toFixed(3),q:put(q),r:put(r)};}
const h=Buffer.from(JSON.stringify(J)),n4=Buffer.alloc(4);n4.writeUInt32LE(h.length);const o=z.gzipSync(Buffer.concat([n4,h,...parts]),{level:9});fs.writeFileSync(W+'acts.bin.gz',o);console.log(PIECES.length,'pieces',sec.toFixed(0),'s',(o.length/1048576).toFixed(2),'MB');
