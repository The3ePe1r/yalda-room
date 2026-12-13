import React,{useEffect,useState} from 'react'

const poems=[
 ['یوسف گمگشته بازآید به کنعان غم مخور','کلبهٔ احزان شود روزی گلستان غم مخور','اگر منتظر خبری هستی، توی این انتظار از زندگی روزمره‌ات غافل نشو.'],
 ['درخت دوستی بنشان که کام دل به بار آرد','نهال دشمنی برکن که رنج بی‌شمار آرد','شاید یک پیام کوتاه از طرف تو، اولین قدم برای آشتی باشه.'],
 ['دوش دیدم که ملائک در میخانه زدند','گل آدم بسرشتند و به پیمانه زدند','برای شروع دوباره لازم نیست بی‌نقص باشی. به خودت فرصت بده.'],
 ['سال‌ها دل طلب جام جم از ما می‌کرد','وان چه خود داشت ز بیگانه تمنا می‌کرد','قبل از اینکه دنبال جواب دیگران بری، یک بار هم به تجربهٔ خودت اعتماد کن.'],
 ['بیا تا گل برافشانیم و می در ساغر اندازیم','فلک را سقف بشکافیم و طرحی نو دراندازیم','وقتشه راه تازه‌ای رو که توی ذهنته با یک قدم کوچیک امتحان کنی.'],
 ['رسید مژده که ایام غم نخواهد ماند','چنان نماند و چنین نیز هم نخواهد ماند','روزهای سخت هم می‌گذرن. تصمیمی که می‌تونه صبر کنه رو به فردا بسپار.'],
 ['آسایش دو گیتی تفسیر این دو حرف است','با دوستان مروت با دشمنان مدارا','توی گفت‌وگویی که پیش رو داری، کمی نرم‌تر حرف زدن می‌تونه خیلی چیزها رو عوض کنه.'],
 ['هرگز نمیرد آن که دلش زنده شد به عشق','ثبت است بر جریدهٔ عالم دوام ما','اگه کسی برات عزیزه، امشب بهش بگو کدوم خاطره‌تون هنوز برات زنده‌ست.']
]
export function Hafez({Gift,onLetter}){
 const [index,set]=useState(-1)
 function draw(){
 const n=Math.floor(Math.random()*(poems.length-(index>=0?1:0)))
 set(n>=index&&index>=0?n+1:n)
 }
 const poem=poems[index]
 return <div className="fal"><h2>فال حافظ</h2>
 {poem?<div key={index} className="verse"><blockquote>{poem[0]}<br/>{poem[1]}</blockquote><strong>برداشت از فال</strong><p>{poem[2]}</p></div>:
 <><button className="divanBook" aria-label="باز کردن دیوان حافظ" onClick={draw}><Gift n={5}/></button><p>نیت کن و روی دیوان بزن.</p></>}
 <button className="primary" onClick={draw}>{poem?'فال دوباره':'فال بگیر'}</button>
 {onLetter&&<button className="link" onClick={onLetter}>دیدن ستارهٔ این هدیه</button>}</div>
}
export function Countdown({deadline}){
 const [now,tick]=useState(Date.now)
 useEffect(()=>{const timer=setInterval(()=>tick(Date.now()),1000);return()=>clearInterval(timer)},[])
 const s=Math.max(0,Math.ceil((deadline-now)/1000))
 const clock=[Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].map(n=>n.toLocaleString('fa-IR',{minimumIntegerDigits:2})).join(':')
 return <span className="countdown">{s?<>{Math.floor(s/86400).toLocaleString('fa-IR')} روز و <bdi dir="ltr">{clock}</bdi> تا باز شدن نامه‌ها</>:'در حال بررسی زمان باز شدن نامه‌ها…'}</span>
}
