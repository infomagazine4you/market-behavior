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
  return<section><h3>{t('map')} · {tf}</h3><div className="map" dir="ltr">{layout(items,0,0,100,100).map(({c,x,y,dx,dy})=>{const d=c.tf[tf],s=c.symbol.replace('USDT','');
    return<button key={s} onClick={()=>pick(c.symbol)} title={`${s}\n${t('change')}: ${pct(d.change)}\n${t('rel')}: ${d.rel.toFixed(2)}\n${t('price')}: ${c.price}`}
      style={{left:x+'%',top:y+'%',width:dx+'%',height:dy+'%',background:`rgba(${d.change>0?'16,150,110':'200,65,75'},${.3+Math.min(Math.abs(d.change)/8,.6)})`}}>
      {dx>4&&dy>5&&<b>{s}</b>}{dx>6&&dy>10&&<small>{pct(d.change)}</small>}{dx>10&&dy>17&&<small>BTC {d.rel.toFixed(2)}</small>}</button>})}</div><small>{t('mapNote')}</small></section>;
}
export function Donut({label,n,total,all,tone}:{label:string;n:number;total:number;all:number;tone:string}){
  const p=total?n/total*100:0;
  return<div className="donut"><div className="ring" style={{background:`conic-gradient(${tone} ${p}%,var(--line) 0)`}}><b>{total?Math.round(p)+'%':'—'}</b></div><div><span>{label}</span><small dir="ltr">{n}/{total} ({all})</small></div></div>;
}
export function CoinPicker({coins,value,tf,t,pick}:{coins:any[];value:string;tf:string;t:T;pick:(s:string)=>void}){
  const[q,setQ]=useState('');
  return<section><input className="wide" placeholder={`${t('search')} — ${value}`} value={q} onChange={e=>setQ(e.target.value)}/>
    <div className="chips" dir="ltr">{coins.filter(c=>c.symbol.includes(q.toUpperCase())).map(c=>{const v=c.tf[tf]?.change;return<button key={c.symbol} className={c.symbol===value?'on':''} onClick={()=>{pick(c.symbol);setQ('')}}>{c.symbol.replace('USDT','')} <span className={v>0?'up':'dn'}>{v==null?'—':pct(v)}</span></button>})}</div></section>;
}
