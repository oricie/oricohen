// The first steel in the Shiodome yard: the frame that waits for Kuroda's girder, his hut, his lamps, what lies about.
import * as T from 'three';import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';import {box,lampMat} from './actors.js';
export function buildSite(scene,town,K){const L=[],P=[.42,.11,.045],Q=[.07,.072,.075],W=[.30,.24,.16],LT=[3.4,3.0,2.1],xs=[-12,-4,4],zs=[-4.5,4.5],H=[5.4,10.8,16.2,21.6,27];
  const beam=(w,h,d,x,y,z)=>{const a=w>d;L.push(box(w,a?.07:.07,a?.42:d,x,y+h/2,z,P),box(w,.07,a?.42:d,x,y-h/2,z,P),box(a?w:.07,h,a?.07:d,x,y,z,P));};
  for(const x of xs)for(const z of zs){L.push(box(.5,28,.08,x,14,z-.24,P),box(.5,28,.08,x,14,z+.24,P),box(.08,28,.46,x,14,z,P),box(1.3,.5,1.3,x,.25,z,Q));}
  for(const y of H){for(const z of zs)for(const x of [-8,0])beam(7.5,.5,.42,x,y,z);for(const x of xs)if(!(x===-4&&y===27))beam(.42,.5,8.5,x,y,0);}
  for(const y of H.slice(0,3)){L.push(box(7.4,.1,8.6,-8,y+.3,0,W));if(y<12)L.push(box(7.4,.1,8.6,0,y+.3,0,W));}                       // planks
  for(let i=0;i<4;i++)L.push(box(.42,.42,9,14.5+i*.7,.35,4-i*.4,P));for(let i=0;i<3;i++)L.push(box(.42,.42,9,15+i*.7,.8,3.6-i*.4,P));   // girders on the ground
  L.push(box(6,2.6,2.6,22,1.5,14,[.24,.27,.25],.05),box(1.6,.9,.06,20.6,1.75,15.33,LT),box(1,2,.06,23.4,1.2,15.33,Q),box(6.3,.12,2.9,22,2.86,14,Q));   // the hut, light in its window
  for(const [x,z,y] of [[-14.5,-7,28.8],[6.5,7,16.9],[6.5,-7,28.8],[10,12,7]]){if(y<9)L.push(box(.14,y,.14,x,y/2,z,Q));L.push(box(1.1,.5,.2,x,y,z,Q),box(.95,.36,.06,x,y,z+(z>0?-.12:.12),LT));}
  for(let i=0;i<15;i++){const a=i*8-56;L.push(box(1.7,.12,.05,a*.62+4,.95,36,i%2?[.5,.38,.03]:[.03,.03,.03]),box(.06,1,.06,a*.62+3.2,.5,36,Q));}
  L.push(box(2.4,1.1,1.2,9,.55,27,[.1,.12,.1],.06),box(.6,.95,.6,15.2,.48,25,[.35,.1,.03],.05),box(.6,.95,.6,14.4,.48,25.5,[.12,.14,.16],.05));
  const m=new T.Mesh(mergeGeometries(L),lampMat({roughness:.55,metalness:.35}));m.position.set(K.cx,0,K.cz);m.castShadow=m.receiveShadow=true;m.name='site';scene.add(m);
  town.add({x0:K.cx-12.5,x1:K.cx+4.5,z0:K.cz-5,z1:K.cz+5,h:27.3,y0:0});town.add({x0:K.cx+19,x1:K.cx+25,z0:K.cz+12.6,z1:K.cz+15.4,h:2.9,y0:0});return m;}
