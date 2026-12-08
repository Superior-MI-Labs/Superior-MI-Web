import {createHubQualification} from "../../qualification.mjs";
import {accountProfile} from "../../account-profile.mjs";
import {withAuth,signOut} from "@workos-inc/authkit-nextjs";
import {redirect} from "next/navigation";
import {hubConfig} from "../../config.mjs";
export const dynamic="force-dynamic";
const observeQualification=createHubQualification();
function SignOut(){return <form action={async()=>{"use server";const {origin}=hubConfig();await signOut({returnTo:origin+"/"});}}><button type="submit">Sign out</button></form>}
export default async function Account(){
 hubConfig();
 const session=await withAuth();
 if(!session.user)redirect("/sign-in");
 let profile;
 try{profile=accountProfile(session,process.env,observeQualification)}catch{return <><h1>Access unavailable</h1><p>Sign out and authenticate again with Superior MI Hub.</p><SignOut/></>}
 return <><h1>Your account</h1><p>Manage your Superior MI identity. This staging account does not grant access to applications or devices.</p>
 <section className="panel" aria-labelledby="profile-title"><h2 id="profile-title">Profile</h2><dl><dt>Email</dt><dd>{profile.email}</dd><dt>Name</dt><dd>{profile.name}</dd></dl></section>
 <section className="panel" aria-labelledby="session-title"><h2 id="session-title">Session</h2><p>Signed in through WorkOS. Sign out to end this browser session.</p><SignOut/></section>
 <section className="panel" aria-labelledby="connections-title"><h2 id="connections-title">Connected applications and devices</h2><p>Connection management is not enabled in this staging release. No application or local device permissions are granted by this login.</p></section><section className="panel"><h2>Application library</h2><p>Public project destinations are separate from account-connected applications.</p><a className="button" href="/applications">Browse applications</a></section></>;
}
