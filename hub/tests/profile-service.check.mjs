import test from "node:test";
import assert from "node:assert/strict";
import {checkProfileService,profileServiceCheckEnabled,profileEditingEnabled,profileEditBinding,validateProfileNames,updateProfileNames,authenticationCheckBinding,checkAuthenticationMethods,recentAuthenticationStatus,prepareFreshSignIn,checkPasswordContract} from "../profile-service.mjs";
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

const editEnv={...env,SMI_HUB_PROFILE_EDITING:"enabled"};
const editSession=(id="user_a",sid="session_a")=>({...session(id),user:{id,firstName:"Old",lastName:"Person"},sessionId:sid});
function names(first="Alex",last="Person"){const form=new FormData();form.set("firstName",first);form.set("lastName",last);return form;}
test("name editor disabled by default and rejects stale forms, invalid data and mismatched session before provider call",async()=>{
 const a=editSession(),binding=profileEditBinding(a,editEnv);
 assert.match(binding,/^[a-f0-9]{64}$/);assert.equal(profileEditingEnabled(env),false);assert.equal(profileEditBinding(a,env),null);
 let calls=0;const fail=()=>{calls++;throw Error("unexpected")};
 assert.equal(await updateProfileNames(a,binding,names(),env,fail),"disabled");
 assert.equal(await updateProfileNames(editSession("user_b"),binding,names(),editEnv,fail),"stale_form");
 assert.equal(await updateProfileNames(editSession("user_a","session_b"),binding,names(),editEnv,fail),"stale_form");
 assert.equal(await updateProfileNames({...a,sessionId:undefined},binding,names(),editEnv,fail),"session_rejected");
 assert.equal(await updateProfileNames(a,binding,names(" ",""),editEnv,fail),"invalid_names");
 assert.equal(await updateProfileNames(a,binding,names("x".repeat(101)),editEnv,fail),"invalid_names");
 assert.equal(await updateProfileNames(a,binding,names("A\nB"),editEnv,fail),"invalid_names");
 const duplicate=names();duplicate.append("firstName","duplicate");assert.equal(validateProfileNames(duplicate),null);
 assert.equal(calls,0);
});
test("provider preflight matches subject; update is strictly name-only; verified receipt needed",async()=>{
 const a=editSession(),binding=profileEditBinding(a,editEnv),form=names(" Alex ","Person");form.set("email","forbidden@example.test");form.set("userId","user_b");
 const calls=[];
 const request=async(url,opts)=>{
  calls.push(opts.method);assert.equal(url,"https://api.workos.com/_widgets/UserProfile/me");
  assert.equal(opts.headers.Authorization,"Bearer "+a.accessToken);assert.equal(opts.redirect,"error");
  if(opts.method==="GET")return response({id:"user_a",email:"a@example.test",firstName:"Old",lastName:"Person",oauthProfiles:null});
  assert.deepEqual(JSON.parse(opts.body),{firstName:"Alex",lastName:"Person"});
  return response({id:"user_a",email:"a@example.test",firstName:"Alex",lastName:"Person"});
 };
 assert.equal(await updateProfileNames(a,binding,form,editEnv,request),"saved");assert.deepEqual(calls,["GET","POST"]);
 const wrong=async(_u,opts)=>{assert.equal(opts.method,"GET");return response({id:"user_b",email:"b@example.test"})};
 assert.equal(await updateProfileNames(a,binding,form,editEnv,wrong),"subject_mismatch");
 const noOp=async(_u,opts)=>{assert.equal(opts.method,"GET");return response({id:"user_a",email:"a@example.test",firstName:"Alex",lastName:"Person"})};
 assert.equal(await updateProfileNames(a,binding,form,editEnv,noOp),"saved");
 for(const bad of [()=>response({id:"user_b",email:"b@example.test",firstName:"Alex",lastName:"Person"}),()=>response({id:"user_a",email:"a@example.test",firstName:"Old",lastName:"Person"}),()=>response({},500),()=>{throw Error("lost response")} ]){
  assert.equal(await updateProfileNames(a,binding,form,editEnv,async(_u,o)=>o.method==="GET"?response({id:"user_a",email:"a@example.test",firstName:"Old",lastName:"Person",oauthProfiles:null}):bad()),"write_uncertain");
 }
});

