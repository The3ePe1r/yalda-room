// Loaded only after a private presence reply. One shared palette and mesh
// set per active session, with bounded instancing for the drifting lights.
export const wrapper=`<svg width="76" height="76" viewBox="0 0 48 48" aria-hidden="true" shape-rendering="crispEdges" style="float:left">
<path fill="#41112d" d="M5 11h23v32H5z"/><path fill="#8e183c" d="M5 9h20v32H5z"/>
<path fill="#eab864" d="M5 8h20v2H5zm0 29h20v2H5zm20-27h3v31h-3z"/>
<path fill="#ffebbc" d="M5 13h20v6H5zm7 10h6v2h2v6h-2v2h-6v-2h-2v-6h2z"/>
<path fill="#d34250" d="M13 25h4v5h-4z"/>
<g transform="rotate(18 36 23)"><path fill="#653422" d="M33 8h6v34h-6z"/><path fill="#ba7840" d="M34 10h2v30h-2z"/>
<path fill="#9c1733" d="M33 5h6v8h-6z"/><path fill="#ff5561" d="M34 4h4v5h-4z"/><path fill="#ffcb91" d="M34 4h2v2h-2z"/></g></svg>`

export function createAnar(T,scene){
  let kit
  const models=new Map(),tmp=new T.Object3D()
  function resources(){
    const pixels=new Uint8Array(16*64*4)
    const tones=[0x56301f,0x743c25,0x8e5030,0xa86237,0xc08651,
      0x7d2631,0x99152d,0xb71335,0xd62140,0xee3549,0xff7965]
    for(let y=0;y<64;y++)for(let x=0;x<16;x++){
      const line=x+Math.round(Math.sin(y*.19+x*.4))
      const grain=Math.cos(line*2.7)+.65*Math.sin(x*71+Math.floor(y/5)*17)
      const index=y<50?Math.round(2+grain):5+Math.min(5,Math.floor((y-50+(x%3))/2.7))
      const c=tones[index]
      pixels.set([c>>16,c>>8&255,c&255,255],4*(y*16+x))
    }
    const map=new T.DataTexture(pixels,16,64)
    map.colorSpace=T.SRGBColorSpace
    map.magFilter=map.minFilter=T.NearestFilter
    map.needsUpdate=true
    return {map,shaft:new T.CylinderGeometry(.021,.024,.39,8),
      wood:new T.MeshStandardMaterial({map,roughness:.88,flatShading:true}),
      bead:new T.IcosahedronGeometry(1,1),spark:new T.BoxGeometry(),
      pearl:new T.MeshBasicMaterial({color:0xffc7cf,transparent:true,opacity:.32,depthWrite:false}),
      light:new T.MeshBasicMaterial({color:0xffdb94,transparent:true,opacity:.78,depthWrite:false})}
  }
  function make(id,level){
    kit??=resources()
    const root=new T.Group(),rod=new T.Mesh(kit.shaft,kit.wood)
    rod.position.y=.095
    const bubbles=new T.InstancedMesh(kit.bead,kit.pearl,6)
    const sparks=new T.InstancedMesh(kit.spark,kit.light,6)
    for(const obj of [rod,bubbles,sparks]){
      obj.raycast=()=>{}
      obj.frustumCulled=false
      root.add(obj)
    }
    scene.add(root)
    const model={root,bubbles,sparks,level}
    models.set(id,model)
    return model
  }
  function drop(id){
    const model=models.get(id)
    if(!model)return
    model.root.removeFromParent()
    model.bubbles.dispose()
    model.sparks.dispose()
    models.delete(id)
    if(!models.size){
      for(const resource of Object.values(kit))resource.dispose()
      kit=null
    }
  }
  function pose(id,active,age,avatar,frame){
    const {dt,still,camera,palm,time,blocked}=frame
    const first=id==='self'&&!avatar
    if(!first&&!avatar)return drop(id)
    const model=models.get(id)??make(id,Math.min(1,age/550))
    const {root,bubbles,sparks}=model
    model.level=still?Number(active):T.MathUtils.clamp(model.level+(active?1:-1)*dt*2.2,0,1)
    if(!model.level&&!active)return drop(id)
    const lift=T.MathUtils.smoothstep(model.level,0,1)
    root.visible=first?!blocked:!avatar.taxi&&avatar.root.visible
    if(!root.visible)return
    const sway=still?0:Math.sin(time*2.3)*.008
    if(first){
      const x=Math.min(.205,camera.aspect*.29)
      root.position.set(x,-.205-.38*(1-lift)+sway,-.56).applyQuaternion(camera.quaternion).add(camera.position)
      root.quaternion.copy(camera.quaternion)
      palm(root,lift,1,0,1.12,true)
      root.rotateX(-.56).rotateZ(.29)
    }else{
      const hand=avatar.limbs.find(part=>part.arm&&part.s===1).limb
      if(!(avatar.emoteTime>0||avatar.throwTime>0||avatar.pairUntil>performance.now()))
        hand.rotation.x+=(-.91+sway-hand.rotation.x)*lift
      root.position.set(0,-.53,.07)
      hand.localToWorld(root.position)
      avatar.body.getWorldQuaternion(root.quaternion)
      root.rotateX(.47).rotateZ(-.22)
    }
    root.scale.setScalar(lift)
    bubbles.visible=sparks.visible=!still
    if(still)return
    for(let i=0;i<12;i++){
      const u=(time*(.54+.06*(i%4))+i*.38197)%1,a=i*2.4+u*2
      const r=.012+u*.094
      tmp.position.set(Math.sin(a)*r,.29+u*.21,Math.cos(a)*r)
      tmp.scale.setScalar(Math.sin(Math.PI*u)*(i<6?.009+.002*i:.006))
      tmp.rotation.set(a,u,a)
      tmp.updateMatrix()
      ;(i<6?bubbles:sparks).setMatrixAt(i%6,tmp.matrix)
    }
    bubbles.instanceMatrix.needsUpdate=sparks.instanceMatrix.needsUpdate=true
  }
  function clear(){for(const id of models.keys())drop(id)}
  return {clear,draw(frame){
    const {self,peers,peer,photo}=frame
    if(photo&&!photo.privateAnar){
      for(const {root} of models.values())root.visible=false
      return
    }
    if(self||models.has('self'))pose('self',self,0,photo?.avatar,frame)
    for(const [id,started] of peers)pose(id,true,performance.now()-started,peer(id),frame)
    for(const id of models.keys())if(id!=='self'&&!peers.has(id))pose(id,false,0,peer(id),frame)
  }}
}
