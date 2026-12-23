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
// light lying on the ground under lamps, lanterns and tubes: soft patches in one draw
export class Pools{constructor(){this.A=[];this.C=[];}
  add(x,y,z,r,c,k=1,sq=1,a=0){this.A.push(x,y,z,r);this.C.push(c[0]*k,c[1]*k,c[2]*k,sq+Math.round(a*100)*10);}
  build(scene){const n=this.A.length/4,g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,0,-1,-1,0,1,1,0,1,1,0,-1]),3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('aA',new T.InstancedBufferAttribute(new Float32Array(this.A),4));g.setAttribute('aC',new T.InstancedBufferAttribute(new Float32Array(this.C),4));g.instanceCount=n;this.A=this.C=null;
    const m=new T.Mesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6,
      vertexShader:'attribute vec4 aA,aC;varying vec2 q;varying vec3 c;void main(){q=position.xz;float d=distance(aA.xyz,cameraPosition);float a=floor(aC.w/10.)/100.,s=mod(aC.w,10.);vec2 p=q*vec2(aA.w*s,aA.w);p=vec2(p.x*cos(a)+p.y*sin(a),-p.x*sin(a)+p.y*cos(a));c=aC.rgb*exp(-d*.0009);gl_Position=projectionMatrix*viewMatrix*vec4(aA.x+p.x,aA.y+.05+d*.0006,aA.z+p.y,1.);}',
      fragmentShader:'varying vec2 q;varying vec3 c;void main(){float r=dot(q,q);if(r>1.)discard;float a=1.-r;gl_FragColor=vec4(c*a*a*(.35+.65*a*a),0.);}'}));m.frustumCulled=false;m.renderOrder=2;m.name='pools';m.matrixAutoUpdate=false;scene.add(m);return m;}
}
