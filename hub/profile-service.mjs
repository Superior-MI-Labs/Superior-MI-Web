// Staging-only, server-side self-service. The session must
// already have been independently verified by AuthKit on this request.
import {createHash} from "node:crypto";
import {assertHubSessionBinding} from "./session-binding.mjs";
const origin="https://superior-mi-hub.onrender.com";
const endpoint="https://api.workos.com/_widgets/UserProfile/me";
const authenticationEndpoint="https://api.workos.com/_widgets/UserProfile/authentication-information";
const sessionsEndpoint="https://api.workos.com/_widgets/UserProfile/sessions";
const widgetsEndpoint="https://api.workos.com/client/graphql";
const passwordContractQuery="query HubPasswordContract { me { id emailVerified passwordSet } authenticationSettings { passwordAuthEnabled } }";
const maxBytes=32*1024;
export function profileServiceCheckEnabled(env=process.env){
 return env.SMI_HUB_AUTH==="enabled"&&env.RENDER_EXTERNAL_URL===origin&&env.NEXT_PUBLIC_WORKOS_REDIRECT_URI===origin+"/callback";
}
async function readProfile(response){
 if(!response.body)throw Error("invalid profile");
 const declared=response.headers.get("content-length");
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>maxBytes)){void response.body.cancel().catch(()=>{});throw Error("invalid profile");}
 const reader=response.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});
 let size=0,text="";
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes)throw Error("invalid profile");text+=decoder.decode(value,{stream:true});}
  text+=decoder.decode();
  return JSON.parse(text);
 }finally{void reader.cancel().catch(()=>{});}
}
// Private transport for fixed provider-owned self-service endpoints.
// No HTTP caller supplies URL, operation, headers, account ID or token.
async function requestProviderJson(session,request,target,{body,writing=false}={}){
 const posting=body!==undefined;
 const headers={Authorization:"Bearer "+session.accessToken,Accept:"application/json"};
 if(posting)headers["Content-Type"]="application/json";
 const r=await request(target,{method:posting?"POST":"GET",headers,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(3000),...(posting?{body:JSON.stringify(body)}:{})});
 if(r.status!==200){
  void r.body?.cancel().catch(()=>{});
  return {status:r.status===401||r.status===403?"provider_rejected":writing?"write_uncertain":"unavailable"};
 }
 return {status:"matched",payload:await readProfile(r)};
}
function requestSelf(session,request,target,names){
 return requestProviderJson(session,request,target,{body:names,writing:names!==undefined});
}
async function requestProfile(session,request,names){
 const result=await requestSelf(session,request,endpoint,names);
 if(result.status!=="matched")return result;
 const writing=names!==undefined,profile=result.payload;
 if(!profile||typeof profile.id!=="string"||!profile.id||typeof profile.email!=="string")return {status:writing?"write_uncertain":"unavailable"};
 if(profile.id!==session.user.id)return {status:writing?"write_uncertain":"subject_mismatch"};
 return {status:"matched",profile};
}
export async function checkProfileService(session,env=process.env,request=fetch){
 if(!profileServiceCheckEnabled(env))return "disabled";
 try{assertHubSessionBinding(session,env);}catch{return "session_rejected";}
 try{return (await requestProfile(session,request)).status;}catch{return "unavailable";}
}
// Explicit staging operator gate, intentionally off by default.
export function profileEditingEnabled(env=process.env){
 return profileServiceCheckEnabled(env)&&env.SMI_HUB_PROFILE_EDITING==="enabled";
}
// A non-authorizing form correlation value, not a credential. Binding remains
// enforced by AuthKit and the provider on every call; no raw ID leaves server.
function sessionCorrelation(session,env,purpose,fields=[]){
 if(!profileServiceCheckEnabled(env))return null;
 try{assertHubSessionBinding(session,env);}catch{return null;}
 if(typeof session.sessionId!=="string"||!session.sessionId||session.sessionId.length>256)return null;
 return createHash("sha256").update(JSON.stringify([purpose,env.WORKOS_ISSUER,env.WORKOS_CLIENT_ID,session.user.id,session.sessionId,...fields])).digest("hex");
}
export function profileEditBinding(session,env=process.env,includeNames=true){
 if(!profileEditingEnabled(env))return null;
 return sessionCorrelation(session,env,"hub-profile-edit-v1",includeNames?[session?.user?.firstName??"",session?.user?.lastName??""]:[]);
}
export function authenticationCheckBinding(session,env=process.env){
 return sessionCorrelation(session,env,"hub-authentication-check-v1");
}
export function validateProfileNames(form){
 if(!(form instanceof FormData))return null;
 const names={};
 for(const key of ["firstName","lastName"]){
  const values=form.getAll(key);
  if(values.length!==1||typeof values[0]!=="string"||values[0].length>100||/\p{Cc}/u.test(values[0]))return null;
  names[key]=values[0].trim();
 }
 if(!names.firstName&&!names.lastName)return null;
 return names;
}
function matchesNames(profile,names){
 return ["firstName","lastName"].every(key=>(profile[key]??"")===names[key]);
}
export async function updateProfileNames(session,binding,form,env=process.env,request=fetch){
 if(!profileEditingEnabled(env))return "disabled";
 const expected=profileEditBinding(session,env);
 if(!expected)return "session_rejected";
 if(binding!==expected)return "stale_form";
 const names=validateProfileNames(form);
 if(!names)return "invalid_names";
 // Read first to verify the provider agrees on the active subject. A browser
 // receipt from an earlier check is never an authorization or write grant.
 let before;
 try{before=await requestProfile(session,request);}catch{return "unavailable";}
 if(before.status!=="matched")return before.status;
 if(matchesNames(before.profile,names))return "saved";
 // WorkOS social sign-in can overwrite profile names. Never offer a durable
 // name mutation when linked OAuth identities exist or are not known.
 const linked=before.profile.oauthProfiles;
 if(linked!==null&&(!linked||typeof linked!=="object"||Array.isArray(linked)))return "identity_source_unknown";
 if(linked!==null&&Object.keys(linked).length!==0)return "provider_managed";
 // Avoid blindly overwriting changes made since this form/session was rendered.
 // This is an advisory preflight, not an atomic compare-and-swap at WorkOS.
 if(!matchesNames(before.profile,{firstName:session.user.firstName??"",lastName:session.user.lastName??""}))return "stale_profile";
 try{
  const result=await requestProfile(session,request,names);
  if(result.status!=="matched")return result.status;
  return matchesNames(result.profile,names)?"saved":"write_uncertain";
 }catch{return "write_uncertain";}
}

