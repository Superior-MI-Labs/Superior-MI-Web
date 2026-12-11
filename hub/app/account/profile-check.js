"use client";
import {useActionState} from "react";
import {checkCurrentProfile} from "./profile-check-action";
const messages={
 matched:"Profile service accepted this session and returned the same account.",
 provider_rejected:"The profile service did not accept this session. Profile editing remains disabled.",
 session_rejected:"The current account session could not be verified. Sign in again.",
 subject_mismatch:"Account binding check failed. Profile editing remains disabled.",
 unavailable:"Profile service could not be checked. No account changes were made.",
 disabled:"This staging check is unavailable."
};
export default function ProfileCheck(){
 const [status,action,pending]=useActionState(checkCurrentProfile,null);
 return <div className="setting-row"><div><strong>Profile service test</strong><p className="small">Staging compatibility check. Reads your current provider profile and compares the account identity without changing it.</p><p role="status" aria-live="polite">{pending?"Checking profile service…":(messages[status]??"")}</p></div><form action={action}><button type="submit" className="secondary-button" disabled={pending}>{pending?"Checking…":"Check profile service"}</button></form></div>;
}
