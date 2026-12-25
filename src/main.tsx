import{createRoot}from'react-dom/client';import{useEffect,useState}from'react';import{tr}from'./i18n';import'./app.css';
const URL_=import.meta.env.VITE_SUPABASE_URL,ANON=import.meta.env.VITE_SUPABASE_ANON_KEY;
const H={apikey:ANON,Authorization:'Bearer '+ANON};
const TF=['15m','1h','4h','1d'];
const f=(x:number|null|undefined,n=2)=>x==null?'—':x.toFixed(n);
const tone=(s:string)=>s.includes('bull')?'up':s.includes('bear')?'dn':s==='potrev'||s==='highvol'?'warn':'';
function Chart({a,b,labels}:{a:number[];b?:number[];labels:string[]}){
  const[i,setI]=useState<number|null>(null);
  const all=[...a,...(b??[]),0],lo=Math.min(...all),hi=Math.max(...all),n=Math.max(a.length-1,1);
  const pts=(s:number[])=>s.map((v,j)=>`${j/n*600},${190-(v-lo)/(hi-lo||1)*180}`).join(' ');
  return<div dir="ltr"><svg viewBox="0 0 600 200" onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();setI(Math.max(0,Math.min(a.length-1,Math.round((e.clientX-r.left)/r.width*n))))}}>
    <polyline className="zero" points={pts([0,0]).replace(`${1/n*600},`,'600,')}/><polyline points={pts(a)}/>{b&&<polyline className="b" points={pts(b)}/>}
    {i!=null&&<line x1={i/n*600} x2={i/n*600} y1="0" y2="200"/>}</svg>
    <small>{i!=null?`${labels[i]??''}  ${f(a[i])}%${b?' / BTC '+f(b[i])+'%':''}`:`${f(lo)}% … ${f(hi)}%`}</small></div>;
}
function App(){
  const[lang,setLang]=useState<'fa'|'en'>('fa'),[snap,setSnap]=useState<any>(null),[busy,setBusy]=useState(false),[err,setErr]=useState('');
  const[page,setPage]=useState('overview'),[tf,setTf]=useState('1h'),[q,setQ]=useState(''),[flt,setFlt]=useState('all'),[sort,setSort]=useState('rel'),[sel,setSel]=useState('');
  const t=tr(lang);
  const load=async()=>{try{const r=await fetch(`${URL_}/rest/v1/snapshot?select=*`,{headers:H});if(!r.ok)throw 0;setSnap((await r.json())[0]??null)}catch{setErr('fail')}};
  useEffect(()=>{load()},[]);
  useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='fa'?'rtl':'ltr'},[lang]);
  const refresh=async()=>{
    const key=localStorage.getItem('rk')||prompt(t('key'));if(!key)return;
    setBusy(true);setErr('');
    try{const r=await fetch(`${URL_}/functions/v1/refresh`,{method:'POST',headers:{...H,'x-refresh-key':key}});
      if(r.status===401)localStorage.removeItem('rk');else localStorage.setItem('rk',key);
      if(!r.ok)throw 0;await load()}catch{setErr('fail')}
    setBusy(false);
  };
  const d=snap?.data,alts=(d?.coins??[]).filter((c:any)=>c.symbol!=='BTCUSDT'),valid=alts.filter((c:any)=>c.tf[tf]);
  const btc=d?.coins.find((c:any)=>c.symbol==='BTCUSDT')?.tf[tf];
  const align=(c:any)=>{const x=TF.map(k=>c.tf[k]?.change);return x.some(v=>v==null)?'nodata':x.every(v=>v>0)?'up':x.every(v=>v<0)?'down':'mixed'};
  const rows=valid.filter((c:any)=>c.symbol.includes(q.toUpperCase())&&(flt==='all'||(flt==='out'?c.tf[tf].rel>0:flt==='under'?c.tf[tf].rel<0:c.tf[tf].regime===flt))).sort((a:any,b:any)=>b.tf[tf][sort]-a.tf[tf][sort]);
  const cur=alts.find((c:any)=>c.symbol===sel),day=d?.daily;
  const stat=(k:string,test:(x:any)=>boolean)=>{const n=valid.filter((c:any)=>test(c.tf[tf])).length;return<div className="stat" key={k}><span>{t(k)}</span><b>{valid.length?Math.round(n/valid.length*100)+'%':'—'}</b><small dir="ltr">{n}/{valid.length} ({alts.length})</small></div>};
  return<main>
    <header><h1>{t('title')}</h1>{['overview','scanner'].map(p=><button key={p} className={page===p?'on':''} onClick={()=>setPage(p)}>{t(p)}</button>)}
      <select value={tf} onChange={e=>setTf(e.target.value)}>{TF.map(x=><option key={x}>{x}</option>)}</select>
      <button onClick={()=>setLang(lang==='fa'?'en':'fa')}>{lang==='fa'?'EN':'فا'}</button>
      <button className="go" disabled={busy} onClick={refresh}>{t(busy?'loading':'refresh')}</button></header>
    {err&&<p className="warn">{t(err)}</p>}
    {!d?<p>{t('empty')}</p>:<>
    <p><small>{t('updated')}: {new Date(snap.updated_at).toLocaleString(lang==='fa'?'fa-IR':'en-GB',{timeZone:'Asia/Tehran'})} {Date.now()-Date.parse(snap.updated_at)>36e5&&<b className="warn">{t('stale')}</b>} {d.failed>0&&`(${d.failed}/${d.total} ✕)`}</small></p>
    {page==='overview'?<>
      <section className="grid">{TF.map(k=><div className="stat" key={k}><span dir="ltr">BTC {k}</span><b className={tone(d.btc[k])}>{t(d.btc[k])}</b></div>)}
        <div className="stat"><span>{t('change')} {tf}</span><b dir="ltr">{f(btc?.change)}%</b></div></section>
      <section className="grid">{stat('pos',x=>x.change>0)}{stat('neg',x=>x.change<0)}{stat('out',x=>x.rel>0)}{stat('under',x=>x.rel<0)}{stat('newHigh',x=>x.newHigh)}{stat('opposite',x=>x.opposite)}</section>
      <h2>{t('daily')}</h2>{day?<><p>{t('open')}: {day.open} | {t('last')}: {day.points.at(-1).price} ({f(day.points.at(-1).pct)}%) | {t('high')}: {Math.max(...day.points.map((p:any)=>p.price))} | {t('low')}: {Math.min(...day.points.map((p:any)=>p.price))}<br/><small>High/low: close 15m</small></p>
        <Chart a={[0,...day.points.map((p:any)=>p.pct)]} labels={['03:30',...day.points.map((p:any)=>new Date(p.t).toLocaleTimeString('en-GB',{timeZone:'Asia/Tehran',hour:'2-digit',minute:'2-digit'})+' $'+p.price)]}/></>:<p>{t('nodata')}</p>}
    </>:<>
      {cur?.tf[tf]&&<section><h2 dir="ltr">{cur.symbol} / BTC · {tf}</h2><Chart a={cur.tf[tf].line.map((p:number[])=>p[0])} b={cur.tf[tf].line.map((p:number[])=>p[1])} labels={[]}/><p>{t('rel')}: <bdi dir="ltr">{f(cur.tf[tf].rel)}</bdi> | {TF.map(k=>`${k}: ${t(cur.tf[k]?.regime??'nodata')}`).join(' | ')}<br/><small>{t('note')}</small></p></section>}
      <div className="bar"><input placeholder={t('search')} value={q} onChange={e=>setQ(e.target.value)}/>
        <select value={flt} onChange={e=>setFlt(e.target.value)}>{['all','out','under','strong_bull','bull','weak_bull','side','weak_bear','bear','strong_bear','potrev','highvol'].map(x=><option key={x} value={x}>{t(x)}</option>)}</select>
        <select value={sort} onChange={e=>setSort(e.target.value)}><option value="rel">{t('rel')}</option><option value="change">{t('change')}</option></select></div>
      <div className="scroll"><table><thead><tr>{['coin','price','change','rel','regime','corr','beta','lag','align'].map(k=><th key={k}>{t(k)}</th>)}</tr></thead>
      <tbody>{rows.map((c:any)=>{const x=c.tf[tf];return<tr key={c.symbol} onClick={()=>{setSel(c.symbol);scrollTo(0,0)}}><td><button>{c.symbol.replace('USDT','')}</button></td><td>{c.price}</td><td dir="ltr" className={x.change>0?'up':'dn'}>{f(x.change)}</td><td dir="ltr">{f(x.rel)}</td><td className={tone(x.regime)}>{t(x.regime)}</td><td dir="ltr">{f(x.corr)}</td><td dir="ltr">{f(x.beta)}</td><td>{t(x.lag)} <small>n={x.n}</small></td><td>{t(align(c))}</td></tr>})}</tbody></table></div>
    </>}</>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
