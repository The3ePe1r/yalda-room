import * as T from './three.module.js'

// Use object-space coordinates so the grain stays attached to moving blocks.
export const clock={value:0}
const shadow={value:null},projection={value:new T.Matrix4()},shadeStrength={value:0}
export function surfaces(shader){
  Object.assign(shader.uniforms,{castDepth:shadow,castProjection:projection,shadeStrength})
  shader.uniforms.lanternTime=clock
  shader.vertexShader='varying vec3 blockPos, blockNormal, world, face, pigment;\n'+shader.vertexShader.replace(
    '#include <color_vertex>',`
    #include <color_vertex>
    mat4 basis=modelMatrix*instanceMatrix;
    world=(basis*vec4(position,1.)).xyz;
    face=normalize(mat3(basis)*normal);
    pigment=instanceColor.rgb;
    blockNormal=abs(normal);
    blockPos=position*vec3(length(basis[0].xyz),length(basis[1].xyz),length(basis[2].xyz));
    `)
  shader.fragmentShader=`
    varying vec3 blockPos,blockNormal,world,face,pigment;
    uniform float lanternTime,plaza,shadeStrength;
    uniform mat4 castProjection;
    uniform highp sampler2D castDepth;
    float shadowAt(vec3 p){
      vec3 q=(castProjection*vec4(p+face*.009,1.)).xyz*.5+.5;
      if(q.z<=0.||q.z>=1.||any(greaterThan(abs(q.xy-.5),vec2(.5))))return 0.;
      vec2 uv=q.xy*vec2(textureSize(castDepth,0))-.5;
      vec2 f=fract(uv);
      vec2 t=1./vec2(textureSize(castDepth,0));
      vec2 a=(floor(uv)+.5)*t;
      vec4 d=vec4(texture2D(castDepth,a).r,texture2D(castDepth,a+vec2(t.x,0.)).r,
                  texture2D(castDepth,a+vec2(0.,t.y)).r,texture2D(castDepth,a+t).r);
      vec4 blocked=step(d,vec4(q.z-.002));
      return mix(mix(blocked.x,blocked.y,f.x),mix(blocked.z,blocked.w,f.x),f.y);
    }
    float cell(vec2 q){
      vec3 a=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    vec3 surface(vec3 c){
      vec2 uv=blockPos.xy*blockNormal.z+blockPos.xz*blockNormal.y+blockPos.zy*blockNormal.x;
      float farFade=1.-smoothstep(.012,.06,length(fwidth(uv)));
      vec2 tile=floor(uv*62.);
      float dust=cell(tile)-.5;
      bool timber=pigment.r>pigment.g*1.9 && pigment.g>pigment.b*.84 && pigment.r<.62;
      float grain=cell(floor((tile+vec2(0.,2.*sin(tile.x*.11+tile.y*.21)))/vec2(7.,1.)))-.5;
      float detail=timber?grain*.21+dust*.10:dust*.14;
      c*=1.+detail*farFade;
      vec3 v=normalize(cameraPosition-world);
      // Candle pools, cool window light and warm reflections from the embers.
      vec3 d=vec3(abs(world.x)-.6,world.y-1.21,world.z+.48);
      float flicker=1.+.055*sin(9.*lanternTime+world.x*4.)+.029*cos(15.*lanternTime);
      float wick=flicker/(.105+dot(d,d));
      c+=pigment*vec3(.19,.084,.026)*wick*(.25+.75*max(0.,dot(face,-normalize(d))));
      vec3 sill=world-vec3(0.,1.73,-2.79);
      c+=pigment*vec3(.12,.29,.69)*max(0.,-face.z*.7+.4)/(.6+dot(sill,sill));
      vec3 coal=world-vec3(0.,.11,0.);
      c+=pigment*vec3(1.,.22,.04)*.55*(1.-smoothstep(.04,.54,abs(world.y)))/(.14+dot(coal,coal));
      // Reflected dusk on enamel and the fountain.
      if(pigment.b>pigment.r*1.3){
        c+=vec3(.024,.06,.085)*pow(1.-clamp(dot(face,v),0.,1.),3.);
      }
      vec2 pool=world.xz-vec2(plaza,14.);
      if(abs(world.y-.49)<.002 && length(pool)<1.76 && face.y>.99){
        vec2 st=floor(pool*33.)/33.;
        float wave=sin(length(st)*19.-lanternTime*1.8)+.53*cos(22.*st.y+4.*st.x+lanternTime);
        c=mix(c,vec3(.017,.175,.25),.42)+vec3(.25,.32,.28)*smoothstep(1.2,1.52,wave);
      }
      if(shadeStrength>0.)c*=1.-vec3(.49,.53,.42)*shadeStrength*shadowAt(world);
      return c;
    }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    diffuseColor.rgb=surface(diffuseColor.rgb);
  `)
}

