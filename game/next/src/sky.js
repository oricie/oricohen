// Blue hour over Tokyo: the sky is painted once into a texture (gradient, ember line in the west, clouds lit from below), so it costs one read per pixel.
// Also here: the shared air (height fog lit by the city) and cheaper light loops, patched into three's shader chunks before anything compiles.
import * as T from 'three';import './surface.js';
export const HORIZON=`vec3 skyH(vec3 r){float ww=dot(normalize(r.xz+1e-5),normalize(vec3(-.985,0.,.17).xz)),a1=pow(ww*.5+.5,1.6),a2=pow(max(ww,0.),3.);return(vec3(.015,.027,.044)+vec3(.007,.011,.014)*a1*a1+vec3(.028,.020,.016)*a2+vec3(.085,.036,.016)*a2*a2)*.96;}`;
const WEST='vec3(-.985,0.,.17)';
const C=T.ShaderChunk;
// lamps out of range and faces turned away from a light skip the whole BRDF (and the shadow reads)
C.lights_fragment_begin=C.lights_fragment_begin
  .replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap/,'if(dot(geometryNormal,directLight.direction)<=0.)directLight.visible=false;\n\t\tdirectLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap')
  .replace(/RE_Direct\( directLight,/g,'if ( directLight.visible ) RE_Direct( directLight,');
// diffuse sky light is a smooth function of the normal: no texture needed. Rough surfaces do not need a sharp reflection either.
C.envmap_physical_pars_fragment=C.envmap_physical_pars_fragment
  .replace('vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );','vec4 envMapColor = vec4( skyAmb( worldNormal ), 1. );')
  .replace('vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );','if ( roughness > .74 ) return skyAmb( reflectVec ) * envMapIntensity;\n\t\t\tvec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );')
  .replace('vec3 getIBLIrradiance(',`vec3 skyAmb( vec3 n ) { float w = max( dot( n, ${WEST} ), 0. );
		return mix( vec3( .014, .019, .023 ), vec3( .009, .015, .027 ), smoothstep( -.7, .8, n.y ) ) + vec3( .016, .010, .008 ) * w * w * ( 1. - abs( n.y ) ); }
	vec3 getIBLIrradiance(`);
// air: thin haze everywhere, a warm layer that hugs the streets and glows over the avenue, embers towards the west
C.fog_pars_vertex='#ifdef USE_FOG\nvarying vec4 vFogP;\n#define vFogDepth vFogP.w\n#endif';
C.fog_vertex='#ifdef USE_FOG\nvFogP=vec4(mvPosition.xyz,-mvPosition.z);\n#endif';
C.fog_pars_fragment=`#ifdef USE_FOG
uniform vec3 fogColor;varying vec4 vFogP;
#define vFogDepth vFogP.w
#ifdef FOG_EXP2
uniform float fogDensity;
#else
uniform float fogNear;uniform float fogFar;
#endif
#ifndef FOGK
#define FOGK .50
#endif
vec3 cityAir(vec3 col,vec3 d,vec3 o,float k){float L=length(d);vec3 r=d/max(L,.001);float ya=max(o.y,0.)/26.,y=max(o.y+d.y,0.)/26.-ya;y=abs(y)<.001?.001:y;
  float low=max((exp(-ya)-exp(-ya-y))/y,0.)*L*.0026*k,hi=L*L*1.3e-6*k*k,f=1.-exp(-low-hi);
  float w=max(dot(r,${WEST}),0.);vec3 c=vec3(.008,.013,.021)+vec3(.010,.007,.005)*w*w*exp(-max(r.y,0.)*9.);
  vec3 m=o+d*min(1.,90./max(L,1.));
  #ifdef LFOG
  if(uLFs.y>0.){float ww=dot(normalize(r.xz+1e-5),normalize(${WEST}.xz)),a1=pow(ww*.5+.5,1.6),a2=pow(max(ww,0.),3.);c=(vec3(.015,.027,.044)+vec3(.007,.011,.014)*a1*a1+vec3(.028,.020,.016)*a2+vec3(.085,.036,.016)*a2*a2)*mix(.62,.96,smoothstep(900.,5000.,L));
    float q=L/1800.;vec2 dr=(o.xz+d.xz*.8)*.0061;float bank=.62+.55*sin(dr.x+1.9*sin(dr.y*.83+1.3))*sin(dr.y*1.27+1.4*sin(dr.x*.71));f=1.-exp(-low*(1.05+1.0*bank)-q*q-L*2.e-5);low+=1e-4;vec3 g=vec3(0.);for(int i=0;i<3;i++){float t=float(i)*.36+.14;vec3 p=o+d*min(1.,900./max(L,1.))*t;g+=textureLod(uLF,p.xz*uLFs.x+.5,5.5).rgb*exp(-max(p.y,0.)/30.);}{float gl=dot(g,vec3(.3,.5,.2));g=max(mix(vec3(gl)*vec3(.80,1.,1.10),g,1.35),0.);}c*=1.+1.5*exp(-max(o.y+d.y,0.)/34.);c+=g*vec3(.74,.98,1.16)*FOGK*exp(-L/1900.);return mix(col,c,f);}
  #endif
  float av=exp(-m.x*m.x/900.)*exp(-max(m.y,0.)/40.);c+=vec3(.030,.038,.044)*(low/(low+hi+1e-5))*(.45+1.7*av);
  return mix(col,c,f);}
#endif`;
C.fog_fragment=`#ifdef USE_FOG
#ifdef FOG_EXP2
gl_FragColor.rgb=cityAir(gl_FragColor.rgb,(vec4(vFogP.xyz,0.)*viewMatrix).xyz,cameraPosition,fogDensity/.0017);
#else
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,smoothstep(fogNear,fogFar,vFogDepth));
#endif
#endif`;
// light standing in the damp air under the street lamps: one draw, only near ones
export function lampCones(scene,glow){const l=glow.filter(g=>g[1]<12&&g[3]>2);if(!l.length)return null;const g=new T.CylinderGeometry(.22,3.4,7.2,20,1,true).translate(0,-3.6,0),m=new T.InstancedMesh(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:'varying vec3 n,v,c;varying float y;void main(){vec4 q=instanceMatrix*vec4(position,1.);vec3 e=cameraPosition-q.xyz;float d=length(e.xz),f=smoothstep(170.,60.,d)*smoothstep(4.,12.,d);if(f<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}n=normalize(vec3(normal.x,0.,normal.z));v=normalize(vec3(e.x,0.,e.z));y=-position.y/7.2;c=instanceColor*f;gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader:'varying vec3 n,v,c;varying float y;void main(){float a=abs(dot(normalize(n),v));gl_FragColor=vec4(c*a*a*a*(.15*exp(-y*3.2)+.006)*(1.-y),0.);}'}),l.length),M=new T.Matrix4(),C=new T.Color();
  l.forEach((q,i)=>{m.setMatrixAt(i,M.makeTranslation(q[0],q[1],q[2]));m.setColorAt(i,C.setRGB(q[4],q[5],q[6]));});m.frustumCulled=false;m.renderOrder=45;scene.add(m);return m;}
const E0='.12'; // the map starts a little under the horizon
export function buildSky(scene,ren){
  const W=2048,HH=768,rt=new T.WebGLRenderTarget(W,HH,{type:T.HalfFloatType,depthBuffer:false,wrapS:T.RepeatWrapping,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
  const bake=new T.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 q;
    float h(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
    float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=p*2.03+vec3(17.1,3.7,9.2);p.xz=mat2(.8,.6,-.6,.8)*p.xz;a*=.5;}return s;}
    float cover(vec2 p){vec3 v=vec3(p*vec2(.55,1.25),0.);v+=vec3(fbm(v*1.3+4.)-.5,fbm(v*1.3+11.)-.5,0.)*1.1;float big=n(vec3(p*.22,5.));return smoothstep(.50,.78,fbm(v)*.82+big*.30);}
    void main(){float az=(q.x-.5)*6.2831853,e=pow(q.y,1.6)*(1.5708+${E0})-${E0};vec3 d=vec3(cos(e)*cos(az),sin(e),cos(e)*sin(az));
      float w=dot(normalize(d.xz),normalize(${WEST}.xz)),w1=pow(w*.5+.5,1.6),w2=pow(max(w,0.),3.),y=max(d.y,0.);
      // zenith to horizon: ink, cobalt, a teal breath, then rose and ember where the sun went
      vec3 c=mix(vec3(.015,.027,.045),vec3(.0024,.0050,.0105),smoothstep(.0,.55,pow(y,.8)));
      c+=vec3(.003,.007,.013)*w1*exp(-pow(max(y-.16,0.)*4.6,2.))*smoothstep(.0,.12,y);
      c+=vec3(.007,.011,.014)*w1*w1*exp(-y*9.5);c+=vec3(.028,.020,.016)*w2*exp(-y*20.)+vec3(.12,.046,.018)*w2*w2*exp(-y*60.);
                                           // earth shadow, opposite
      c+=vec3(.010,.013,.014)*exp(-y*8.)+vec3(.003,.005,.007)*exp(-y*2.);                // the city's own glow
      vec2 p=d.xz/(y+.10);float m=cover(p),m2=cover(p+normalize(${WEST}.xz)*.16);
      float body=smoothstep(.0,.9,m);vec3 under=vec3(.034,.042,.050)*exp(-y*1.5)+vec3(.006,.010,.016)+vec3(.030,.016,.008)*w2*exp(-y*6.);
      vec3 cl=mix(under*1.25,under*.40+vec3(.003,.007,.010),body);cl+=vec3(.15,.065,.025)*max(m-m2,0.)*w2*exp(-y*3.);
      float a=smoothstep(.10,.75,m)*.72*smoothstep(-.02,.06,d.y);c=mix(c,cl,a);
      if(d.y<0.){float w=max(dot(normalize(d),${WEST}),0.);c=mix(c,vec3(.010,.020,.023)+vec3(.030,.009,.002)*w*w,smoothstep(.0,-.085,d.y));}gl_FragColor=vec4(c,a);}`});
  const fs=new T.Mesh(new T.PlaneGeometry(2,2),bake),cam=new T.Camera(),s1=new T.Scene();fs.frustumCulled=false;s1.add(fs);const o=ren.getRenderTarget();ren.setRenderTarget(rt);ren.render(s1,cam);
  const mat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{t:{value:rt.texture},st:{value:1}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position.z=gl_Position.w*.99999;}',
    fragmentShader:`uniform sampler2D t;uniform float st;varying vec3 d;float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){vec3 n=normalize(d);float e=asin(clamp(n.y,-1.,1.));vec2 q=vec2(atan(n.z,n.x)/6.2831853+.5,pow(clamp((e+${E0})/(1.5708+${E0}),0.,1.),.625));vec4 s=textureLod(t,q,0.);vec3 c=s.rgb;
      // a handful of stars, only high and only between clouds
      if(n.y>.28&&st>0.){vec2 g=n.xz/(n.y+.35)*26.,i=floor(g),f=fract(g)-.5;float r=h2(i);if(r>.966){vec2 o=(vec2(h2(i+7.),h2(i+19.))-.5)*.7;float l=length(f-o),a=max(fwidth(g.x)*.9,.012);c+=vec3(.75,.85,1.)*(r-.966)*7.*smoothstep(a*2.,0.,l)*(1.-s.a)*smoothstep(.28,.6,n.y);}}
      c*=1.+(h2(gl_FragCoord.xy)-.5)*.045;gl_FragColor=vec4(c,1.);}`});
  const sky=new T.Mesh(new T.SphereGeometry(2300,48,24),mat);sky.renderOrder=40;sky.frustumCulled=false;scene.add(sky);
  const pm=new T.PMREMGenerator(ren),s2=new T.Scene(),k=new T.Mesh(sky.geometry,mat),f=new T.Mesh(new T.CircleGeometry(900,32).rotateX(-Math.PI/2).translate(0,-60,0),new T.MeshBasicMaterial({color:new T.Color(.026,.036,.042)}));k.frustumCulled=false;mat.uniforms.st.value=0;s2.add(f,k);
  scene.environment=pm.fromScene(s2,0,.1,3000).texture;scene.environmentIntensity=1;mat.uniforms.st.value=1;ren.setRenderTarget(o);return sky;
}