test("linked social or unknown source and stale provider profile deny name write",async()=>{
 const a=editSession(),binding=profileEditBinding(a,editEnv);
 const before={id:"user_a",email:"a@example.test",firstName:"Old",lastName:"Person"};
 for(const [profile,status] of [
  [{...before,oauthProfiles:{GoogleOAuth:{id:"provider-fixture"}}},"provider_managed"],
  [{...before,oauthProfiles:{FutureProvider:{id:"provider-fixture"}}},"provider_managed"],
  [before,"identity_source_unknown"],
  [{...before,oauthProfiles:[]},"identity_source_unknown"],
  [{...before,oauthProfiles:null,firstName:"Newer"},"stale_profile"]
 ]){
  let count=0;
  assert.equal(await updateProfileNames(a,binding,names(),editEnv,async(_u,o)=>{count++;assert.equal(o.method,"GET");return response(profile);}),status);
  assert.equal(count,1);
 }
 const newer={...a,user:{...a.user,firstName:"Newer"}};
 assert.notEqual(profileEditBinding(newer,editEnv),binding);
 assert.equal(profileEditBinding(newer,editEnv,false),profileEditBinding(a,editEnv,false));
 assert.equal(await updateProfileNames(newer,binding,names(),editEnv,()=>{throw Error("unexpected network");}),"stale_form");
});

