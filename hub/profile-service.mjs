// Staging-only, server-side, read-only compatibility check. The session must
// already have been independently verified by AuthKit on this request.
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
export async function checkProfileService(session,env=process.env,request=fetch){
 if(!profileServiceCheckEnabled(env))return "disabled";
 try{assertHubSessionBinding(session,env);}catch{return "session_rejected";}
 try{
  // No caller URL, ID, scope, body or token. Only the existing verified
  // AuthKit access token is sent to the fixed provider-owned self endpoint.
  const response=await request(endpoint,{method:"GET",headers:{Authorization:"Bearer "+session.accessToken,Accept:"application/json"},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(3000)});
  if(response.status!==200){
   void response.body?.cancel().catch(()=>{});
   return response.status===401||response.status===403?"provider_rejected":"unavailable";
  }
  const profile=await readProfile(response);
  if(!profile||typeof profile.id!=="string"||!profile.id||typeof profile.email!=="string")return "unavailable";
  return profile.id===session.user.id?"matched":"subject_mismatch";
 }catch{return "unavailable";}
}
