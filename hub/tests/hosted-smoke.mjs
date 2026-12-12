// Explicit, credential-free live qualification. No automatic login or tokens.
import assert from "node:assert/strict";
import {checkEnabledBoundary} from "./auth-boundary.mjs";
import {checkPublicLibrary} from "./public-library.mjs";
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
 for(const path of ["/","/applications","/account-help","/account","/sign-in","/sign-up","/sign-in-error","/callback?code=invalid-fixture","/unknown"]){
  const r=await request(path);
  assert.equal(r.status,503,path);
  assert.equal(r.headers.get("cache-control"),"no-store");
  assert.equal(r.headers.get("set-cookie"),null);
 }
}else{
 // Current deployed layout is established; no legacy landing exception.
 await checkPublicLibrary(path=>request(path));
 await checkEnabledBoundary((path,headers)=>request(path,15000,headers),{client:"client_01M8Q41EY46JE0E1ND3CW2JCVG",callback:origin+"/callback"},{recovery:true});
 console.log("PASS live fixed callback recovery and non-reflection");
}
console.log("PASS live Hub "+mode+" unauthenticated boundary. Real login and account isolation are separate gates.");