const selfProfile=(id="user_a")=>({id,email:"private@example.test",oauthProfiles:{GoogleOAuth:{id:"provider-secret",email:"private@gmail.test",lastLoginAt:"private-date"}}});
const authInfo={data:{verificationMethods:{Password:{provider:"Password",isSetUp:false,isCurrentSession:false,lastUsed:"private-date"},Passkey:{provider:"Passkey",isSetUp:true,isCurrentSession:false,passKeys:[{id:"private-factor"}]},Mfa:{provider:"MFA",isSetUp:true}},passwordSettings:{private:"policy"}}};
const passwordInfo={data:{me:{id:"user_a",emailVerified:true,passwordSet:false},authenticationSettings:{passwordAuthEnabled:true}}};
const sessionFlags=Object.fromEntries(["usedPasswordAuth","usedPasskeyAuth","usedGoogleOauth","usedAppleOauth","usedGithubOauth","usedMicrosoftOauth","usedBitbucketOauth","usedGitLabOauth","usedLinkedInOauth","usedSlackOauth","usedXeroOauth","usedSsoAuth","usedMagicAuth","usedImpersonation"].map(k=>[k,false]));
const currentRow={...sessionFlags,id:"session_a",userlandUserId:"user_a",usedGoogleOauth:true,ipAddress:"private-ip",userAgent:"private-agent",currentLocation:{cityName:"private-city"},state:{tag:"active"},createdAt:"private-date"};
const sessionInfo={data:[currentRow,{...currentRow,id:"other-session",usedGoogleOauth:false,usedPasswordAuth:true}]};
test("inventory uses current session and only fixed self reads, returns finite states",async()=>{
 const a=editSession(),binding=authenticationCheckBinding(a,env),calls=[];
 assert.ok(binding);assert.equal(profileEditingEnabled(env),false);
 const request=async(url,opts)=>{
  calls.push(url);assert.equal(opts.method,url.endsWith("/graphql")?"POST":"GET");assert.equal(opts.headers.Authorization,"Bearer "+a.accessToken);assert.equal(opts.redirect,"error");assert.equal(opts.cache,"no-store");
  if(url.endsWith("/graphql")){assert.deepEqual(JSON.parse(opts.body),{query:"query HubSecurityInventory { me { id emailVerified passwordSet } authenticationSettings { passwordAuthEnabled mfaEnabled mfaRequired passkeyAuthEnabled } }",operationName:"HubSecurityInventory"});return response(passwordInfo);}
  assert.equal(opts.body,undefined);return response(url.endsWith("/me")?selfProfile():url.endsWith("/sessions")?sessionInfo:authInfo);
 };
 const result=await checkAuthenticationMethods(a,binding,env,request);
 assert.deepEqual(calls,["https://api.workos.com/_widgets/UserProfile/me","https://api.workos.com/_widgets/UserProfile/authentication-information","https://api.workos.com/_widgets/UserProfile/sessions","https://api.workos.com/client/graphql"]);
 assert.deepEqual(result,{status:"matched",securityStatus:"reported",snapshot:{social:{google:"linked",apple:"not_reported",github:"not_reported",microsoft:"not_reported"},otherSocial:"not_reported",password:"not_configured",passkey:"configured",mfa:"configured"},currentSession:{status:"reported",methods:["google"]},sessions:{status:"reported",count:2,items:[{current:true,status:"reported",methods:["google"]},{current:false,status:"reported",methods:["password"]}],truncated:false},password:{status:"matched",emailVerified:true,passwordSet:false,passwordAuthEnabled:true,factorPolicy:{mfaEnabled:"unknown",mfaRequired:"unknown",passkeyEnabled:"unknown"}}});
 assert.doesNotMatch(JSON.stringify(result),/private|provider-secret|user_a|passKeys|session_a|other-session/);
});
test("inventory rejects disabled/stale/foreign sessions and provider subject mismatch before second read",async()=>{
 const a=editSession(),binding=authenticationCheckBinding(a,env);let count=0;
 const fail=()=>{count++;throw Error("unexpected");};
 assert.deepEqual(await checkAuthenticationMethods(a,binding,{...env,SMI_HUB_AUTH:"bootstrap"},fail),{status:"disabled"});
 assert.deepEqual(await checkAuthenticationMethods(editSession("user_b"),binding,env,fail),{status:"stale_form"});
 assert.deepEqual(await checkAuthenticationMethods(editSession("user_a","session_b"),binding,env,fail),{status:"stale_form"});
 assert.deepEqual(await checkAuthenticationMethods({...a,impersonator:{}},binding,env,fail),{status:"session_rejected"});
 assert.equal(count,0);
 assert.deepEqual(await checkAuthenticationMethods(a,binding,env,async(_url,opts)=>{count++;assert.equal(opts.method,"GET");return response(selfProfile("user_b"));}),{status:"subject_mismatch"});assert.equal(count,1);
});
test("partial and malformed information stays unknown; denial does not imply no credentials",async()=>{
 const a=editSession(),binding=authenticationCheckBinding(a,env);
 const check=(p,s)=>checkAuthenticationMethods(a,binding,env,async(url)=>url.endsWith("/me")?response(p):s());
 const denied=await check(selfProfile(),()=>response({},403));
 assert.equal(denied.status,"matched");assert.equal(denied.securityStatus,"provider_rejected");assert.equal(denied.snapshot.password,"unknown");assert.equal(denied.snapshot.social.google,"linked");
 const bad=await check({id:"user_a",email:"x"},()=>response({data:{verificationMethods:{Password:{provider:"Password",isSetUp:"false"},Passkey:{provider:"Passkey",isSetUp:true,passKeys:[]},Mfa:null}}}));
 assert.equal(bad.securityStatus,"partial");assert.equal(bad.snapshot.social.google,"unknown");assert.equal(bad.snapshot.password,"unknown");assert.equal(bad.snapshot.passkey,"unknown");assert.equal(bad.snapshot.mfa,"not_reported");
 const future=await check({...selfProfile(),oauthProfiles:{NewProvider:{id:"future-secret"},GoogleOAuth:{email:"invalid"}}},()=>response(authInfo));
 assert.equal(future.snapshot.otherSocial,"unknown");assert.equal(future.snapshot.social.google,"unknown");assert.equal(future.securityStatus,"partial");
 const oversized=await check(selfProfile(),()=>response({data:"x".repeat(33000)}));
 assert.equal(oversized.securityStatus,"unavailable");assert.equal(oversized.snapshot.passkey,"unknown");
});

