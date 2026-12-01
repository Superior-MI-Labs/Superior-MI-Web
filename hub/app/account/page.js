import {assertHubSessionBinding} from "../../session-binding.mjs";
import {withAuth,signOut} from "@workos-inc/authkit-nextjs";
import {redirect} from "next/navigation";
import {hubConfig} from "../../config.mjs";
export const dynamic="force-dynamic";
export default async function Account(){
 hubConfig();
 const session=await withAuth();
 const {user,impersonator}=session;
 if(!user)redirect("/sign-in");
 try{assertHubSessionBinding(session)}catch{return <><h1>Access unavailable</h1><p>Sign in again with the Superior MI Hub application.</p></>}
 if(impersonator)return <><h1>Access unavailable</h1><p>Impersonated sessions are not supported.</p></>;
 return <><h1>Your account</h1><section className="panel"><dl><dt>Email</dt><dd>{user.email}</dd><dt>Name</dt><dd>{[user.firstName,user.lastName].filter(Boolean).join(" ")||"Not provided"}</dd></dl><form action={async()=>{"use server";const {origin}=hubConfig();await signOut({returnTo:origin+"/"});}}><button type="submit">Sign out</button></form></section><p>Device pairing and application permissions are not enabled in this trial.</p></>;
}
