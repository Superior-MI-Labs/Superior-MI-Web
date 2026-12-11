// Staging-only, server-side self-service. The session must
// already have been independently verified by AuthKit on this request.
import {createHash} from "node:crypto";
import {assertHubSessionBinding} from "./session-binding.mjs";
const origin="https://superior-mi-hub.onrender.com";
const endpoint="https://api.workos.com/_widgets/UserProfile/me";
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
// Shared fixed provider transport. No caller-supplied target or method.
async function requestProfile(session,request,names){
 const writing=names!==undefined;
 const headers={Authorization:"Bearer "+session.accessToken,Accept:"application/json"};
 if(writing)headers["Content-Type"]="application/json";
 const r=await request(endpoint,{method:writing?"POST":"GET",headers,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(3000),...(writing?{body:JSON.stringify(names)}:{})});
 if(r.status!==200){
  void r.body?.cancel().catch(()=>{});
  return {status:r.status===401||r.status===403?"provider_rejected":writing?"write_uncertain":"unavailable"};
 }
 const profile=await readProfile(r);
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
export function profileEditBinding(session,env=process.env,includeNames=true){
 if(!profileEditingEnabled(env))return null;
 try{assertHubSessionBinding(session,env);}catch{return null;}
 if(typeof session.sessionId!=="string"||!session.sessionId||session.sessionId.length>256)return null;
 return createHash("sha256").update(JSON.stringify(["hub-profile-edit-v1",env.WORKOS_ISSUER,env.WORKOS_CLIENT_ID,session.user.id,session.sessionId,...(includeNames?[session.user.firstName??"",session.user.lastName??""]:[])])).digest("hex");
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