test("session evidence selects exact current session only and fails closed on ambiguous or foreign records",async()=>{
 const a=editSession(),binding=authenticationCheckBinding(a,env);
 const check=async(payload,status=200)=>(await checkAuthenticationMethods(a,binding,env,async(url)=>url.endsWith("/me")?response(selfProfile()):url.endsWith("/sessions")?response(payload,status):url.endsWith("/graphql")?response(passwordInfo):response(authInfo)));
 assert.deepEqual((await check(sessionInfo)).currentSession,{status:"reported",methods:["google"]});
 assert.deepEqual((await check({data:[{...currentRow,usedGoogleOauth:false,usedPasswordAuth:true}]})).currentSession,{status:"reported",methods:["password"]});
 assert.deepEqual((await check({data:[{...currentRow,id:"other-session"}]})).currentSession,{status:"not_reported"});
 assert.deepEqual((await check({data:[currentRow,currentRow]})).currentSession,{status:"unavailable"});
 assert.deepEqual(await check({data:[currentRow,{...currentRow,id:"foreign-session",userlandUserId:"user_b"}]}),{status:"subject_mismatch"});
 assert.deepEqual((await check({data:[{...currentRow,usedImpersonation:true}]})).currentSession,{status:"unknown"});
 assert.deepEqual((await check({data:[{...currentRow,usedPasswordAuth:undefined}]})).currentSession,{status:"unknown"});
 assert.deepEqual((await check({data:[{...currentRow,usedGoogleOauth:false}]})).currentSession,{status:"unknown"});
 assert.deepEqual((await check({data:[{...currentRow,userlandUserId:undefined}]})).currentSession,{status:"unavailable"});
 assert.deepEqual((await check({},403)).currentSession,{status:"provider_rejected"});
 assert.deepEqual((await check({data:"x".repeat(33000)})).currentSession,{status:"unavailable"});
});

test("recent authentication accepts only finite bound SDK freshness evidence",async()=>{
 const a=editSession(),binding=authenticationCheckBinding(a,env),now=()=>1800000000123;
 let calls=0;
 const check=(time,isStale=false)=>async(options)=>{calls++;assert.deepEqual(options,{maxAge:300});return {authenticatedAt:time,isStale};};
 const fresh=new Date(1800000000000);
 assert.equal(await recentAuthenticationStatus(a,binding,check(fresh),env,now),"recent");
 assert.equal(await recentAuthenticationStatus(a,binding,check(new Date(1799999700000)),env,now),"recent");
 assert.equal(await recentAuthenticationStatus(a,binding,check(new Date(1799999699000)),env,now),"stale");
 assert.equal(await recentAuthenticationStatus(a,binding,check(fresh,true),env,now),"stale");
 for(const time of [null,undefined,"1800000000000",new Date(NaN),new Date(0),new Date(1800000001000),new Date(1800000000001)])assert.equal(await recentAuthenticationStatus(a,binding,check(time),env,now),"unknown");
 const previous=calls;
 assert.equal(await recentAuthenticationStatus(editSession("user_b"),binding,check(fresh),env,now),"stale_form");
 assert.equal(await recentAuthenticationStatus({...a,impersonator:{}},binding,check(fresh),env,now),"session_rejected");
 assert.equal(await recentAuthenticationStatus(a,binding,check(fresh),{...env,SMI_HUB_AUTH:"bootstrap"},now),"disabled");
 assert.equal(calls,previous);
 assert.equal(await recentAuthenticationStatus(a,binding,async()=>{throw Error("private");},env,now),"unavailable");
});
test("fresh sign-in uses only fixed hosted SDK initiation and exact max_age zero",async()=>{
 const a=editSession(),binding=authenticationCheckBinding(a,env);
 const url="https://api.workos.com/user_management/authorize?"+new URLSearchParams({client_id:env.WORKOS_CLIENT_ID,redirect_uri:env.NEXT_PUBLIC_WORKOS_REDIRECT_URI,response_type:"code",provider:"authkit",screen_hint:"sign-in",max_age:"0",code_challenge_method:"S256",state:"fixture",code_challenge:"fixture"});
 let calls=0;const start=async(options)=>{calls++;assert.deepEqual(options,{maxAge:0,returnTo:"/account",redirectUri:env.NEXT_PUBLIC_WORKOS_REDIRECT_URI});return url;};
 assert.deepEqual(await prepareFreshSignIn(a,binding,start,env),{status:"redirect",url});
 assert.deepEqual(await prepareFreshSignIn(editSession("user_b"),binding,start,env),{status:"stale_form"});
 assert.deepEqual(await prepareFreshSignIn(editSession("user_a","other"),binding,start,env),{status:"stale_form"});
 assert.deepEqual(await prepareFreshSignIn(a,binding,start,{...env,SMI_HUB_AUTH:"bootstrap"}),{status:"disabled"});
 assert.equal(calls,1);
 for(const bad of [url.replace("max_age=0","max_age=300"),url+"&max_age=0",url.replace("api.workos.com","evil.example"),url.replace("code_challenge_method=S256","code_challenge_method=plain"),url.replace("screen_hint=sign-in","screen_hint=sign-up")])assert.deepEqual(await prepareFreshSignIn(a,binding,async()=>bad,env),{status:"unavailable"});
 assert.deepEqual(await prepareFreshSignIn(a,binding,async()=>{throw Error("private");},env),{status:"unavailable"});
});

