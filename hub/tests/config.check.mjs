import test from "node:test";import assert from "node:assert/strict";import {hubConfig,hostedMode,safeConfigDiagnostic} from "../config.mjs";
const fixture={WORKOS_COOKIE_MAX_AGE:"28800",WORKOS_CLIENT_ID:"client_fixture",WORKOS_ISSUER:"https://api.workos.com/user_management/client_environment",NEXT_PUBLIC_WORKOS_REDIRECT_URI:"https://hub.example.test/callback",WORKOS_COOKIE_PASSWORD:"fixture-only-not-a-real-secret-123456789"};
test("exact HTTPS callback and independent environment issuer",()=>assert.deepEqual(hubConfig(fixture),{origin:"https://hub.example.test",callback:fixture.NEXT_PUBLIC_WORKOS_REDIRECT_URI}));
test("reject unsafe and incomplete deployment",()=>{for(const overrides of [{WORKOS_CLIENT_ID:""},{WORKOS_ISSUER:"https://other.example"},{WORKOS_ISSUER:"https://api.workos.com/user_management/client_fixture,https://api.workos.com/user_management/client_other"},{NEXT_PUBLIC_WORKOS_REDIRECT_URI:"http://hub.example.test/callback"},{NEXT_PUBLIC_WORKOS_REDIRECT_URI:"https://hub.example.test/callback?next=evil"},{RENDER_EXTERNAL_URL:"https://other.example"},{WORKOS_COOKIE_PASSWORD:"short"},{WORKOS_COOKIE_MAX_AGE:"28801"},{WORKOS_COOKIE_MAX_AGE:"0"},{WORKOS_API_KEY:"fixture"},{WORKOS_COOKIE_DOMAIN:"example.test"},{WORKOS_COOKIE_SAMESITE:"none"},{WORKOS_API_HOSTNAME:"other.example"}])assert.throws(()=>hubConfig({...fixture,...overrides}));});

test("hosting mode is explicit",()=>{assert.equal(hostedMode({SMI_HUB_AUTH:"bootstrap"}),"bootstrap");assert.equal(hostedMode({SMI_HUB_AUTH:"enabled"}),"enabled");assert.throws(()=>hostedMode({}));assert.throws(()=>hostedMode({SMI_HUB_AUTH:"true"}));});

test("configuration diagnostics expose fixed setting names, never input or unexpected error messages",()=>{
 const cases=[[{WORKOS_COOKIE_PASSWORD:"sensitive"},"WORKOS_COOKIE_PASSWORD"],[{NEXT_PUBLIC_WORKOS_REDIRECT_URI:"sensitive"},"NEXT_PUBLIC_WORKOS_REDIRECT_URI"],[{WORKOS_ISSUER:"sensitive"},"WORKOS_ISSUER"],[{RENDER_EXTERNAL_URL:"sensitive"},"RENDER_EXTERNAL_URL"]];
 for(const [overrides,expected] of cases){assert.throws(()=>hubConfig({...fixture,...overrides}),e=>safeConfigDiagnostic(e).includes(expected)&&!safeConfigDiagnostic(e).includes("sensitive"));}
 assert.equal(safeConfigDiagnostic(Error("sensitive")),"Unexpected configuration failure");
});
