"use server";
import {cookies} from "next/headers";
import {withAuth,checkRecentAuth} from "@workos-inc/authkit-nextjs";
import {hubConfig} from "../../config.mjs";
import {passwordPilotBinding,passwordPilotCookie,beginPasswordPilot,completePasswordPilot} from "../../profile-service.mjs";
const cookieOptions={httpOnly:true,secure:true,sameSite:"strict",path:"/account",maxAge:300};
export async function sendPasswordPilotCode(binding){
 try{
  hubConfig();
  const session=await withAuth();
  if(!passwordPilotBinding(session))return "disabled";
  const jar=await cookies();
  const result=await beginPasswordPilot(session,binding,jar.get(passwordPilotCookie)?.value,checkRecentAuth);
  if(result.status==="challenge_sent")jar.set(passwordPilotCookie,result.challengeCookie,cookieOptions);
  return result.status;
 }catch{return "unavailable";}
}
export async function finishPasswordPilot(binding,_previous,form){
 try{
  hubConfig();
  const session=await withAuth();
  if(!passwordPilotBinding(session))return "disabled";
  const jar=await cookies();
  const result=await completePasswordPilot(session,binding,jar.get(passwordPilotCookie)?.value,form,checkRecentAuth);
  // Local consumption is best effort; provider must enforce actual replay
  // resistance and existing-password refusal, including concurrent requests.
  if(result!=="invalid_input")jar.set(passwordPilotCookie,"",{...cookieOptions,maxAge:0});
  return result;
 }catch{return "write_uncertain";}
}