test("public password contract uses one fixed self query and finite results",async()=>{
 const a=editSession(),binding=authenticationCheckBinding(a,env);
 let calls=0;
 const request=async(url,opts)=>{
  calls++;
  assert.equal(url,"https://api.workos.com/client/graphql");
  assert.equal(opts.method,"POST");
  assert.equal(opts.redirect,"error");
  assert.equal(opts.cache,"no-store");
  assert.equal(opts.headers.Authorization,"Bearer "+a.accessToken);
  assert.equal(opts.headers["Content-Type"],"application/json");
  assert.deepEqual(JSON.parse(opts.body),{query:"query HubPasswordContract { me { id emailVerified passwordSet } authenticationSettings { passwordAuthEnabled } }",operationName:"HubPasswordContract"});
  return response({data:{me:{id:"user_a",emailVerified:true,passwordSet:false,email:"private",password:"private"},authenticationSettings:{passwordAuthEnabled:true,extra:"private"}},extensions:{private:"private"}});
 };
 assert.deepEqual(await checkPasswordContract(a,binding,env,request),{status:"matched",emailVerified:true,passwordSet:false,passwordAuthEnabled:true});
 assert.equal(calls,1);
 assert.deepEqual(await checkPasswordContract(editSession("user_b"),binding,env,request),{status:"stale_form"});
 assert.deepEqual(await checkPasswordContract(editSession("user_a","other"),binding,env,request),{status:"stale_form"});
 assert.deepEqual(await checkPasswordContract({...a,impersonator:{}},binding,env,request),{status:"session_rejected"});
 assert.deepEqual(await checkPasswordContract(a,binding,{...env,SMI_HUB_AUTH:"bootstrap"},request),{status:"disabled"});
 assert.equal(calls,1);
});
test("password contract rejects partial errors, wrong subject, malformed booleans and provider denial",async()=>{
 const a=editSession(),binding=authenticationCheckBinding(a,env);
 const good={data:{me:{id:"user_a",emailVerified:true,passwordSet:false},authenticationSettings:{passwordAuthEnabled:true}}};
 const check=(body,status=200)=>checkPasswordContract(a,binding,env,async()=>response(body,status));
 for(const errors of [[{message:"private provider detail"}],null,"invalid",{}])assert.deepEqual(await check({...good,errors}),{status:"query_rejected"});
 assert.deepEqual(await check({data:{...good.data,me:{...good.data.me,id:"user_b"}}}),{status:"subject_mismatch"});
 assert.deepEqual(await check({data:{...good.data,me:{...good.data.me,passwordSet:"false"}}}),{status:"partial"});
 assert.deepEqual(await check({data:{me:good.data.me}}),{status:"partial"});
 assert.deepEqual(await check({data:{me:null}}),{status:"unavailable"});
 for(const status of [401,403])assert.deepEqual(await check({},status),{status:"provider_rejected"});
 for(const status of [429,500,302])assert.deepEqual(await check({},status),{status:"unavailable"});
 assert.deepEqual(await check({data:"x".repeat(33000)}),{status:"unavailable"});
 assert.deepEqual(await checkPasswordContract(a,binding,env,async()=>{throw Error("secret");}),{status:"unavailable"});
});

