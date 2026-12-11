import {assertHubSessionBinding} from "./session-binding.mjs";
// Only the account display fields cross the view boundary; no token or provider metadata.
export function accountProfile(session,env=process.env,observe=()=>{}){
 assertHubSessionBinding(session,env);
 // Optional staging evidence only, after the existing SDK and binding checks.
 try{observe(session.user.id)}catch{}
 const {email,firstName,lastName,emailVerified}=session.user;
 const name=[firstName,lastName].filter(v=>typeof v==="string"&&v.trim()).join(" ").trim();
 const hasEmail=typeof email==="string"&&Boolean(email.trim());
 return {email:hasEmail?email:"Not provided",name:name||"Not provided",emailStatus:!hasEmail?"unknown":emailVerified===true?"verified":emailVerified===false?"unverified":"unknown"};
}