const record=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const oauthKeys=Object.freeze({google:"GoogleOAuth",apple:"AppleOAuth",github:"GithubOAuth",microsoft:"MicrosoftOAuth"});
function socialStatus(profiles,key){
 if(profiles===null)return "not_reported";
 if(!record(profiles))return "unknown";
 if(!Object.hasOwn(profiles,key))return "not_reported";
 const p=profiles[key];
 return record(p)&&typeof p.id==="string"&&p.id.length>0?"linked":"unknown";
}
function factorStatus(methods,key,provider){
 if(!record(methods)||!Object.hasOwn(methods,key))return "unknown";
 const value=methods[key];
 if(value===null)return "not_reported";
 if(!record(value)||value.provider!==provider||typeof value.isSetUp!=="boolean")return "unknown";
 // Passkey records can be incomplete. Never expose their IDs or counts.
 if(key==="Passkey"&&(!Array.isArray(value.passKeys)||value.isSetUp!==Boolean(value.passKeys.length)||value.passKeys.some(p=>!record(p)||typeof p.id!=="string"||!p.id)))return "unknown";
 return value.isSetUp?"configured":"not_configured";
}
// Only a finite allowlisted snapshot crosses the server/client boundary.
// Missing fields are not negative evidence. Configured does not mean usable
// after an email change, and a second factor is not a recovery credential.
function projectAuthentication(profile,auth,password){
 const social=Object.fromEntries(Object.entries(oauthKeys).map(([key,provider])=>[key,socialStatus(profile.oauthProfiles,provider)]));
 const otherSocial=record(profile.oauthProfiles)&&Object.keys(profile.oauthProfiles).some(k=>!Object.values(oauthKeys).includes(k))?"unknown":profile.oauthProfiles===null||record(profile.oauthProfiles)?"not_reported":"unknown";
 const methods=auth?.data?.verificationMethods;
 return {social,otherSocial,password:password.status==="matched"?(password.passwordSet?"configured":"not_configured"):"unknown",passkey:factorStatus(methods,"Passkey","Passkey"),mfa:factorStatus(methods,"Mfa","MFA")};
}
// Provider session records can span applications. Select only the exact SDK
// session ID, after validating every returned record's subject. Never infer
// that another session belongs to this Hub or expose its ID or metadata.
const authenticationFlags=Object.freeze({
 usedPasswordAuth:"password",usedPasskeyAuth:"passkey",usedGoogleOauth:"google",
 usedAppleOauth:"apple",usedGithubOauth:"github",usedMicrosoftOauth:"microsoft",
 usedBitbucketOauth:"bitbucket",usedGitLabOauth:"gitlab",usedLinkedInOauth:"linkedin",
 usedSlackOauth:"slack",usedXeroOauth:"xero",usedSsoAuth:"sso",usedMagicAuth:"magic_auth"
});
function projectCurrentSession(session,payload){
 if(!record(payload)||!Array.isArray(payload.data))return {status:"unavailable"};
 if(payload.data.some(row=>!record(row)||typeof row.id!=="string"||!row.id||typeof row.userlandUserId!=="string"||!row.userlandUserId))return {status:"unavailable"};
 if(payload.data.some(row=>row.userlandUserId!==session.user.id))return {status:"subject_mismatch"};
 const matches=payload.data.filter(row=>row.id===session.sessionId);
 if(matches.length===0)return {status:"not_reported"};
 if(matches.length!==1)return {status:"unavailable"};
 const row=matches[0];
 if(row.usedImpersonation!==false||row.impersonatorUserId||row.impersonatorEmail)return {status:"unknown"};
 if(Object.keys(authenticationFlags).some(k=>typeof row[k]!=="boolean"))return {status:"unknown"};
 const methods=Object.entries(authenticationFlags).filter(([key])=>row[key]).map(([,method])=>method);
 if(!methods.length)return {status:"unknown"};
 return {status:"reported",methods};
}
async function readCurrentSession(session,request){
 try{
  const result=await requestSelf(session,request,sessionsEndpoint);
  return result.status==="matched"?projectCurrentSession(session,result.payload):{status:result.status};
 }catch{return {status:"unavailable"};}
}
export async function checkAuthenticationMethods(session,binding,env=process.env,request=fetch){
 if(!profileServiceCheckEnabled(env))return {status:"disabled"};
 const expected=authenticationCheckBinding(session,env);
 if(!expected)return {status:"session_rejected"};
 if(binding!==expected)return {status:"stale_form"};
 let profile;
 try{profile=await requestProfile(session,request);}catch{return {status:"unavailable"};}
 if(profile.status!=="matched")return {status:profile.status};
 // The second endpoint is provider-defined self access without a subject
 // field; send the same bound token as the successfully matched profile.
 // No call if preflight failed, and no cross-user fallback or admin key.
 const [info,currentSession,password]=await Promise.all([
  requestSelf(session,request,authenticationEndpoint).catch(()=>({status:"unavailable"})),
  readCurrentSession(session,request),
  checkPasswordContract(session,binding,env,request)
 ]);
 if(password.status==="subject_mismatch"||currentSession.status==="subject_mismatch")return {status:"subject_mismatch"};
 const validInfo=info.status==="matched"&&record(info.payload?.data?.verificationMethods);
 const snapshot=projectAuthentication(profile.profile,validInfo?info.payload:null,password);
 const partial=!validInfo||Object.values(snapshot.social).includes("unknown")||[snapshot.otherSocial,snapshot.password,snapshot.passkey,snapshot.mfa].includes("unknown");
 return {status:"matched",securityStatus:validInfo?(partial?"partial":"reported"):info.status==="provider_rejected"?"provider_rejected":"unavailable",snapshot,currentSession,password};
}

