import{useState}from'react';
type T=(k:string)=>string;
const pct=(v:number)=>(v>0?'+':'')+v.toFixed(2)+'%';
type Box={c:any;w:number;x:number;y:number;dx:number;dy:number};
/** balanced binary treemap */
function layout(l:{c:any;w:number}[],x:number,y:number,dx:number,dy:number):Box[]{
  if(l.length<2)return l.map(i=>({...i,x,y,dx,dy}));
  const sum=l.reduce((s,i)=>s+i.w,0);let k=0,acc=0;
  while(k<l.length-1&&acc<sum/2)acc+=l[k++].w;
  const r=acc/sum,a=l.slice(0,k),b=l.slice(k);
  return dx>dy?[...layout(a,x,y,dx*r,dy),...layout(b,x+dx*r,y,dx*(1-r),dy)]:[...layout(a,x,y,dx,dy*r),...layout(b,x,y+dy*r,dx,dy*(1-r))];
}
export function MarketMap({coins,tf,t,pick}:{coins:any[];tf:string;t:T;pick:(s:string)=>void}){
  const items=coins.map(c=>({c,w:Math.abs(c.tf[tf].rel)+.15})).sort((a,b)=>b.w-a.w);
  return<section><h3>{t('map')} · {tf==='day'?t('day'):tf}</h3><div className="map" dir="ltr">{layout(items,0,0,100,100).map(({c,x,y,dx,dy})=>{const d=c.tf[tf],s=c.symbol.replace('USDT','');
    return<button key={s} onClick={()=>pick(c.symbol)} title={`${s}\n${t('change')}: ${pct(d.change)}\n${t('rel')}: ${d.rel.toFixed(2)}\n${t('price')}: ${c.price}`}
      style={{left:x+'%',top:y+'%',width:dx+'%',height:dy+'%',background:`rgba(${d.change>0?'16,150,110':'200,65,75'},${.3+Math.min(Math.abs(d.change)/8,.6)})`}}>
      {dx>4&&dy>5&&<b>{s}</b>}{dx>6&&dy>10&&<small>{pct(d.change)}</small>}{dx>10&&dy>17&&<small>BTC {d.rel.toFixed(2)}</small>}</button>})}</div><small>{t('mapNote')}</small></section>;
}
export function CoinPicker({coins,value,tf,t,pick}:{coins:any[];value:string;tf:string;t:T;pick:(s:string)=>void}){
  const[q,setQ]=useState('');
  return<section><input className="wide" placeholder={`${t('search')} — ${value}`} value={q} onChange={e=>setQ(e.target.value)}/>
    <div className="chips" dir="ltr">{coins.filter(c=>c.symbol.includes(q.toUpperCase())).map(c=>{const v=c.tf[tf]?.change;return<button key={c.symbol} className={c.symbol===value?'on':''} onClick={()=>{pick(c.symbol);setQ('')}}>{c.symbol.replace('USDT','')} <span className={v>0?'up':'dn'}>{v==null?'—':pct(v)}</span></button>})}</div></section>;
}

type Test=(l:number[][],j:number)=>boolean;
// same definitions as the engine, applied to each stored candle of the 20-candle window
const KINDS:[string,string,Test][]=[
  ['pos','#34d399',(l,j)=>l[j][0]>0],['neg','#f87171',(l,j)=>l[j][0]<0],
  ['out','#2dd4bf',(l,j)=>l[j][0]>l[j][1]],['under','#fb923c',(l,j)=>l[j][0]<l[j][1]],
  ['newHigh','#a78bfa',(l,j)=>l[j][0]>Math.max(...l.slice(0,j).map(p=>p[0]))],
  ['opposite','#fbbf24',(l,j)=>l[j][0]*l[j][1]<0]];
const now:Record<string,(d:any)=>boolean>={pos:d=>d.change>0,neg:d=>d.change<0,out:d=>d.rel>0,under:d=>d.rel<0,newHigh:d=>d.newHigh,opposite:d=>d.opposite};
export function Breadth({coins,total,tf,times,t,open}:{times:string[];coins:any[];total:number;tf:string;t:T;open:(s:string)=>void}){
  const[pickd,setPick]=useState('');
  const N=coins.length;
  if(!N)return<section><h3>{t('breadth')}</h3><p>{t('nodata')}</p></section>;
  const len=Math.min(...coins.map(c=>c.tf[tf].line.length));
  const list=pickd?coins.filter(c=>now[pickd](c.tf[tf])).sort((a,b)=>b.tf[tf].rel-a.tf[tf].rel):[];
  const sorted=[...coins].sort((a,b)=>b.tf[tf].rel-a.tf[tf].rel);
  const edges=[-Infinity,-5,-2,-1,0,1,2,5,Infinity],names=['<-5','-5…-2','-2…-1','-1…0','0…1','1…2','2…5','>5'];
  const bins=names.map((_,i)=>coins.filter(c=>c.tf[tf].change>=edges[i]&&c.tf[tf].change<edges[i+1]).length),max=Math.max(...bins,1);
  const chip=(c:any)=>{const d=c.tf[tf];return<button key={c.symbol} onClick={()=>open(c.symbol)}>{c.symbol.replace('USDT','')} <span className={d.change>0?'up':'dn'}>{d.change.toFixed(2)}%</span> <span>Δ{d.rel.toFixed(2)}</span></button>};
  return<><section><h3>{t('breadth')} · {tf==='day'?t('day'):tf}</h3><p><small>{t('breadthHelp')} ({N}/{total})</small></p>
    <div className="bgrid">{KINDS.map(([k,color,test])=>{const n=coins.filter(c=>now[k](c.tf[tf])).length;
      const series=Array.from({length:len-1},(_,i)=>coins.filter(c=>test(c.tf[tf].line,i+1)).length/N*100);
      return<button key={k} className={'bcard'+(pickd===k?' on':'')} onClick={()=>setPick(pickd===k?'':k)}>
        <span>{t(k)}</span><b style={{color}}>{Math.round(n/N*100)}% <small>{n} {t('unit')}</small></b><small>{t('h_'+k)}</small>
        <svg viewBox="0 0 200 60" preserveAspectRatio="none" direction="ltr"><line className="zero" x1="0" x2="200" y1="30" y2="30"/><polyline style={{stroke:color}} points={series.map((v,i)=>`${i/Math.max(series.length-1,1)*200},${58-v*.56}`).join(' ')}/></svg>
        <small className="axis" dir="ltr">{[0,.5,1].map(k=><i key={k}>{times[Math.round((len-1)*k)]??''}</i>)}</small><small>{t('spark')}</small></button>})}</div>
    {pickd&&<><h3>{t(pickd)} ({list.length})</h3><div className="chips tall" dir="ltr">{list.map(chip)}</div></>}</section>
    <section><h3>{t('dist')} · {tf==='day'?t('day'):tf}</h3><div className="hist" dir="ltr">{bins.map((n,i)=><div key={i}><b>{n}</b><i style={{height:n/max*100+'px',background:i<4?'#f87171':'#34d399'}}/><small>{names[i]}%</small></div>)}</div><small>{t('distHelp')}</small></section>
    <div className="two">{[['top',sorted.slice(0,5)],['bottom',sorted.slice(-5).reverse()]].map(([k,l]:any)=><section key={k}><h3>{t(k)}</h3><div className="chips" dir="ltr">{l.map(chip)}</div></section>)}</div></>;
}
