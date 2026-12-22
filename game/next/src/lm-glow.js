// All small lights of the landmarks in one draw: lamps, beacons, lanterns. A hard core with a soft halo, sized in metres but never smaller than a pixel or so.
import * as T from 'three';import {U} from './world.js';import {stickUniforms} from './lm-kit.js';
export class Glow{constructor(){this.P=[];this.C=[];this.K=[];}
  add(x,y,z,c,size=1,k=1,blink=0){this.P.push(x,y,z);this.C.push(c[0]*k,c[1]*k,c[2]*k);this.K.push(size,blink);}
  build(scene){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.P,3));g.setAttribute('aC',new T.Float32BufferAttribute(this.C,3));g.setAttribute('aK',new T.Float32BufferAttribute(this.K,2));this.P=this.C=this.K=null;
    const m=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,uniforms:{t:U.time,uPx:stickUniforms.uPx},
      vertexShader:'attribute vec3 aC;attribute vec2 aK;uniform float t,uPx;varying vec3 c;varying float cr;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float d=max(-v.z,.1),s=aK.x*6.*projectionMatrix[1][1]/(d*uPx)*.5;float q=max(s,3.2);c=aC*min(1.,s*s/(q*q)*3.+.10)*exp(-d*.00030);cr=clamp(.9/q*2.,.10,.5);if(aK.y>0.){float p=fract(t/1.7+aK.y);c*=smoothstep(0.,.18,p)*smoothstep(.72,.45,p)+.04;}v.xyz+=normalize(-v.xyz)*min(d*.3,aK.x*1.2);gl_Position=projectionMatrix*v;gl_PointSize=min(q,220.);}',
      fragmentShader:'varying vec3 c;varying float cr;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(c*(smoothstep(cr+.12,cr*.6,r)*1.6+a*a*a*.22),0.);}'}));
    m.frustumCulled=false;m.renderOrder=5;m.name='lamps';m.matrixAutoUpdate=false;scene.add(m);return m;}
}
