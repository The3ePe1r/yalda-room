import * as T from './three.module.js'

// Use object-space coordinates so the grain stays attached to moving blocks.
export const clock={value:0}
const shadow={value:null},projection={value:new T.Matrix4()},shadeStrength={value:0}
export function surfaces(shader,isAsphalt=false){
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
  shader.fragmentShader=(isAsphalt?'#define YALDA_ASPHALT\n':'')+`
    varying vec3 blockPos,blockNormal,world,face,pigment;
    uniform float lanternTime,plaza,shadeStrength;
    uniform mat4 castProjection;
    uniform highp sampler2D castDepth;
    float shadowAt(vec3 p){
      bool outdoor=shadeStrength<.9;
      vec3 q=(castProjection*vec4(p+face*(outdoor?.024:.005),1.)).xyz*.5+.5;
      float edge=max(abs(q.x-.5),abs(q.y-.5));
      if(q.z<=0.||q.z>=1.||edge>=.5)return 0.;
      vec2 texel=1./vec2(textureSize(castDepth,0));
      float receiver=q.z-(outdoor?.00085:.0013);
      float gap=max(0.,receiver-texture2D(castDepth,q.xy).r);
      float radius=mix(.72,2.85,smoothstep(.0,.13,gap));
      // Compare on a stable texel grid. A wider filter softens detached shadows.
      vec2 uv=q.xy/texel-.5;
      vec2 f=fract(uv+.5)-.5;
      vec2 base=(floor(uv+.5)+.5)*texel;
      float sum=0.,weight=0.;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        vec2 delta=vec2(float(x),float(y));
        vec2 d=delta-f;
        vec2 tent=max(vec2(0.),1.5-abs(d));
        float w=tent.x*tent.y;
        float depth=texture2D(castDepth,base+delta*texel*max(1.,radius*.65)).r;
        sum+=w*step(depth,receiver);
        weight+=w;
      }
      return sum/weight*(1.-smoothstep(.405,.495,edge));
    }
    float cell(vec2 q){
      vec3 a=fract(vec3(q.xyx)*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    #ifdef YALDA_ASPHALT
    // Stable world-space texture, including after the player's room is rebased.
    // Quantize the detail to chunky pixels and fade high frequencies in the distance.
    float roadNoise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(cell(i),cell(i+vec2(1.,0.)),f.x),
        mix(cell(i+vec2(0.,1.)),cell(i+vec2(1.,1.)),f.x),f.y);
    }
    vec3 asphaltSurface(vec3 c){
      vec2 p=world.xz+vec2(20.-plaza,0.);
      vec2 pixel=floor(p*32.)/32.;
      float footprint=length(fwidth(p));
      float fine=1.-smoothstep(.012,.065,footprint);
      float medium=1.-smoothstep(.045,.22,footprint);
      vec3 roadLight=c/max(pigment,vec3(.05));
      float weathering=roadNoise(pixel*.83);
      float chip=cell(floor(p*32.));
      float grit=cell(floor(p*15.)+vec2(47.,19.));
      vec2 seam=vec2(pixel.x*.69+pixel.y*.47,pixel.y*.82-pixel.x*.25);
      seam+=vec2(roadNoise(pixel*2.7),roadNoise(pixel*2.2+17.))*.19;
      float fissure=(1.-smoothstep(.018,.056,abs(fract(seam.x)-.5)))
        *smoothstep(.72,.86,roadNoise(seam*1.6+7.));
      float wear=(weathering-.5)*.28+(grit-.5)*.16*medium+(chip-.5)*.22*fine;
      c*=1.+wear-.32*fissure*medium;
      float frost=smoothstep(.72,.94,weathering)*smoothstep(.78,.97,grit)*medium;
      c=mix(c,c*1.30+vec3(.014,.025,.041),frost*.68);
      float glint=smoothstep(.965,.997,chip)*smoothstep(.52,.9,weathering)*fine;
      c+=vec3(.038,.048,.065)*glint;
      // Coherent snow fields survive distance filtering. Exposed tire paths
      // retain the previous asphalt detail instead of a uniform white road.
      float bend=clamp((abs(p.x-20.)-10.)/6.,0.,1.);
      float center=8.+.94*sin(p.x*.18/.87)*bend;
      bool entrance=p.y>12.2&&abs(p.x+40.)<3.3;
      float across=entrance?p.x+40.:p.y-center;
      float edge=smoothstep(.9,2.38,abs(across));
      float track=1.-smoothstep(.20,.52,abs(abs(across)-.79));
      vec2 snowUV=mix(floor(p*16.)/16.,p,1.-medium);
      float drift=.7*roadNoise(snowUV*1.3+31.)+.3*roadNoise(snowUV*3.1+9.);
      float cover=smoothstep(.44,.62,drift+.31*edge-.13*track);
      float packed=smoothstep(.32,.68,cover);
      vec3 powder=roadLight*vec3(.70,.80,.97);
      powder*=.92+.10*weathering+.11*(chip-.5)*fine;
      c*=1.-.10*(1.-abs(2.*cover-1.));
      return mix(c,powder,packed*.95);
    }
    #endif
    vec3 surface(vec3 c){
      vec2 uv=blockPos.xy*blockNormal.z+blockPos.xz*blockNormal.y+blockPos.zy*blockNormal.x;
      float farFade=1.-smoothstep(.012,.06,length(fwidth(uv)));
      vec2 tile=floor(uv*62.);
      float dust=cell(tile)-.5;
      bool timber=pigment.r>pigment.g*1.9 && pigment.g>pigment.b*.84 && pigment.r<.62;
      float grain=cell(floor((tile+vec2(0.,2.*sin(tile.x*.11+tile.y*.21)))/vec2(7.,1.)))-.5;
      float detail=timber?grain*.21+dust*.10:dust*.14;
      #ifdef YALDA_ASPHALT
      if(face.y>.99)c=asphaltSurface(c);
      else c*=1.+detail*farFade;
      #else
      c*=1.+detail*farFade;
      #endif
      // Pixel granules and compacted drifts on existing bright outdoor snow.
      // No new mesh/material is needed for roofs, ground or snowbanks.
      if(world.z>3.35&&face.y>.55&&pigment.b>.68&&pigment.r>.30
          &&pigment.g>pigment.r*1.04&&pigment.b>pigment.g*1.08){
        vec2 snowCoord=world.xz+vec2(20.-plaza,0.);
        float snowFade=1.-smoothstep(.012,.085,length(fwidth(snowCoord)));
        float snowGrit=cell(floor(snowCoord*27.));
        float packedSnow=cell(floor(snowCoord*6.));
        c*=.98+.10*(packedSnow-.5)+.19*(snowGrit-.5)*snowFade;
        c+=vec3(.025,.036,.049)*smoothstep(.96,.995,snowGrit)*snowFade;
      }
      vec3 v=normalize(cameraPosition-world);
      // Candle pools, cool window light and warm reflections from the embers.
      vec3 local=world;
      if(world.z<3.5)local.x-=10.*floor((world.x+5.)/10.);
      vec3 d=vec3(abs(local.x)-.6,local.y-1.21,local.z+.48);
      float flicker=1.+.055*sin(9.*lanternTime+world.x*4.)+.029*cos(15.*lanternTime);
      float wick=flicker/(.105+dot(d,d));
      c+=pigment*vec3(.19,.084,.026)*wick*(.25+.75*max(0.,dot(face,-normalize(d))));
      vec3 sill=local-vec3(0.,1.73,-2.79);
      c+=pigment*vec3(.12,.29,.69)*max(0.,-face.z*.7+.4)/(.6+dot(sill,sill));
      vec3 coal=local-vec3(0.,.11,0.);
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
      if(shadeStrength>0.){
        float s=shadowAt(world);
        vec3 tint=shadeStrength<.9?vec3(.47,.39,.25):vec3(.39,.44,.49);
        c*=1.-tint*shadeStrength*s;
      }
      return c;
    }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    diffuseColor.rgb=surface(diffuseColor.rgb);
  `)
}

