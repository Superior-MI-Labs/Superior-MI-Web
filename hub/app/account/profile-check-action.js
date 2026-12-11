"use server";
import {withAuth} from "@workos-inc/authkit-nextjs";
import {hubConfig} from "../../config.mjs";
import {checkProfileService,profileServiceCheckEnabled} from "../../profile-service.mjs";
export async function checkCurrentProfile(){
 // Re-evaluate configuration and the current verified session at invocation.
 // No arguments from the client select an account or provider operation.
 if(!profileServiceCheckEnabled())return "disabled";
 try{hubConfig();return await checkProfileService(await withAuth());}
 catch{return "unavailable";}
}
