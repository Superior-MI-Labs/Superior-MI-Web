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
const methodNames={password:"Password",passkey:"Passkey",google:"Google",apple:"Apple",github:"GitHub",microsoft:"Microsoft",bitbucket:"Bitbucket",gitlab:"GitLab",linkedin:"LinkedIn",slack:"Slack",xero:"Xero",sso:"SSO",magic_auth:"Magic Auth"};
const sessionMessages={not_reported:"The current session was not returned by the provider.",unknown:"The current sign-in method could not be determined.",unavailable:"Current session information is unavailable.",provider_rejected:"The provider did not authorize the session lookup.",subject_mismatch:"Session account binding check failed."};
function CurrentSession({value}){
 if(!value)return null;
 return <div className="setting-row"><div><strong>Current sign-in evidence</strong><p className="small">{value.status==="reported"?"WorkOS reports these methods for this exact browser session: "+value.methods.map(m=>methodNames[m]??"Unknown").join(", "):sessionMessages[value.status]??"Current session information is unavailable."}</p><p className="small">A separate fresh sign-in to the same account is required to establish that an alternative method works.</p></div></div>;
}
function Method({name,state}){return <div className="setting-row method-row"><span>{name}</span><strong>{labels[state]??"Unknown"}</strong></div>}
export default function ProfileCheck({binding}){
 const [result,action,pending]=useActionState(checkCurrentAuthentication.bind(null,binding),null);
 const snapshot=!pending&&result?.status==="matched"?result.snapshot:null;
 return <div className="method-inventory"><h3>Sign-in methods</h3><p>Use a supported sign-in method associated with the same verified email to access your account. WorkOS manages identity linking and any required verification.</p><p className="small"><a href="/account-help#linking-title">Using another sign-in method</a> · Linking a sign-in does not connect external service permissions.</p><p className="small">Check the methods reported by WorkOS for your current account. This is a read-only staging snapshot, not a guarantee that you can recover access.</p><form action={action}><button type="submit" className="secondary-button" disabled={pending}>{pending?"Checking…":"Check sign-in methods"}</button></form><p role="status" aria-live="polite">{pending?"Checking sign-in methods…":result?(messages[result.status]??"Unable to check sign-in methods."):"Not checked yet."}</p>{snapshot&&<><p className="small">{securityMessages[result.securityStatus]}</p><div className="method-list" aria-label="Reported sign-in methods"><Method name="Google" state={snapshot.social.google}/><Method name="Apple" state={snapshot.social.apple}/><Method name="GitHub" state={snapshot.social.github}/><Method name="Microsoft" state={snapshot.social.microsoft}/>{snapshot.otherSocial==="unknown"&&<Method name="Other social identities" state="unknown"/>}<Method name="Password" state={snapshot.password}/><Method name="Passkeys" state={snapshot.passkey}/><Method name="Multi-factor authentication" state={snapshot.mfa}/></div><CurrentSession value={result.currentSession}/><p className="small">Not reported is not proof of absence. Other sign-in methods and organizational policies may apply. MFA is not necessarily a stand-alone sign-in method. No credential or email changes are enabled by this check.</p></>}</div>;
}
