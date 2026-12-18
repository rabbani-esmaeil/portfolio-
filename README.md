# وب‌سایت شخصی اسماعیل ربانی (`esmaeilrabbani.ir`)

این پروژه شامل دو بخش هماهنگ است:

## ۱. فرانت‌اند (GitHub Pages + Eleventy + Tailwind CSS)
- [index.njk](index.njk): صفحه‌ی اصلی وب‌سایت (SPA با طراحی Bento، تم تیره/روشن، گالری آثار هنری، یادداشت‌ها، کتاب، ارتباط با من و پنل/داشبورد مدیریت).
- `_data/siteData.js`: دریافت اسنپ‌شات عمومی از سرور هنگام بیلد برای رندر اولیه سریع و سئو.
- `src/styles.css` و `tailwind.config.js`: ساخت CSS بهینه و کم‌حجم هنگام بیلد.
- `uploads/`: فایل‌های صوتی MP3 برای پخش مستقیم و سریع.
- `.github/workflows/eleventy.yml`: بیلد خودکار و انتشار روی GitHub Pages با هر `push` به شاخه‌ی `main`.

### اجرای لوکال
```bash
npm install
npm run build
```

## ۲. بک‌اند (Google Apps Script + Google Sheets)
- کدهای بک‌اند در پوشه‌ی محلی `apps-script/` (متصل با `clasp`) نگهداری می‌شوند و به دلایل امنیتی در `.gitignore` قرار دارند تا روی مخزن عمومی منتشر نشوند.
- برای دریافت یا ارسال تغییرات بک‌اند:
```bash
cd apps-script
clasp pull
clasp push
clasp deploy -i <DEPLOYMENT_ID>
```
