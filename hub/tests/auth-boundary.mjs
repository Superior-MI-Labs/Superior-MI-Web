// Shared acceptance checks for the built runtime and the actual HTTPS host.
// Never follow the provider redirect, print cookie values, or submit a real code.
import assert from "node:assert/strict";
const redirects=new Set([302,303,307,308]);
const forbiddenHeaders=["x-workos-session","x-workos-middleware","x-url","x-redirect-uri","x-sign-up-paths"];
function checkHeaders(response){
 for(const name of forbiddenHeaders)assert.ok(!response.headers.has(name),"internal auth header leaked: "+name);
 assert.ok(/(?:^|[,\s])no-store(?:$|[,\s])/i.test(response.headers.get("cache-control")??""),"auth response must not be cached");
}
function cookies(response){return response.headers.getSetCookie();}
function hasLiveSession(response){return cookies(response).some(c=>/^wos-session=[^;\s]+/i.test(c)&&!/(?:^|;)\s*max-age=0(?:;|$)/i.test(c));}
async function denied(request,headers={}){
 const r=await request("/account",headers);
 checkHeaders(r);
 assert.ok(redirects.has(r.status),"account without a valid session must redirect");
 assert.ok(new URL(r.headers.get("location"),"https://hub.example.test").pathname==="/sign-in","account denial must route to sign-in");
 assert.ok(!hasLiveSession(r),"denied access minted session");
 assert.ok(!(await r.text()).includes("Your account"),"denied access returned profile");
}
async function initiation(request,path,{client,callback},headers={}){
 const r=await request(path,headers);
 checkHeaders(r);
 assert.ok(redirects.has(r.status),"auth initiation must redirect");
 const u=new URL(r.headers.get("location"));
 assert.ok(u.origin==="https://api.workos.com"&&u.pathname==="/user_management/authorize","unexpected authorization endpoint");
 for(const [k,v] of Object.entries({client_id:client,redirect_uri:callback,response_type:"code",code_challenge_method:"S256",provider:"authkit",screen_hint:path==="/sign-up"?"sign-up":"sign-in"}))assert.ok(u.searchParams.get(k)===v,"unexpected authorization parameter: "+k);
 assert.ok(/^[A-Za-z0-9_-]{43}$/.test(u.searchParams.get("code_challenge")??""),"missing or malformed S256 challenge");
 const state=u.searchParams.get("state");
 assert.ok(typeof state==="string"&&state.length>=32,"missing sealed state");
 const verifier=cookies(r).find(c=>/^wos-auth-verifier(?:-[^=;]+)?=/i.test(c)&&!/(?:^|;)\s*max-age=0(?:;|$)/i.test(c));
 assert.ok(verifier,"missing verifier cookie");
 for(const pattern of [/(?:^|;)\s*HttpOnly(?:;|$)/i,/(?:^|;)\s*Secure(?:;|$)/i,/(?:^|;)\s*SameSite=Lax(?:;|$)/i,/(?:^|;)\s*Path=\/(?:;|$)/i])assert.ok(pattern.test(verifier),"verifier cookie missing required security attribute");
 assert.ok(!/(?:^|;)\s*Domain=/i.test(verifier),"verifier cookie must be host-only");
 assert.ok(!hasLiveSession(r),"initiation minted authenticated session");
 return {state,challenge:u.searchParams.get("code_challenge"),cookie:verifier.split(";")[0]};
}
async function badCallback(request,query,headers={},recoveryOrigin){
 const r=await request("/callback?"+new URLSearchParams(query),headers);
 checkHeaders(r);
 assert.ok(r.status>=400&&r.status<600||redirects.has(r.status),"invalid callback returned success");
 if(redirects.has(r.status))assert.ok(new URL(r.headers.get("location"),"https://hub.example.test").pathname!=="/account","invalid callback redirected to account");
 assert.ok(!hasLiveSession(r),"invalid callback minted session");
 if(recoveryOrigin){assert.equal(r.status,303,"invalid callback must recover with fixed redirect");assert.equal(r.headers.get("location"),recoveryOrigin+"/sign-in-error");}
 const body=await r.text();
 assert.ok(!body.includes("invalid-fixture")&&!body.includes("accessToken")&&!body.includes("refreshToken"),"invalid callback exposed input or token details");
}
export async function checkEnabledBoundary(request,expected,{recovery=false}={}){
 const recoveryOrigin=recovery?new URL(expected.callback).origin:undefined;
 await denied(request);
 await denied(request,{cookie:"wos-session=invalid-fixture-cookie"});
 await denied(request,{"x-workos-session":"forged-session","x-workos-middleware":"true","x-url":"https://evil.example/account"});
 const a=await initiation(request,"/sign-in",expected);
 const b=await initiation(request,"/sign-up",expected);
 assert.ok(a.state!==b.state&&a.challenge!==b.challenge,"independent requests reused OAuth state or challenge");
 // Caller-supplied internal redirect headers must never override the fixed callback.
 const forged=await request("/sign-in",{"x-redirect-uri":"https://evil.example/callback","x-url":"https://evil.example/"});
 checkHeaders(forged);
 assert.equal(forged.status,400,"untrusted internal headers must be rejected");
 assert.ok(!forged.headers.has("location")&&!hasLiveSession(forged),"forged header request produced auth redirect or session");
 await badCallback(request,{code:"invalid-fixture",state:a.state},{},recoveryOrigin); // absent cookie
 await badCallback(request,{code:"invalid-fixture",state:b.state},{cookie:a.cookie},recoveryOrigin); // mismatched state
 await badCallback(request,{code:"invalid-fixture"},{cookie:a.cookie},recoveryOrigin); // absent state
 await badCallback(request,{code:"invalid-fixture",state:"invalid-fixture-state"},{cookie:"wos-auth-verifier=invalid-fixture"},recoveryOrigin);
 if(recovery){const page=await request("/sign-in-error");assert.equal(page.status,200);checkHeaders(page);assert.ok(!hasLiveSession(page));assert.match(await page.text(),/Sign-in could not be completed/);}

 console.log("PASS account denial, header isolation, login/signup S256, fresh state, secure verifier cookies, and rejected callbacks");
}
