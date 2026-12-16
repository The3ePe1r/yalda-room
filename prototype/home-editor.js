import {FURNITURE,SLOTS,slotById,readLayout,validateItems,removeItem,moveItem} from './home-layout.js'
const $=s=>document.querySelector(s)
export function installHomeEditor({getState,allowed,preview,save,committed,unlock,lock,note}){
  const trigger=$('#homeEdit'),dialog=$('#homeEditor'),catalog=$('#homeFurniture'),slots=$('#homeSlots'),list=$('#homeItems'),status=$('#homeEditStatus')
  let draft=[],base=0,selected=null,history=[],future=[],saving=false,owner=null
  const clone=items=>items.map(p=>({...p}))
  const message=t=>status.textContent=t
  function refresh(){
    const chosen=draft.find(p=>p.id===selected)
    if(!chosen)selected=null
    list.replaceChildren()
    for(const p of draft){
      const b=document.createElement('button');b.type='button';b.textContent=FURNITURE[p.kind].label+' · '+slotById(p.slot).label
      b.setAttribute('aria-pressed',String(p.id===selected));b.onclick=()=>{selected=p.id;refresh()};list.append(b)
    }
    slots.replaceChildren()
    for(const s of SLOTS){
      const item=draft.find(p=>p.slot===s.id),b=document.createElement('button')
      b.type='button';b.className='home-slot';b.dataset.zone=s.zone;b.textContent=s.label+(item?' · '+FURNITURE[item.kind].label:'')
      if(item)b.style.setProperty('--item-color',FURNITURE[item.kind].color)
      b.setAttribute('aria-pressed',String(!!item&&item.id===selected))
      const compatible=chosen?!!moveItem(draft,chosen.id,s.id):!!validateItems([...draft,{id:'new',kind:catalog.value,slot:s.id,rotation:0}])
      b.dataset.valid=String(compatible)
      b.onclick=()=>{
        if(item&&item.id!==selected){selected=item.id;refresh();return}
        if(chosen){const moved=moveItem(draft,chosen.id,s.id);if(moved)apply(moved);else message('این جایگاه برای وسیله مناسب نیست.')}
        else{const p={id:crypto.randomUUID(),kind:catalog.value,slot:s.id,rotation:0};const next=validateItems([...draft,p]);if(next){selected=p.id;apply(next)}else message('جایگاه آزاد و سازگار انتخاب کن.')}
      }
      slots.append(b)
    }
    $('#homeRotate').disabled=!chosen||saving
    $('#homeRemove').disabled=!chosen||saving
    $('#homeDeselect').disabled=!chosen||saving
    $('#homeUndo').disabled=!history.length||saving;$('#homeRedo').disabled=!future.length||saving
    $('#homeSave').disabled=saving
    $('#homeReset').disabled=saving
    const plan=$('#homePlan');plan.replaceChildren()
    const svgNS='http://www.w3.org/2000/svg'
    const rect=(x,y,w,h,fill,stroke)=>{const el=document.createElementNS(svgNS,'rect');for(const [k,v] of Object.entries({x,y,width:w,height:h,fill,stroke:stroke||'none',rx:2}))el.setAttribute(k,v);plan.append(el);return el}
    const scale=26,X=x=>120+x*scale,Y=z=>84+z*scale
    rect(3,4,234,154,'#573547','#cda16b');rect(X(-1.19),Y(-.835),2.38*scale,1.67*scale,'#785247','#ca9b65')
    for(const x of [-3.53,3.53])rect(X(x-.56),Y(-1.14),1.12*scale,2.48*scale,'#785247','#ca9b65')
    rect(X(-.68),Y(2.8),1.36*scale,6,'#9bc4b3')
    for(const s of SLOTS.filter(s=>s.zone==='floor'||s.zone==='rug')){const item=draft.find(p=>p.slot===s.id),f=item&&FURNITURE[item.kind],w=f?(item.rotation%2?f.d:f.w):.68,d=f?(item.rotation%2?f.w:f.d):.60;rect(X(s.x-w/2),Y(s.z-d/2),w*scale,d*scale,f?.color||'#3c2738',item?.id===selected?'#fff1b8':'#bda47c')}
    preview(draft)
  }
  function apply(next){history.push(clone(draft));if(history.length>40)history.shift();future=[];draft=clone(next);message('پیش‌نمایش؛ هنوز ذخیره نشده.');refresh()}
  for(const [kind,f] of Object.entries(FURNITURE)){
    const option=document.createElement('option');option.value=kind;option.textContent=f.category+' — '+f.label;catalog.append(option)
  }
  catalog.onchange=()=>{selected=null;refresh();message('یک جایگاه روشن برای وسیلهٔ جدید انتخاب کن.')}
  trigger.onclick=()=>{
    const state=getState()
    if(!state||!allowed()||document.querySelector('dialog[open]'))return
    const layout=readLayout(state.homeLayout)
    owner=state.actor;base=layout.revision;draft=clone(layout.items);history=[];future=[];selected=null
    unlock();dialog.showModal();refresh();message('وسیله و جایگاه را انتخاب کن؛ تغییرات تا ثبت نهایی خصوصی‌اند.')
  }
  $('#homeDeselect').onclick=()=>{selected=null;refresh()}
  $('#homeRotate').onclick=()=>{
    const p=draft.find(p=>p.id===selected);if(!p)return
    const step=FURNITURE[p.kind].zone==='rug'||FURNITURE[p.kind].zone==='wall'?2:1
    const next=validateItems(draft.map(q=>q.id===selected?{...q,rotation:(q.rotation+step)%4}:q));if(next)apply(next)
  }
  $('#homeRemove').onclick=()=>{if(selected){const next=removeItem(draft,selected);selected=null;apply(next)}}
  $('#homeUndo').onclick=()=>{if(history.length){future.push(clone(draft));draft=history.pop();refresh();message('یک مرحله برگشت.')}} 
  $('#homeRedo').onclick=()=>{if(future.length){history.push(clone(draft));draft=future.pop();refresh()}}
  $('#homeReset').onclick=()=>{const s=getState();if(s?.actor===owner){const l=readLayout(s.homeLayout);base=l.revision;draft=clone(l.items);history=[];future=[];selected=null;refresh();message('آخرین نسخهٔ ذخیره‌شده بازیابی شد.')}}
  $('#homeCancel').onclick=()=>{if(!saving)dialog.close()}
  dialog.addEventListener('cancel',e=>{if(saving)e.preventDefault()})
  dialog.addEventListener('close',()=>{preview(null);owner=null;lock()})
  $('#homeSave').onclick=async()=>{
    if(saving||!allowed()||getState()?.actor!==owner)return
    saving=true;dialog.querySelector('fieldset').disabled=true;refresh();message('در حال ثبت…')
    try{
      const result=await save({home:owner,revision:base,items:draft})
      if(result.error){message(result.error);if(result.layout)committed(result.layout);return}
      committed(result.layout);dialog.close();note('چیدمان خانه ذخیره شد.')
    }catch(e){message(e.status===403?'برای ذخیره داخل خانهٔ خودت بمان و اتصال را بررسی کن.':e.message)}
    finally{saving=false;dialog.querySelector('fieldset').disabled=false;if(dialog.open)refresh()}
  }
  setInterval(()=>{
    const ok=allowed()
    trigger.hidden=!ok||!!document.querySelector('dialog[open]')
    if(dialog.open&&!ok&&!saving)dialog.close()
  },250)
}
