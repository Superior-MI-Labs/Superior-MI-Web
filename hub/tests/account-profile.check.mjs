import test from "node:test";
import assert from "node:assert/strict";
import {accountProfile} from "../account-profile.mjs";
const env={WORKOS_ISSUER:"https://api.workos.com/user_management/client_environment",WORKOS_CLIENT_ID:"client_hub"};
function fixture(id,email,firstName,lastName){
 const claims={iss:env.WORKOS_ISSUER,client_id:env.WORKOS_CLIENT_ID,sub:id};
 return {user:{id,email,firstName,lastName,metadata:{private:"fixture"}},accessToken:"fixture."+Buffer.from(JSON.stringify(claims)).toString("base64url")+".fixture",refreshToken:"private-fixture"};
}
test("account projection uses only verified current subject and display fields",()=>{
 const a=fixture("user_a","a@example.test","A","Person");
 const b=fixture("user_b","b@example.test","B",null);
 assert.deepEqual(accountProfile(a,env),{email:"a@example.test",name:"A Person",emailStatus:"unknown"});
 assert.deepEqual(accountProfile(b,env),{email:"b@example.test",name:"B",emailStatus:"unknown"});
 assert.deepEqual(accountProfile(a,env),{email:"a@example.test",name:"A Person",emailStatus:"unknown"});
 assert.throws(()=>accountProfile({...a,user:b.user},env));
 assert.throws(()=>accountProfile({...a,impersonator:{}},env));
 assert.deepEqual(accountProfile(fixture("user_c",null,null,null),env),{email:"Not provided",name:"Not provided",emailStatus:"unknown"});
});

test("observer follows binding and cannot change account projection",()=>{
 const a=fixture("user_a","a@example.test","A","Person"),seen=[];
 assert.throws(()=>accountProfile({...a,user:{...a.user,id:"user_b"}},env,s=>seen.push(s)));
 assert.deepEqual(seen,[]);
 assert.deepEqual(accountProfile(a,env,s=>{seen.push(s);throw Error("unavailable")}),{email:"a@example.test",name:"A Person",emailStatus:"unknown"});
 assert.deepEqual(seen,["user_a"]);
});

test("email status is a bounded projection of the bound session, never inferred from login or provider name",()=>{
 const a=fixture("user_a","a@example.test","A","Person");
 for(const [value,expected] of [[true,"verified"],[false,"unverified"],[undefined,"unknown"],[null,"unknown"],["true","unknown"],[1,"unknown"]]){
  assert.equal(accountProfile({...a,user:{...a.user,emailVerified:value}},env).emailStatus,expected);
 }
 assert.equal(accountProfile({...a,user:{...a.user,email:null,emailVerified:true}},env).emailStatus,"unknown");
 assert.throws(()=>accountProfile({...a,user:{...a.user,id:"user_b",emailVerified:true}},env));
});