// Recent authentication is not a new session authority. The SDK reads the
// auth_time of the independently verified request session; a refresh alone
// must not count as fresh authentication. Only finite status reaches UI.
const recentAuthMaxAge=300;
function checkSessionCorrelation(session,binding,env){
 if(!profileServiceCheckEnabled(env))return "disabled";
 const expected=authenticationCheckBinding(session,env);
 if(!expected)return "session_rejected";
 return expected===binding?"matched":"stale_form";
}
export async function recentAuthenticationStatus(session,binding,checkRecentAuth,env=process.env,now=Date.now){
 const status=checkSessionCorrelation(session,binding,env);
 if(status!=="matched")return status;
 try{
  const result=await checkRecentAuth({maxAge:recentAuthMaxAge});
  if(!result||typeof result.isStale!=="boolean"||!(result.authenticatedAt instanceof Date))return "unknown";
  const time=result.authenticatedAt.getTime(),current=now();
  // The pinned SDK tolerates any future auth_time. Our sensitive-operation
  // policy fails closed on malformed or implausibly future timestamps.
  if(!Number.isSafeInteger(time)||time<=0||time%1000!==0||!Number.isFinite(current)||time>current)return "unknown";
  return !result.isStale&&Math.floor(current/1000)-time/1000<=recentAuthMaxAge?"recent":"stale";
 }catch{return "unavailable";}
}
export async function prepareFreshSignIn(session,binding,getSignInUrl,env=process.env){
 const status=checkSessionCorrelation(session,binding,env);
 if(status!=="matched")return {status};
 try{
  // No pending operation, caller-selected identity, login hint, callback,
  // or return target. The SDK owns PKCE and sealed OAuth state.
  const url=await getSignInUrl({maxAge:0,returnTo:"/account",redirectUri:env.NEXT_PUBLIC_WORKOS_REDIRECT_URI});
  const u=new URL(url);
  const expected={client_id:env.WORKOS_CLIENT_ID,redirect_uri:env.NEXT_PUBLIC_WORKOS_REDIRECT_URI,response_type:"code",provider:"authkit",screen_hint:"sign-in",max_age:"0",code_challenge_method:"S256"};
  if(u.origin!=="https://api.workos.com"||u.pathname!=="/user_management/authorize"||u.username||u.password||u.hash||Object.entries(expected).some(([key,value])=>u.searchParams.getAll(key).length!==1||u.searchParams.get(key)!==value)||!u.searchParams.get("state")||!u.searchParams.get("code_challenge"))return {status:"unavailable"};
  return {status:"redirect",url};
 }catch{return {status:"unavailable"};}
}

