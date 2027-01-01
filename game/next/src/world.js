import {pic} from './util.js';
// What every part of the city shares: loading pictures, one seeded chance, the uniforms, and lit(), which lets any material pick up the light of the streets.
import * as T from 'three';import {ENV,head,relief} from './surface.js';import {floorLight as FL} from './slice.js';
import {LVGLSL} from './lightvol.js';

let seed=1989;export const R=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const load=async u=>{const s=await pic(u);return new Promise((a,e)=>{const i=new Image();i.onload=()=>a(i);i.onerror=()=>e(new Error('asset '+u));i.src=s;});};
export const loadImage=load;

// ---------- light field: a top-down map of coloured light (lightmap.js), made of every sign, lamp and shop, that lights all surfaces ----------
const BLACK=new T.DataTexture(new Uint8Array([0,0,0,0]),1,1);BLACK.needsUpdate=true;
// lfs: world to light map scale, height of a light at full alpha, unused. lfh: second map for light up at roof height (signs), alpha = its height / 64 m
const VOL=new T.Data3DTexture(new Uint8Array([10,9,11,255]),1,1,1);VOL.needsUpdate=true;
export const U={lv:{value:VOL},lf:{value:null},lfh:{value:BLACK},lfs:{value:new T.Vector3(1/3700,0,0)},time:{value:0},refl:{value:null},reflM:{value:new T.Matrix4()},heli:{value:new T.Vector3(0,40,0)},wet:{value:1},mirK:{value:0},eye:{value:new T.Vector3()},
  fl:{value:[0,1,2,3].map(()=>new T.Vector4(0,0,0,1))},flc:{value:[0,1,2,3].map(()=>new T.Vector3())},fln:{value:0}};   // up to four flashes (fx.js): xyz + falloff, colour, count
