// Staging-only, server-side self-service. The session must
// already have been independently verified by AuthKit on this request.
import {createHash,createHmac,timingSafeEqual} from "node:crypto";
import {assertHubSessionBinding} from "./session-binding.mjs";
const origin="https://superior-mi-hub.onrender.com";
const endpoint="https://api.workos.com/_widgets/UserProfile/me";
const authenticationEndpoint="https://api.workos.com/_widgets/UserProfile/authentication-information";
const sessionsEndpoint="https://api.workos.com/_widgets/UserProfile/sessions";
const widgetsEndpoint="https://api.workos.com/client/graphql";
const passwordContractQuery="query HubPasswordContract { me { id emailVerified passwordSet } authenticationSettings { passwordAuthEnabled } }";
const inventorySettingsQuery="query HubSecurityInventory { me { id emailVerified passwordSet } authenticationSettings { passwordAuthEnabled mfaEnabled mfaRequired passkeyAuthEnabled } }";
const maxBytes=32*1024;
export function profileServiceCheckEnabled(env=process.env){
 return env.SMI_HUB_AUTH==="enabled"&&env.RENDER_EXTERNAL_URL===origin&&env.NEXT_PUBLIC_WORKOS_REDIRECT_URI===origin+"/callback";
}
async function readProfile(response){
 if(!response.body)throw Error("invalid profile");
 const declared=response.headers.get("content-length");
 if(declared!==null&&(!/^\d+$/.test(declared)||Number(declared)>maxBytes)){void response.body.cancel().catch(()=>{});throw Error("invalid profile");}
 const reader=response.body.getReader(),decoder=new TextDecoder("utf-8",{fatal:true});
 let size=0,text="";
 try{
  for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes)throw Error("invalid profile");text+=decoder.decode(value,{stream:true});}
  text+=decoder.decode();
  return JSON.parse(text);
 }finally{void reader.cancel().catch(()=>{});}
}
// Private transport for fixed provider-owned self-service endpoints.
// No HTTP caller supplies URL, operation, headers, account ID or token.
async function requestProviderJson(session,request,target,{body,writing=false,method,expectedStatus=200,elevatedToken}={}){
 const posting=body!==undefined;
 const headers={Authorization:"Bearer "+session.accessToken,Accept:"application/json"};
 if(posting)headers["Content-Type"]="application/json";
 if(elevatedToken!==undefined)headers["x-elevated-access-token"]=elevatedToken;
 const r=await request(target,{method:method??(posting?"POST":"GET"),headers,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(3000),...(posting?{body:JSON.stringify(body)}:{})});
 if(r.status!==expectedStatus){
  void r.body?.cancel().catch(()=>{});
  return {status:r.status===401||r.status===403?"provider_rejected":writing?"write_uncertain":"unavailable"};
 }
 return {status:"matched",payload:await readProfile(r)};
}
function requestSelf(session,request,target,names){
 return requestProviderJson(session,request,target,{body:names,writing:names!==undefined});
}
async function requestProfile(session,request,names){
 const result=await requestSelf(session,request,endpoint,names);
 if(result.status!=="matched")return result;
 const writing=names!==undefined,profile=result.payload;
 if(!profile||typeof profile.id!=="string"||!profile.id||typeof profile.email!=="string")return {status:writing?"write_uncertain":"unavailable"};
 if(profile.id!==session.user.id)return {status:writing?"write_uncertain":"subject_mismatch"};
 return {status:"matched",profile};
}
export async function checkProfileService(session,env=process.env,request=fetch){
 if(!profileServiceCheckEnabled(env))return "disabled";
 try{assertHubSessionBinding(session,env);}catch{return "session_rejected";}
 try{return (await requestProfile(session,request)).status;}catch{return "unavailable";}
}
// Explicit staging operator gate, intentionally off by default.
export function profileEditingEnabled(env=process.env){
 return profileServiceCheckEnabled(env)&&env.SMI_HUB_PROFILE_EDITING==="enabled";
}
// A non-authorizing form correlation value, not a credential. Binding remains
// enforced by AuthKit and the provider on every call; no raw ID leaves server.
function sessionCorrelation(session,env,purpose,fields=[]){
 if(!profileServiceCheckEnabled(env))return null;
 try{assertHubSessionBinding(session,env);}catch{return null;}
 if(typeof session.sessionId!=="string"||!session.sessionId||session.sessionId.length>256)return null;
 return createHash("sha256").update(JSON.stringify([purpose,env.WORKOS_ISSUER,env.WORKOS_CLIENT_ID,session.user.id,session.sessionId,...fields])).digest("hex");
}
export function profileEditBinding(session,env=process.env,includeNames=true){
 if(!profileEditingEnabled(env))return null;
 return sessionCorrelation(session,env,"hub-profile-edit-v1",includeNames?[session?.user?.firstName??"",session?.user?.lastName??""]:[]);
}
export function authenticationCheckBinding(session,env=process.env){
 return sessionCorrelation(session,env,"hub-authentication-check-v1");
}
export function validateProfileNames(form){
 if(!(form instanceof FormData))return null;
 const names={};
 for(const key of ["firstName","lastName"]){
  const values=form.getAll(key);
  if(values.length!==1||typeof values[0]!=="string"||values[0].length>100||/\p{Cc}/u.test(values[0]))return null;
  names[key]=values[0].trim();
 }
 if(!names.firstName&&!names.lastName)return null;
 return names;
}
function matchesNames(profile,names){
 return ["firstName","lastName"].every(key=>(profile[key]??"")===names[key]);
}
export async function updateProfileNames(session,binding,form,env=process.env,request=fetch){
 if(!profileEditingEnabled(env))return "disabled";
 const expected=profileEditBinding(session,env);
 if(!expected)return "session_rejected";
 if(binding!==expected)return "stale_form";
 const names=validateProfileNames(form);
 if(!names)return "invalid_names";
 // Read first to verify the provider agrees on the active subject. A browser
 // receipt from an earlier check is never an authorization or write grant.
 let before;
 try{before=await requestProfile(session,request);}catch{return "unavailable";}
 if(before.status!=="matched")return before.status;
 if(matchesNames(before.profile,names))return "saved";
 // WorkOS social sign-in can overwrite profile names. Never offer a durable
 // name mutation when linked OAuth identities exist or are not known.
 const linked=before.profile.oauthProfiles;
 if(linked!==null&&(!linked||typeof linked!=="object"||Array.isArray(linked)))return "identity_source_unknown";
 if(linked!==null&&Object.keys(linked).length!==0)return "provider_managed";
 // Avoid blindly overwriting changes made since this form/session was rendered.
 // This is an advisory preflight, not an atomic compare-and-swap at WorkOS.
 if(!matchesNames(before.profile,{firstName:session.user.firstName??"",lastName:session.user.lastName??""}))return "stale_profile";
 try{
  const result=await requestProfile(session,request,names);
  if(result.status!=="matched")return result.status;
  return matchesNames(result.profile,names)?"saved":"write_uncertain";
 }catch{return "write_uncertain";}
}

