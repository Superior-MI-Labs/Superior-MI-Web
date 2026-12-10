// Server-only account page observer. Never accept a subject/run from HTTP input.
import {createQualificationObserver} from "@superior-mi/platform/identity/qualification";
export function createHubQualification(env=process.env,emit=receipt=>console.warn(JSON.stringify(receipt)),now=Date.now){
 const bRun=typeof env.SMI_IDENTITY_QUALIFICATION_RUN==="string"&&/^p3a-b-[a-f0-9]{16}$/.test(env.SMI_IDENTITY_QUALIFICATION_RUN);
 const alternate=env.SMI_IDENTITY_QUALIFICATION_B_SUBJECT;
 // A and B expectations remain separate; a missing or identical B is inert.
 const expectedSubject=bRun?(alternate!==env.SMI_IDENTITY_QUALIFICATION_SUBJECT&&/^user_[A-Za-z0-9]{1,128}$/.test(env.SMI_IDENTITY_QUALIFICATION_SUBJECT??"")?alternate:undefined):env.SMI_IDENTITY_QUALIFICATION_SUBJECT;
 return createQualificationObserver({
  staging:env.SMI_HUB_AUTH==="enabled"&&env.RENDER_EXTERNAL_URL==="https://superior-mi-hub.onrender.com"&&env.NEXT_PUBLIC_WORKOS_REDIRECT_URI==="https://superior-mi-hub.onrender.com/callback",
  run:env.SMI_IDENTITY_QUALIFICATION_RUN,expiresAt:env.SMI_IDENTITY_QUALIFICATION_EXPIRES_AT,
  expectedSubject,channel:"hub",emit,now
 });
}
