import{createRoot}from'react-dom/client';import{useEffect,useState}from'react';import{tr}from'./i18n';import'./app.css';import{MarketMap,Breadth,CoinPicker}from'./ui';
const URL_=import.meta.env.VITE_SUPABASE_URL,ANON=import.meta.env.VITE_SUPABASE_ANON_KEY;
const H={apikey:ANON};
const TF=['15m','1h','4h','1d'],OPTS=['day',...TF];
const when=(ms:number,tf:string)=>new Date(ms).toLocaleString('en-GB',{timeZone:'Asia/Tehran',...(tf==='4h'||tf==='1d'?{day:'2-digit',month:'2-digit'}:{}),...(tf==='1d'?{}:{hour:'2-digit',minute:'2-digit'})}).replace(', ',' ');
const f=(x:number|null|undefined,n=2)=>x==null?'—':x.toFixed(n);
const tone=(s:string)=>s.includes('bull')||s==='rev_up'?'up':s.includes('bear')||s==='rev_down'?'dn':s==='potrev'||s==='highvol'?'warn':'';
function Chart({a,b,labels,name='BTC'}:{a:number[];b?:number[];labels:string[];name?:string}){
  const[i,setI]=useState<number|null>(null);
  const all=[...a,...(b??[]),0],lo=Math.min(...all),hi=Math.max(...all),span=hi-lo||1,n=Math.max(a.length-1,1);
  const x=(j:number)=>50+j/n*640,y=(v:number)=>215-(v-lo)/span*200;
  const pts=(s:number[])=>s.map((v,j)=>`${x(j)},${y(v)}`).join(' ');
  return<div className="chart" dir="ltr"><svg viewBox="0 0 700 240" onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();setI(Math.max(0,Math.min(n,Math.round(((e.clientX-r.left)/r.width*700-50)/640*n))))}} onPointerLeave={()=>setI(null)}>
    {[0,.25,.5,.75,1].map(k=><g key={k}><line className="gl" x1="50" x2="690" y1={y(lo+span*k)} y2={y(lo+span*k)}/><text x="4" y={y(lo+span*k)+4}>{f(lo+span*k)}%</text></g>)}
    <line className="zero" x1="50" x2="690" y1={y(0)} y2={y(0)}/>
    {[0,.25,.5,.75,1].map(k=>{const j=Math.round(n*k);return<text key={k} x={x(j)} y="234" textAnchor={k===0?'start':k===1?'end':'middle'}>{labels[j]?.split(' ')[0]??j-n}</text>})}
    <polyline points={pts(a)}/>{b&&<polyline className="b" points={pts(b)}/>}
    {!b&&[Math.max(...a),Math.min(...a)].map((v,k)=><circle key={k} className={k?'lo':'hi'} cx={x(a.indexOf(v))} cy={y(v)} r="4"/>)}
    {i!=null&&<line className="cursor" x1={x(i)} x2={x(i)} y1="10" y2="218"/>}</svg>
    <small>{b&&<><span className="key">●</span> {name==='BTC'?'':name} <span className="warn">● BTC</span>{' '}</>}</small>{i!=null&&<div className="tip" style={{left:`${Math.min(75,x(i)/7)}%`}}><b>{labels[i]??i-n}</b><span className="key">{b?name:''} {f(a[i])}%</span>{b&&<><span className="warn">BTC {f(b[i])}%</span><span>Δ {f(a[i]-b[i])}</span></>}</div>}</div>;
}
const corrName=(v:number|null)=>v==null?'nodata':v>=.7?'cStrong':v>=.4?'cMid':v>-.2?'cWeak':'cNeg';
const Info=({k,v,c=''}:{k:string;v:any;c?:string})=><div className="info"><span>{k}</span><b className={c}>{v}</b></div>;
const ICON:Record<string,string>={overview:'M4 13h6V4H4zM14 20h6V4h-6zM4 20h6v-4H4z',scanner:'M12 3a9 9 0 1 0 9 9M12 8a4 4 0 1 0 4 4M12 12l8-8',lab:'M9 3h6M10 3v6l-5 10a1.5 1.5 0 0 0 1.4 2h11.2a1.5 1.5 0 0 0 1.4-2L14 9V3'};
/** coin vs BTC over the last 20 candles, split by BTC candle direction */
function split(line:number[][]){
  const r=line.slice(1).map((p,i)=>[0,1].map(k=>((1+p[k]/100)/(1+line[i][k]/100)-1)*100));
  return[r.filter(p=>p[1]>0),r.filter(p=>p[1]<0)].map(g=>({n:g.length,coin:g.length?g.reduce((s,p)=>s+p[0],0)/g.length:null,btc:g.length?g.reduce((s,p)=>s+p[1],0)/g.length:null}));
}
function App(){
  const[lang,setLang]=useState<'fa'|'en'>('fa'),[snap,setSnap]=useState<any>(null),[busy,setBusy]=useState(false),[err,setErr]=useState('');
  const[page,setPage]=useState('overview'),[tf,setTf]=useState('day'),[q,setQ]=useState(''),[flt,setFlt]=useState('all'),[sort,setSort]=useState('rel'),[sel,setSel]=useState(''),[view,setView]=useState('both'),[got,setGot]=useState<Date|null>(null);
  const t=tr(lang);
  const load=async()=>{try{const r=await fetch(`${URL_}/rest/v1/snapshot?select=*`,{headers:H});if(!r.ok)throw 0;setSnap((await r.json())[0]??null);setGot(new Date())}catch{setErr('fail')}};
  useEffect(()=>{load()},[]);
  useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=lang==='fa'?'rtl':'ltr'},[lang]);
  const refresh=async()=>{setBusy(true);setErr('');await load();setBusy(false)};
  const d=snap?.data,alts=(d?.coins??[]).filter((c:any)=>c.symbol!=='BTCUSDT'),valid=alts.filter((c:any)=>c.tf[tf]);
  const btc=d?.coins.find((c:any)=>c.symbol==='BTCUSDT')?.tf[tf];
  const align=(c:any)=>{const x=TF.map(k=>c.tf[k]?.change);return x.some(v=>v==null)?'nodata':x.every(v=>v>0)?'up':x.every(v=>v<0)?'down':'mixed'};
  const rows=valid.filter((c:any)=>c.symbol.includes(q.toUpperCase())&&(flt==='all'||(flt==='out'?c.tf[tf].rel>0:flt==='under'?c.tf[tf].rel<0:c.tf[tf].regime===flt))).sort((a:any,b:any)=>(b.tf[tf][sort]??b[sort]??-1e9)-(a.tf[tf][sort]??a[sort]??-1e9));
  const day=d?.daily;
  const open=(s:string)=>{setSel(s);setPage('lab');scrollTo(0,0)};
  const lc=alts.find((c:any)=>c.symbol===sel)??alts[0];
  const h=d?.history?.[tf];
  const hist=<section><h3>{t('hist')} (BTC {tf})</h3>{h&&h.n>=10?<div className="infos"><Info k={t('regime')} v={t(h.regime)} c={tone(h.regime)}/><Info k={t('samples')} v={`${h.n} / ${h.checked}`}/><Info k={`${t('upAfter')} ${h.horizon}`} v={f(h.up,0)+'%'}/><Info k={t('median')} v={f(h.median)+'%'}/></div>:<p>{t('nodata')}{h&&` (n=${h.n})`}</p>}<small>{t('histNote')}</small></section>;
  return<div className="shell"><aside><h1>{t('title')}</h1>{['overview','scanner','lab'].map(p=><button key={p} className={page===p?'on':''} onClick={()=>setPage(p)}><svg className="ic" viewBox="0 0 24 24"><path d={ICON[p]}/></svg>{t(p)}</button>)}</aside>
  <main><header><h2>{t(page)}</h2>
      <div className="tabs">{OPTS.map(x=><button key={x} className={tf===x?'on':''} onClick={()=>setTf(x)}>{x==='day'?t('day'):x}</button>)}</div>
      <button onClick={()=>setLang(lang==='fa'?'en':'fa')}>{lang==='fa'?'EN':'فا'}</button>
      <button className="go" disabled={busy} onClick={refresh}>{t(busy?'loading':'refresh')}</button></header>
    {err&&<p className="warn">{t(err)}</p>}
    {!d?<p>{t('empty')}</p>:<>
    <p className="banner"><small>{t('updated')}: {new Date(snap.updated_at).toLocaleString(lang==='fa'?'fa-IR':'en-GB',{timeZone:'Asia/Tehran'})} {Date.now()-Date.parse(snap.updated_at)>18e5&&<b className="warn">{t('stale')}</b>} {got&&` · ${t('fetched')}: ${got.toLocaleTimeString('en-GB')}`} {d.failed>0&&`(${d.failed}/${d.total} ✕ ${d.missing?.join(' ')??''})`}</small></p>
    {page==='overview'?<>
      <section className="grid">{OPTS.map(k=><div className={`stat edge ${tone((d.btc[k]??'nodata'))}`} key={k}><span>BTC {k==='day'?t('day'):k}</span><b className={tone((d.btc[k]??'nodata'))}>{t((d.btc[k]??'nodata'))}</b></div>)}
        <div className="stat"><span>{t('change')} {tf}</span><b dir="ltr">{f(btc?.change)}%</b></div></section>
            {tf!=='day'&&hist}<section><h3>{t('daily')}</h3>{day?<><p>{t('open')}: {day.open} | {t('last')}: {day.points.at(-1).price} ({f(day.points.at(-1).pct)}%) | {t('high')}: {Math.max(...day.points.map((p:any)=>p.price))} | {t('low')}: {Math.min(...day.points.map((p:any)=>p.price))}<br/><small>High/low: close 15m</small></p>
        <Chart a={[0,...day.points.map((p:any)=>p.pct)]} labels={['03:30',...day.points.map((p:any)=>new Date(p.t).toLocaleTimeString('en-GB',{timeZone:'Asia/Tehran',hour:'2-digit',minute:'2-digit'})+' $'+p.price)]}/></>:<p>{t('nodata')}</p>}</section>
      <Breadth coins={valid} total={alts.length} tf={tf} times={(d.times?.[tf]??[]).map((m:number)=>when(m,tf))} t={t} open={open}/>
    </>:page==='lab'?(lc?.tf[tf]?(()=>{const x=lc.tf[tf],[up,dn]=split(x.line);return<>
      <CoinPicker coins={alts} value={lc.symbol} tf={tf} t={t} pick={setSel}/>
      {lc.tf.day&&<section className="mtf"><h3>{t('parts')}</h3><table><thead><tr><th></th>{['m15','h1','h4','since'].map(k=><th key={k}>{t(k)}</th>)}</tr></thead><tbody>{[lc.symbol.replace('USDT',''),'BTC','Δ'].map((n,r)=><tr key={n}><td>{n}</td>{[1,4,16,1e3].map(c=>{const l=lc.tf.day.line,a=l[Math.max(0,l.length-1-c)],z=l[l.length-1];const g=[0,1].map(i=>((1+z[i]/100)/(1+a[i]/100)-1)*100),v=r<2?g[r]:g[0]-g[1];return<td key={c} dir="ltr" className={v>0?'up':'dn'}>{f(v)}%</td>})}</tr>)}</tbody></table></section>}
      <section><Chart name={lc.symbol} a={x.line.map((p:number[])=>p[0])} b={x.line.map((p:number[])=>p[1])} labels={(d.times?.[tf]??[]).map((m:number)=>when(m,tf))}/><small>{t('betaNote')} {t('note')}</small></section>
      <section className="infos"><Info k={t('price')} v={lc.price}/><Info k={t('change')} v={f(x.change)+'%'} c={x.change>0?'up':'dn'}/><Info k={t('rel')} v={f(x.rel)} c={x.rel>0?'up':'dn'}/><Info k={t('regime')} v={t(x.regime)} c={tone(x.regime)}/><Info k={t('corr')} v={`${f(x.corr)} · ${t(corrName(x.corr))}`}/><Info k={t('beta')} v={f(x.beta)}/><Info k={t('lag')} v={`${t(x.lag)} (n=${x.n})`}/><Info k={t('align')} v={t(align(lc))}/></section>
      <p><small>{t('explain')}</small></p>
      {x.path&&<section><h3>{t('path')}</h3><div className="infos">{['fromHigh','fromLow','range','accel'].map(k=><Info key={k} k={t(k)} v={f(x.path[k])+'%'}/>)}<Info k={t('smooth')} v={t(x.path.smooth>.5?'steady':x.path.smooth>.25?'mixedPath':'choppy')}/><Info k={t('conf')} v={t(x.conf==='low'?'cLow':x.conf??'nodata')}/></div></section>}
      {tf!=='day'&&hist}<section><h3>{t('signals')}</h3><p>{t('noSignals')}</p></section>
      <section><h3>{t('cond')}</h3><div className="infos">{[['btcUp',up],['btcDn',dn]].map(([k,g]:any)=><Info key={k} k={`${t(k)} (n=${g.n})`} v={g.n<5?t('nodata'):`${lc.symbol.replace('USDT','')} ${f(g.coin)}% | BTC ${f(g.btc)}%`}/>)}</div></section>
      <section className="mtf"><h3>{t('align')}</h3><table><thead><tr><th></th>{OPTS.map(k=><th key={k}>{k==='day'?t('day'):k}</th>)}</tr></thead><tbody>{[[lc.symbol.replace('USDT',''),(k:string)=>lc.tf[k]?.regime],['BTC',(k:string)=>(d.btc[k]??'nodata')]].map(([n,get]:any)=><tr key={n}><td>{n}</td>{OPTS.map(k=><td key={k}><span className={'pill '+tone(get(k)??'')}>{t(get(k)??'nodata')}</span></td>)}</tr>)}</tbody></table></section>
    </>})():<p>{t('nodata')}</p>):<>
      <div className="bar"><div className="tabs">{['both','map','table'].map(v=><button key={v} className={view===v?'on':''} onClick={()=>setView(v)}>{t('v_'+v)}</button>)}</div><input placeholder={t('search')} value={q} onChange={e=>setQ(e.target.value)}/>
        <select value={flt} onChange={e=>setFlt(e.target.value)}>{['all','out','under','strong_bull','bull','weak_bull','side','weak_bear','bear','strong_bear','potrev','rev_up','rev_down','highvol'].map(x=><option key={x} value={x}>{t(x)}</option>)}</select>
        <select value={sort} onChange={e=>setSort(e.target.value)}><option value="rel">{t('rel')}</option><option value="change">{t('change')}</option></select></div>
      {view!=='table'&&<MarketMap coins={valid} tf={tf} t={t} pick={x=>{setQ(x);if(view==='map')setView('both')}}/>}
      {view!=='map'&&<div className="scroll"><table><thead><tr>{['coin','price','change','rel','regime','corr','beta','lag','align'].map(k=><th key={k} className={sort===k?'key':''} onClick={()=>['price','change','rel','corr','beta'].includes(k)&&setSort(k)}>{t(k)}{sort===k?' ▼':''}</th>)}</tr></thead>
      <tbody>{rows.map((c:any)=>{const x=c.tf[tf];return<tr key={c.symbol} onClick={()=>open(c.symbol)}><td><button>{c.symbol.replace('USDT','')}</button></td><td>{c.price}</td><td dir="ltr" className={x.change>0?'up':'dn'}>{f(x.change)}</td><td dir="ltr">{f(x.rel)}</td><td className={tone(x.regime)}>{t(x.regime)}</td><td dir="ltr">{f(x.corr)}</td><td dir="ltr">{f(x.beta)}</td><td>{t(x.lag)} <small>n={x.n}</small></td><td>{t(align(c))}</td></tr>})}</tbody></table></div>}
    </>}</>}
  </main></div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
