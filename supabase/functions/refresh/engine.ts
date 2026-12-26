export const TF=['15m','1h','4h','1d'] as const;
export const CFG={window:20,corr:100,minN:60,strong:2,normal:1,weak:.4,highVol:2,maxLag:3,lagEdge:.1};
export type K={t:number;c:number};
const mean=(a:number[])=>a.reduce((s,x)=>s+x,0)/a.length;
const cov=(a:number[],b:number[])=>{const x=mean(a),y=mean(b);return mean(a.map((v,i)=>(v-x)*(b[i]-y)))};
export const ret=(now:number,ref:number)=>(now/ref-1)*100;
export const corr=(a:number[],b:number[])=>{const d=Math.sqrt(cov(a,a)*cov(b,b));return d>1e-12?cov(a,b)/d:null};
export const beta=(coin:number[],btc:number[])=>{const v=cov(btc,btc);return v>1e-8?cov(coin,btc)/v:null};
/** k>0: coin follows BTC by k candles */
export function leadLag(coin:number[],btc:number[]){
  let best=0,bv=corr(coin,btc)??0;const zero=bv;
  for(let k=-CFG.maxLag;k<=CFG.maxLag;k++){if(!k)continue;
    const v=corr(coin.slice(Math.max(k,0),coin.length+Math.min(k,0)),btc.slice(Math.max(-k,0),btc.length-Math.max(k,0)))??0;
    if(v>bv){bv=v;best=k}}
  if(bv<.3)return{lag:'unclear',conf:'low'};
  if(!best||bv-zero<CFG.lagEdge)return{lag:'sync',conf:coin.length>=90&&bv>=.6?'mid':'low'};
  return{lag:best>0?'lags':'leads',conf:coin.length>=90&&bv-zero>=.2?'mid':'low'};
}
export function regime(c:number[]){
  if(c.length<CFG.minN)return'nodata';
  const r=c.slice(1).map((v,i)=>ret(v,c[i])), vol=Math.sqrt(cov(r,r));
  const w=c.slice(-CFG.window-1), move=ret(w.at(-1)!,w[0]);
  const path=w.slice(1).reduce((s,v,i)=>s+Math.abs(v-w[i]),0);
  const eff=path?Math.abs(w.at(-1)!-w[0])/path:0;
  const rv=r.slice(-CFG.window);
  if(vol&&Math.sqrt(cov(rv,rv))>vol*CFG.highVol)return'highvol';
  // reversal confirmed: clear prior trend, then a closed break of the last 20-candle extreme
  const prior=c.at(-11)!-c.at(-41)!, before=c.slice(-21,-1), lim=vol*Math.sqrt(30)*CFG.normal;
  if(vol&&Math.abs(ret(c.at(-11)!,c.at(-41)!))>=lim){
    if(prior<0&&c.at(-1)!>Math.max(...before))return'rev_up';
    if(prior>0&&c.at(-1)!<Math.min(...before))return'rev_down';
  }
  const score=vol?move/(vol*Math.sqrt(CFG.window)):0;
  const recent=ret(c.at(-1)!,c.at(-6)!);
  if(Math.abs(score)>=CFG.normal&&recent*move<0&&Math.abs(recent)>vol*2.5)return'potrev';
  const s=Math.abs(score), d=score>0?'bull':'bear';
  if(s<CFG.weak)return'side';
  return s>=CFG.strong&&eff>.4?'strong_'+d:s>=CFG.normal?d:'weak_'+d;
}
export function pathStats(w:number[]){
  const hi=Math.max(...w),lo=Math.min(...w),m=Math.floor((w.length-1)/2);
  const moved=w.slice(1).reduce((s,v,i)=>s+Math.abs(v-w[i]),0);
  return{fromHigh:ret(w.at(-1)!,hi),fromLow:ret(w.at(-1)!,lo),range:ret(hi,lo),
    accel:ret(w.at(-1)!,w[m])-ret(w[m],w[0]),smooth:moved?Math.abs(w.at(-1)!-w[0])/moved:0};
}
/** past closed candles with the same regime, and what followed; samples do not overlap */
export function similar(c:number[],horizon=10){
  const now=regime(c.slice(-121)),out:number[]=[];
  for(let i=121;i+horizon<c.length;i++)
    if(regime(c.slice(i-121,i))===now){out.push(ret(c[i-1+horizon],c[i-1]));i+=horizon-1}
  const s=[...out].sort((a,b)=>a-b);
  return{regime:now,horizon,n:out.length,checked:c.length,
    up:out.length?out.filter(x=>x>0).length/out.length*100:null,
    median:s.length?(s[Math.floor((s.length-1)/2)]+s[Math.ceil((s.length-1)/2)])/2:null};
}
export function analyze(coin:K[],btc:K[]){
  const m=new Map(coin.map(k=>[k.t,k.c]));
  const pairs=btc.filter(k=>m.has(k.t)).map(k=>[m.get(k.t)!,k.c]).slice(-CFG.corr-1);
  if(pairs.length<CFG.minN)return null;
  const a=pairs.slice(1).map((p,i)=>ret(p[0],pairs[i][0])), b=pairs.slice(1).map((p,i)=>ret(p[1],pairs[i][1]));
  const w=pairs.slice(-CFG.window-1), last=w.at(-1)!;
  const change=ret(last[0],w[0][0]), btcChange=ret(last[1],w[0][1]);
  return{change,rel:change-btcChange,corr:corr(a,b),beta:beta(a,b),...leadLag(a,b),path:pathStats(w.map(p=>p[0])),
    regime:regime(pairs.map(p=>p[0])),newHigh:last[0]>Math.max(...w.slice(0,-1).map(p=>p[0])),
    opposite:change*btcChange<0,n:a.length,
    line:w.map(p=>[+ret(p[0],w[0][0]).toFixed(2),+ret(p[1],w[0][1]).toFixed(2)])};
}

/** today: from 00:00 UTC (03:30 Iran) to the last closed 15m candle */
export function dayStats(coin:(K&{o:number})[],btc:(K&{o:number})[],start:number){
  const m=new Map(coin.map(k=>[k.t,k])),rows=btc.filter(k=>k.t>=start&&m.has(k.t));
  if(!rows.length||rows[0].t!==start)return null;
  const p=[m.get(start)!.o,...rows.map(k=>m.get(k.t)!.c)],q=[rows[0].o,...rows.map(k=>k.c)];
  const a=p.slice(1).map((v,i)=>ret(v,p[i])),b=q.slice(1).map((v,i)=>ret(v,q[i]));
  const change=ret(p.at(-1)!,p[0]),btcChange=ret(q.at(-1)!,q[0]),n=a.length,enough=n>=20;
  const vol=Math.sqrt(cov(a,a)),s=vol?change/(vol*Math.sqrt(n)):0,d=s>0?'bull':'bear',z=Math.abs(s);
  return{change,rel:change-btcChange,n,corr:enough?corr(a,b):null,beta:enough?beta(a,b):null,
    ...(enough?leadLag(a,b):{lag:'unclear',conf:'low'}),
    regime:n<8?'nodata':z<CFG.weak?'side':z>=CFG.strong?'strong_'+d:z>=CFG.normal?d:'weak_'+d,
    newHigh:p.at(-1)!>Math.max(...p.slice(0,-1)),opposite:change*btcChange<0,path:pathStats(p),
    line:p.map((v,i)=>[+ret(v,p[0]).toFixed(2),+ret(q[i],q[0]).toFixed(2)])};
}
