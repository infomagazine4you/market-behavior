import{createClient}from'https://esm.sh/@supabase/supabase-js@2.45.4';
import{TF,analyze,regime,ret,similar,dayStats,K}from'./engine.ts';
declare const Deno:any;
const API='https://data-api.binance.vision/api/v3';
// editable exclusion list: stables, wrapped, gold, tokenized assets
const EXCLUDE=new Set('WSTETH STETH WEETH LBTC CBBTC SOLVBTC BNSOL USDG USDF U USDC FDUSD TUSD USDP DAI USDE USD1 BFUSD XUSD RLUSD USDS PYUSD AEUR EURI EUR GBP TRY BRL WBTC WBETH BNSOL PAXG XAUT'.split(' '));
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type,x-refresh-key'};
const reply=(b:unknown,status=200)=>new Response(JSON.stringify(b),{status,headers:{...cors,'Content-Type':'application/json'}});
async function get(path:string):Promise<any>{
  for(let i=0;;i++){
    try{const r=await fetch(API+path,{signal:AbortSignal.timeout(8000)});
      if(r.ok)return await r.json();
      if(r.status!==429&&r.status<500)i=9;
      throw Error('Binance '+r.status);
    }catch(e){if(i>=2)throw e;await new Promise(s=>setTimeout(s,1000*2**i))}
  }
}
const klines=async(s:string,tf:string):Promise<(K&{o:number})[]>=>
  (await get(`/klines?symbol=${s}&interval=${tf}&limit=122`)).filter((k:any)=>k[6]<Date.now()).map((k:any)=>({t:k[0],o:+k[1],c:+k[4]}));
Deno.serve(async(req:Request)=>{
  if(req.method==='OPTIONS')return reply({});
  const db=createClient(Deno.env.get('SUPABASE_URL'),Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')??JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS')!).default);
  const{data:old}=await db.from('snapshot').select('updated_at').maybeSingle();
  if(old&&Date.now()-Date.parse(old.updated_at)<600000)return reply({error:'cooldown'},429);
  try{
    const info=await get('/exchangeInfo?permissions=SPOT');
    const ok=new Map<string,string>(info.symbols.filter((s:any)=>s.status==='TRADING'&&s.quoteAsset==='USDT'&&!EXCLUDE.has(s.baseAsset)&&!/(UP|DOWN|BULL|BEAR)$/.test(s.baseAsset.slice(2))).map((s:any)=>[s.symbol,s.baseAsset]));
    const top=(await get('/ticker/24hr')).filter((t:any)=>ok.has(t.symbol)&&t.symbol!=='BTCUSDT').sort((a:any,b:any)=>+b.quoteVolume-+a.quoteVolume).slice(0,99);
    const btc:Record<string,(K&{o:number})[]>={};
    for(const tf of TF)btc[tf]=await klines('BTCUSDT',tf);
    const start=new Date().setUTCHours(0,0,0,0); // 03:30 Iran
    const list=[{symbol:'BTCUSDT'},...top],coins:any[]=[];let next=0,failed=0;
    await Promise.all(Array.from({length:6},async()=>{
      while(next<list.length){const s=list[next++].symbol;
        try{const tf:any={};let price=0;
          for(const f of TF){const k=s==='BTCUSDT'?btc[f]:await klines(s,f);if(f==='15m')price=k.at(-1)?.c??0;tf[f]=analyze(k,btc[f]);if(f==='15m')tf.day=dayStats(k,btc[f],start)}
          coins.push({symbol:s,price,tf});
        }catch{failed++}
      }
    }));
    if(failed>list.length*.2)throw Error('too many failures');
    const day=btc['15m'].filter(k=>k.t>=start);
    const history:Record<string,unknown>={};
    for(const tf of TF){
      const h=(await get(`/klines?symbol=BTCUSDT&interval=${tf}&limit=1000`)).filter((k:any)=>k[6]<Date.now()).map((k:any)=>+k[4]);
      history[tf]=similar(h);
    }
    const data={history,missing:list.map((x:any)=>x.symbol).filter(s=>!coins.some(c=>c.symbol===s)),coins,failed,total:list.length,
      btc:{...Object.fromEntries(TF.map(f=>[f,regime(btc[f].map(k=>k.c))])),day:dayStats(btc['15m'],btc['15m'],start)?.regime??'nodata'},
      times:{...Object.fromEntries(TF.map((f,i)=>[f,btc[f].slice(-21).map(k=>k.t+[9e5,36e5,144e5,864e5][i])])),day:[start,...day.map(k=>k.t+9e5)]},
      daily:day.length?{open:day[0].o,points:day.map(k=>({t:k.t+900000,price:k.c,pct:ret(k.c,day[0].o)}))}:null};
    const{error}=await db.from('snapshot').upsert({id:1,data,updated_at:new Date().toISOString()});
    if(error)throw error;
    return reply({ok:true});
  }catch(e){console.error(e);return reply({error:'refresh_failed'},502)}
});
