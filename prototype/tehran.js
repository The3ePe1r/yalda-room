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

// Approximate solar position over Tehran (35.69 N, 51.39 E), using UTC
// and the equation of time. Local browser time zones never enter the calculation.
export function tehranSun(ms){
  const rad=Math.PI/180,lat=35.69*rad
  const days=ms/86400000-10957.5 // J2000
  const mean=(280.46+.9856474*days)*rad,g=(357.528+.9856003*days)*rad
  const longitude=mean+(1.915*Math.sin(g)+.02*Math.sin(2*g))*rad
  const tilt=(23.439-.0000004*days)*rad
  const dec=Math.asin(Math.sin(tilt)*Math.sin(longitude))
  const ra=Math.atan2(Math.cos(tilt)*Math.sin(longitude),Math.cos(longitude))
  const hour=(ms%86400000/240000+51.39-180)*rad+mean-ra
  const x=-Math.cos(dec)*Math.sin(hour)
  const y=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(hour)
  const z=Math.sin(lat)*Math.cos(dec)*Math.cos(hour)-Math.cos(lat)*Math.sin(dec)
  const ramp=(a,b)=>{const t=Math.min(1,Math.max(0,(y-a)/(b-a)));return t*t*(3-2*t)}
  return {x,y,z,day:ramp(-.115,.15),dusk:ramp(-.17,-.015)*(1-ramp(.01,.29)),night:1-ramp(-.165,.025)}
}
