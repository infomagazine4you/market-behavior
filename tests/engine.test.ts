import test from'node:test';import assert from'node:assert/strict';
import{ret,corr,beta,leadLag,regime,analyze,similar}from'../supabase/functions/refresh/engine.ts';
const r=Array.from({length:100},(_,i)=>Math.sin(i*1.7)+Math.cos(i*.37));
const up=Array.from({length:130},(_,i)=>100+i);
test('return, correlation, beta',()=>{assert.equal(Math.round(ret(110,100)),10);assert.ok(corr(r,r)!>.999);assert.ok(Math.abs(beta(r.map(x=>x*2),r)!-2)<1e-9);assert.equal(beta(r,r.map(()=>0)),null)});
test('lead/lag',()=>assert.equal(leadLag([0,...r.slice(0,-1)],r).lag,'lags'));
test('not enough data',()=>{assert.equal(regime([1,2,3]),'nodata');assert.equal(analyze([],[]),null)});
test('relative strength of BTC vs itself, new high',()=>{const k=up.map((c,t)=>({t,c})),x=analyze(k,k)!;assert.equal(x.rel,0);assert.ok(x.newHigh)});
test('history counts real samples',()=>assert.ok(similar(Array.from({length:400},(_,i)=>100+i)).n>0));
