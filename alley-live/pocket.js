import * as T from './three.module.js'
import {build,group,servingHand} from './models.js'
import {mist} from './effects.js'

// An independent first-person layer, never attached to a shared avatar.
export function smokeLayer(){
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(54,1,.01,4)
  const hand=servingHand(scene,eye),grip=group(scene),stick=group(grip,-.048,-.017,-.043)
  stick.rotation.y=.72
  const ember=group(stick,0,0,-.162)
  build(stick,b=>{
    b(0,0,.03,.018,.018,.069,'#cf8744')
    b(0,0,-.077,.018,.018,.145,'#ebe2d6')
    b(0,0,-.174,.018,.018,.014,'#817a78')
  })
  build(ember,b=>b(0,0,0,.019,.019,.023,'!#ff6926'))
  const fog=mist(scene,42,'#d7dae9',.14)
  const puff=new T.Object3D(),tip=new T.Vector3()
  let t=0
  return (renderer,aspect,dt,still)=>{
    t+=dt
    const u=still?0:t%14
    const lift=T.MathUtils.smoothstep(u,3,4.6)*(1-T.MathUtils.smoothstep(u,6,7.8))
    grip.position.set(.32-.23*lift,-.216+.12*lift+(still?0:.008*Math.sin(t*1.8)),-.76+.47*lift)
    stick.rotation.y=.72-.56*lift
    stick.rotation.x=.24-.3*lift
    hand(grip,1,.34)
    ember.scale.setScalar(.91+.21*lift)
    ember.getWorldPosition(tip)
    let n=0
    if(!still)for(let i=0;i<42;i++){
      const exhale=i>=26
      const f=exhale?(u-7-(i-26)*.048)/2.3:(t*.53+i/26)%1
      if(f<0||f>1)continue
      if(exhale)puff.position.set(-.04-.16*f+.04*f*Math.sin(i),-.075+.29*f,-.33-.85*f)
      else puff.position.set(
        tip.x+f*(.044*Math.sin(f*9-t*2)-.075),tip.y+f*.42,tip.z-.08*f)
      const r=exhale?.029+.095*f:.007+.027*f
      puff.scale.set(r,1.56*r,r)
      puff.updateMatrix()
      fog.geometry.attributes.density.setX(n,(1-f)*(exhale?.7:1))
      fog.setMatrixAt(n++,puff.matrix)
    }
    fog.count=n
    fog.instanceMatrix.needsUpdate=fog.geometry.attributes.density.needsUpdate=true
    eye.aspect=aspect;eye.updateProjectionMatrix()
    renderer.autoClear=false;renderer.clearDepth();renderer.render(scene,eye);renderer.autoClear=true
  }
}
