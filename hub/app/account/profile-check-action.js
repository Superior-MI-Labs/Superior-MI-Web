"use server";
import {withAuth} from "@workos-inc/authkit-nextjs";
import {hubConfig} from "../../config.mjs";
import {checkAuthenticationMethods,profileServiceCheckEnabled} from "../../profile-service.mjs";
export async function checkCurrentAuthentication(binding){
 if(!profileServiceCheckEnabled())return {status:"disabled"};
 try{hubConfig();return await checkAuthenticationMethods(await withAuth(),binding);}
 catch{return {status:"unavailable"};}
}
