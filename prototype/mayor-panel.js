// Administrative UI. Each mutation is independently authorized by the server.
import {normalizePowers} from './mayor.js'
export function acceptsMunicipalRevision(current,incoming){
  return Number.isSafeInteger(incoming)&&incoming>=0&&incoming>=current
}
export function mayorPanel({api,eligible,teleport,refreshState,applyState,unlock,lock,titles,notify,callTaxi,currentState}){
  const panel=document.querySelector('#mayorPanel'),q=s=>panel.querySelector(s)
  let info=null,busy=false,section='powers',serial=0,refreshing=false,queue=Promise.resolve(),pending=0,latest=0,editRevision=0,dirty=new Set(),retries=new Map()
  const powerFields=['Fly','Noclip','Invisible','Taxi','Speed','Jump','Altitude']
  let powerEdit=0,powerSave=null,closing=false
  panel.innerHTML=`<div class="mayor-shell"><div class="mayor-head"><div class="mayor-crown" aria-hidden="true">♛</div><div><h2 id="mayorTitle">پنل شهرداری</h2><small>سپهر · پلاک ۱۰۱ · کوچهٔ انار</small></div><button id="mayorClose" type="button" aria-label="بستن" autofocus>×</button></div>
  <div class="mayor-tabs" role="group" aria-label="بخش‌های شهرداری">
    <button type="button" data-tab="powers">قدرت‌ها</button><button type="button" data-tab="players">بازیکنان</button><button type="button" data-tab="town">کوچه</button><button type="button" data-tab="map">نقشه و سفر</button><button type="button" data-tab="audit">گزارش</button>
  </div><div class="mayor-content">
  <section data-page="powers"><h3>قدرت‌های شخصی</h3><p class="mayor-muted">قدرت‌ها خودکار ذخیره می‌شن و در فضای عمومی فعال‌اند؛ عبور از خانه‌های خصوصی مجاز نیست.</p>
    <div class="mayor-options"><label><input id="mpFly" type="checkbox"> پرواز</label><label><input id="mpNoclip" type="checkbox"> عبور از موانع عمومی</label><label><input id="mpInvisible" type="checkbox"> نامرئی در فضای عمومی</label><label><input id="mpTaxi" type="checkbox"> تاکسی اختصاصی</label></div>
    <label class="mayor-field">سرعت حرکت (۱ تا ۳ برابر)<input id="mpSpeed" type="range" min="1" max="3" step=".25"><output id="mpSpeedValue"></output></label>
    <label class="mayor-field">ارتفاع پرش (۱ تا ۳ برابر)<input id="mpJump" type="range" min="1" max="3" step=".25"><output id="mpJumpValue"></output></label>
    <label class="mayor-field">ارتفاع پرواز<input id="mpAltitude" type="range" min="2" max="7" step=".5"><output id="mpAltitudeValue"></output></label>
    <p class="mayor-muted">در حالت نامرئی چت، صدا و برف‌بازی ارسال نمی‌شن. برای سوار شدن به تاکسی پرواز و نامرئی بودن رو خاموش کن.</p>
    <div class="mayor-actions"><button type="button" class="primary" id="mpSave">ذخیره و اعمال قدرت‌ها</button><button type="button" id="mpReset">بازگشت به حالت عادی</button><button type="button" id="mpTaxiCall">گوشی تاکسی شهردار</button></div>
  </section>
  <section data-page="players" hidden><h3>مدیریت بازیکنان و جوایز</h3>
    <label class="mayor-field">جست‌وجو<input id="mpSearch" type="search" placeholder="نام یا پلاک"></label>
    <label class="mayor-field">بازیکن<select id="mpPlayer"></select></label><div id="mpPlayerDetail" class="mayor-summary"></div>
    <label class="mayor-field">دلیل تخلف<input id="mpReason" maxlength="160" placeholder="دلیل رو بنویس"></label>
    <label class="mayor-field">مدت مسدودی (ساعت، ۱ تا ۱۶۸)<input id="mpHours" type="number" min="1" max="168" value="24"></label>
    <div class="mayor-actions"><button type="button" class="mayor-danger" id="mpKick">اخراج ۶۰ ثانیه‌ای</button><button type="button" class="mayor-danger" id="mpBan">مسدودسازی موقت</button><button type="button" id="mpUnban">رفع محدودیت</button></div>
    <label class="mayor-field">هدیهٔ شهرداری<select id="mpGift"></select></label><button type="button" id="mpSendGift">ارسال هدیه</button><p class="mayor-muted">هیچ حساب، خانه یا نامه‌ای با این ابزار حذف نمی‌شه.</p>
  </section>
  <section data-page="town" hidden><h3>ادارهٔ کوچه</h3>
    <label class="mayor-field">اعلان عمومی (تا ۲۴ ساعت)<textarea id="mpNotice" maxlength="180" rows="2" placeholder="خبر تازه برای همسایه‌ها…"></textarea></label>
    <div class="mayor-actions"><button type="button" class="primary" id="mpAnnounce">انتشار اعلان</button><button type="button" id="mpClearNotice">برداشتن اعلان</button></div>
    <label class="mayor-field">بارش برف<select id="mpWeather"><option value="off">بدون بارش</option><option value="light">ملایم</option><option value="normal">عادی</option><option value="heavy">سنگین</option></select></label><button type="button" id="mpWeatherApply">تغییر آب‌وهوا</button>
    <label class="mayor-field">اختلاف ساعت نمایشی (دقیقه)<input id="mpClock" type="number" min="-720" max="720" step="1"></label><button type="button" id="mpClockApply">تنظیم ساعت</button><p class="mayor-muted">زمان واقعی باز شدن نامه‌های یلدا تغییر نمی‌کنه.</p>
    <label class="mayor-field">موسیقی میدان<select id="mpMusic"><option value="">خاموش</option><option value="anar">شب انار</option><option value="snow">برف پشت پنجره</option><option value="dawn">تا سپیده</option></select></label><button type="button" id="mpMusicApply">تنظیم موسیقی میدان</button>
    <label class="mayor-field">رویداد<select id="mpEvent"><option value="">پایان رویداد</option><option value="fireworks">آتش‌بازی · یک دقیقه</option><option value="festival">جشن انار · پنج دقیقه</option></select></label><button type="button" id="mpEventApply">اجرای رویداد</button>
    <label class="mayor-field">پیام خوش‌آمد کوچه<input id="mpWelcome" maxlength="140" placeholder="پیام ویژهٔ شهرداری"></label>
    <label class="mayor-field">بلندی موسیقی میدان (۰ تا ۱۰۰)<input id="mpVolume" type="range" min="0" max="100" step="5"></label><button type="button" id="mpSettings">ذخیرهٔ تنظیمات کوچه</button>
  </section>
  <section data-page="map" hidden><h3>نقشهٔ زندهٔ فضای عمومی</h3><p class="mayor-muted">فقط بازیکن‌های حاضر در فضای عمومی. هر چهار ثانیه تازه می‌شه. موقعیت داخل خانه‌ها نمایش داده نمی‌شه.</p>
    <div id="mpMap" class="mayor-map"></div><label class="mayor-field">بازیکن حاضر<select id="mpMapPlayer"></select></label><button type="button" id="mpGoPlayer">رفتن نزدیک بازیکن</button>
    <div class="mayor-actions"><button type="button" data-go="20,8">میدان</button><button type="button" data-go="-40,20.8">کمپ</button><button type="button" data-go="31.7,9.1">شهرداری</button></div>
    <div class="mayor-coordinates"><label class="mayor-field">X<input id="mpX" inputmode="decimal" type="number" step=".1" value="20"></label><label class="mayor-field">Z<input id="mpZ" inputmode="decimal" type="number" step=".1" value="8"></label></div><button type="button" id="mpGoCoord">تلپورت به مختصات عمومی</button>
  </section><section data-page="audit" hidden><h3>گزارش عملیات شهرداری</h3><p class="mayor-muted">۸۰ عملیات اخیر، ثبت‌شده سمت سرور.</p><div id="mpAudit"></div></section>
  </div><div class="mayor-footer"><p id="mpStatus" role="status">در حال دریافت اطلاعات…</p><button id="mpRefresh" type="button">ذخیره و به‌روزرسانی</button></div></div>`
  const status=s=>q('#mpStatus').textContent=s
  const text=(tag,value,cls)=>{const el=document.createElement(tag);el.textContent=value;if(cls)el.className=cls;return el}
  const opt=(value,label)=>{const el=text('option',label);el.value=value;return el}
  const number=v=>Number(v).toLocaleString('fa-IR')
  const labels={powers:'قدرت‌های شخصی',announce:'اعلان عمومی',clearNotice:'برداشتن اعلان',weather:'بارش برف',clock:'ساعت نمایشی',music:'موسیقی میدان',event:'رویداد',settings:'تنظیمات کوچه',kick:'اخراج',ban:'مسدودی',unban:'رفع محدودیت',gift:'هدیه'}
  for(const [i,title] of Array.from(titles||[]).entries())q('#mpGift').append(opt(i,title))
  function selectTab(name){
    if(section==='powers'&&name!=='powers'&&hasPowerEdits())void flushPowers()
    section=name
    for(const b of panel.querySelectorAll('[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===name))
    for(const page of panel.querySelectorAll('[data-page]'))page.hidden=page.dataset.page!==name
    q('.mayor-content').scrollTop=0
    if(name==='map')refresh(true)
  }
  for(const b of panel.querySelectorAll('[data-tab]'))b.onclick=()=>selectTab(b.dataset.tab)
  function ranges(){for(const id of ['Speed','Jump','Altitude'])q('#mp'+id+'Value').textContent=number(q('#mp'+id).value)}
  const editable=['Fly','Noclip','Invisible','Taxi','Speed','Jump','Altitude','Notice','Weather','Clock','Music','Event','Welcome','Volume']
  const hasPowerEdits=()=>powerFields.some(id=>dirty.has(id))
  for(const id of editable){
    const field=q('#mp'+id)
    field.oninput=()=>{dirty.add(id);editRevision++;ranges();if(powerFields.includes(id)){powerEdit++;status('تغییرات قدرت‌ها در انتظار ذخیره…')}}
    if(powerFields.includes(id))field.onchange=()=>{if(!dirty.has(id)){dirty.add(id);powerEdit++;editRevision++}return flushPowers()}
  }
  const putField=(id,value,checked=false)=>{if(!dirty.has(id))q('#mp'+id)[checked?'checked':'value']=value}
  function playerDetail(){
    const p=info?.players.find(p=>p.actor===Number(q('#mpPlayer').value))
    q('#mpPlayerDetail').textContent=!p?'بازیکنی انتخاب نشده.':p.block?'محدود تا '+new Date(p.block.until).toLocaleString('fa-IR')+' · '+p.block.reason:'حساب فعال · پلاک '+number(p.actor)
  }
  function players(){
    const selected=q('#mpPlayer').value,search=q('#mpSearch').value.trim().replace(/[۰-۹٠-٩]/g,c=>String(c.charCodeAt(0)&15))
    const list=info?.players.filter(p=>p.actor!==101&&(String(p.name).includes(search)||String(p.actor).includes(search)))||[]
    q('#mpPlayer').replaceChildren(opt('','انتخاب بازیکن'),...list.map(p=>opt(p.actor,p.name+' · '+number(p.actor)+(p.block?' · محدود':''))))
    if(list.some(p=>String(p.actor)===selected))q('#mpPlayer').value=selected
    playerDetail()
  }
  q('#mpSearch').oninput=players;q('#mpPlayer').onchange=playerDetail
  function drawMap(){
    const points=info?.map||[],selected=q('#mpMapPlayer').value
    q('#mpMapPlayer').replaceChildren(opt('','انتخاب بازیکن'),...points.filter(p=>p.actor!==101).map(p=>opt(p.actor,p.name+' · '+number(p.actor))))
    if(points.some(p=>String(p.actor)===selected&&p.actor!==101))q('#mpMapPlayer').value=selected
    const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg')
    svg.setAttribute('viewBox','0 0 360 170');svg.setAttribute('role','img');svg.setAttribute('aria-label','نقشهٔ شماتیک بازیکنان در کوچه و کمپ')
    const min=Math.min(-55,...points.map(p=>p.x))-8,max=Math.max(35,...points.map(p=>p.x))+8
    const px=x=>16+(x-min)/(max-min)*328,pz=z=>18+z/42*132
    function shape(tag,attrs,label){const o=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))o.setAttribute(k,String(v));if(label)o.textContent=label;svg.append(o);return o}
    shape('rect',{x:0,y:0,width:360,height:170,rx:10,fill:'#201b2b'})
    shape('rect',{x:12,y:pz(4),width:336,height:Math.max(14,pz(12)-pz(4)),rx:4,fill:'#605c70'})
    shape('rect',{x:px(-54),y:pz(20),width:Math.max(4,px(-26)-px(-54)),height:pz(40)-pz(20),rx:3,fill:'#315c50',stroke:'#9bc4ad'})
    shape('line',{x1:px(-40),x2:px(-40),y1:pz(12),y2:pz(20),stroke:'#a3b4ba','stroke-width':3})
    shape('circle',{cx:px(20),cy:pz(8),r:8,fill:'#ac7951'})
    shape('text',{x:px(20),y:pz(8)-12,fill:'#ffdd93','text-anchor':'middle','font-size':9},'میدان')
    shape('text',{x:px(-40),y:pz(39),fill:'#d7f0db','text-anchor':'middle','font-size':9},'کمپ')
    for(const p of points){const circle=shape('circle',{cx:px(p.x),cy:pz(p.z),r:p.actor===101?5:3.8,fill:p.actor===101?'#ffd36f':'#9fe4d2',stroke:'#22172a','stroke-width':1});const title=document.createElementNS(ns,'title');title.textContent=p.name+' · '+number(p.actor);circle.append(title)}
    q('#mpMap').replaceChildren(svg,text('small',number(points.length)+' بازیکن در فضای عمومی','mayor-muted'))
  }
  function render(full=true){
    if(!info)return
    if(full){
      const p=info.powers,t=info.town
      for(const [id,key] of [['Fly','fly'],['Noclip','noclip'],['Invisible','invisible'],['Taxi','taxi']])putField(id,!!p[key],true)
      for(const [id,key] of [['Speed','speed'],['Jump','jump'],['Altitude','altitude']])putField(id,p[key])
      ranges();putField('Notice',t.notice?.text||'');putField('Weather',t.weather);putField('Clock',t.clockOffset)
      putField('Music',t.music||'');putField('Event',t.event?.kind||'');putField('Welcome',t.welcome);putField('Volume',t.musicVolume)
      players()
      q('#mpAudit').replaceChildren(...(info.audit.length?info.audit.map(a=>{const el=document.createElement('div');el.className='mayor-log';el.append(text('strong',labels[a.command]||a.command),text('small',new Date(a.at).toLocaleString('fa-IR')+(a.target?' · پلاک '+number(a.target):'')),text('p',a.detail||''));return el}):[text('p','هنوز عملیاتی ثبت نشده.','mayor-muted')]))
    }
    drawMap()
  }
  function accept(data,mapOnly=false){
    if(!data?.powers||!data?.town||!Array.isArray(data.players)||!Array.isArray(data.audit))throw Error('پاسخ شهرداری ناقص است.')
    const revision=data.revision
    if(!acceptsMunicipalRevision(latest,revision))return false
    latest=revision
    info={...data,map:data.map??info?.map??[]}
    applyState?.(data);render(!mapOnly)
    return true
  }
  async function refresh(mapOnly=false){
    if(!panel.open||!eligible()||refreshing||pending)return
    refreshing=true;const rev=serial
    try{
      const data=await api('mayorStatus',{map:mapOnly||section==='map'})
      if(!panel.open||serial!==rev||pending)return
      if(accept(data,mapOnly)&&!mapOnly)status(data.mapUnavailable?'آمادهٔ مدیریت؛ نقشه فعلاً در دسترس نیست.':'آمادهٔ مدیریت کوچه')
    }catch(e){if(serial===rev&&!pending)status(e.message)}
    finally{refreshing=false}
  }
  function command(name,params={},confirmText=''){
    if(!eligible()){status('دسترسی شهرداری تأیید نشده.');return Promise.resolve(false)}
    if(confirmText&&!window.confirm(confirmText))return Promise.resolve(false)
    const key=JSON.stringify([name,params]),rev=serial,edits=editRevision
    if(retries.get(key)?.pending)return queue
    const id=retries.get(key)?.id||crypto.randomUUID()
    retries.set(key,{id,pending:true});pending++
    status('در حال ثبت سمت سرور…')
    const run=async()=>{
      let success=false
      try{
        const data=await api('mayorCommand',{command:name,requestId:id,...params})
        if(!data.ok||data.committed!==true||!data.municipal)throw Error('ذخیره‌سازی فرمان در سرور تأیید نشد.')
        retries.delete(key)
        success=true
        if(serial===rev&&panel.open){
          const accepted=accept(data.municipal)
          if(accepted){
            if(editRevision===edits){
              const fields={announce:['Notice'],clearNotice:['Notice'],weather:['Weather'],clock:['Clock'],music:['Music'],event:['Event'],settings:['Welcome','Volume']}
              for(const field of fields[name]||[])dirty.delete(field)
              render(true)
            }
            status(pending>1?'فرمان ثبت شد؛ در حال ثبت فرمان بعدی…':'با موفقیت ثبت و اعمال شد ✓')
          }else status('فرمان ذخیره شد؛ پاسخ قدیمی بود و وضعیت جدیدتر حفظ شد.')
        }else{
          const revision=data.municipal.revision
          if(acceptsMunicipalRevision(latest,revision)){latest=revision;applyState?.(data.municipal)}
          notify('تنظیم شهرداری ثبت شد.')
        }
      }catch(e){
        success=false
        retries.set(key,{id,pending:false})
        if(serial===rev&&panel.open)status(e.message||'ثبت فرمان ناموفق بود؛ دوباره تلاش کن.')
        else notify('ثبت فرمان شهرداری تأیید نشد.')
      }finally{pending--}
      if(!pending)await refreshState()
      return success
    }
    queue=queue.then(run,run)
    return queue
  }
  const selected=()=>info?.players.find(p=>p.actor===Number(q('#mpPlayer').value))
  const requiredTarget=fn=>()=>{if(!selected()){status('اول بازیکن رو انتخاب کن.');return}fn(selected())}
  const readPowers=()=>({fly:q('#mpFly').checked,noclip:q('#mpNoclip').checked,invisible:q('#mpInvisible').checked,taxi:q('#mpTaxi').checked,speed:Number(q('#mpSpeed').value),jump:Number(q('#mpJump').value),altitude:Number(q('#mpAltitude').value)})
  function flushPowers(){
    if(powerSave)return powerSave
    if(!hasPowerEdits())return Promise.resolve(true)
    powerSave=(async()=>{
      while(hasPowerEdits()){
        const revision=powerEdit,powers=readPowers()
        if(!await command('powers',{powers}))return false
        if(revision===powerEdit){
          for(const id of powerFields)dirty.delete(id)
          render(true)
        }
      }
      return true
    })().finally(()=>{powerSave=null})
    return powerSave
  }
  async function requestClose(){
    if(closing)return false
    closing=true
    try{
      if(!await flushPowers())return false
      if(panel.open)panel.close()
      return true
    }finally{closing=false}
  }
  q('#mpSave').onclick=()=>flushPowers()
  q('#mpReset').onclick=()=>{
    const normal=normalizePowers()
    for(const id of powerFields){
      const key=id[0].toLowerCase()+id.slice(1),field=q('#mp'+id)
      field[typeof normal[key]==='boolean'?'checked':'value']=normal[key]
      dirty.add(id)
    }
    powerEdit++;editRevision++;ranges()
    return flushPowers()
  }
  q('#mpTaxiCall').onclick=async()=>{if(await requestClose())callTaxi()}
  q('#mpKick').onclick=requiredTarget(p=>{const reason=q('#mpReason').value.trim();if(!reason)return status('دلیل تخلف رو بنویس.');command('kick',{target:p.actor,reason},'بازیکن '+p.name+' به مدت ۶۰ ثانیه اخراج بشه؟')})
  q('#mpBan').onclick=requiredTarget(p=>{const hours=Number(q('#mpHours').value),reason=q('#mpReason').value.trim();if(!reason||!Number.isInteger(hours)||hours<1||hours>168)return status('دلیل و مدت معتبر وارد کن.');command('ban',{target:p.actor,reason,hours},'حساب '+p.name+' برای '+number(hours)+' ساعت محدود بشه؟')})
  q('#mpUnban').onclick=requiredTarget(p=>command('unban',{target:p.actor},'محدودیت '+p.name+' برداشته بشه؟'))
  q('#mpSendGift').onclick=requiredTarget(p=>command('gift',{target:p.actor,gift:Number(q('#mpGift').value)},'این هدیه برای '+p.name+' ارسال بشه؟'))
  q('#mpAnnounce').onclick=()=>{const text=q('#mpNotice').value.trim();if(!text)return status('متن اعلان رو وارد کن.');command('announce',{text},'این اعلان برای همه منتشر بشه؟')}
  q('#mpClearNotice').onclick=()=>command('clearNotice')
  q('#mpWeatherApply').onclick=()=>command('weather',{value:q('#mpWeather').value})
  q('#mpClockApply').onclick=()=>command('clock',{value:Number(q('#mpClock').value)})
  q('#mpMusicApply').onclick=()=>command('music',{value:q('#mpMusic').value||null})
  q('#mpEventApply').onclick=()=>command('event',{value:q('#mpEvent').value||null},'رویداد عمومی کوچه تغییر کنه؟')
  q('#mpSettings').onclick=()=>command('settings',{welcome:q('#mpWelcome').value,musicVolume:Number(q('#mpVolume').value)})
  async function go(x,z){if(busy||!eligible())return;if(!await flushPowers()||pending)return;busy=true;status('در حال رفتن به مقصد…');try{if(await teleport(x,z)){panel.close();notify('به مقصد رسیدی.')}else status('این مقصد در فضای عمومی قابل دسترس نیست.')}catch(e){status(e.message)}finally{busy=false}}
  q('#mpGoPlayer').onclick=()=>{const p=info?.map.find(p=>p.actor===Number(q('#mpMapPlayer').value));if(p)go(p.x,p.z);else status('یک بازیکن حاضر انتخاب کن.')}
  q('#mpGoCoord').onclick=()=>go(Number(q('#mpX').value),Number(q('#mpZ').value))
  for(const b of panel.querySelectorAll('[data-go]'))b.onclick=()=>go(...b.dataset.go.split(',').map(Number))
  q('#mpRefresh').onclick=async()=>{if(hasPowerEdits()||powerSave)return flushPowers();return refresh()}
  q('#mayorClose').onclick=requestClose
  panel.addEventListener('cancel',e=>{e.preventDefault();void requestClose()})
  panel.addEventListener('close',()=>{serial++;lock()})
  setInterval(()=>{if(panel.open&&section==='map')refresh(true)},4000)
  return {open(){if(!eligible()||document.querySelector('dialog[open]'))return;serial++;info=null;for(const id of dirty)if(!powerFields.includes(id))dirty.delete(id);status('در حال دریافت اطلاعات…');unlock();panel.showModal();selectTab('powers');const current=currentState?.();if(current?.mayorPowers&&current?.town){info={powers:current.mayorPowers,town:current.town,players:[],audit:[],map:[]};render()}refresh()},close(){if(panel.open)panel.close()}}
}
