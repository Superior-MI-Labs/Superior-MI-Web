// Server-only account page observer. Never accept a subject/run from HTTP input.
import {createQualificationObserver} from "@superior-mi/platform/identity/qualification";
export function createHubQualification(env=process.env,emit=receipt=>console.warn(JSON.stringify(receipt)),now=Date.now){
 return createQualificationObserver({
  staging:env.SMI_HUB_AUTH==="enabled"&&env.RENDER_EXTERNAL_URL==="https://superior-mi-hub.onrender.com"&&env.NEXT_PUBLIC_WORKOS_REDIRECT_URI==="https://superior-mi-hub.onrender.com/callback",
  run:env.SMI_IDENTITY_QUALIFICATION_RUN,expiresAt:env.SMI_IDENTITY_QUALIFICATION_EXPIRES_AT,
  expectedSubject:env.SMI_IDENTITY_QUALIFICATION_SUBJECT,channel:"hub",emit,now
 });
}
