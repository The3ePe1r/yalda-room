import {FURNITURE,SLOTS,slotById,readLayout,validateItems,removeItem,moveItem} from './home-layout.js'
import {createHomePreview} from './home-preview.js'
const $=s=>document.querySelector(s)
export function installHomeEditor({getState,allowed,preview,getDecor,save,committed,unlock,lock,note}){
  const trigger=$('#homeEdit'),dialog=$('#homeEditor'),catalog=$('#homeFurniture'),slots=$('#homeSlots'),list=$('#homeItems'),status=$('#homeEditStatus'),cards=$('#homeCards')
  let draft=[],base=0,selected=null,history=[],future=[],saving=false,owner=null,view=null,category='همه',pendingKind=null
  const clone=items=>items.map(p=>({...p}))
  const message=t=>status.textContent=t
  const validFor=(s,chosen)=>chosen?!!moveItem(draft,chosen.id,s.id):!!pendingKind&&!!validateItems([...draft,{id:'preview-new',kind:pendingKind,slot:s.id,rotation:0}])
  function chooseSlot(id){
    if(saving)return
    const item=draft.find(p=>p.slot===id),chosen=draft.find(p=>p.id===selected)
    if(item){selected=item.id;pendingKind=null;refresh();message('وسیله انتخاب شد؛ جای سبز دیگری را بزن یا آن را بچرخان.');return}
    if(chosen){const moved=moveItem(draft,chosen.id,id);if(moved)apply(moved);else message('این جایگاه برای وسیله مناسب نیست.');return}
    if(!pendingKind){message('ابتدا یک وسیله از کاتالوگ انتخاب کن.');return}
    const p={id:crypto.randomUUID(),kind:pendingKind,slot:id,rotation:0}
    const next=validateItems([...draft,p]);if(next){selected=p.id;pendingKind=null;apply(next)}else message('جایگاه آزاد و سازگار انتخاب کن.')
  }
  function renderCards(){
    cards.replaceChildren()
    for(const [kind,f] of Object.entries(FURNITURE)){
      if(category!=='همه'&&category!==f.category)continue
      const b=document.createElement('button');b.type='button';b.className='home-card';b.dataset.kind=kind;b.setAttribute('aria-pressed',String(kind===pendingKind))
      const visual=document.createElement('div');visual.className='home-card-art'
      const url=view?.thumbnail(kind)
      if(url){const img=document.createElement('img');img.src=url;img.alt='';visual.append(img)}else{visual.style.background=f.color;visual.textContent='◆'}
      const title=document.createElement('strong');title.textContent=f.label
      const label=document.createElement('small');label.textContent={floor:'کف خانه',rug:'فرش',surface:'روی میز',wall:'دیوار'}[f.zone]
      b.append(visual,title,label);b.onclick=()=>{if(saving)return;selected=null;pendingKind=kind;catalog.value=kind;refresh();message(f.zone==='surface'?'روی یک میز خالی بزن؛ اگر میز نداری ابتدا میز اضافه کن.':'جای سبز را در نمای خانه انتخاب کن.')};cards.append(b)
    }
    view?.draw()
  }
  function refresh(){
    const chosen=draft.find(p=>p.id===selected)
    if(!chosen)selected=null
    const valid=new Set(SLOTS.filter(s=>validFor(s,chosen)).map(s=>s.id))
    list.replaceChildren();slots.replaceChildren()
    for(const p of draft){const b=document.createElement('button');b.type='button';b.textContent=FURNITURE[p.kind].label+' · '+slotById(p.slot).label;b.setAttribute('aria-pressed',String(p.id===selected));b.onclick=()=>chooseSlot(p.slot);list.append(b)}
    for(const s of SLOTS){const item=draft.find(p=>p.slot===s.id);if(!item&&!valid.has(s.id))continue;const b=document.createElement('button');b.type='button';b.className='home-slot';b.dataset.valid=String(valid.has(s.id));b.textContent=s.label+(item?' · '+FURNITURE[item.kind].label:' +');b.setAttribute('aria-pressed',String(item?.id===selected));b.onclick=()=>chooseSlot(s.id);slots.append(b)}
    $('#homeRotate').disabled=!chosen||saving;$('#homeRemove').disabled=!chosen||saving;$('#homeDeselect').disabled=!chosen||saving
    $('#homeUndo').disabled=!history.length||saving;$('#homeRedo').disabled=!future.length||saving
    $('#homeSave').disabled=saving;$('#homeReset').disabled=saving;$('#homeCancel').disabled=saving
    $('#homeCount').textContent=draft.length.toLocaleString('fa')+' وسیله چیده‌شده'
    $('#homeSelection').textContent=chosen?FURNITURE[chosen.kind].label:pendingKind?FURNITURE[pendingKind].label:'یک وسیله انتخاب کن'
    $('#homeInstruction').textContent=chosen?'برای جابه‌جایی روی + سبز بزن؛ برای چرخش یا حذف از دکمه‌های پایین استفاده کن.':pendingKind?(valid.size?'روی + سبز بزن تا وسیله قرار بگیرد.':'جای مناسب خالی نیست. وسیلهٔ قبلی را جابه‌جا یا جمع کن.'):'یک وسیله از کاتالوگ انتخاب کن یا روی وسیلهٔ چیده‌شده بزن.'
    for(const b of cards.children)b.setAttribute('aria-pressed',String(b.dataset.kind===pendingKind))
    preview(draft)
    if(view)view.setLayout(draft,selected,valid)
    else{
      const plan=$('#homePlan');plan.replaceChildren();const ns='http://www.w3.org/2000/svg'
      const rect=(x,y,w,h,fill,stroke)=>{const el=document.createElementNS(ns,'rect');for(const [k,v] of Object.entries({x,y,width:w,height:h,fill,stroke,rx:3}))el.setAttribute(k,v);plan.append(el);return el}
      const X=x=>120+x*25,Y=z=>81+z*25
      rect(4,4,232,154,'#573547','#cda16b');rect(X(-1.19),Y(-.835),59.5,41.75,'#785247','#ca9b65')
      for(const s of SLOTS){const item=draft.find(p=>p.slot===s.id);if(!item&&!valid.has(s.id))continue;const el=rect(X(s.x)-9,Y(s.z)-9,18,18,item?FURNITURE[item.kind].color:'#2d8066',item?.id===selected?'#fff1b8':'#8de6bd');el.addEventListener('click',()=>chooseSlot(s.id))}
    }
  }
  function apply(next){history.push(clone(draft));if(history.length>40)history.shift();future=[];draft=clone(next);message('تغییر ثبت نشده است؛ برای نهایی کردن ذخیره بزن.');refresh()}
  for(const [kind,f] of Object.entries(FURNITURE)){const option=document.createElement('option');option.value=kind;option.textContent=f.label;catalog.append(option)}
  for(const label of ['همه',...new Set(Object.values(FURNITURE).map(f=>f.category))]){
    const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-pressed',String(label===category));b.onclick=()=>{category=label;for(const x of $('#homeCategories').children)x.setAttribute('aria-pressed',String(x===b));renderCards()};$('#homeCategories').append(b)
  }
  trigger.onclick=()=>{
    const state=getState();if(!state||!allowed()||document.querySelector('dialog[open]'))return
    const layout=readLayout(state.homeLayout);owner=state.actor;base=layout.revision;draft=clone(layout.items);history=[];future=[];selected=null;pendingKind=null
    unlock();dialog.showModal()
    try{view=createHomePreview({canvas:$('#homeCanvas'),viewport:$('#homeViewport'),overlay:$('#homeHotspots'),getDecor,onSlot:chooseSlot,theme:state.themes?.[owner]??0})}catch{view=null}
    $('#homeCanvas').hidden=!view;$('#homePlan').hidden=!!view
    for(const b of document.querySelectorAll('.home-view-actions button'))b.disabled=!view
    if(!view)dialog.querySelector('.home-alternative').open=true
    renderCards();refresh();message(view?'نمای خانه را با کشیدن تصویر بچرخان.':'نمای سه‌بعدی در این دستگاه در دسترس نیست؛ از نقشه و فهرست استفاده کن.')
  }
  $('#homeViewLeft').onclick=()=>view?.rotate(-Math.PI/4);$('#homeViewRight').onclick=()=>view?.rotate(Math.PI/4);$('#homeViewTop').onclick=()=>view?.top()
  $('#homeZoomOut').onclick=()=>view?.zoom(1/1.18);$('#homeZoomIn').onclick=()=>view?.zoom(1.18)
  $('#homeDeselect').onclick=()=>{selected=null;pendingKind=null;refresh()}
  $('#homeRotate').onclick=()=>{const p=draft.find(p=>p.id===selected);if(!p)return;const step=['rug','wall'].includes(FURNITURE[p.kind].zone)?2:1;const next=validateItems(draft.map(q=>q.id===selected?{...q,rotation:(q.rotation+step)%4}:q));if(next)apply(next)}
  $('#homeRemove').onclick=()=>{if(selected){const next=removeItem(draft,selected);selected=null;apply(next)}}
  $('#homeUndo').onclick=()=>{if(history.length){future.push(clone(draft));draft=history.pop();refresh();message('یک مرحله برگشت.')}}
  $('#homeRedo').onclick=()=>{if(future.length){history.push(clone(draft));draft=future.pop();refresh()}}
  $('#homeReset').onclick=()=>{const s=getState();if(s?.actor===owner){const l=readLayout(s.homeLayout);base=l.revision;draft=clone(l.items);history=[];future=[];selected=null;pendingKind=null;refresh();message('آخرین نسخهٔ ذخیره‌شده بازیابی شد.')}}
  const leave=()=>{if(!saving&&(!history.length||confirm('تغییرات ذخیره نشده‌اند. از چیدمان خارج می‌شوی؟')))dialog.close()}
  $('#homeCancel').onclick=leave
  dialog.addEventListener('cancel',e=>{e.preventDefault();leave()})
  dialog.addEventListener('close',()=>{view?.dispose();view=null;preview(null);owner=null;lock()})
  $('#homeSave').onclick=async()=>{
    if(saving||!allowed()||getState()?.actor!==owner)return
    saving=true;dialog.querySelector('fieldset').disabled=true;refresh();message('در حال ثبت…')
    try{const result=await save({home:owner,revision:base,items:draft});if(result.error){message(result.error);if(result.layout)committed(result.layout);return}committed(result.layout);dialog.close();note('چیدمان خانه ذخیره شد.')}
    catch(e){message(e.status===403?'برای ذخیره داخل خانهٔ خودت بمان و اتصال را بررسی کن.':e.message)}
    finally{saving=false;dialog.querySelector('fieldset').disabled=false;if(dialog.open)refresh()}
  }
  setInterval(()=>{const ok=allowed();trigger.hidden=!ok||!!document.querySelector('dialog[open]');if(dialog.open&&!ok&&!saving)dialog.close()},250)
}
