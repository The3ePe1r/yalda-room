import * as T from './three.module.js'
import {clock} from './lighting.js'

// A tapered volume with a bright core. Bend the tip independently of the wick.
const outline=[[0,0],[.54,.026],[.9,.12],[1,.23],[.96,.31],[.82,.45],
  [.56,.6],[.34,.73],[.19,.84],[.11,.92],[0,1]]
const drop=new T.LatheGeometry(outline.map(p=>new T.Vector2(...p)),16)
// The hearth uses one batch of curved tongues. Candles share the same shader.
export const hearthShape=new T.LatheGeometry(outline.map(p=>new T.Vector2(...p)),9)
export const fire=new T.ShaderMaterial({
  uniforms:{time:clock},transparent:true,depthWrite:false,
  vertexShader:`
    uniform float time;
    varying float h,edge;
    void main(){
      vec3 p=position;
      h=p.y;
      float phase=dot(modelMatrix[3].xz,vec2(23.,17.));
      float gust=.5;
      mat4 basis=modelViewMatrix;
      #ifdef USE_INSTANCING
        basis*=instanceMatrix;
        phase+=float(gl_InstanceID)*2.39996;
        gust=1.05;
      #endif
      float a=phase+time*(5.6+1.4*cos(phase));
      float curl=sin(a-5.3*h)+.38*sin(1.81*a-9.2*h);
      p.xz*=1.+gust*.16*curl;
      p.x+=gust*h*h*curl;
      p.z+=gust*.58*h*h*cos(a*1.24-4.*h);
      p.y*=1.+gust*(.16*sin(a*1.31)+.063*cos(a*2.7));
      vec4 v=basis*vec4(p,1.);
      // Project the eye direction back into the unscaled flame.
      mat3 axes=mat3(basis);
      vec3 scale2=vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
      edge=abs(dot(normal,normalize((-v.xyz*axes)/max(scale2,vec3(.0000001)))));
      gl_Position=projectionMatrix*v;
    }`,
  fragmentShader:`
    varying float h,edge;
    void main(){
      float core=edge*(1.-h*.8);
      vec3 c=mix(vec3(1.,.049,.003),vec3(1.,.41,.016),smoothstep(.06,.61,core));
      c=mix(c,vec3(1.,.96,.6),smoothstep(.48,.84,core));
      #ifndef USE_INSTANCING
        c=mix(vec3(.21,.32,.94),c,smoothstep(.02,.18,h));
      #endif
      float opacity=smoothstep(.02,.68,edge)*(1.-smoothstep(.46,1.,h));
      gl_FragColor=vec4(c,opacity*.94);
      #include <colorspace_fragment>
    }`
})
export function flame(parent,x,y,z,height=.072,radius=.016,depth=radius){
  const root=new T.Group(),mesh=new T.Mesh(drop,fire)
  mesh.scale.set(radius,height,depth)
  mesh.raycast=()=>{}
  root.add(mesh)
  root.position.set(x,y,z)
  parent.add(root)
  return root
}

// Fade through the silhouette of each ellipsoid. One draw call per plume batch.
// Position relative to a forward-facing mouth. Camera forward is -Z, avatar forward is +Z.
export function coldBreath(puff,t,i,count,forward){
  const u=(t%3.8-i/count*.76)/1.58
  if(u<=0||u>=1)return 0
  const scale=(.036+.095*u)*Math.sin(Math.PI*u)
  puff.position.set(.085*u*Math.sin(i*12),u*(.21+.11*Math.cos(i*5)),forward*u*.93)
  puff.scale.set(scale,scale*1.85,scale)
  return .76*(1-T.MathUtils.smoothstep(u,.34,1.06))
}

export function mist(parent,count,color,opacity){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{tint:{value:new T.Color(color)},opacity:{value:opacity}},
    vertexShader:`
      varying float thickness;
      attribute float density;
      void main(){
        mat4 m=modelViewMatrix*instanceMatrix;
        vec4 v=m*vec4(position,1.);
        thickness=density*max(0.,dot(normalize(mat3(m)*normal),normalize(-v.xyz)));
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying float thickness;
      uniform vec3 tint;
      uniform float opacity;
      void main(){
        gl_FragColor=vec4(tint,opacity*pow(thickness,2.6));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,12,9),material,count)
  mesh.geometry.setAttribute('density',new T.InstancedBufferAttribute(new Float32Array(count),1))
  mesh.raycast=()=>{}
  mesh.frustumCulled=false
  parent.add(mesh)
  return mesh
}