// One finishing pass, reusing the opaque scene depth for contact shadows.
// Never sample scene color at shifted UVs: bright lettering and digits would
// otherwise appear again as displaced ghosts. Only depth is sampled nearby.
// The low quality setting skips the extra target and full-screen pass.
export function finish(renderer,scene,camera){
  // The near plane sits below the ceiling, keeping the roof out of the light.
  const lamp=new T.OrthographicCamera(-4.65,4.65,3.8,-3.8,1,6)
  lamp.layers.set(1)
  lamp.position.set(-.31,3,-.84)
  lamp.lookAt(0,0,0)
  lamp.updateMatrixWorld()
  projection.value.multiplyMatrices(lamp.projectionMatrix,lamp.matrixWorldInverse)
  const moon=new T.OrthographicCamera(-16,16,16,-16,1,55)
  moon.layers.set(2)
  const indoor=projection.value.clone()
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
      float radius=clamp(size.y*.041/z,2.,23.);
      for(int i=0;i<8;i++){
        float a=float(i)*2.39996;
        vec2 dir=vec2(cos(a),sin(a));
        vec2 stepUV=dir*(.18+.116*float(i))/size;
        vec2 offset=stepUV*radius;
        float l=z-distanceAt(v-offset),r=z-distanceAt(v+offset);
        // Opposing samples cancel the slope of flat surfaces.
        occlusion+=max(shade(l,z),shade(r,z))*smoothstep(.001,.022,l+r);
      }
      c*=1.-vec3(.052,.059,.068)*min(occlusion,5.);
      c*=1.-.24*smoothstep(.22,.74,length(v-.5));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),material))
  return (quality,view=camera)=>{
    if(quality<.7){renderer.render(scene,view);return}
    {
      const outside=camera.position.z>=3.35
      if(outside){
        const x=Math.round(camera.position.x),z=Math.round(camera.position.z)
        if(scene.userData.shadowLight)moon.position.set(x,0,z).add(scene.userData.shadowLight)
        else moon.position.set(x-12,18,z+8.4)
        moon.lookAt(x,0,z)
        moon.updateMatrixWorld()
        projection.value.multiplyMatrices(moon.projectionMatrix,moon.matrixWorldInverse)
      }else projection.value.copy(indoor)
      map.setSize(quality<.85?512:1024,quality<.85?512:1024)
      scene.overrideMaterial=caster
      renderer.setRenderTarget(map)
      renderer.render(scene,outside?moon:lamp)
      scene.overrideMaterial=null
      shadeStrength.value=outside?.78:1
    }
    renderer.getDrawingBufferSize(size)
    target.setSize(size.x,size.y)
    renderer.setRenderTarget(target)
    renderer.render(scene,view)
    shadeStrength.value=0
    renderer.setRenderTarget(null)
    renderer.render(screen,eye)
  }
}