const record=value=>value!==null&&typeof value==="object"&&!Array.isArray(value);
const oauthKeys=Object.freeze({google:"GoogleOAuth",apple:"AppleOAuth",github:"GithubOAuth",microsoft:"MicrosoftOAuth"});
function socialStatus(profiles,key){
 if(profiles===null)return "not_reported";
 if(!record(profiles))return "unknown";
 if(!Object.hasOwn(profiles,key))return "not_reported";
 const p=profiles[key];
 return record(p)&&typeof p.id==="string"&&p.id.length>0?"linked":"unknown";
}
function factorStatus(methods,key,provider){
 if(!record(methods)||!Object.hasOwn(methods,key))return "unknown";
 const value=methods[key];
 if(value===null)return "not_reported";
 if(!record(value)||value.provider!==provider||typeof value.isSetUp!=="boolean")return "unknown";
 // Passkey records can be incomplete. Never expose their IDs or counts.
 if(key==="Passkey"&&(!Array.isArray(value.passKeys)||value.isSetUp!==Boolean(value.passKeys.length)||value.passKeys.some(p=>!record(p)||typeof p.id!=="string"||!p.id)))return "unknown";
 return value.isSetUp?"configured":"not_configured";
}
// Only a finite allowlisted snapshot crosses the server/client boundary.
// Missing fields are not negative evidence. Configured does not mean usable
// after an email change, and a second factor is not a recovery credential.
function projectAuthentication(profile,auth,password){
 const social=Object.fromEntries(Object.entries(oauthKeys).map(([key,provider])=>[key,socialStatus(profile.oauthProfiles,provider)]));
 const otherSocial=record(profile.oauthProfiles)&&Object.keys(profile.oauthProfiles).some(k=>!Object.values(oauthKeys).includes(k))?"unknown":profile.oauthProfiles===null||record(profile.oauthProfiles)?"not_reported":"unknown";
 const methods=auth?.data?.verificationMethods;
 return {social,otherSocial,password:password.status==="matched"?(password.passwordSet?"configured":"not_configured"):"unknown",passkey:factorStatus(methods,"Passkey","Passkey"),mfa:factorStatus(methods,"Mfa","MFA")};
}
// Provider session records can span applications. Select only the exact SDK
// session ID, after validating every returned record's subject. Never infer
// that another session belongs to this Hub or expose its ID or metadata.
const authenticationFlags=Object.freeze({
 usedPasswordAuth:"password",usedPasskeyAuth:"passkey",usedGoogleOauth:"google",
 usedAppleOauth:"apple",usedGithubOauth:"github",usedMicrosoftOauth:"microsoft",
 usedBitbucketOauth:"bitbucket",usedGitLabOauth:"gitlab",usedLinkedInOauth:"linkedin",
 usedSlackOauth:"slack",usedXeroOauth:"xero",usedSsoAuth:"sso",usedMagicAuth:"magic_auth"
});
function sessionMethodEvidence(row){
 if(row.usedImpersonation!==false||row.impersonatorUserId||row.impersonatorEmail)return {status:"unknown"};
 if(Object.keys(authenticationFlags).some(k=>typeof row[k]!=="boolean"))return {status:"unknown"};
 const methods=Object.entries(authenticationFlags).filter(([key])=>row[key]).map(([,method])=>method);
 return methods.length?{status:"reported",methods}:{status:"unknown"};
}
function sessionFailure(status){
 return {currentSession:{status},sessions:{status}};
}
// Reuse the same provider response for both the current session receipt and
// the account-level overview. These are provider-reported sign-ins, not
// registered devices, active remote connections, or a revocation target list.
function projectSessions(session,payload){
 if(!record(payload)||!Array.isArray(payload.data))return sessionFailure("unavailable");
 if(payload.data.some(row=>!record(row)||typeof row.id!=="string"||!row.id||typeof row.userlandUserId!=="string"||!row.userlandUserId))return sessionFailure("unavailable");
 if(payload.data.some(row=>row.userlandUserId!==session.user.id))return sessionFailure("subject_mismatch");
 if(new Set(payload.data.map(row=>row.id)).size!==payload.data.length)return sessionFailure("unavailable");
 const current=payload.data.find(row=>row.id===session.sessionId);
 // No raw identifiers, device metadata, organization, precise activity or
 // location information in the projection. Keep it capped for the UI.
 const rows=payload.data.filter(row=>row!==current);
 if(current)rows.unshift(current);
 const items=rows.slice(0,20).map(row=>({current:row===current,...sessionMethodEvidence(row)}));
 return {currentSession:current?sessionMethodEvidence(current):{status:"not_reported"},sessions:{status:"reported",count:rows.length,items,truncated:rows.length>items.length}};
}
async function readCurrentSession(session,request){
 try{
  const result=await requestSelf(session,request,sessionsEndpoint);
  return result.status==="matched"?projectSessions(session,result.payload):sessionFailure(result.status);
 }catch{return sessionFailure("unavailable");}
}
export async function checkAuthenticationMethods(session,binding,env=process.env,request=fetch){
 if(!profileServiceCheckEnabled(env))return {status:"disabled"};
 const expected=authenticationCheckBinding(session,env);
 if(!expected)return {status:"session_rejected"};
 if(binding!==expected)return {status:"stale_form"};
 let profile;
 try{profile=await requestProfile(session,request);}catch{return {status:"unavailable"};}
 if(profile.status!=="matched")return {status:profile.status};
 // The second endpoint is provider-defined self access without a subject
 // field; send the same bound token as the successfully matched profile.
 // No call if preflight failed, and no cross-user fallback or admin key.
 const [info,sessionEvidence,password]=await Promise.all([
  requestSelf(session,request,authenticationEndpoint).catch(()=>({status:"unavailable"})),
  readCurrentSession(session,request),
  readSecurityInventorySettings(session,binding,env,request)
 ]);
 const {currentSession,sessions}=sessionEvidence;
 if(password.status==="subject_mismatch"||currentSession.status==="subject_mismatch")return {status:"subject_mismatch"};
 const validInfo=info.status==="matched"&&record(info.payload?.data?.verificationMethods);
 const snapshot=projectAuthentication(profile.profile,validInfo?info.payload:null,password);
 const partial=!validInfo||Object.values(snapshot.social).includes("unknown")||[snapshot.otherSocial,snapshot.password,snapshot.passkey,snapshot.mfa].includes("unknown");
 return {status:"matched",securityStatus:validInfo?(partial?"partial":"reported"):info.status==="provider_rejected"?"provider_rejected":"unavailable",snapshot,currentSession,sessions,password};
}

