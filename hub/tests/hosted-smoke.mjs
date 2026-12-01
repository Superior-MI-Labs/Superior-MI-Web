// Explicit, credential-free live qualification. No automatic login or tokens.
import assert from "node:assert/strict";
const origin="https://superior-mi-hub.onrender.com";
const mode=process.argv[2];
assert.ok(["bootstrap","enabled"].includes(mode),"Specify expected deployment mode");
async function request(path,timeout=15000,headers={}){
 return fetch(origin+path,{redirect:"manual",signal:AbortSignal.timeout(timeout),headers});
}
const health=await request("/healthz",90000);
assert.equal(health.status,200);
assert.deepEqual(await health.json(),{status:"ok",mode});
if(mode==="bootstrap"){
 for(const path of ["/","/account","/sign-in","/sign-up","/callback?code=invalid-fixture","/unknown"]){
  const r=await request(path);
  assert.equal(r.status,503,path);
  assert.equal(r.headers.get("cache-control"),"no-store");
  assert.equal(r.headers.get("set-cookie"),null);
 }
}else{
 const home=await request("/");
 assert.equal(home.status,200);
 assert.match(await home.text(),/Superior MI/);
 for(const headers of [{},{cookie:"wos-session=invalid-fixture-cookie"}]){
  const r=await request("/account",15000,headers);
  assert.ok([302,303,307,308].includes(r.status));
  assert.equal(new URL(r.headers.get("location"),origin).href,origin+"/sign-in");
 }
 const callback=await request("/callback?code=invalid-fixture&state=invalid-fixture");
 assert.ok(callback.status>=400&&callback.status<600||[302,303,307,308].includes(callback.status));
 assert.ok(!/wos-session=(?!;|\s|$)[^;]+/.test(callback.headers.get("set-cookie")??""));
}
console.log("PASS live Hub "+mode+" unauthenticated boundary. Real login and account isolation are separate gates.");
