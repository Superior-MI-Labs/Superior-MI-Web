"use client";
import {useActionState} from "react";
import {checkCurrentAuthentication,startFreshAuthentication} from "./profile-check-action";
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
function methodDescription(value){return value.status==="reported"?value.methods.map(m=>methodNames[m]??"Unknown").join(", "):"Sign-in method unknown";}
function SessionOverview({value,current}){
 if(!value)return null;
 return <section className="session-overview" aria-labelledby="session-overview-title"><h3 id="session-overview-title">Account sessions</h3>{value.status==="reported"?<><p className="small">{value.count===0?"WorkOS returned no session records.":`WorkOS returned ${value.count} session record${value.count===1?"":"s"} for this account.`} This is a snapshot and may include sign-ins to other applications.</p>{value.items.length>0&&<ul className="session-list">{value.items.map((item,index)=><li key={index}><div><strong>{item.current?"This browser session":`Other reported session ${index+1-(value.items[0]?.current?1:0)}`}</strong><p className="small">{methodDescription(item)}</p></div></li>)}</ul>}{value.truncated&&<p className="small">Showing the first 20 returned sessions.</p>}{current?.status!=="reported"&&<p className="small">{sessionMessages[current?.status]??"The current session could not be confirmed."}</p>}</>:<p className="small">{sessionMessages[value.status]??"Session information is unavailable."}</p>}<p className="small">A session is not a registered device. This view does not establish remote access, an integration permission or the ability to revoke a session. A separate fresh sign-in is needed to confirm an alternative credential works.</p></section>;
}
const recentMessages={recent:"Recent active authentication confirmed at the time of this check (within five minutes).",stale:"Your last active authentication is older than five minutes.",unknown:"The time of your last active authentication could not be established.",unavailable:"Authentication freshness could not be checked."};
function RecentAuthentication({binding,status,checking}){
 const [failure,action,pending]=useActionState(startFreshAuthentication.bind(null,binding),null);
 return <div className="setting-row"><div><strong>Recent authentication</strong><p className="small">{checking?"Checking…":recentMessages[status]??"Check sign-in methods to inspect authentication freshness."}</p><p className="small">Sign in again through WorkOS to refresh your authentication. Choose the same account. No pending security change is resumed automatically.</p><p role="status" aria-live="polite">{pending?"Opening secure sign-in…":failure?(messages[failure]??"Unable to start fresh sign-in."):""}</p></div><form action={action}><button type="submit" className="secondary-button" disabled={pending||checking}>{pending?"Opening…":"Sign in again"}</button></form></div>;
}
function PasswordDetails({value}){
 if(!value)return null;
 if(value.status!=="matched")return <p className="small">Password configuration could not be confirmed. Try checking sign-in methods again. No credential change is available.</p>;
 return <p className="small">Password sign-in is {value.passwordAuthEnabled?"enabled":"disabled"} by the environment. {value.emailVerified?"Your email is verified.":"Your email is not verified."} Password changes require separate verification and are not yet available.</p>;
}
function FactorPolicy({value}){
 const policy=value?.factorPolicy;
 const label=v=>v==="yes"?"Yes":v==="no"?"No":"Not reported";
 return <div className="setting-row"><div><strong>Environment security policy</strong><p className="small">Multi-factor authentication enabled: {label(policy?.mfaEnabled)}. Required: {label(policy?.mfaRequired)}. Passkey sign-in enabled: {label(policy?.passkeyEnabled)}.</p><p className="small">Environment settings do not establish your individual eligibility, enrollment or organization policy. Security changes are not enabled by this view.</p></div></div>;
}
function Method({name,state}){return <div className="setting-row method-row"><span>{name}</span><strong>{labels[state]??"Unknown"}</strong></div>}
export default function ProfileCheck({binding}){
 const [result,action,pending]=useActionState(checkCurrentAuthentication.bind(null,binding),null);
 const snapshot=!pending&&result?.status==="matched"?result.snapshot:null;
 return <div className="method-inventory"><h3>Sign-in methods</h3><p>Use a supported sign-in method associated with the same verified email to access your account. WorkOS manages identity linking and any required verification.</p><p className="small"><a href="/account-help#linking-title">Using another sign-in method</a> · Linking a sign-in does not connect external service permissions.</p><p className="small">Check the sign-in methods and sessions reported by WorkOS for your current account. This is a read-only staging snapshot, not a guarantee that you can recover access.</p><form action={action}><button type="submit" className="secondary-button" disabled={pending}>{pending?"Checking…":"Check sign-in methods"}</button></form><p role="status" aria-live="polite">{pending?"Checking sign-in methods…":result?(messages[result.status]??"Unable to check sign-in methods."):"Not checked yet."}</p>{snapshot&&<><p className="small">{securityMessages[result.securityStatus]}</p><div className="method-list" aria-label="Reported sign-in methods"><Method name="Google" state={snapshot.social.google}/><Method name="Apple" state={snapshot.social.apple}/><Method name="GitHub" state={snapshot.social.github}/><Method name="Microsoft" state={snapshot.social.microsoft}/>{snapshot.otherSocial==="unknown"&&<Method name="Other social identities" state="unknown"/>}<Method name="Password" state={snapshot.password}/><Method name="Passkeys" state={snapshot.passkey}/><Method name="Multi-factor authentication" state={snapshot.mfa}/></div><PasswordDetails value={result.password}/><FactorPolicy value={result.password}/><SessionOverview value={result.sessions} current={result.currentSession}/><p className="small">Not reported is not proof of absence. Other sign-in methods and organizational policies may apply. MFA is not necessarily a stand-alone sign-in method. No credential or email changes are enabled by this check.</p></>}<RecentAuthentication binding={binding} status={snapshot?result.recentAuth:null} checking={pending}/></div>;
}
