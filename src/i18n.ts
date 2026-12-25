const d:Record<string,[string,string]>={
title:['رفتار بازار','Market Behavior'],overview:['نمای کلی','Overview'],scanner:['اسکنر ارزها','Coin scanner'],refresh:['به‌روزرسانی','Refresh'],loading:['در حال دریافت و تحلیل…','Fetching and analysing…'],
updated:['آخرین به‌روزرسانی','Last update'],stale:['داده قدیمی','Stale'],empty:['هنوز داده‌ای نیست. «به‌روزرسانی» را بزنید.','No data yet. Press Refresh.'],fail:['خطا؛ داده قبلی حفظ شد','Failed; previous data kept'],key:['کلید به‌روزرسانی','Refresh key'],
daily:['رفتار امروز بیت‌کوین (از ۰۳:۳۰ ایران)','BTC today (from 03:30 Iran)'],open:['قیمت شروع','Open'],last:['آخرین قیمت','Last'],high:['سقف','High'],low:['کف','Low'],
pos:['مثبت','Positive'],neg:['منفی','Negative'],out:['قوی‌تر از BTC','Beating BTC'],under:['ضعیف‌تر از BTC','Trailing BTC'],newHigh:['سقف جدید','New highs'],opposite:['خلاف جهت BTC','Against BTC'],
search:['جست‌وجو','Search'],all:['همه','All'],coin:['ارز','Coin'],price:['قیمت','Price'],change:['تغییر ٪','Change %'],rel:['اختلاف با BTC','vs BTC (pp)'],regime:['وضعیت','Behavior'],corr:['همبستگی','Correlation'],beta:['بتا','Beta'],lag:['پیشرو/تأخیر','Lead/Lag'],align:['هم‌جهتی','Alignment'],
nodata:['داده کافی نیست','Not enough data'],strong_bull:['صعودی قوی','Strong bullish'],bull:['صعودی','Bullish'],weak_bull:['صعودی ضعیف','Weak bullish'],side:['خنثی','Sideways'],weak_bear:['نزولی ضعیف','Weak bearish'],bear:['نزولی','Bearish'],strong_bear:['نزولی قوی','Strong bearish'],potrev:['برگشت احتمالی','Potential Reversal'],highvol:['نوسان بالا','High volatility'],
sync:['هم‌زمان','In sync'],lags:['احتمالاً با تأخیر','Likely lags'],leads:['احتمالاً زودتر','Likely leads'],unclear:['نامشخص','Unclear'],up:['همه صعودی','All up'],down:['همه نزولی','All down'],mixed:['متضاد','Mixed'],
note:['همبستگی به معنی علت‌ومعلول یا پیش‌بینی نیست.','Correlation is not causation or prediction.']};
export const tr=(lang:'fa'|'en')=>(k:string)=>d[k]?.[lang==='fa'?0:1]??k;
