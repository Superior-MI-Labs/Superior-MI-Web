// Credential-free check shared by deployed and built-runtime smoke tests.
// The previous staging release presented the same library on its home page.
import assert from "node:assert/strict";

const projectSlugs=["Superior-MI-Icon-Atlas","Atlas-Worlds","Backyard-Theorists","Interactive-Tabletop","Superior-MI-Studio","Browser-Extension","OpenAI-Plugin"];

export async function checkPublicLibrary(request,{requireDedicated=false}={}){
 const home=await request("/");
 assert.equal(home.status,200);
 const html=await home.text();
 assert.match(html,/Superior MI/);
 const dedicated=html.includes('href="/applications"');
 if(requireDedicated){
  assert.ok(dedicated,"Hub home must link to canonical applications route");
  assert.ok(html.includes('href="#main-content"')&&html.includes('id="main-content"'),"missing keyboard skip target");
  for(const route of ["/sign-in","/sign-up","/account","/account-help"])assert.ok(html.includes('href="'+route+'"'),"missing entry route "+route);
  assert.ok(!html.includes('id="profile"')&&!html.includes('id="security"')&&!html.includes("Check profile service")&&!html.includes("Check sign-in methods")&&!html.includes("Recent authentication")&&!html.includes("Account sessions")&&!html.includes('id="privacy"')&&!html.includes("Check password configuration")&&!html.includes("Save name")&&!html.includes("Verify and create password"),"public home rendered private account sections");
 }
 if(requireDedicated){
  const help=await request("/account-help");
  assert.equal(help.status,200);
  assert.match(help.headers.get("cache-control")??"",/no-store/i);
  assert.equal(help.headers.get("referrer-policy"),"no-referrer");
  assert.ok(!help.headers.getSetCookie().some(cookie=>/^wos-session=[^;\\s]+/.test(cookie)),"help minted session");
  const body=await help.text();
  assert.match(body,/Account access help/);
  assert.match(body,/Using another sign-in method/);
  assert.match(body,/do not automatically merge/);
  assert.ok(body.includes('id="linking-title"'),"missing identity-linking guidance target");
  assert.ok(body.includes('id="data-title"'),"missing public lifecycle guidance target");
  assert.match(body,/Self-service account export and deletion are not available/);
  assert.match(body,/not a published production privacy policy/);
  assert.ok(!body.includes('id="privacy"'),"help rendered protected privacy section");
  assert.ok(body.includes('href="/sign-in"'),"help must reuse existing hosted sign-in");
  for(const id of ["access-title","verify-title","linking-title","social-title","data-title","support-title"]){
   assert.ok(body.includes('href="#'+id+'"'),"help topic missing link: "+id);
   assert.ok(body.includes('id="'+id+'"'),"help topic missing target: "+id);
  }
  assert.ok(body.includes('href="/account"'),"help must link back to account center");
  assert.ok(!/<input\b|<form\b/i.test(body),"public help must not collect account inputs");
  assert.ok(!body.includes('id="profile"')&&!body.includes('id="security"'),"help rendered account sections");
 }
 let library=html;
 if(dedicated){
  assert.match(html,/Hub navigation/);
  assert.ok(html.includes('href="/account"'),"account navigation missing");
  assert.ok(!html.includes("https://superior-mi-labs.github.io/Superior-MI-Icon-Atlas/"),"home duplicated application directory");
  const page=await request("/applications");
  assert.equal(page.status,200);
  assert.match(page.headers.get("cache-control")??"",/no-store/i);
  assert.equal(page.headers.get("referrer-policy"),"no-referrer");
  assert.ok(!page.headers.getSetCookie().some(cookie=>/^wos-session=[^;\s]+/.test(cookie)),"public library minted a session");
  library=await page.text();
  assert.match(library,/Hub navigation/);
  assert.ok(library.includes('href="/account"'),"account navigation missing from library");
 }
 assert.match(library,/Application library/);
 for(const slug of projectSlugs){
  assert.ok(library.includes("https://superior-mi-labs.github.io/"+slug+"/"),"missing public project destination "+slug);
  assert.ok(library.includes("https://github.com/Superior-MI-Labs/"+slug),"missing public project source "+slug);
 }
 assert.ok(!library.includes("hub.account"),"nonpublic registry node in application directory");
 assert.ok(!library.includes("Your account"),"account profile returned in public library");
 console.log("PASS public application library ("+(dedicated?"dedicated route":"legacy home layout")+")");
}
