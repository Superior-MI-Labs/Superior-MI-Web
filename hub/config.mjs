// Only server-side configuration, no management API credentials.
const diagnostics=Object.freeze({
 mode:"SMI_HUB_AUTH must be bootstrap or enabled",
 client:"WORKOS_CLIENT_ID is missing or invalid",
 callback:"NEXT_PUBLIC_WORKOS_REDIRECT_URI must be an exact HTTPS /callback URL",
 origin:"RENDER_EXTERNAL_URL and callback origin differ",
 issuer:"WORKOS_ISSUER must be the exact WorkOS environment issuer",
 secret:"WORKOS_COOKIE_PASSWORD is missing or shorter than 32 characters",
 age:"WORKOS_COOKIE_MAX_AGE must be 300–28800 seconds",
 override:"Unsupported WorkOS authentication override is set"
});
class HubConfigError extends Error{
 constructor(code){super(diagnostics[code]);this.code=code;}
}
const fail=code=>{throw new HubConfigError(code)};
export function safeConfigDiagnostic(error){
 return error instanceof HubConfigError&&Object.hasOwn(diagnostics,error.code)?diagnostics[error.code]:"Unexpected configuration failure";
}
export function hostedMode(env=process.env){
 const mode=env.SMI_HUB_AUTH;
 if(mode!=="bootstrap"&&mode!=="enabled")fail("mode");
 return mode;
}
export function hubConfig(env=process.env){
 const client=env.WORKOS_CLIENT_ID;
 if(!/^client_[A-Za-z0-9]+$/.test(client??""))fail("client");
 let url;try{url=new URL(env.NEXT_PUBLIC_WORKOS_REDIRECT_URI??"")}catch{fail("callback")}
 if(url.protocol!=="https:"||url.pathname!=="/callback"||url.search||url.hash||url.username||url.password)fail("callback");
 if(env.RENDER_EXTERNAL_URL&&env.RENDER_EXTERNAL_URL!==url.origin)fail("origin");
 // AuthKit applications share the environment default issuer; client_id is independent.
 if(!/^https:\/\/api\.workos\.com\/user_management\/client_[A-Za-z0-9]+$/.test(env.WORKOS_ISSUER??""))fail("issuer");
 if(typeof env.WORKOS_COOKIE_PASSWORD!=="string"||env.WORKOS_COOKIE_PASSWORD.length<32)fail("secret");
 if(!/^\d+$/.test(env.WORKOS_COOKIE_MAX_AGE??"")||Number(env.WORKOS_COOKIE_MAX_AGE)<300||Number(env.WORKOS_COOKIE_MAX_AGE)>28800)fail("age");
 if(env.WORKOS_API_KEY||env.WORKOS_COOKIE_DOMAIN||env.WORKOS_COOKIE_SAMESITE&&env.WORKOS_COOKIE_SAMESITE!=="lax"||env.WORKOS_API_HOSTNAME||env.WORKOS_API_PORT||env.WORKOS_API_HTTPS==="false")fail("override");
 return {origin:url.origin,callback:url.href};
}
