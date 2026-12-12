// Shared built and deployed public-page contract. No credentials or mutations.
import assert from "node:assert/strict";
const projectSlugs=["Superior-MI-Icon-Atlas","Atlas-Worlds","Backyard-Theorists","Interactive-Tabletop","Superior-MI-Studio","Browser-Extension","OpenAI-Plugin"];
const privateMarkers=['id="profile"','id="security"','id="privacy"',"Check profile service","Check sign-in methods","Recent authentication","Account sessions","Check password configuration","Save name","Verify and create password"];
async function publicPage(request,path){
 const page=await request(path);
 assert.equal(page.status,200,path);
 assert.match(page.headers.get("cache-control")??"",/\bno-store\b/i,path+" cache policy");
 assert.equal(page.headers.get("referrer-policy"),"no-referrer");
 assert.equal(page.headers.get("x-content-type-options"),"nosniff");
 assert.equal(page.headers.get("x-frame-options"),"DENY");
 for(const directive of ["camera=()","microphone=()","geolocation=()"])assert.ok((page.headers.get("permissions-policy")??"").includes(directive),path+" permission policy");
 assert.ok(!page.headers.getSetCookie().some(cookie=>/^wos-(?:session|auth-verifier(?:-[^=;]+)?)=[^;\s]+/i.test(cookie)&&!/(?:^|;)\s*max-age=0(?:;|$)/i.test(cookie)),path+" minted auth cookie");
 const body=await page.text();
 assert.match(body,/<html[^>]*\blang="en"/i);
 const robots=body.match(/<meta\b[^>]*\bname="robots"[^>]*>/i)?.[0]??"";
 assert.match(robots,/\bnoindex\b/i,path+" staging search exclusion");
 assert.ok(body.includes('href="#main-content"')&&body.includes('id="main-content"'),path+" missing keyboard skip target");
 assert.match(body,/Hub navigation/);
 assert.ok(body.includes('href="/account"')&&body.includes('href="/account-help"'),path+" missing account/help navigation");
 assert.ok(!privateMarkers.some(marker=>body.includes(marker)),path+" rendered protected account controls");
 assert.ok(!/<input\b|<form\b/i.test(body),path+" public page rendered form");
 return body;
}
export async function checkPublicLibrary(request){
 const html=await publicPage(request,"/");
 assert.match(html,/Superior MI/);
 for(const route of ["/sign-in","/sign-up","/applications"])assert.ok(html.includes('href="'+route+'"'),"missing entry route "+route);
 assert.ok(!html.includes("https://superior-mi-labs.github.io/Superior-MI-Icon-Atlas/"),"home duplicated application directory");
 const help=await publicPage(request,"/account-help");
 assert.match(help,/Account access help/);
 assert.match(help,/Using another sign-in method/);
 assert.match(help,/do not automatically merge/);
 assert.match(help,/Self-service account export and deletion are not available/);
 assert.match(help,/not a published production privacy policy/);
 assert.ok(help.includes('href="/sign-in"'),"help must reuse hosted sign-in");
 for(const id of ["access-title","verify-title","linking-title","social-title","data-title","support-title"]){
  assert.ok(help.includes('href="#'+id+'"'),"help topic missing link: "+id);
  assert.ok(help.includes('id="'+id+'"'),"help topic missing target: "+id);
 }
 const recovery=await publicPage(request,"/sign-in-error");
 assert.match(recovery,/Sign-in could not be completed/);
 assert.match(recovery,/Do not share authentication codes, tokens or cookies/);
 assert.ok(recovery.includes('href="/sign-in">Try again</a>'),"recovery retry destination changed");
 assert.ok(recovery.includes('href="/account-help">Account access help</a>'),"recovery help destination changed");
 assert.ok(recovery.includes('href="/">Return to Hub</a>'),"recovery home destination changed");
 const library=await publicPage(request,"/applications");
 assert.match(library,/Application library/);
 for(const slug of projectSlugs){
  assert.ok(library.includes("https://superior-mi-labs.github.io/"+slug+"/"),"missing public project destination "+slug);
  assert.ok(library.includes("https://github.com/Superior-MI-Labs/"+slug),"missing public project source "+slug);
 }
 assert.ok(!library.includes("hub.account"),"nonpublic registry node in application directory");
 assert.ok(!library.includes("Your account"),"account profile returned in public library");
 console.log("PASS shared public landing, recovery/privacy help, application library, staging headers and navigation");
}
