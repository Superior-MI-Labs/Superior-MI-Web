"use client";
import {useActionState} from "react";
import {sendPasswordPilotCode,finishPasswordPilot} from "./password-pilot-action";
const statusText={
 challenge_sent:"WorkOS sent a verification challenge to your current account email.",
 challenge_pending:"A challenge is already pending in this browser. Use the email you received.",
 reauthenticate:"Sign in again using the recent-authentication control before proceeding.",
 disabled:"This qualification window is closed.",
 stale_form:"The account session changed. Reload this page.",
 subject_mismatch:"Account verification failed. Stop this test.",
 already_configured:"A password is already configured. No password was changed.",
 not_eligible:"The provider reports that password enrollment is not available.",
 unavailable:"The provider check is unavailable. No password creation was requested.",
 provider_rejected:"The provider did not authorize the challenge request.",
 send_uncertain:"The challenge request could not be confirmed. Check your inbox; do not automatically resend.",
 challenge_required:"A current challenge for this browser session is required.",
 invalid_input:"Enter the verification code and matching passwords within the input limits.",
 verification_rejected:"WorkOS rejected the verification request. No password creation was requested.",
 verification_uncertain:"Verification could not be confirmed. No password creation was requested.",
 write_rejected:"WorkOS rejected password creation. Recheck sign-in methods before any further attempt.",
 write_uncertain:"The operation outcome is uncertain. Do not retry automatically. Recheck sign-in methods or contact the staging administrator.",
 created:"WorkOS confirmed password creation and the password configuration now reports Yes. Keep this session open and test a separate fresh password sign-in.",
 created_check_needed:"WorkOS reported password creation, but the configuration could not be confirmed. Recheck sign-in methods before proceeding."
};
export default function PasswordPilot({binding}){
 const [sent,send,pendingSend]=useActionState(sendPasswordPilotCode.bind(null,binding),null);
 const [finished,finish,pendingFinish]=useActionState(finishPasswordPilot.bind(null,binding),null);
 const pending=pendingSend||pendingFinish;
 const blocked=["created","created_check_needed","write_uncertain","write_rejected","already_configured","subject_mismatch"].includes(finished)||["already_configured","subject_mismatch","send_uncertain"].includes(sent);
 return <section className="password-pilot" aria-labelledby="password-pilot-title"><h3 id="password-pilot-title">Password enrollment · disposable account test</h3><p className="small">This restricted staging test sets a password only when none exists. Use a disposable test account and its own inbox. Keep your original session open. WorkOS sends and verifies the code and enforces password policy.</p><form action={send}><button type="submit" className="secondary-button" disabled={pending||blocked}>{pendingSend?"Sending…":"Send verification code"}</button></form><p role="status" aria-live="polite">{sent?statusText[sent]??"Challenge status unavailable.":""}</p><form action={finish} className="pilot-fields"><label>Verification code<input name="code" autoComplete="one-time-code" required maxLength={64} disabled={pending||blocked}/></label><label>New password<input type="password" name="password" autoComplete="new-password" required maxLength={1024} disabled={pending||blocked}/></label><label>Confirm password<input type="password" name="confirm" autoComplete="new-password" required maxLength={1024} disabled={pending||blocked}/></label><button type="submit" disabled={pending||blocked}>{pendingFinish?"Verifying…":"Verify and create password"}</button></form><p role="status" aria-live="polite">{finished?statusText[finished]??"Operation status unavailable.":""}</p><p className="small">Never send the verification code or password to support. Password creation does not change your email or prove that an alternative sign-in works.</p></section>;
}
