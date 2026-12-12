import assert from "node:assert/strict";
import {checkEnabledBoundary} from "./auth-boundary.mjs";
import {checkPublicLibrary} from "./public-library.mjs";
import {spawn} from "node:child_process";
import {once} from "node:events";
import {readFile} from "node:fs/promises";
import {createServer} from "node:net";
const reserve=createServer();reserve.listen(0,"127.0.0.1");await once(reserve,"listening");
const port=reserve.address().port;await new Promise(resolve=>reserve.close(resolve));
const child=spawn(process.execPath,["scripts/start.mjs"],{env:{...process.env,PORT:String(port)},stdio:["ignore","pipe","pipe"]});
let output="";for(const stream of [child.stdout,child.stderr])stream.on("data",data=>{output=(output+data).slice(-4000)});
const base="http://127.0.0.1:"+port;
const request=(path,options={})=>fetch(base+path,{redirect:"manual",signal:AbortSignal.timeout(5000),...options});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
try{
 let landing;
 for(let i=0;i<50;i++){if(child.exitCode!==null)throw Error("Hub exited: "+output);try{landing=await request("/");break}catch{await delay(200)}}
 assert.ok(landing,"Hub did not start");
 assert.equal(landing.status,200);
 await checkPublicLibrary(path=>request(path));
 await checkEnabledBoundary((path,headers)=>request(path,{headers:{"x-forwarded-proto":"https",...headers}}),{client:process.env.WORKOS_CLIENT_ID,callback:process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI},{recovery:true});
 // Exercise real built Server Action references, not invented IDs. These
 // probes must be rejected before any action or provider call is dispatched.
 const manifest=JSON.parse(await readFile(new URL("../.next/server/server-reference-manifest.json",import.meta.url),"utf8"));
 const actionIds=Object.keys(manifest.node??{});
 assert.ok(actionIds.length>0,"no built account actions found");
 for(const path of ["/","/applications","/account-help","/sign-in","/callback","/sign-in-error","/healthz","/unknown"]){
  const forged=await request(path,{headers:{"x-workos-session":"forged-fixture","x-workos-middleware":"true","x-url":"https://hub.example.test/account"}});
  assert.equal(forged.status,400,"off-account reserved header must be denied: "+path);
  assert.match(forged.headers.get("cache-control")??"",/no-store/i);
  assert.ok(!forged.headers.has("set-cookie")&&!forged.headers.has("location"));
  for(const actionId of actionIds){
   const post=await request(path,{method:"POST",headers:{"next-action":actionId,"content-type":"text/plain","origin":base},body:"[]"});
   assert.equal(post.status,405,"off-account action must be denied: "+path);
   assert.match(post.headers.get("cache-control")??"",/no-store/i);
   assert.ok(!post.headers.has("set-cookie")&&!post.headers.has("location"));
  }
  const form=new FormData();form.set("$ACTION_ID_"+actionIds[0],"");
  const post=await request(path,{method:"POST",headers:{origin:base},body:form});
  assert.equal(post.status,405,"off-account progressive form must be denied: "+path);
 }
 console.log("PASS built action ingress isolation and reserved-header rejection");
 // Exercise the actual built pages in a fresh browser only when the
 // independent, test-only browser harness is explicitly installed.
 if(process.env.SMI_HUB_BROWSER_SMOKE==="1"){
  const browser=spawn("python",["tests/browser-smoke.py",base],{stdio:"inherit",timeout:120000});
  const [code,signal]=await once(browser,"exit");
  assert.equal(signal,null,"public browser smoke interrupted");
  assert.equal(code,0,"public browser smoke failed");
 }

}finally{
 child.kill("SIGTERM");if(child.exitCode===null)await once(child,"exit");
}
