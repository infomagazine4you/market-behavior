# Market Behavior

## نصب
پیش‌نیاز: Node 20 و حساب GitHub و Supabase.

### ۱. گیت‌هاب
یک ریپوی خالی بسازید، سپس در پوشه پروژه:

    git init && git add . && git commit -m init
    git branch -M main
    git remote add origin https://github.com/USER/REPO.git
    git push -u origin main

### ۲. سوپابیس (REF از Project Settings)

    npx supabase login
    npx supabase init
    npx supabase link --project-ref REF
    npx supabase db push
    npx supabase secrets set REFRESH_KEY=یک-رمز-طولانی
    npx supabase functions deploy refresh

### ۳. اجرای محلی
`.env.example` را به `.env` کپی و آدرس پروژه و کلید anon را وارد کنید.

    npm install
    npm run dev
    npm run build

### ۴. Cloudflare Pages
ریپو را وصل کنید: Build command = `npm run build`، Output = `dist`، و دو متغیر VITE_ را اضافه کنید.

### فونت
فایل مجاز ایران‌یکان را در `public/fonts/IRANYekan.woff2` بگذارید.

## محدودیت‌های این نسخه
صفحه سوم (Signal Intelligence Lab)، اتصال Crypto Scanner، تحلیل تاریخی مشابه، تست‌ها، تأیید برگشت (Reversal Up/Down) و درصد پیشرفت Refresh هنوز ساخته نشده‌اند. لیست حذف ارزها (EXCLUDE) دستی است و باید بازبینی شود.