test("combined inventory uses public password source only; no fallback, mismatch fails closed",async()=>{
 const a=editSession(),binding=authenticationCheckBinding(a,env);
 const check=async(payload,status=200)=>checkAuthenticationMethods(a,binding,env,async(url)=>url.endsWith("/me")?response(selfProfile()):url.endsWith("/sessions")?response(sessionInfo):url.endsWith("/graphql")?response(payload,status):response(authInfo));
 const configured=await check({data:{...passwordInfo.data,me:{...passwordInfo.data.me,passwordSet:true}}});
 assert.equal(configured.snapshot.password,"configured");
 assert.equal(configured.password.passwordSet,true);
 const denied=await check({},403);
 assert.equal(denied.snapshot.password,"unknown");
 assert.deepEqual(denied.password,{status:"provider_rejected"});
 assert.equal(denied.snapshot.passkey,"configured");
 assert.equal(denied.securityStatus,"partial");
 const wrong=await check({data:{...passwordInfo.data,me:{...passwordInfo.data.me,id:"user_b"}}});
 assert.deepEqual(wrong,{status:"subject_mismatch"});
 const malformed=await check({data:{...passwordInfo.data,me:{...passwordInfo.data.me,passwordSet:"false"}}});
 assert.equal(malformed.snapshot.password,"unknown");
 assert.deepEqual(malformed.password,{status:"partial"});
});

test("session overview reuses existing read and projects only bounded method evidence",async()=>{
 const a=editSession(),binding=authenticationCheckBinding(a,env);
 const check=async(data,status=200)=>checkAuthenticationMethods(a,binding,env,async(url)=>url.endsWith("/me")?response(selfProfile()):url.endsWith("/sessions")?response(data,status):url.endsWith("/graphql")?response(passwordInfo):response(authInfo));
 const other={...currentRow,id:"other-secret",usedGoogleOauth:false,usedPasswordAuth:true};
 const result=await check({data:[other,currentRow]});
 assert.deepEqual(result.sessions,{status:"reported",count:2,items:[{current:true,status:"reported",methods:["google"]},{current:false,status:"reported",methods:["password"]}],truncated:false});
 assert.doesNotMatch(JSON.stringify(result.sessions),/private|other-secret|session_a|user_a/);
 const many=await check({data:[...Array.from({length:21},(_,i)=>({...other,id:"s_"+i})),currentRow]});
 assert.equal(many.sessions.count,22);assert.equal(many.sessions.items.length,20);assert.equal(many.sessions.items[0].current,true);assert.equal(many.sessions.truncated,true);
 assert.deepEqual((await check({data:[]})).sessions,{status:"reported",count:0,items:[],truncated:false});
 assert.deepEqual((await check({data:[other]})).currentSession,{status:"not_reported"});
 assert.deepEqual((await check({data:[other,other]})).sessions,{status:"unavailable"});
 assert.deepEqual((await check({data:[{...other,usedImpersonation:true}]})).sessions.items,[{current:false,status:"unknown"}]);
 assert.deepEqual((await check({},403)).sessions,{status:"provider_rejected"});
 assert.deepEqual(await check({data:[{...other,userlandUserId:"user_b"}]}),{status:"subject_mismatch"});
});

test("environment factor policy is projected independently of personal enrollment",async()=>{
 const a=editSession(),binding=authenticationCheckBinding(a,env);
 const check=async(settings)=>checkAuthenticationMethods(a,binding,env,async(url)=>url.endsWith("/me")?response(selfProfile()):url.endsWith("/sessions")?response(sessionInfo):url.endsWith("/graphql")?response({data:{me:passwordInfo.data.me,authenticationSettings:settings}}):response(authInfo));
 const known=await check({passwordAuthEnabled:true,mfaEnabled:false,mfaRequired:false,passkeyAuthEnabled:true,extra:"private"});
 assert.deepEqual(known.password.factorPolicy,{mfaEnabled:"no",mfaRequired:"no",passkeyEnabled:"yes"});
 assert.equal(known.snapshot.mfa,"configured");assert.equal(known.snapshot.passkey,"configured");
 assert.doesNotMatch(JSON.stringify(known.password),/private/);
 const partial=await check({passwordAuthEnabled:true,mfaEnabled:"false",mfaRequired:null,passkeyAuthEnabled:false});
 assert.deepEqual(partial.password.factorPolicy,{mfaEnabled:"unknown",mfaRequired:"unknown",passkeyEnabled:"no"});
 const denied=await check({mfaEnabled:true,mfaRequired:true,passkeyAuthEnabled:true});
 assert.deepEqual(denied.password,{status:"partial"});
});
