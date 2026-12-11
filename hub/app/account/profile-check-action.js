"use server";
import {withAuth,checkRecentAuth,getSignInUrl} from "@workos-inc/authkit-nextjs";
import {redirect} from "next/navigation";
import {hubConfig} from "../../config.mjs";
import {checkAuthenticationMethods,profileServiceCheckEnabled,recentAuthenticationStatus,prepareFreshSignIn,checkPasswordContract} from "../../profile-service.mjs";
export async function checkCurrentAuthentication(binding){
 if(!profileServiceCheckEnabled())return {status:"disabled"};
 try{
  hubConfig();
  const session=await withAuth();
  const result=await checkAuthenticationMethods(session,binding);
  if(result.status!=="matched")return result;
  return {...result,recentAuth:await recentAuthenticationStatus(session,binding,checkRecentAuth)};
 }catch{return {status:"unavailable"};}
}
export async function startFreshAuthentication(binding){
 if(!profileServiceCheckEnabled())return "disabled";
 let result;
 try{hubConfig();result=await prepareFreshSignIn(await withAuth(),binding,getSignInUrl);}
 catch{return "unavailable";}
 if(result.status!=="redirect")return result.status;
 // Next redirect throws; do not swallow it in the provider error handler.
 redirect(result.url);
}

export async function inspectPasswordContract(binding){
 if(!profileServiceCheckEnabled())return {status:"disabled"};
 try{hubConfig();return await checkPasswordContract(await withAuth(),binding);}
 catch{return {status:"unavailable"};}
}
