// Only server-side configuration, no management API credentials.
export function hostedMode(env=process.env){
 const mode=env.SMI_HUB_AUTH;
 if(mode!=="bootstrap"&&mode!=="enabled")throw Error("Explicit Hub mode required");
 return mode;
}
export function hubConfig(env=process.env){
 const client=env.WORKOS_CLIENT_ID;
 if(!/^client_[A-Za-z0-9]+$/.test(client??""))throw Error("Missing Hub client ID");
 const url=new URL(env.NEXT_PUBLIC_WORKOS_REDIRECT_URI??"");
 if(url.protocol!=="https:"||url.pathname!=="/callback"||url.search||url.hash||url.username||url.password)throw Error("Expected exact HTTPS Hub callback");
 if(env.RENDER_EXTERNAL_URL&&env.RENDER_EXTERNAL_URL!==url.origin)throw Error("Hosting origin mismatch");
 if(env.WORKOS_ISSUER!=="https://api.workos.com/user_management/"+client)throw Error("Expected verified WorkOS session issuer");
 if(typeof env.WORKOS_COOKIE_PASSWORD!=="string"||env.WORKOS_COOKIE_PASSWORD.length<32)throw Error("Missing session encryption secret");
 if(!/^\d+$/.test(env.WORKOS_COOKIE_MAX_AGE??"")||Number(env.WORKOS_COOKIE_MAX_AGE)<300||Number(env.WORKOS_COOKIE_MAX_AGE)>28800)throw Error("Invalid Hub session cookie age");
 if(env.WORKOS_API_KEY||env.WORKOS_COOKIE_DOMAIN||env.WORKOS_COOKIE_SAMESITE&&env.WORKOS_COOKIE_SAMESITE!=="lax"||env.WORKOS_API_HOSTNAME||env.WORKOS_API_PORT||env.WORKOS_API_HTTPS==="false")throw Error("Unsupported Hub auth override");
 return {origin:url.origin,callback:url.href};
}
