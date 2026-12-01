import {assertHubSessionBinding} from "./session-binding.mjs";
// Only the account display fields cross the view boundary; no token or provider metadata.
export function accountProfile(session,env=process.env){
 assertHubSessionBinding(session,env);
 const {email,firstName,lastName}=session.user;
 const name=[firstName,lastName].filter(v=>typeof v==="string"&&v.trim()).join(" ").trim();
 return {email:typeof email==="string"&&email.trim()?email:"Not provided",name:name||"Not provided"};
}
