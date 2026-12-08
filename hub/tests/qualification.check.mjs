import test from "node:test";
import assert from "node:assert/strict";
import {createHubQualification} from "../qualification.mjs";
const epoch=1700000000000;
const env={SMI_HUB_AUTH:"enabled",RENDER_EXTERNAL_URL:"https://superior-mi-hub.onrender.com",NEXT_PUBLIC_WORKOS_REDIRECT_URI:"https://superior-mi-hub.onrender.com/callback",SMI_IDENTITY_QUALIFICATION_RUN:"p3a-a-0123456789abcdef",SMI_IDENTITY_QUALIFICATION_EXPIRES_AT:String(epoch+60000),SMI_IDENTITY_QUALIFICATION_SUBJECT:"user_a"};
test("only exact staging deployment can emit finite identity receipts",()=>{
 const records=[];const observe=createHubQualification(env,r=>records.push(r),()=>epoch);
 observe("user_a");observe("user_b");observe("user_a");
 assert.deepEqual(records,[{event:"p3a_identity",run:env.SMI_IDENTITY_QUALIFICATION_RUN,channel:"hub",result:"match"},{event:"p3a_identity",run:env.SMI_IDENTITY_QUALIFICATION_RUN,channel:"hub",result:"mismatch"}]);
 for(const patch of [{SMI_HUB_AUTH:"bootstrap"},{RENDER_EXTERNAL_URL:"https://other.onrender.com"},{NEXT_PUBLIC_WORKOS_REDIRECT_URI:"https://other.onrender.com/callback"},{SMI_IDENTITY_QUALIFICATION_RUN:undefined},{SMI_IDENTITY_QUALIFICATION_SUBJECT:undefined}]){
  const r=[];createHubQualification({...env,...patch},v=>r.push(v),()=>epoch)("user_a");assert.deepEqual(r,[]);
 }
});
