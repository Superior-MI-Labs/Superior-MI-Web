import test from "node:test";import assert from "node:assert/strict";
import {spawn} from "node:child_process";import {createServer} from "node:net";import {once} from "node:events";
test("bootstrap serves health only, never login or account endpoints",async()=>{
 const socket=createServer();socket.listen(0,"127.0.0.1");await once(socket,"listening");const port=socket.address().port;await new Promise(r=>socket.close(r));
 const child=spawn(process.execPath,["scripts/start.mjs"],{env:{PATH:process.env.PATH,PORT:String(port),SMI_HUB_AUTH:"bootstrap"},stdio:"ignore"});
 try{
  let health;const base="http://127.0.0.1:"+port;
  for(let i=0;i<50;i++){if(child.exitCode!==null)throw Error("Bootstrap exited");try{health=await fetch(base+"/healthz",{signal:AbortSignal.timeout(1000)});break}catch{await new Promise(r=>setTimeout(r,100));}}
  assert.ok(health);assert.deepEqual(await health.json(),{status:"ok",mode:"bootstrap"});
  for(const path of ["/","/account","/sign-in","/sign-up","/callback?code=bogus","/unknown"]){const r=await fetch(base+path,{redirect:"manual"});assert.equal(r.status,503);assert.equal(r.headers.get("cache-control"),"no-store");assert.equal(r.headers.get("set-cookie"),null);}
 }finally{child.kill("SIGTERM");if(child.exitCode===null)await once(child,"exit");}
});
