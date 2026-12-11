"use client";
import {useActionState} from "react";
import {checkCurrentAuthentication} from "./profile-check-action";
const messages={
 matched:"Profile service accepted this session and returned the same account.",
 provider_rejected:"The profile service did not accept this session.",
 session_rejected:"The current account session could not be verified. Sign in again.",
 stale_form:"Your account session changed. Reload this page before checking again.",
 subject_mismatch:"Account binding check failed.",
 unavailable:"Profile service could not be checked.",
 disabled:"This staging check is unavailable."
};
const labels={linked:"Linked",configured:"Configured",not_configured:"Not configured",not_reported:"Not reported",unknown:"Unknown"};
const securityMessages={reported:"Sign-in method information received.",partial:"Some sign-in method information was incomplete.",provider_rejected:"The provider did not authorize the credential inventory.",unavailable:"Credential information is unavailable."};
function Method({name,state}){return <div className="setting-row method-row"><span>{name}</span><strong>{labels[state]??"Unknown"}</strong></div>}
export default function ProfileCheck({binding}){
 const [result,action,pending]=useActionState(checkCurrentAuthentication.bind(null,binding),null);
 const snapshot=!pending&&result?.status==="matched"?result.snapshot:null;
 return <div className="method-inventory"><h3>Sign-in methods</h3><p className="small">Check the methods reported by WorkOS for your current account. This is a read-only staging snapshot, not a guarantee that you can recover access.</p><form action={action}><button type="submit" className="secondary-button" disabled={pending}>{pending?"Checking…":"Check sign-in methods"}</button></form><p role="status" aria-live="polite">{pending?"Checking sign-in methods…":result?(messages[result.status]??"Unable to check sign-in methods."):"Not checked yet."}</p>{snapshot&&<><p className="small">{securityMessages[result.securityStatus]}</p><div className="method-list" aria-label="Reported sign-in methods"><Method name="Google" state={snapshot.social.google}/><Method name="Apple" state={snapshot.social.apple}/><Method name="GitHub" state={snapshot.social.github}/><Method name="Microsoft" state={snapshot.social.microsoft}/>{snapshot.otherSocial==="unknown"&&<Method name="Other social identities" state="unknown"/>}<Method name="Password" state={snapshot.password}/><Method name="Passkeys" state={snapshot.passkey}/><Method name="Multi-factor authentication" state={snapshot.mfa}/></div><p className="small">Not reported is not proof of absence. Other sign-in methods and organizational policies may apply. MFA is not necessarily a stand-alone sign-in method. No credential or email changes are enabled by this check.</p></>}</div>;
}
