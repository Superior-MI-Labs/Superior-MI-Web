import assert from "node:assert/strict";
import {checkEnabledBoundary} from "./auth-boundary.mjs";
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
 const html=await landing.text();
 assert.match(html,/Superior MI/);
 assert.match(html,/Application library/);
 for(const slug of ["Superior-MI-Icon-Atlas","Atlas-Worlds","Backyard-Theorists","Interactive-Tabletop","Superior-MI-Studio","Browser-Extension","OpenAI-Plugin"]){
  assert.ok(html.includes("https://superior-mi-labs.github.io/"+slug+"/"),"missing public launch destination "+slug);
 }
 assert.ok(!html.includes("hub.account"),"private registry node leaked into public library");
 await checkEnabledBoundary((path,headers)=>request(path,{headers:{"x-forwarded-proto":"https",...headers}}),{client:process.env.WORKOS_CLIENT_ID,callback:process.env.NEXT_PUBLIC_WORKOS_REDIRECT_URI},{recovery:true});
}finally{
 child.kill("SIGTERM");if(child.exitCode===null)await once(child,"exit");
}
