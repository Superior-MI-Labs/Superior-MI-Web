"use server";
import {withAuth,refreshSession} from "@workos-inc/authkit-nextjs";
import {revalidatePath} from "next/cache";
import {hubConfig} from "../../config.mjs";
import {profileEditingEnabled,profileEditBinding,updateProfileNames,validateProfileNames} from "../../profile-service.mjs";
export async function saveProfileNames(binding,_previous,form){
 if(!profileEditingEnabled())return "disabled";
 let session;
 try{hubConfig();session=await withAuth();}catch{return "session_rejected";}
 const result=await updateProfileNames(session,binding,form);
 if(result!=="saved")return result;
 // Provider has confirmed the requested name. Refresh using the existing
 // SDK; do not manufacture a new session or claim a failed refresh undoes it.
 try{
  const refreshed=await refreshSession();
  const names=validateProfileNames(form);
  if(!profileEditBinding(refreshed,process.env,false)||profileEditBinding(refreshed,process.env,false)!==profileEditBinding(session,process.env,false)||!names||["firstName","lastName"].some(k=>(refreshed.user[k]??"")!==names[k]))return "saved_refresh_needed";
  revalidatePath("/account");
  return "saved";
 }catch{return "saved_refresh_needed";}
}
