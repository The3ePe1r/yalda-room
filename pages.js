const origin='https://yaldane.vercel.app'
const homeTitle='یلدانه | ساخت اتاق شب یلدا، نامه و هدیه مجازی'
const intro='اتاق شب یلدای خودت رو بساز و دوستات رو دعوت کن. هر دوست یه هدیه روی طاقچه می‌ذاره و برات نامه می‌نویسه. شب یلدا ستاره‌ها رو باز کن و نامه‌ها رو بخون.'
const pages=[
 ['/',homeTitle,intro],
 ['/guide.html','راهنمای یلدانه | چطور برای شب یلدا نامه و هدیه بفرستیم؟','از ساخت اتاق و دعوت دوست‌ها تا انتخاب هدیه، نوشتن نامه، ورود با کد و گرفتن فال حافظ در یلدانه.']
]
function page(index,css,body){
 const [path,title,description]=pages[index],url=origin+path
 const schema={'@context':'https://schema.org','@type':index?'WebPage':'WebSite',name:index?title:'یلدانه',url,description,inLanguage:'fa-IR',image:origin+'/yalda.jpg'}
 if(!index)schema.alternateName='Yaldane'
 return `<!doctype html>
<html lang="fa" dir="rtl"><head>
<meta charset="utf-8">
${index?"":'<meta name="google-site-verification" content="54rV2d4STe7dG1b0cmwKHbWN8bBa-vXKMfeCxZXHwUY" />'}
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<meta name="theme-color" content="#21132d">
<link rel="icon" href="/icon.png" type="image/png" sizes="80x80">
<meta property="og:type" content="website">
<meta property="og:locale" content="fa_IR">
<meta property="og:site_name" content="یلدانه">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${origin}/yalda.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="اتاق پیکسلی یلدانه با کرسی، گربهٔ خوابیده و طاقچه‌های هدیه زیر آسمان برفی">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${origin}/yalda.jpg">
<script type="application/ld+json">${JSON.stringify(schema)}</script>
${index?'':'<link rel="preload" href="/items.webp" as="image"><link rel="preload" href="/table.webp" as="image"><script defer src="/app.js"></script>'}
<style>${css}</style></head><body>${body}</body></html>`
}
export function documents(style){
 const guide=`<main><a href="/">← برگشت به اتاق یلدانه</a>
 <h1>چطور توی یلدانه نامه و هدیه بفرستیم؟</h1>
 <img src="/yalda.jpg" width="1200" height="630" alt="جای هدیه‌ها روی دو طاقچه در دو طرف پنجرهٔ اتاق یلدا">
 <h2>چطور اتاق شب یلدا بسازم؟</h2>
 <p>در صفحهٔ اصلی «اتاق منو بساز» رو بزن و اسمت رو بنویس. بعد از ساخت اتاق، از بخش «رنگ اتاق» یکی از رنگ‌های اناری، فیروزه‌ای، نیلی یا دارچینی رو انتخاب کن و ذخیره‌اش کن.</p>
 <h2>کدوم لینک رو برای دوستام بفرستم؟</h2>
 <p>در «دعوت و کد ورود» فقط «کپی لینک دعوت» رو بزن. کد شش‌رقمی و لینک خصوصی رو برای خودت نگه دار. هر کسی یکی از این دو رو داشته باشه، می‌تونه به‌عنوان صاحب اتاق وارد بشه.</p>
 <h2>چطور برای دوستم هدیهٔ مجازی بذارم؟</h2>
 <p>لینک دعوت دوستت رو باز کن و «یه یادگاری بذار» رو بزن. هدیه‌ات رو انتخاب کن و با کشیدن صفحه به چپ و راست، روی طاقچه‌ها یا لبهٔ پنجره یه جای خالی پیدا کن. روی اون جای خالی بزن، نامه‌ات رو بنویس و همراه هدیه بفرست. برای ارسال ناشناس، قسمت اسم رو خالی بذار.</p>
 <h2>کِی می‌تونم نامه‌هام رو بخونم؟</h2>
 <p>از ساعت ۱۸ روز ۳۰ آذر ۱۴۰۵ به وقت ایران، صاحب اتاق می‌تونه نامه‌ها رو بخونه. روی پنجره بزن و از آسمون نامه‌ها یک ستاره انتخاب کن. تا قبل از اون، شمارش معکوس رو بالای آسمون می‌بینی.</p>
 <h2>چطور دوباره وارد اتاقم بشم؟</h2>
 <p>لینک خصوصی رو باز کن یا در صفحهٔ اصلی «ورود به اتاقم» رو بزن و کد شش‌رقمی‌ت رو وارد کن.</p>
 <h2>فال حافظ کجاست؟</h2>
 <p>روی کتاب بالای صفحه بزن، نیت کن و دیوان رو باز کن تا یک بیت از حافظ و برداشت کوتاهش رو ببینی.</p>
 <a href="/">ورود به یلدانه</a></main>`
 const guideCSS=style.slice(0,style.indexOf('*{'))+`
 body{background:#180f26;color:#ffeecc;font:17px/2 v,sans-serif;margin:0}
 main{max-width:740px;margin:auto;padding:32px 6vw 64px}img{width:100%;height:auto;border-radius:8px}
 h1,h2{font:clamp(25px,4vw,36px)/1.6 t;color:#ffcc7c}h2{font-size:26px;margin:26px 0 0}p{margin:4px 0 18px}
 a{display:inline-block;background:#861d38;color:#fff4ce;padding:6px 18px;border:2px solid #efab63;border-radius:8px;text-decoration:none}`
 return {
 '/':page(0,style,`<div id="root"><main class="intro"><h1>${homeTitle}</h1><p>${intro}</p><a href="/guide.html">راهنمای ساخت اتاق و فرستادن نامه</a><noscript><p>برای ورود به اتاق، جاوااسکریپت مرورگرت رو فعال کن.</p></noscript></main></div>`),
 '/guide.html':page(1,guideCSS,guide),
 '/robots.txt':'User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n',
 '/sitemap.xml':'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(([path])=>'<url><loc>'+origin+path+'</loc></url>').join('')+'</urlset>'
 }
}
