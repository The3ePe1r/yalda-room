import * as T from './three.module.js'
import {build,group,korsi,sofa,dark,wood,gold,red,blue,cream} from './models.js'
import {renderHomeDecor,createFurnitureModel} from './home-decor.js'
import {FURNITURE,SLOTS,slotById,readLayout,validateItems,removeItem,moveItem} from './home-layout.js'
const $=s=>document.querySelector(s)
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))

// Independent, event-driven cutaway preview. The playable room and its renderer are unchanged.
// Reuse the game's actual pixel-block furniture models, with editor-only lighting/materials.
function createStudio({onSlot,onItem}){
  const stage=$('#homeStage'),canvas=$('#homeScene'),markers=$('#homeMarkers')
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  renderer.setPixelRatio(1)
  renderer.setClearColor(0x000000,0)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,4,-4,.1,80)
  const material=new T.MeshStandardMaterial({roughness:.93,metalness:0})
  const luminous=new T.MeshBasicMaterial()
  const relight=p=>p.traverse(o=>{if(o.isInstancedMesh)o.material=o.layers.isEnabled(2)?material:luminous})
  const light=s=>{s.add(new T.HemisphereLight(0xffead5,0xa9aacb,2.4));const sun=new T.DirectionalLight(0xffe6c5,2.6);sun.position.set(-5,9,-7);s.add(sun)}
  light(scene)
  const shell=new T.Group();scene.add(shell)
  build(shell,b=>{
    for(let i=0;i<24;i++)b(0,-.055,-2.875+i*.25,9,.11,.249,i%3?'#71393a':'#64323c')
    b(0,-.18,0,9.3,.24,6.35,'#38243a')
    for(const s of [-1,1]){
      b(s*4.52,.40,0,.17,.80,6.1,'#975044')
      b(s*2.7,.45,2.88,3.6,.9,.15,'#974839')
      b(s*4.45,.82,0,.19,.09,6.1,wood)
      b(s*2.7,1.02,2.88,3.6,.22,.15,wood)
      for(let j=0;j<20;j++){b(s*(1.02+j*.177),.46,2.78,.168,.92,.07,j%2?dark:wood);b(s*4.395,.46,j*.3-2.85,.09,.69,.287,j%2?dark:wood)}
      for(const y of [1.32,2.62])b(s*2.7,y,2.88,3.6,.10,.15,wood)
      for(const x of [1.01,4.42])b(s*x,1.95,2.88,.12,2.9,.14,wood)
      b(s*2.7,2.94,2.88,3.6,.12,.15,wood)
      for(const y of [1.57,2.1])b(s*2.7,y,2.81,1.64,.075,.12,gold)
    }
    for(let j=-11;j<=11;j++){
      b(0,.012,j*.149,5.96,.024,.15,Math.abs(j)===10?gold:Math.abs(j)>8?blue:'#861830')
      for(let k=-20;k<=20;k++){const a=Math.abs(k),d=Math.abs(a%8-4)+Math.abs(j%8);if(a>=18||Math.abs(j)>8||d<4)b(k*.144,.029,j*.149,.137,.01,.144,a>=18||Math.abs(j)>8?(j+k)%2?blue:gold:[cream,red,blue,gold][d])}
    }
    // Existing doorway and fixed gift shelves, shown as a cutaway (no roof).
    b(0,3.02,2.88,1.83,.24,.17,wood);for(const x of [-.89,.89])b(x,1.46,2.88,.11,2.92,.17,wood)
    for(const s of [-1,1]){b(s*3,.27,-2.95,2,.52,.21,wood);for(const y of [.58,1.252,1.924])b(s*3,y,-2.95,1.96,.086,.51,wood)}
    // Fixed stove and cat positions remain unavailable for placement.
    b(-2.67,.31,2.29,.94,.62,.67,dark);b(-2.67,.33,1.94,.39,.24,.055,'!#ff8b23');b(-2.67,.91,2.44,.14,.72,.14,wood)
    b(-1.8,.12,-.71,.56,.24,.32,'#d7a672');b(-1.54,.21,-.71,.25,.24,.25,'#d7a672')
    korsi(b)
  })
  for(const s of [-1,1])build(group(shell,s*3.52,0,.1,-s*Math.PI/2),sofa)
  relight(shell)
  const decor=new T.Group();scene.add(decor)
  const ray=new T.Raycaster(),point=new T.Vector3(),ndc=new T.Vector2()
  let az=-.53,elevation=.83,zoom=1,items=[],selected=null,available=[],activeZone=null,enabled=false,drag=null,thumbs=null,helper=null,scheduled=false
  const getSize=()=>({w:Math.max(1,stage.clientWidth),h:Math.max(1,stage.clientHeight)})
  function draw(){
    if(!enabled)return
    const {w,h}=getSize(),aspect=w/h,scale=Math.min(1.6,Math.max(1,5.6/aspect/4.5))*4.5/zoom
    renderer.setSize(Math.min(w,1000),Math.max(1,Math.round(Math.min(w,1000)/aspect)),false)
    camera.left=-scale*aspect;camera.right=scale*aspect;camera.top=scale;camera.bottom=-scale
    const r=16,ce=Math.cos(elevation);camera.position.set(Math.sin(az)*r*ce,1.2+Math.sin(elevation)*r,-Math.cos(az)*r*ce)
    camera.lookAt(0,1.2,0);camera.updateProjectionMatrix();camera.updateMatrixWorld()
    renderer.render(scene,camera)
    for(const el of markers.children){
      const s=slotById(el.dataset.slot),item=items.find(p=>p.slot===s.id)
      // A marker floats above the real model or its compatible anchor.
      const offset=item?(s.zone==='floor'?(item.kind==='lamp'||item.kind==='copperLamp'?1.68:1.03):s.zone==='wall'?.29:s.zone==='surface'?.36:.12):s.zone==='wall'?.04:s.zone==='surface'?.16:.13
      point.set(s.x,s.y+offset,s.z).project(camera)
      el.style.left=((point.x+1)*50)+'%';el.style.top=((1-point.y)*50)+'%'
      el.hidden=Math.abs(point.x)>.96||Math.abs(point.y)>.96
    }
  }
  function queue(){if(!enabled||scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;draw()})}
  function updateMarkers(){
    markers.replaceChildren()
    for(const s of SLOTS){
      const item=items.find(p=>p.slot===s.id),valid=available.includes(s.id)
      if(!valid&&!item)continue
      // Only show occupied anchors for the current placement zone (and selected item).
      if(item&&!valid&&item.id!==selected&&s.zone!==activeZone)continue
      const b=document.createElement('button');b.type='button';b.dataset.slot=s.id;b.dataset.occupied=String(!!item)
      b.textContent=item?'•':'+';b.title=item?FURNITURE[item.kind].label:s.label
      b.setAttribute('aria-label',item?'انتخاب '+FURNITURE[item.kind].label:'قرار دادن در '+s.label)
      b.setAttribute('aria-pressed',String(item?.id===selected))
      b.onclick=()=>onSlot(s.id);markers.append(b)
    }
  }
  function update(next,id,slots,zone){
    items=next;selected=id;available=slots;activeZone=zone
    if(helper){helper.removeFromParent();helper.geometry.dispose();helper.material.dispose();helper=null}
    renderHomeDecor(decor,items,true);relight(decor)
    const target=decor.children.find(o=>o.userData.itemId===selected)
    if(target){target.updateMatrixWorld(true);helper=new T.BoxHelper(target,0xffdb9a);scene.add(helper)}
    updateMarkers();queue()
  }
  function thumbnails(){
    if(thumbs)return thumbs
    thumbs={}
    const preview=new T.Scene();light(preview)
    const cam=new T.OrthographicCamera(-1,1,1,-1,.01,20)
    renderer.setSize(144,112,false)
    for(const kind of Object.keys(FURNITURE)){
      const model=createFurnitureModel(preview,kind);relight(model);model.updateMatrixWorld(true)
      const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3())
      const radius=Math.max(.15,size.x,size.y,size.z)*.78
      cam.left=-radius*144/112;cam.right=radius*144/112;cam.top=radius;cam.bottom=-radius
      cam.position.copy(center).add(new T.Vector3(2.4,1.9,3.2));cam.lookAt(center);cam.updateProjectionMatrix()
      renderer.render(preview,cam)
      try{thumbs[kind]=canvas.toDataURL('image/png')}catch{}
      model.removeFromParent();model.traverse(o=>{if(o.isInstancedMesh)o.dispose()})
    }
    queue();return thumbs
  }
  function turn(amount){az=clamp(az+amount,-1.2,1.2);queue()}
  function zoomBy(amount){zoom=clamp(zoom*amount,.8,1.7);queue()}
  $('#homeViewLeft').onclick=()=>turn(-.28);$('#homeViewRight').onclick=()=>turn(.28)
  $('#homeZoomIn').onclick=()=>zoomBy(1.15);$('#homeZoomOut').onclick=()=>zoomBy(1/1.15)
  $('#homeViewReset').onclick=()=>{az=-.53;elevation=.83;zoom=1;queue()}
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};canvas.setPointerCapture(e.pointerId)})
  canvas.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<5)return;drag.moved=true;az=clamp(az-dx*.008,-1.2,1.2);elevation=clamp(elevation+dy*.007,.48,1.35);drag.x=e.clientX;drag.y=e.clientY;queue()})
  canvas.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return
    const moved=drag.moved;drag=null
    if(moved)return
    const box=canvas.getBoundingClientRect();ndc.set((e.clientX-box.left)/box.width*2-1,-((e.clientY-box.top)/box.height*2-1))
    ray.setFromCamera(ndc,camera)
    const hit=ray.intersectObjects(decor.children,true)[0]
    if(hit){let o=hit.object;while(o&&!o.userData.itemId)o=o.parent;if(o?.userData.itemId)onItem(o.userData.itemId)}
  })
  canvas.addEventListener('pointercancel',()=>drag=null)
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(e.deltaY<0?1.1:1/1.1)},{passive:false})
  if(typeof ResizeObserver==='function')new ResizeObserver(queue).observe(stage)
  return {open(){enabled=true;queue();return thumbnails()},update,close(){enabled=false;drag=null;markers.replaceChildren();if(helper){helper.removeFromParent();helper.geometry.dispose();helper.material.dispose();helper=null}renderHomeDecor(decor,[],true)}}
}

