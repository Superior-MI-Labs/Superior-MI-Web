import test from "node:test";
import assert from "node:assert/strict";
import {checkProfileService,profileServiceCheckEnabled} from "../profile-service.mjs";
const env={SMI_HUB_AUTH:"enabled",RENDER_EXTERNAL_URL:"https://superior-mi-hub.onrender.com",NEXT_PUBLIC_WORKOS_REDIRECT_URI:"https://superior-mi-hub.onrender.com/callback",WORKOS_ISSUER:"https://api.workos.com/user_management/client_environment",WORKOS_CLIENT_ID:"client_hub"};
function session(id="user_a",overrides={}){
 const claims={iss:env.WORKOS_ISSUER,client_id:env.WORKOS_CLIENT_ID,sub:id,...overrides};
 return {user:{id},accessToken:"fixture."+Buffer.from(JSON.stringify(claims)).toString("base64url")+".fixture",refreshToken:"must-not-send"};
}
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"content-type":"application/json"}});
test("stage and account binding deny before network",async()=>{
 let calls=0;const network=()=>{calls++;throw Error("unexpected")};
 for(const change of [{SMI_HUB_AUTH:"bootstrap"},{RENDER_EXTERNAL_URL:"https://elsewhere.example"},{NEXT_PUBLIC_WORKOS_REDIRECT_URI:"https://elsewhere.example/callback"},{RENDER_EXTERNAL_URL:undefined}]){
  assert.equal(profileServiceCheckEnabled({...env,...change}),false);
  assert.equal(await checkProfileService(session(),{...env,...change},network),"disabled");
 }
 for(const s of [null,{},session("user_a",{sub:"user_b"}),session("user_a",{client_id:"client_other"}),session("user_a",{iss:"https://wrong.example"}),{...session(),impersonator:{}}]){
  assert.equal(await checkProfileService(s,env,network),"session_rejected");
 }
 assert.equal(calls,0);
});
test("fixed provider request, current subject match, only finite receipt returned",async()=>{
 const a=session(),b=session("user_b");let calls=0;
 const request=async(url,opts)=>{
  calls++;
  assert.equal(url,"https://api.workos.com/_widgets/UserProfile/me");
  assert.equal(opts.method,"GET");assert.equal(opts.redirect,"error");assert.equal(opts.cache,"no-store");
  assert.deepEqual(Object.keys(opts.headers).sort(),["Accept","Authorization"]);
  assert.equal(opts.headers.Authorization,"Bearer "+(calls===1?a:b).accessToken);
  assert.ok(opts.signal instanceof AbortSignal);assert.equal(opts.body,undefined);
  return response({id:"user_a",email:"private@example.test",extra:"must not return"});
 };
 assert.equal(await checkProfileService(a,env,request),"matched");
 assert.equal(await checkProfileService(b,env,request),"subject_mismatch");
 assert.equal(calls,2);
});
test("provider rejection, bad shape, body limits and exceptions cannot succeed",async()=>{
 for(const code of [401,403,429,500,302])assert.equal(await checkProfileService(session(),env,async()=>response({private:"ignore"},code)),code===401||code===403?"provider_rejected":"unavailable");
 for(const body of [null,{}, {id:"user_a"}, {id:"user_a",email:7}])assert.equal(await checkProfileService(session(),env,async()=>response(body)),"unavailable");
 assert.equal(await checkProfileService(session(),env,async()=>new Response("{bad")),"unavailable");
 assert.equal(await checkProfileService(session(),env,async()=>response({id:"user_a",email:"x".repeat(33000)})),"unavailable");
 assert.equal(await checkProfileService(session(),env,async()=>new Response("{}",{headers:{"content-length":"99999"}})),"unavailable");
 assert.equal(await checkProfileService(session(),env,async()=>{throw Error("sensitive diagnostic");}),"unavailable");
});
