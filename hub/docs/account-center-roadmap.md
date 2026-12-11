# Account Center delivery track
Status: operator-approved focus, AC1 candidate. This is a Hub product sequence under the organization platform release program, not a new security authority or cross-project task tracker. Coordinate in Web #10 and organization #2.
 
| Batch | Scope and exit |
| --- | --- |
| AC1 | Evolve the existing server-rendered landing and verified /account page into a responsive Account Center. Navigation within one protected page, truthful availability copy, readable profile, session sign-out, public library. Preserve authentication/verification/headers and no new scopes. Built smoke plus actual signed-in browser checks before declaring UX qualified. |
| AC2 | Characterize supported WorkOS identity editing, verification and recovery against the dedicated staging application. Prefer provider-hosted workflows where available. No duplicate profile store. Test account A/B and recovery, including inaccessible email and rejected updates. |
| AC3 | Supported authentication methods, session visibility and scoped revocation. Separate Hub session, Connect consent and device authority; test expiry, logout, targeted revocation and recovery. No broadened admin access without review. |
| AC4 | Device and integration visibility and owner-authorized removal; depends on P3a-R4/R6 and reviewed read/mutation contracts. No fabricated empty states or grants. |
| AC5 | First independently usable account-backed application operation with its owner, no extension or AI requirement. Public directory remains registry-derived. |
| AC6 | Account lifecycle and privacy: data ownership, export/deletion, retention, support and recovery. No central copy of application data. |
| AC7 | Public readiness: applicable ASVS evidence, accessibility, independent browser and failure qualification, operational readiness and provider configuration review. Public launch separately qualified. |

AC1 scope deliberately excludes new auth routes, provider settings, persistence, session or permission changes, dependencies and production deployment. Choose in-page navigation instead of nested protected routes until sections need independent server operations. Keep provider and app owners authoritative. Device/integration cards describe unavailable management, not an assertion that a user has no devices or grants.

## AC1 acceptance
- Anonymous /account requests, forged SDK headers, invalid cookies and callback rejection remain denied. Home/library remain anonymous and never contain profile fields; public library uses existing SiteRegistry. No raw token/subject/provider claims added to rendered output.
- Existing verified account profile is the only identity projection; sign-out retains its existing server action.
- Actual staging account A and B show only their respective profile; sign out and browser Back/refresh do not restore access. Test 320px, 390px and desktop widths, keyboard focus, skip link, section links, long name/email wrapping, zoom and sign-out. Record exact release and observed results separately from credential-free CI.
- No new connected-device, consent or permission claim. Do not enable public onboarding or modify provider settings for presentation work.