export function installHomeEditor({getState,allowed,preview,save,committed,unlock,lock,note}){
  const trigger=$('#homeEdit'),dialog=$('#homeEditor'),filter=$('#homeFurniture'),slots=$('#homeSlots'),list=$('#homeItems'),status=$('#homeEditStatus'),cards=$('#homeCatalog')
  let draft=[],base=0,selected=null,kind='rug',history=[],future=[],saving=false,owner=null,studio=null,images={},studioFailed=false
  // Home themes remain independent: theme:state.themes is managed by the theme showroom, not furniture layout saves.
  const clone=items=>items.map(p=>({...p}))
  const message=t=>status.textContent=t
  const categories=['همهٔ وسایل',...new Set(Object.values(FURNITURE).map(f=>f.category))]
  for(const category of categories){const opt=document.createElement('option');opt.value=category;opt.textContent=category;filter.append(opt)}
  function selectItem(id){if(saving)return;const p=draft.find(p=>p.id===id);if(!p)return;selected=id;message('وسیله انتخاب شد؛ جایگاه سبز را برای جابه‌جایی بزن.');refresh()}
  function chooseKind(value){if(saving)return;kind=value;selected=null;message(FURNITURE[kind].zone==='surface'?'روی یک میز چوبی آزاد بزن.':'روی علامت + در خانه بزن.');refresh()}
  function validAt(s){return selected?!!moveItem(draft,selected,s.id):!!validateItems([...draft,{id:'preview-new',kind,slot:s.id,rotation:0}])}
  function chooseSlot(id){
    if(saving)return
    const s=slotById(id),item=draft.find(p=>p.slot===id)
    if(!s)return
    if(item&&item.id!==selected){selectItem(item.id);return}
    if(item&&item.id===selected)return
    if(selected){const next=moveItem(draft,selected,id);if(next)apply(next);else message('این جایگاه برای وسیله مناسب نیست.')}
    else{const p={id:crypto.randomUUID(),kind,slot:id,rotation:0},next=validateItems([...draft,p]);if(next){selected=p.id;apply(next)}else message('یک جایگاه آزاد و سازگار انتخاب کن.')}
  }
  function renderCatalog(){
    const category=filter.value||categories[0],scroll=cards.scrollTop
    cards.replaceChildren()
    for(const [key,f] of Object.entries(FURNITURE)){
      if(category!==categories[0]&&category!==f.category)continue
      const b=document.createElement('button');b.type='button';b.setAttribute('aria-pressed',String(!selected&&kind===key));b.disabled=saving
      if(images[key]){const img=document.createElement('img');img.src=images[key];img.alt='';b.append(img)}
      else{const icon=document.createElement('span');icon.className='home-model-placeholder';icon.style.setProperty('--model-color',f.color);icon.textContent='◆';b.append(icon)}
      const label=document.createElement('span');label.textContent=f.label;b.append(label);b.onclick=()=>chooseKind(key);cards.append(b)
    }
    cards.scrollTop=scroll
  }
  function refresh(){
    let chosen=draft.find(p=>p.id===selected);if(!chosen)selected=null
    const available=SLOTS.filter(s=>validAt(s)).map(s=>s.id)
    $('#homeMode').textContent=chosen?'وسیلهٔ انتخاب‌شده':'در حال افزودن'
    $('#homeSelectedName').textContent=chosen?FURNITURE[chosen.kind].label:FURNITURE[kind].label
    $('#homeCount').textContent=draft.length.toLocaleString('fa')
    list.replaceChildren();slots.replaceChildren()
    for(const p of draft){const b=document.createElement('button');b.type='button';b.textContent=FURNITURE[p.kind].label+' · '+slotById(p.slot).label;b.setAttribute('aria-pressed',String(p.id===selected));b.onclick=()=>selectItem(p.id);b.disabled=saving;list.append(b)}
    for(const s of SLOTS){
      const item=draft.find(p=>p.slot===s.id),b=document.createElement('button');b.type='button';b.className='home-slot';b.dataset.zone=s.zone
      b.textContent=s.label+(item?' · '+FURNITURE[item.kind].label:'');b.dataset.valid=String(available.includes(s.id));b.setAttribute('aria-pressed',String(item?.id===selected))
      if(item)b.style.setProperty('--item-color',FURNITURE[item.kind].color)
      b.disabled=saving||(!item&&!available.includes(s.id));b.onclick=()=>chooseSlot(s.id);slots.append(b)
    }
    $('#homeRotate').disabled=!chosen||saving;$('#homeRemove').disabled=!chosen||saving;$('#homeDeselect').disabled=!chosen||saving
    $('#homeUndo').disabled=!history.length||saving;$('#homeRedo').disabled=!future.length||saving;$('#homeSave').disabled=saving;$('#homeReset').disabled=saving;$('#homeCancel').disabled=saving
    renderCatalog();studio?.update(draft,selected,available,FURNITURE[chosen?.kind||kind].zone);preview(draft)
  }
  function apply(next){history.push(clone(draft));if(history.length>40)history.shift();future=[];draft=clone(next);message('پیش‌نمایش؛ تغییرات هنوز ذخیره نشده.');refresh()}
  filter.onchange=()=>{cards.scrollTop=0;renderCatalog()}
  trigger.onclick=()=>{
    const state=getState();if(!state||!allowed()||document.querySelector('dialog[open]'))return
    const layout=readLayout(state.homeLayout)
    owner=state.actor;base=layout.revision;draft=clone(layout.items);history=[];future=[];selected=null;kind='rug';filter.value=categories[0]
    unlock();dialog.showModal()
    try{if(!studio&&!studioFailed)studio=createStudio({onSlot:chooseSlot,onItem:selectItem});if(studio)images=studio.open()}
    catch{studioFailed=true;studio=null}
    if(!studio){$('#homeStage').hidden=true;$('#homeAccessibleSlots').open=true}
    refresh();message(studio?'یک وسیله انتخاب کن و روی علامت + بزن.':'نمای سه‌بعدی در این دستگاه در دسترس نیست؛ از فهرست جایگاه‌ها استفاده کن.')
  }
  $('#homeDeselect').onclick=()=>{selected=null;refresh();message('یک وسیله و سپس جایگاه آن را انتخاب کن.')}
  $('#homeRotate').onclick=()=>{const p=draft.find(p=>p.id===selected);if(!p)return;const step=['rug','wall'].includes(FURNITURE[p.kind].zone)?2:1;const next=validateItems(draft.map(q=>q.id===selected?{...q,rotation:(q.rotation+step)%4}:q));if(next)apply(next)}
  $('#homeRemove').onclick=()=>{if(selected){const next=removeItem(draft,selected);selected=null;apply(next)}}
  $('#homeUndo').onclick=()=>{if(history.length){future.push(clone(draft));draft=history.pop();refresh();message('یک مرحله برگشت.')}}
  $('#homeRedo').onclick=()=>{if(future.length){history.push(clone(draft));draft=future.pop();refresh()}}
  $('#homeReset').onclick=()=>{const s=getState();if(s?.actor===owner){const l=readLayout(s.homeLayout);base=l.revision;draft=clone(l.items);history=[];future=[];selected=null;refresh();message('آخرین نسخهٔ ذخیره‌شده بازیابی شد.')}}
  $('#homeCancel').onclick=()=>{if(!saving)dialog.close()}
  dialog.addEventListener('cancel',e=>{if(saving)e.preventDefault()})
  dialog.addEventListener('close',()=>{studio?.close();preview(null);owner=null;lock()})
  $('#homeSave').onclick=async()=>{
    if(saving||!allowed()||getState()?.actor!==owner)return
    saving=true;dialog.querySelector('fieldset').disabled=true;refresh();message('در حال ثبت…')
    try{const result=await save({home:owner,revision:base,items:draft});if(result.error){message(result.error);if(result.layout)committed(result.layout);return}committed(result.layout);dialog.close();note('چیدمان خانه ذخیره شد.')}
    catch(e){message(e.status===403?'برای ذخیره داخل خانهٔ خودت بمان و اتصال را بررسی کن.':e.message)}
    finally{saving=false;dialog.querySelector('fieldset').disabled=false;if(dialog.open)refresh();else $('#homeCancel').disabled=false}
  }
  setInterval(()=>{const ok=allowed();trigger.hidden=!ok||!!document.querySelector('dialog[open]');if(dialog.open&&!ok&&!saving)dialog.close()},250)
}