// o.night = [y0, y1, light left, colour left]: street light dies off between these heights, so upper walls and roofs stay dark and neutral
// lit(): any material picks up the light field by world position and facing
export function lit(m,o={}){const prev=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{prev&&prev(s,r);s.uniforms.uLF=U.lf;s.uniforms.uLFh=U.lfh;s.uniforms.uLFs=U.lfs;s.uniforms.uFl=U.fl;s.uniforms.uFlc=U.flc;s.uniforms.uFln=U.fln;s.uniforms.uLV=U.lv;Object.assign(s.uniforms,ENV);const own=/^(tg|pt|ppl|flow)$/.test(o.key||''),stand=/ppl|flow/.test(o.key||'');if(own)Object.assign(s.uniforms,FL.uniforms);
    s.vertexShader='varying vec3 vWp;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      {vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      q=instanceMatrix*q;
      #endif
      #ifdef USE_BATCHING
      q=batchingMatrix*q;
      #endif
      vWp=(modelMatrix*q).xyz;}`);
    s.fragmentShader=head(o)+(/^tw/.test(o.key||'')?'#define OWNGLASS\n':'')+'#define LFOG\nvarying vec3 vWp;uniform sampler2D uLF;uniform sampler2D uLFh;uniform vec3 uLFs;uniform vec4 uFl[4];uniform vec3 uFlc[4];uniform float uFln;\n'+LVGLSL+(own?FL.head:'')+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      {vec3 wn=inverseTransformDirection(normal,viewMatrix),L;
       ${/^(tg|pt)$/.test(o.key||'')?'':`if(max(abs(vWp.x),abs(vWp.z))<1500.){vec3 p0=vWp+wn*vec3(3.2,1.5,3.2);p0.y=max(p0.y,.6);vec3 a=lightAt(p0+vec3(0.,3.5,0.)),b=lightAt(vec3(p0.x,max(p0.y-3.5,.6),p0.z));L=mix(a,b,clamp(.5-.62*wn.y,0.,1.))*(.30+.70*exp(-max(vWp.y-5.,0.)/13.));{float ql=dot(L,vec3(.3,.5,.2));L*=mix(.40,1.,smoothstep(.03,.40,ql))*.95/(1.+.85*ql);float mx=max(L.r,max(L.g,L.b)),mn=min(L.r,min(L.g,L.b));L=max(mix(vec3(dot(L,vec3(.33))),L,mix(.50,.86,smoothstep(.22,.62,(mx-mn)/(mx+.01)))),0.);}   
       L*=1.${/ppl|walk|gear/.test(o.key||'')?'*.42':''};}else`}{vec2 q=(vWp.xz+wn.xz*4.5)*uLFs.x+.5;
       vec4 L4=texture2D(uLF,q),L5=texture2D(uLFh,q);L=L4.rgb;L=mix(vec3(dot(L,vec3(.3,.5,.2))),L,.62);L*=L*1.7+.30;float hf=exp(-max(vWp.y-3.-L4.a*uLFs.y,0.)/(${(o.fall||11).toFixed(1)}+L4.a*uLFs.y*.6));L=L*hf;if(uLFs.y>0.){vec3 B=textureLod(uLF,vWp.xz*uLFs.x+.5,4.2).rgb;float bm=dot(B,vec3(.33));L+=max(mix(vec3(bm),B,1.7),0.)*.20*exp(-max(vWp.y-6.,0.)/16.);}L=L+L5.rgb*L5.rgb*1.6*exp(-abs(vWp.y-L5.a*64.)/13.);}
       ${/^(tg|pt)$/.test(o.key||'')?'':`L+=mix(vec3(.013,.021,.028),vec3(.012,.021,.036),.5+.5*wn.y)*(.45+.55*smoothstep(2.,26.,vWp.y));`}
       ${own?`{vec4 s4=floorLight(vWp.xz);L=mix(L,s4.rgb*${((o.key==='ppl'?5.4:stand?2.6:2.4)/(o.k||2.6)).toFixed(3)}${stand?'*(.45+.55*exp(-max(vWp.y,0.)/7.))*(.75+.35*wn.y)':''},s4.a${stand?'*exp(-max(vWp.y-3.,0.)/8.)':''});}`:''}
       totalEmissiveRadiance+=diffuseColor.rgb*L*${(o.k||2.6).toFixed(2)};
       if(uFln>0.)for(int i=0;i<4;i++){vec3 d=uFl[i].xyz-vWp;float q2=dot(d,d);totalEmissiveRadiance+=diffuseColor.rgb*uFlc[i]*max(dot(wn,d)/sqrt(q2+.01)*.85+.15,0.)/(1.+q2*uFl[i].w);}
       ${o.spec?`{vec3 V=normalize(cameraPosition-vWp),rd=reflect(-V,wn);float fz=${o.spec.toFixed(2)}*(.05+.95*pow(1.-clamp(dot(V,wn),0.,1.),4.))*(1.-smoothstep(.15,.6,roughnessFactor))${/^tw/.test(o.key||'')?'*(1.-gGl)':''};
        vec3 a=texture2D(uLF,(vWp.xz+rd.xz*9.)*uLFs.x+.5).rgb,b=texture2D(uLF,(vWp.xz+rd.xz*22.)*uLFs.x+.5).rgb;float up=clamp(rd.y*2.2,0.,1.);float strp=.8+.35*sin(rd.y*7.+vWp.z*.35);
        totalEmissiveRadiance+=(a*1.6+b)*2.6*fz*mix(strp,.25,up)*(uPl>0.?.3:1.);}`:''}}`).replace('#include <opaque_fragment>','if(any(isnan(outgoingLight))||any(isinf(outgoingLight)))outgoingLight=vec3(0.);\n#include <opaque_fragment>');   // one bad pixel would spread through the blur passes
  relief(s,o);};const k=m.customProgramCacheKey();m.customProgramCacheKey=()=>'lit'+(o.k||'')+(o.fall||'')+(o.key||'')+k;return m;}

export const buildings=[];   // {x0,x1,z0,z1,h[,y0]} for collision
