import test from "node:test";
import assert from "node:assert/strict";
import {rejectOffAccountIngress} from "../auth-boundary.mjs";
const req=(method="GET",headers={})=>new Request("https://hub.example.test/",{method,headers});
test("off-account ingress rejects SDK headers regardless of HTTP method or casing",()=>{
 for(const key of ["X-WorkOS-Session","x-workos-middleware","x-workos-future","X-URL","x-redirect-uri","x-sign-up-paths"]){
  for(const method of ["GET","POST","HEAD"])assert.equal(rejectOffAccountIngress(req(method,{[key]:"fixture"}))?.status,400);
 }
});
test("only anonymous read/navigation methods outside account, no action dispatch",()=>{
 for(const method of ["GET","HEAD","OPTIONS"])assert.equal(rejectOffAccountIngress(req(method)),null);
 for(const method of ["POST","PUT","PATCH","DELETE"])assert.equal(rejectOffAccountIngress(req(method))?.status,405);
 assert.equal(rejectOffAccountIngress(req("GET",{"Next-Action":"fixture"}))?.status,405);
 const response=rejectOffAccountIngress(req("POST"));
 assert.equal(response.headers.get("cache-control"),"no-store");
 assert.equal(response.headers.get("location"),null);
 assert.equal(response.headers.get("set-cookie"),null);
});
