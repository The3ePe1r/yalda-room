# Yaldane | یلدانه • اتاق شب یلدا

> یک اتاق پیکسلی کوچک برای ساختن خاطره‌های بزرگ؛ هدیه‌ای روی طاقچه، نامه‌ای در آسمان و انتظار برای شب یلدا.

[🎮 ورود به یلدانه](https://yaldane.vercel.app/) · [نسخهٔ سه‌بعدی — کوچهٔ انار](https://github.com/The3ePe1r/Yaldane-alley)

![React](https://img.shields.io/badge/React-UI-149ECA) ![PixiJS](https://img.shields.io/badge/PixiJS-2D-E91E63) ![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E) ![Node.js](https://img.shields.io/badge/Node.js-24-339933)

## دربارهٔ پروژه

یلدانه یک تجربهٔ تعاملی دوبعدی تحت وب با الهام از سنت شب یلدای ایرانی است. هر نفر اتاق خودش را می‌سازد و دوستانش را دعوت می‌کند. مهمان‌ها می‌توانند یک یادگاری روی طاقچه بگذارند و نامه‌ای بنویسند. در آسمان اتاق، هر ستاره نمایندهٔ یک نامه است که صاحب اتاق در زمان مقرر شب یلدا می‌تواند آن را بخواند.

این مخزن میزبان نسخهٔ اصلی **دوبعدی** است. نسخهٔ سه‌بعدی در مخزن مستقل [Yaldane-alley](https://github.com/The3ePe1r/Yaldane-alley) توسعه می‌یابد.

## امکانات

- ساخت اتاق شخصی و دعوت دوستان از طریق لینک.
- انتخاب هدیهٔ مجازی، قرار دادن آن روی طاقچه و نوشتن نامه؛ امکان ارسال ناشناس.
- آسمان نامه‌ها با ستاره‌ها و شمارش معکوس تا باز شدن نامه‌ها.
- ورود دوباره به اتاق با کد دسترسی و شخصی‌سازی رنگ محیط.
- فال حافظ، موسیقی و افکت‌های محیطی.
- گرافیک پیکسلی دوبعدی و کنترل با کشیدن صفحه یا کلیدهای جهت‌دار.

زمان تعیین‌شده برای خواندن نامه‌ها: ساعت ۱۸ روز ۳۰ آذر ۱۴۰۵ به وقت تهران (۲۱ دسامبر ۲۰۲۶)، مطابق تنظیمات فعلی بازی.

## اجرای محلی

پیش‌نیاز: Node.js 24 و npm.

```bash
git clone https://github.com/The3ePe1r/yalda-room.git
cd yalda-room
npm ci
npm test
npm run build
npm run dev
```

مرورگر را روی [http://localhost:5173](http://localhost:5173) باز کنید.
سرور توسعه از فایل SQLite محلی `preview.db` استفاده می‌کند؛ اطلاعات آن به دیتابیس واقعی بازی مرتبط نیست.

## معماری و ساختار

| فایل یا مسیر | کاربرد |
|---|---|
| `app.jsx` | رابط React، ساخت اتاق و ارسال هدیه و نامه |
| `world.js`, `interior.js` | صحنهٔ پیکسلی و چیدمان اتاق |
| `night.js`, `constellation.js` | آسمان شب و ستاره‌ها |
| `rituals.jsx`, `sound.js`, `seating.js` | تعاملات و فضای یلدایی |
| `worker.js` | API اتاق، هدایا، نامه‌ها و دسترسی |
| `db.js`, `dev.js` | دیتابیس و سرور محلی |
| `pages.js`, `style.css`, `public/` | صفحات، ظاهر و دارایی‌های بصری |
| `build.js`, `test.js` | ساخت پروژه و تست‌ها |

فناوری‌ها: React، PixiJS، GSAP، JavaScript، esbuild، Node.js و SQLite.

## ساخت و استقرار

`npm run build` خروجی فرانت‌اند را در `dist/client/` و Worker را در `dist/server/` می‌سازد.
در استقرار فعلی، Vercel فایل‌های استاتیک را سرو می‌کند و مسیرهای API به Worker موجود متصل‌اند. برای راه‌اندازی مستقل، Worker و پایگاه دادهٔ D1 مخصوص خودتان را ایجاد کنید و مقصد rewrite در `vercel.json` را به API خودتان تغییر دهید. اجرای محلی به این تنظیمات نیاز ندارد.

کلیدهای دسترسی، اطلاعات کاربران، دیتابیس و لینک‌های خصوصی اتاق‌ها نباید در Git قرار بگیرند. تغییر Worker در این مخزن به‌تنهایی Worker مستقر را به‌روزرسانی نمی‌کند.

## مشارکت و مجوز

برای پیشنهاد ویژگی یا گزارش باگ از Issues استفاده کنید. پیش از ارسال Pull Request، تست‌ها و بیلد را اجرا کنید. وضعیت مجوز انتشار کد و دارایی‌ها باید توسط مالک پروژه تأیید شود؛ عمومی بودن مخزن به‌تنهایی مجوز استفادهٔ مجدد نیست.

---

**English:** Yaldane is a cozy 2D pixel-art web experience for Persian Yalda Night. Create a room, invite friends, collect virtual gifts and unlock their letters under a starry sky at the scheduled celebration. Built with React, PixiJS and Node.js.

Developed by [The3ePe1r](https://github.com/The3ePe1r).
