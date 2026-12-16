import * as T from './three.module.js'
import {clock} from './lighting.js'

// A tapered volume with a bright core. Bend the tip independently of the wick.
const outline=[[0,0],[.54,.026],[.9,.12],[1,.23],[.96,.31],[.82,.45],
  [.56,.6],[.34,.73],[.19,.84],[.11,.92],[0,1]]
const drop=new T.LatheGeometry(outline.map(p=>new T.Vector2(...p)),16)
const fire=new T.ShaderMaterial({
  uniforms:{time:clock},transparent:true,depthWrite:false,
  vertexShader:`
    uniform float time;
    varying float h,edge;
    void main(){
      vec3 p=position;
      h=p.y;
      float phase=dot(modelMatrix[3].xz,vec2(23.,17.));
      float a=8.*time+phase;
      p.x+=h*h*(.62*sin(a+4.*h)+.32*sin(a*1.83-h));
      p.z+=.24*h*h*cos(a*1.2+h);
      p.y*=1.+.085*sin(a*1.31)+.052*cos(a*2.7);
      vec4 v=modelViewMatrix*vec4(p,1.);
      edge=abs(dot(normalize(normalMatrix*normal),normalize(-v.xyz)));
      gl_Position=projectionMatrix*v;
    }`,
  fragmentShader:`
    varying float h,edge;
    void main(){
      float hot=smoothstep(.18,.84,edge-.94*h);
      vec3 c=mix(vec3(1.,.09,.006),vec3(1.,.42,.022),smoothstep(.0,.7,edge-.53*h));
      c=mix(c,vec3(1.,.99,.64),hot);
      c=mix(vec3(.32,.33,1.),c,smoothstep(.0,.17,h));
      gl_FragColor=vec4(c,(.36+.63*smoothstep(0.,.42,edge))*(1.-smoothstep(.72,1.,h)));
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
