import test from "node:test";import assert from "node:assert/strict";
import {assertHubSessionBinding} from "../session-binding.mjs";
const env={WORKOS_ISSUER:"https://api.workos.com/user_management/client_environment",WORKOS_CLIENT_ID:"client_hub"};
const claims={iss:env.WORKOS_ISSUER,client_id:env.WORKOS_CLIENT_ID,sub:"user_fixture"};
// Synthetic claims only: SDK owns signature and expiration checks.
const session=(c=claims)=>({user:{id:"user_fixture"},accessToken:"fixture."+Buffer.from(JSON.stringify(c)).toString("base64url")+".fixture"});
test("accept verified Hub session claims from distinct environment issuer",()=>assert.doesNotThrow(()=>assertHubSessionBinding(session(),env)));
test("reject cross-client, cross-environment, wrong subject, missing claims and impersonation",()=>{
 for(const c of [{...claims,client_id:"client_environment"},{...claims,iss:"https://api.workos.com/user_management/client_other"},{...claims,sub:"user_other"},{...claims,client_id:undefined},null])assert.throws(()=>assertHubSessionBinding(session(c),env),/Hub session binding rejected/);
 for(const v of [{...session(),impersonator:{}},{...session(),accessToken:"malformed"},{...session(),user:null}])assert.throws(()=>assertHubSessionBinding(v,env),/Hub session binding rejected/);
});
