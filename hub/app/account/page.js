import {createHubQualification} from "../../qualification.mjs";
import {accountProfile} from "../../account-profile.mjs";
import {withAuth,signOut} from "@workos-inc/authkit-nextjs";
import {redirect} from "next/navigation";
import {hubConfig} from "../../config.mjs";
import {authenticationCheckBinding,profileEditBinding,passwordPilotBinding} from "../../profile-service.mjs";
import ProfileEditor from "./profile-editor";
import ProfileCheck from "./profile-check";
import PasswordPilot from "./password-pilot";
export const dynamic="force-dynamic";
export const metadata={title:"Account Center · Superior MI Hub"};
const observeQualification=createHubQualification();
function SignOut(){return <form action={async()=>{"use server";const {origin}=hubConfig();await signOut({returnTo:origin+"/"});}}><button type="submit" className="secondary-button">Sign out</button></form>}
export default async function Account(){
 hubConfig();
 const session=await withAuth();
 if(!session.user)redirect("/sign-in");
 let profile;
 try{profile=accountProfile(session,process.env,observeQualification)}catch{return <><h1>Access unavailable</h1><p>Sign out and authenticate again with Superior MI Hub.</p><SignOut/></>}
 const editBinding=profileEditBinding(session),checkBinding=authenticationCheckBinding(session),pilotBinding=passwordPilotBinding(session);
 return <div className="account-center">
  <div className="page-intro"><span className="eyebrow">Superior MI / Account Center</span><h1>Your account</h1><p>Manage your account and review your sign-in information. Connected application and device management are not yet available here.</p></div>
  <div className="account-layout">
   <aside className="account-sidebar"><nav aria-label="Account sections">
    <a href="#overview">Overview</a><a href="#profile">Personal information</a><a href="#security">Sign-in &amp; security</a><a href="#devices">Devices</a><a href="#integrations">Integrations</a><a href="#applications">Applications</a><a href="#privacy">Privacy &amp; data</a>
   </nav><p className="small">Private staging environment</p><a className="account-help-link" href="/account-help">Account help</a></aside>
   <div className="account-content">
    <section className="panel account-overview" id="overview" aria-labelledby="overview-title"><div className="account-avatar" aria-hidden="true">SM</div><div className="account-identity"><span className="status-label">Signed in</span><h2 id="overview-title">{profile.name==="Not provided"?"Superior MI account":profile.name}</h2><p>{profile.email}</p></div></section>
    <section className="panel" id="profile" aria-labelledby="profile-title"><h2 id="profile-title">Personal information</h2><p>Identity details from your verified WorkOS session.</p><dl className="profile-fields"><div><dt>Name</dt><dd>{profile.name}</dd></div><div><dt>Email</dt><dd>{profile.email}</dd></div><div><dt>Email verification</dt><dd>{profile.emailStatus==="verified"?"Verified":profile.emailStatus==="unverified"?"Not verified":"Not available"}</dd></div></dl><p className="small">{editBinding?"Name editing is available for staging qualification.":"Profile editing is not yet available."} The displayed information reflects this session, not a live profile lookup. Email changes are unavailable while we qualify sign-in continuity and recovery.</p>{editBinding&&<ProfileEditor key={editBinding+":"+profile.name} binding={editBinding} firstName={typeof session.user.firstName==="string"?session.user.firstName:""} lastName={typeof session.user.lastName==="string"?session.user.lastName:""}/>}</section>
    <section className="panel" id="security" aria-labelledby="session-title"><h2 id="session-title">Sign-in &amp; security</h2><p>This browser session is authenticated through WorkOS. Signing out ends this Hub session, not unrelated integrations or devices.</p><div className="setting-row"><div><strong>Current browser session</strong><p className="small">Sign out when you finish using a shared computer.</p></div><SignOut/></div>{checkBinding&&<ProfileCheck key={checkBinding} binding={checkBinding}/>} {pilotBinding&&<PasswordPilot key={pilotBinding} binding={pilotBinding}/>}<p className="small">Manage account access through the hosted sign-in experience. {pilotBinding?"Only the restricted password enrollment pilot is available here.":"Additional session and credential changes are not yet available here."}</p><p><a href="/account-help">Account access and recovery help</a></p></section>
    <div className="account-grid">
     <section className="panel" id="devices" aria-labelledby="devices-title"><h2 id="devices-title">Devices</h2><span className="availability-label">Not available in staging</span><p>Signing in does not register a device or enable remote access. This Hub cannot yet display registered devices.</p></section>
     <section className="panel" id="integrations" aria-labelledby="integrations-title"><h2 id="integrations-title">Integrations</h2><span className="availability-label">Not available in staging</span><p>Connected services require their own authorization. This Hub cannot yet list or disconnect integrations.</p></section>
    </div>
    <section className="panel" id="applications" aria-labelledby="applications-title"><h2 id="applications-title">Application library</h2><p>Explore public projects. Opening a project does not share your account or grant access to private resources.</p><a className="button" href="/applications">Browse applications</a></section>
    <section className="panel" id="privacy" aria-labelledby="privacy-title"><h2 id="privacy-title">Privacy &amp; data</h2><p>Your Superior MI account is distinct from the data and permissions held by individual applications.</p><dl className="profile-fields"><div><dt>Account identity</dt><dd>Managed by WorkOS</dd></div><div><dt>Application resources</dt><dd>Managed by the owning application</dd></div><div><dt>Local files and devices</dt><dd>Managed by your device and authorized local applications</dd></div><div><dt>Account data requests</dt><dd>Staging support required</dd></div></dl><p className="small">Signing out does not delete your identity, application data or local files. The Hub has no separate profile database or self-service account export or deletion operation.</p><a href="/account-help#data-title">Data access, deletion and support information</a></section>
   </div>
  </div>
 </div>;
}
