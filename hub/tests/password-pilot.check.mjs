import test from "node:test";
import assert from "node:assert/strict";
import {passwordPilotBinding,beginPasswordPilot,completePasswordPilot,authenticationCheckBinding} from "../profile-service.mjs";
const epoch=1800000000000,now=()=>epoch;
const env={SMI_HUB_AUTH:"enabled",RENDER_EXTERNAL_URL:"https://superior-mi-hub.onrender.com",NEXT_PUBLIC_WORKOS_REDIRECT_URI:"https://superior-mi-hub.onrender.com/callback",WORKOS_ISSUER:"https://api.workos.com/user_management/client_environment",WORKOS_CLIENT_ID:"client_hub",WORKOS_COOKIE_PASSWORD:"fixture-cookie-secret-not-real-0123456789",SMI_HUB_PASSWORD_PILOT:"enabled",SMI_HUB_PASSWORD_PILOT_SUBJECT:"user_a",SMI_HUB_PASSWORD_PILOT_UNTIL:new Date(epoch+3600000).toISOString()};
function session(id="user_a",sid="session_a"){
 const claims={iss:env.WORKOS_ISSUER,client_id:env.WORKOS_CLIENT_ID,sub:id};
 return {user:{id},sessionId:sid,accessToken:"fixture."+Buffer.from(JSON.stringify(claims)).toString("base64url")+".fixture"};
}
const fresh=async()=>({authenticatedAt:new Date(epoch-1000),isStale:false});
const stale=async()=>({authenticatedAt:new Date(epoch-301000),isStale:true});
const response=(body,status=200)=>new Response(JSON.stringify(body),{status});
const graph="https://api.workos.com/client/graphql",root="https://api.workos.com/_widgets/UserProfile/";
const config=(passwordSet=false,id="user_a",emailVerified=true,passwordAuthEnabled=true)=>({data:{me:{id,passwordSet,emailVerified},authenticationSettings:{passwordAuthEnabled}}});
const challenge={type:"EmailVerification",authenticationChallenge:"challenge_fixture"};
const proof={elevatedAccessToken:"fixture-elevated-token",expiresAt:new Date(epoch+300000).toISOString()};
const form=(password="fixture password ",confirm=password,code="123456")=>{const f=new FormData();f.set("password",password);f.set("confirm",confirm);f.set("code",code);return f;};
const a=session(),binding=passwordPilotBinding(a,env,epoch);
assert.ok(binding);
async function issue(){
 return beginPasswordPilot(a,binding,undefined,fresh,env,async(url)=>response(url===graph?config():challenge),now);
}
test("pilot default-off, exact disposable subject, fresh bound session, bounded window",async()=>{
 let calls=0;const no=async()=>{calls++;throw Error("unexpected");};
 for(const e of [{...env,SMI_HUB_PASSWORD_PILOT:undefined},{...env,SMI_HUB_PASSWORD_PILOT_SUBJECT:undefined},{...env,SMI_HUB_PASSWORD_PILOT_UNTIL:new Date(epoch).toISOString()},{...env,SMI_HUB_PASSWORD_PILOT_UNTIL:new Date(epoch+7200001).toISOString()},{...env,RENDER_EXTERNAL_URL:"https://elsewhere.example"},{...env,WORKOS_COOKIE_PASSWORD:"short"}]){
  assert.equal(passwordPilotBinding(a,e,epoch),null);
  assert.deepEqual(await beginPasswordPilot(a,binding,undefined,fresh,e,no,now),{status:"disabled"});
  assert.equal(await completePasswordPilot(a,binding,undefined,form(),fresh,e,no,now),"disabled");
 }
 assert.deepEqual(await beginPasswordPilot(session("user_b"),binding,undefined,fresh,env,no,now),{status:"disabled"});
 assert.deepEqual(await beginPasswordPilot(session("user_a","session_b"),binding,undefined,fresh,env,no,now),{status:"stale_form"});
 assert.deepEqual(await beginPasswordPilot(a,binding,undefined,stale,env,no,now),{status:"reauthenticate"});
 assert.equal(calls,0);
});
test("challenge only after provider preflight, one fixed send and signed short-lived correlation",async()=>{
 const calls=[];
 const sent=await beginPasswordPilot(a,binding,undefined,fresh,env,async(url,o)=>{
  calls.push(url);assert.equal(o.method,"POST");assert.equal(o.headers.Authorization,"Bearer "+a.accessToken);assert.equal(o.redirect,"error");assert.equal(o.cache,"no-store");
  if(url===graph)return response(config());
  assert.equal(url,root+"send-verification");assert.equal(o.body,undefined);assert.equal(o.headers["x-elevated-access-token"],undefined);
  return response(challenge);
 },now);
 assert.equal(sent.status,"challenge_sent");assert.deepEqual(calls,[graph,root+"send-verification"]);
 assert.match(sent.challengeCookie,/^[A-Za-z0-9_-]+\.[a-f0-9]{64}$/);
 assert.doesNotMatch(sent.challengeCookie,/fixture-elevated-token|123456|user_a/);
 const no=()=>{throw Error("unexpected");};
 assert.deepEqual(await beginPasswordPilot(a,binding,sent.challengeCookie,fresh,env,no,now),{status:"challenge_pending"});
 for(const [data,status] of [[config(true),"already_configured"],[config(false,"user_b"),"subject_mismatch"],[config(false,"user_a",false),"not_eligible"],[config(false,"user_a",true,false),"not_eligible"]]){
  let n=0;assert.deepEqual(await beginPasswordPilot(a,binding,undefined,fresh,env,async(url)=>{n++;assert.equal(url,graph);return response(data);},now),{status});assert.equal(n,1);
 }
});
test("invalid, tampered, expired and cross-session challenges cannot reach verification",async()=>{
 const sent=await issue();let calls=0;const no=()=>{calls++;throw Error("unexpected");};
 for(const cookie of [undefined,"garbage",sent.challengeCookie.slice(0,-1)+(sent.challengeCookie.endsWith("a")?"b":"a")]){
  assert.equal(await completePasswordPilot(a,binding,cookie,form(),fresh,env,no,now),"challenge_required");
 }
 assert.equal(await completePasswordPilot(a,binding,sent.challengeCookie,form(),fresh,env,no,()=>epoch+300001),"challenge_required");
 const b=session("user_a","other");
 assert.equal(await completePasswordPilot(b,passwordPilotBinding(b,env,epoch),sent.challengeCookie,form(),fresh,env,no,now),"challenge_required");
 assert.equal(await completePasswordPilot(a,binding,sent.challengeCookie,form("x","y"),fresh,env,no,now),"invalid_input");
 const duplicate=form();duplicate.append("password","duplicate");
 assert.equal(await completePasswordPilot(a,binding,sent.challengeCookie,duplicate,fresh,env,no,now),"invalid_input");
 assert.equal(calls,0);
});
test("same request verifies then creates once with provider elevated header and confirms result",async()=>{
 const sent=await issue(),calls=[];
 const result=await completePasswordPilot(a,binding,sent.challengeCookie,form(),fresh,env,async(url,o)=>{
  calls.push(url);assert.equal(o.headers.Authorization,"Bearer "+a.accessToken);assert.equal(o.method,"POST");assert.equal(o.redirect,"error");assert.equal(o.cache,"no-store");
  if(url===graph){assert.equal(o.headers["x-elevated-access-token"],undefined);return response(config(calls.length===4));}
  if(url===root+"verify"){assert.deepEqual(JSON.parse(o.body),{code:"123456",authenticationChallengeId:"challenge_fixture"});assert.equal(o.headers["x-elevated-access-token"],undefined);return response(proof);}
  assert.equal(url,root+"create-password");assert.deepEqual(JSON.parse(o.body),{password:"fixture password "});assert.equal(o.headers["x-elevated-access-token"],proof.elevatedAccessToken);return response({success:true},201);
 },now);
 assert.equal(result,"created");assert.deepEqual(calls,[graph,root+"verify",root+"create-password",graph]);
});
test("bad proof, rejection, unknown write and postflight uncertainty never auto-retry",async()=>{
 const sent=await issue();
 for(const [bad,status] of [[response({},403),"verification_rejected"],[response({...proof,expiresAt:new Date(epoch-1).toISOString()}),"verification_uncertain"],[response({...proof,elevatedAccessToken:"bad\nheader"}),"verification_uncertain"],[response({}),"verification_uncertain"]]){
  const calls=[];const result=await completePasswordPilot(a,binding,sent.challengeCookie,form(),fresh,env,async(url)=>{calls.push(url);return url===graph?response(config()):bad;},now);
  assert.equal(result,status);assert.deepEqual(calls,[graph,root+"verify"]);
 }
 for(const [reply,status] of [[()=>response({},403),"write_rejected"],[()=>response({},500),"write_uncertain"],[()=>{throw Error("lost response");},"write_uncertain"],[()=>response({success:false},201),"write_uncertain"]]){
  const calls=[];const result=await completePasswordPilot(a,binding,sent.challengeCookie,form(),fresh,env,async(url)=>{calls.push(url);return url===graph?response(config()):url===root+"verify"?response(proof):reply();},now);
  assert.equal(result,status);assert.deepEqual(calls,[graph,root+"verify",root+"create-password"]);
 }
 let reads=0;const result=await completePasswordPilot(a,binding,sent.challengeCookie,form(),fresh,env,async(url)=>url===graph?response(config(false),++reads===1?200:403):url===root+"verify"?response(proof):response({success:true},201),now);
 assert.equal(result,"created_check_needed");assert.equal(reads,2);
});

test("challenge or elevated proof expiry during the final freshness check prevents creation",async()=>{
 const sent=await issue();
 for(const elapsed of [300001,1001]){
  let time=epoch,checks=0;const calls=[];
  const check=async()=>{if(++checks===2)time+=elapsed;return {authenticatedAt:new Date(time-1000),isStale:false};};
  const result=await completePasswordPilot(a,binding,sent.challengeCookie,form(),check,env,async(url)=>{calls.push(url);return url===graph?response(config()):response({...proof,expiresAt:new Date(epoch+(elapsed===1001?1000:300000)).toISOString()});},()=>time);
  assert.equal(result,"reauthenticate");assert.deepEqual(calls,[graph,root+"verify"]);
 }
});
