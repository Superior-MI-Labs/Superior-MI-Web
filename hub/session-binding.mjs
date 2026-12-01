// Called only on a session already verified by AuthKit (signature, issuer, expiry).
// This is a supplementary application/subject binding, not a JWT verifier.
export function assertHubSessionBinding(session,env=process.env){
 const deny=()=>{throw Error("Hub session binding rejected")};
 if(!session?.user?.id||session.impersonator||typeof session.accessToken!=="string")deny();
 const parts=session.accessToken.split(".");
 if(parts.length!==3||parts[1].length>16384||!/^[A-Za-z0-9_-]+$/.test(parts[1]))deny();
 let claims;
 try{claims=JSON.parse(Buffer.from(parts[1],"base64url").toString("utf8"))}catch{deny()}
 if(!claims||claims.iss!==env.WORKOS_ISSUER||claims.client_id!==env.WORKOS_CLIENT_ID||claims.sub!==session.user.id)deny();
}