// One finishing pass, reusing the opaque scene depth for contact shadows.
// The low quality setting skips the extra target and full-screen pass.
export function finish(renderer,scene,camera){
  // The near plane sits below the ceiling, keeping the roof out of the light.
  const lamp=new T.OrthographicCamera(-4.65,4.65,3.8,-3.8,1,6)
  lamp.layers.set(1)
  lamp.position.set(-.31,3,-.84)
  lamp.lookAt(0,0,0)
  lamp.updateMatrixWorld()
  projection.value.multiplyMatrices(lamp.projectionMatrix,lamp.matrixWorldInverse)
  const caster=new T.MeshDepthMaterial({side:T.FrontSide})
  const map=new T.WebGLRenderTarget(1024,1024,{depthTexture:new T.DepthTexture(1024,1024)})
  shadow.value=map.depthTexture
  const target=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1), minFilter:T.NearestFilter,magFilter:T.NearestFilter
  })
  target.texture.colorSpace=T.SRGBColorSpace
  const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const size=new T.Vector2()
  const material=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{frame:{value:target.texture},depth:{value:target.depthTexture},size:{value:size},
      clip:{value:new T.Vector2(camera.near,camera.far)}},
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
    varying vec2 v;
    uniform sampler2D frame,depth;
    uniform vec2 size,clip;
    float distanceAt(vec2 xy){
      return clip.x*clip.y/(clip.y-texture2D(depth,xy).r*(clip.y-clip.x));
    }
    float shade(float x,float z){
      return smoothstep(.003,.026,x)*(1.-smoothstep(.08,.4,x/max(.55,z*.35)));
    }
    void main(){
      vec3 c=texture2D(frame,v).rgb;
      float z=distanceAt(v),occlusion=0.;
      vec3 glow=vec3(0.);
      float radius=clamp(size.y*.041/z,2.,23.);
      for(int i=0;i<8;i++){
        float a=float(i)*2.39996;
        vec2 dir=vec2(cos(a),sin(a));
        vec2 stepUV=dir*(.18+.116*float(i))/size;
        vec2 offset=stepUV*radius;
        float l=z-distanceAt(v-offset),r=z-distanceAt(v+offset);
        // Opposing samples cancel the slope of flat surfaces.
        occlusion+=max(shade(l,z),shade(r,z))*smoothstep(.001,.022,l+r);
        vec3 s=texture2D(frame,v+stepUV*size.y*.033).rgb;
        glow+=max(s-vec3(.69,.58,.41),0.)*smoothstep(.54,.91,s.r);
      }
      c*=1.-vec3(.072,.081,.071)*occlusion;
      c+=glow*.038;
      c*=1.-.24*smoothstep(.22,.74,length(v-.5));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
  return quality=>{
    if(quality<.7){renderer.render(scene,camera);return}
    if(camera.position.z<3.6 && quality>=.7){
      map.setSize(quality<.85?512:1024,quality<.85?512:1024)
      scene.overrideMaterial=caster
      renderer.setRenderTarget(map)
      renderer.render(scene,lamp)
      scene.overrideMaterial=null
      shadeStrength.value=1
    }
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x,size.y)
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    shadeStrength.value=0
    renderer.setRenderTarget(null)
    renderer.render(screen,eye)
  }
}