/**
 * Public Widgets GraphQL password configuration source, live-tested once.
 * Kept separate internally for regression tests and future eligibility checks.
 * This POST carries a fixed read-only query, not a mutation. No generic query
 * forwarding, credentials, target subject, or response payload reaches UI.
 */
export async function checkPasswordContract(session,binding,env=process.env,request=fetch){
 const status=checkSessionCorrelation(session,binding,env);
 if(status!=="matched")return {status};
 let result;
 try{
  result=await requestProviderJson(session,request,widgetsEndpoint,{body:{query:passwordContractQuery,operationName:"HubPasswordContract"}});
 }catch{return {status:"unavailable"};}
 if(result.status!=="matched")return {status:result.status};
 const payload=result.payload;
 // GraphQL can report authorization or resolver failure at HTTP 200.
 // Even partial data with errors is not sufficient contract evidence.
 if(!record(payload))return {status:"unavailable"};
 if(Object.hasOwn(payload,"errors")&&(!Array.isArray(payload.errors)||payload.errors.length>0))return {status:"query_rejected"};
 const me=payload.data?.me,settings=payload.data?.authenticationSettings;
 if(!record(me)||typeof me.id!=="string"||!me.id)return {status:"unavailable"};
 if(me.id!==session.user.id)return {status:"subject_mismatch"};
 if(typeof me.emailVerified!=="boolean"||typeof me.passwordSet!=="boolean"||!record(settings)||typeof settings.passwordAuthEnabled!=="boolean")return {status:"partial"};
 // Provider-reported facts are not permission to enroll, or evidence of
 // a usable recovery credential. Elevated verification is not performed.
 return {status:"matched",emailVerified:me.emailVerified,passwordSet:me.passwordSet,passwordAuthEnabled:settings.passwordAuthEnabled};
}
