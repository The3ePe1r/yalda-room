const format=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Tehran',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
export function tehran(ms){
  const [h,m,s]=format.format(ms).split(':').map(Number)
  const minutes=m+s/60
  const label=[h,m].map(x=>String(x).padStart(2,'0')).join(':').replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d])
  return {label,hour:(h%12+minutes/60)*Math.PI/6,minute:minutes/30*Math.PI,boundary:ms-(m*60+s)*1000-ms%1000}
}
export function ticker(){
  let previous,lastBell=-Infinity,reading
  return ms=>{
    if(previous!=null&&Math.floor(ms/1000)===Math.floor(previous/1000))return reading
    const time=tehran(ms)
    const ring=previous!=null&&previous<time.boundary&&ms-previous<5000&&time.boundary>lastBell
    previous=ms
    if(ring)lastBell=time.boundary
    reading={...time,ring:false}
    return ring?{...time,ring:true}:reading
  }
}
