import {withAuth,signOut} from "@workos-inc/authkit-nextjs";
import {redirect} from "next/navigation";
import {hubConfig} from "../../config.mjs";
export const dynamic="force-dynamic";
export default async function Account(){
 hubConfig();
 const {user,impersonator}=await withAuth();
 if(!user)redirect("/sign-in");
 if(impersonator)return <><h1>Access unavailable</h1><p>Impersonated sessions are not supported.</p></>;
 return <><h1>Your account</h1><section className="panel"><dl><dt>Email</dt><dd>{user.email}</dd><dt>Name</dt><dd>{[user.firstName,user.lastName].filter(Boolean).join(" ")||"Not provided"}</dd></dl><form action={async()=>{"use server";const {origin}=hubConfig();await signOut({returnTo:origin+"/"});}}><button type="submit">Sign out</button></form></section><p>Device pairing and application permissions are not enabled in this trial.</p></>;
}
