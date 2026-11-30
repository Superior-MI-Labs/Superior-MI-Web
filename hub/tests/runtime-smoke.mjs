import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import {once} from "node:events";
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
 assert.match(await landing.text(),/Superior MI/);
 for(const headers of [{},{cookie:"wos-session=invalid-fixture-cookie"}]){
  const response=await request("/account",{headers});
  assert.ok([302,303,307,308].includes(response.status),"anonymous/invalid session must redirect");
  assert.equal(new URL(response.headers.get("location"),base).pathname,"/sign-in");
  assert.ok(!(await response.text()).includes("Your account"));
 }
 const callback=await request("/callback?code=invalid-fixture-code&state=invalid-fixture-state");
 assert.ok(callback.status>=400&&callback.status<600||[302,303,307,308].includes(callback.status),"unbound callback must not return success");
 assert.ok(!/wos-session=(?!;|\s|$)[^;]+/.test(callback.headers.get("set-cookie")??""),"unbound callback must not mint a session");
 console.log("PASS Hub startup, anonymous account denial, invalid cookie denial, unbound callback denial");
}finally{
 child.kill("SIGTERM");if(child.exitCode===null)await once(child,"exit");
}