// Recent authentication is not a new session authority. The SDK reads the
// auth_time of the independently verified request session; a refresh alone
// must not count as fresh authentication. Only finite status reaches UI.
const recentAuthMaxAge=300;
function checkSessionCorrelation(session,binding,env){
 if(!profileServiceCheckEnabled(env))return "disabled";
 const expected=authenticationCheckBinding(session,env);
 if(!expected)return "session_rejected";
 return expected===binding?"matched":"stale_form";
}
export async function recentAuthenticationStatus(session,binding,checkRecentAuth,env=process.env,now=Date.now){
 const status=checkSessionCorrelation(session,binding,env);
 if(status!=="matched")return status;
 try{
  const result=await checkRecentAuth({maxAge:recentAuthMaxAge});
  if(!result||typeof result.isStale!=="boolean"||!(result.authenticatedAt instanceof Date))return "unknown";
  const time=result.authenticatedAt.getTime(),current=now();
  // The pinned SDK tolerates any future auth_time. Our sensitive-operation
  // policy fails closed on malformed or implausibly future timestamps.
  if(!Number.isSafeInteger(time)||time<=0||time%1000!==0||!Number.isFinite(current)||time>current)return "unknown";
  return !result.isStale&&Math.floor(current/1000)-time/1000<=recentAuthMaxAge?"recent":"stale";
 }catch{return "unavailable";}
}
export async function prepareFreshSignIn(session,binding,getSignInUrl,env=process.env){
 const status=checkSessionCorrelation(session,binding,env);
 if(status!=="matched")return {status};
 try{
  // No pending operation, caller-selected identity, login hint, callback,
  // or return target. The SDK owns PKCE and sealed OAuth state.
  const url=await getSignInUrl({maxAge:0,returnTo:"/account",redirectUri:env.NEXT_PUBLIC_WORKOS_REDIRECT_URI});
  const u=new URL(url);
  const expected={client_id:env.WORKOS_CLIENT_ID,redirect_uri:env.NEXT_PUBLIC_WORKOS_REDIRECT_URI,response_type:"code",provider:"authkit",screen_hint:"sign-in",max_age:"0",code_challenge_method:"S256"};
  if(u.origin!=="https://api.workos.com"||u.pathname!=="/user_management/authorize"||u.username||u.password||u.hash||Object.entries(expected).some(([key,value])=>u.searchParams.getAll(key).length!==1||u.searchParams.get(key)!==value)||!u.searchParams.get("state")||!u.searchParams.get("code_challenge"))return {status:"unavailable"};
  return {status:"redirect",url};
 }catch{return {status:"unavailable"};}
}

/**
 * Public Widgets GraphQL password configuration source, live-tested once.
 * Kept separate internally for regression tests and future eligibility checks.
 * This POST carries a fixed read-only query, not a mutation. No generic query
 * forwarding, credentials, target subject, or response payload reaches UI.
 */
export async function checkPasswordContract(session,binding,env=process.env,request=fetch){
 return readPasswordSettings(session,binding,env,request,false);
}
async function readSecurityInventorySettings(session,binding,env,request){
 return readPasswordSettings(session,binding,env,request,true);
}
async function readPasswordSettings(session,binding,env,request,includeFactorPolicy){
 const status=checkSessionCorrelation(session,binding,env);
 if(status!=="matched")return {status};
 let result;
 try{
  result=await requestProviderJson(session,request,widgetsEndpoint,{body:includeFactorPolicy?{query:inventorySettingsQuery,operationName:"HubSecurityInventory"}:{query:passwordContractQuery,operationName:"HubPasswordContract"}});
 }catch{return {status:"unavailable"};}
 if(result.status!=="matched")return {status:result.status};
 const payload=result.payload;
 // GraphQL can report authorization or resolver failure at HTTP 200.
 // Even partial data with errors is not sufficient contract evidence.
 if(!record(payload))return {status:"unavailable"};
 if(Object.hasOwn(payload,"errors")&&(!Array.isArray(payload.errors)||payload.errors.length>0))return {status:"query_rejected"};
 const me=payload.data?.me,settings=payload.data?.authenticationSettings;
 if(!record(me)||typeof me.id!=="string"||!me.id)return {status:"unavailable"};
 if(me.id!==session.user.id)return {status:"subject_mismatch"};
 if(typeof me.emailVerified!=="boolean"||typeof me.passwordSet!=="boolean"||!record(settings)||typeof settings.passwordAuthEnabled!=="boolean")return {status:"partial"};
 // Provider-reported facts are not permission to enroll, or evidence of
 // a usable recovery credential. Elevated verification is not performed.
 const password={status:"matched",emailVerified:me.emailVerified,passwordSet:me.passwordSet,passwordAuthEnabled:settings.passwordAuthEnabled};
 if(!includeFactorPolicy)return password;
 const policyValue=key=>typeof settings[key]==="boolean"?(settings[key]?"yes":"no"):"unknown";
 return {...password,factorPolicy:{mfaEnabled:policyValue("mfaEnabled"),mfaRequired:policyValue("mfaRequired"),passkeyEnabled:policyValue("passkeyAuthEnabled")}};
}


// Disposable-account pilot. This is not a credential authority: WorkOS owns
// email delivery, verification, elevated proof, policy and password storage.
// The signed challenge cookie only correlates two Hub requests. It contains
// no password, email, user ID, OTP, session token or elevated token.
const pilotRoot="https://api.workos.com/_widgets/UserProfile/";
const challengeLifetime=300_000;
const pilotMaxWindow=7_200_000;
const challengePattern=/^[A-Za-z0-9_-]{1,256}$/;
export const passwordPilotCookie="__Secure-smi-password-challenge";
function pilotDeadline(env,now){
 const raw=env.SMI_HUB_PASSWORD_PILOT_UNTIL;
 if(typeof raw!=="string")return null;
 const expiry=Date.parse(raw);
 if(!Number.isFinite(expiry)||!Number.isFinite(now)||new Date(expiry).toISOString()!==raw||expiry<=now||expiry-now>pilotMaxWindow)return null;
 return expiry;
}
export function passwordPilotBinding(session,env=process.env,now=Date.now()){
 if(!profileServiceCheckEnabled(env)||env.SMI_HUB_PASSWORD_PILOT!=="enabled"||!/^user_[A-Za-z0-9]{1,128}$/.test(env.SMI_HUB_PASSWORD_PILOT_SUBJECT??"")||session?.user?.id!==env.SMI_HUB_PASSWORD_PILOT_SUBJECT||typeof env.WORKOS_COOKIE_PASSWORD!=="string"||env.WORKOS_COOKIE_PASSWORD.length<32)return null;
 const expiry=pilotDeadline(env,now);
 if(expiry===null)return null;
 return sessionCorrelation(session,env,"hub-password-pilot-v1",[expiry]);
}
function challengeMac(payload,env){
 return createHmac("sha256",env.WORKOS_COOKIE_PASSWORD).update("smi-hub-password-challenge-v1\0"+payload).digest("hex");
}
function issueChallenge(challenge,binding,env,now){
 const expiresAt=Math.min(now+challengeLifetime,pilotDeadline(env,now)??now);
 const payload=Buffer.from(JSON.stringify({challenge,binding,expiresAt}),"utf8").toString("base64url");
 return payload+"."+challengeMac(payload,env);
}
function readChallenge(value,binding,env,now){
 try{
  if(typeof value!=="string"||value.length>1500)return null;
  const parts=value.split(".");
  if(parts.length!==2||!/^[A-Za-z0-9_-]+$/.test(parts[0])||!/^[a-f0-9]{64}$/.test(parts[1]))return null;
  if(!timingSafeEqual(Buffer.from(parts[1],"hex"),Buffer.from(challengeMac(parts[0],env),"hex")))return null;
  const decoded=JSON.parse(Buffer.from(parts[0],"base64url").toString("utf8"));
  if(!record(decoded)||decoded.binding!==binding||typeof decoded.challenge!=="string"||!challengePattern.test(decoded.challenge)||!Number.isSafeInteger(decoded.expiresAt)||decoded.expiresAt<=now||decoded.expiresAt>now+challengeLifetime||decoded.expiresAt>(pilotDeadline(env,now)??0))return null;
  return decoded;
 }catch{return null;}
}
async function pilotPreflight(session,binding,checkRecentAuth,env,request,now){
 const expected=passwordPilotBinding(session,env,now());
 if(!expected)return "disabled";
 if(binding!==expected)return "stale_form";
 const readBinding=authenticationCheckBinding(session,env);
 if(await recentAuthenticationStatus(session,readBinding,checkRecentAuth,env,now)!=="recent")return "reauthenticate";
 const config=await checkPasswordContract(session,readBinding,env,request);
 if(config.status!=="matched")return config.status==="subject_mismatch"?"subject_mismatch":"unavailable";
 if(config.passwordSet)return "already_configured";
 if(!config.emailVerified||!config.passwordAuthEnabled)return "not_eligible";
 return "ready";
}
// Only called by the protected account action. Never serialize challengeCookie
// into an action result; set the host-only HttpOnly cookie instead.
export async function beginPasswordPilot(session,binding,existingCookie,checkRecentAuth,env=process.env,request=fetch,now=Date.now){
 const expected=passwordPilotBinding(session,env,now());
 if(!expected)return {status:"disabled"};
 if(binding!==expected)return {status:"stale_form"};
 if(readChallenge(existingCookie,binding,env,now()))return {status:"challenge_pending"};
 const ready=await pilotPreflight(session,binding,checkRecentAuth,env,request,now);
 if(ready!=="ready")return {status:ready};
 if(passwordPilotBinding(session,env,now())!==binding)return {status:"disabled"};
 try{
  const result=await requestProviderJson(session,request,pilotRoot+"send-verification",{method:"POST",writing:true});
  if(result.status!=="matched")return {status:result.status==="provider_rejected"?"provider_rejected":"send_uncertain"};
  const challenge=result.payload?.authenticationChallenge;
  if(result.payload?.type!=="EmailVerification"||typeof challenge!=="string"||!challengePattern.test(challenge)||passwordPilotBinding(session,env,now())!==binding)return {status:"send_uncertain"};
  return {status:"challenge_sent",challengeCookie:issueChallenge(challenge,binding,env,now())};
 }catch{return {status:"send_uncertain"};}
}
function enrollmentInput(form){
 if(!(form instanceof FormData))return null;
 const get=key=>{const values=form.getAll(key);return values.length===1&&typeof values[0]==="string"?values[0]:null;};
 const code=get("code"),password=get("password"),confirm=get("confirm");
 // Provider owns code and password policy. Local limits only constrain shape
 // and request size; preserve password bytes exactly (no trim/normalization).
 if(typeof code!=="string"||!/^[A-Za-z0-9]{1,64}$/.test(code.trim())||typeof password!=="string"||!password||Buffer.byteLength(password,"utf8")>1024||password!==confirm)return null;
 return {code:code.trim(),password};
}
export async function completePasswordPilot(session,binding,challengeCookie,form,checkRecentAuth,env=process.env,request=fetch,now=Date.now){
 const expected=passwordPilotBinding(session,env,now());
 if(!expected)return "disabled";
 if(binding!==expected)return "stale_form";
 const challenge=readChallenge(challengeCookie,binding,env,now());
 if(!challenge)return "challenge_required";
 const input=enrollmentInput(form);
 if(!input)return "invalid_input";
 const ready=await pilotPreflight(session,binding,checkRecentAuth,env,request,now);
 if(ready!=="ready")return ready;
 if(!readChallenge(challengeCookie,binding,env,now())||passwordPilotBinding(session,env,now())!==binding)return "challenge_required";
 let proof;
 try{
  const verified=await requestProviderJson(session,request,pilotRoot+"verify",{body:{code:input.code,authenticationChallengeId:challenge.challenge},writing:true});
  if(verified.status!=="matched")return verified.status==="provider_rejected"?"verification_rejected":"verification_uncertain";
  proof=verified.payload;
 }catch{return "verification_uncertain";}
 const expiresAt=typeof proof?.expiresAt==="string"?Date.parse(proof.expiresAt):NaN;
 const token=proof?.elevatedAccessToken;
 const current=now();
 if(typeof token!=="string"||!/^[\x21-\x7e]{1,8192}$/.test(token)||!Number.isFinite(expiresAt)||expiresAt<=current||expiresAt-current>605_000)return "verification_uncertain";
 // Never persist/return the elevated bearer. Recheck admission after the
 // network hop, then use it immediately for the password-only operation.
 if(passwordPilotBinding(session,env,current)!==binding||!readChallenge(challengeCookie,binding,env,current)||await recentAuthenticationStatus(session,authenticationCheckBinding(session,env),checkRecentAuth,env,now)!=="recent")return "reauthenticate";
 const admittedAt=now();
 if(passwordPilotBinding(session,env,admittedAt)!==binding||!readChallenge(challengeCookie,binding,env,admittedAt)||expiresAt<=admittedAt)return "reauthenticate";
 try{
  const created=await requestProviderJson(session,request,pilotRoot+"create-password",{body:{password:input.password},writing:true,expectedStatus:201,elevatedToken:token});
  if(created.status!=="matched")return created.status==="provider_rejected"?"write_rejected":"write_uncertain";
  if(created.payload?.success!==true)return "write_uncertain";
 }catch{return "write_uncertain";}
 const receipt=await checkPasswordContract(session,authenticationCheckBinding(session,env),env,request);
 return receipt.status==="matched"&&receipt.passwordSet===true?"created":"created_check_needed";
}
