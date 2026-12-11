# Account Center delivery track
Status: operator-approved focus, AC1 merged; signed-in visual acceptance pending. AC2a candidate. This is a Hub product sequence under the organization platform release program, not a new security authority or cross-project task tracker. Coordinate in Web #10 and organization #2.
 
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

## AC2 identity and recovery decision (2026-12-11)

Read-only inspection of the dedicated staging application and its environment confirms password authentication and required email verification are enabled; Google sign-in has prior live qualification. The dedicated Hub has no configured web origins or custom password-reset URL. Passkeys and MFA are not enabled at environment level. These are staging configuration observations, not proof of each actual flow. Do not hardcode provider method availability into the UI. AC2a reuses the existing sign-in initiation and adds a public account access help page; it shows a finite email verification state from the already-bound SDK user, not an inferred status or a fresh provider lookup.

Compare three approaches:
1. Provider-hosted recovery and user-scoped self-service widgets (preferred). Hosted AuthKit already supports reset and verification. WorkOS documents UserProfile, UserSecurity and UserSessions widgets, with user-scoped tokens and elevated re-verification for sensitive changes. The exact keyless Next.js session token/widget acceptance, dedicated origin configuration, token delivery and refresh behavior must be proven before adopting. Do not reuse Connect tokens, emit a raw bearer into SSR HTML, silently add AuthKitProvider globally, or relax the existing account binding.
2. Management API from Hub. The existing keyless config deliberately rejects WORKOS_API_KEY. A general management credential would expand blast radius and force a new trust boundary. Defer unless a narrowly scoped server-side alternative is demonstrably required and explicitly reviewed.
3. New Superior MI profile database, password/recovery or MFA system. Reject: duplicates provider identity authority and creates unnecessary takeover/recovery risk.

Sources: https://workos.com/docs/authkit/hosted-ui ; https://workos.com/docs/sdks/authkit-nextjs ; https://workos.com/docs/widgets/user-profile ; https://workos.com/docs/widgets/tokens ; https://workos.com/docs/widgets-api/authentication-tokens ; https://workos.com/docs/widgets/user-security ; https://workos.com/docs/widgets/user-sessions .

AC2b: qualify exact SDK and provider-supported user-scoped self-service, including token audience/session binding and stale/revoked credentials, exact CORS origin, A/B subject isolation, name edits and consistent refresh of the bound projection, verified email change with recent authentication and failed/replayed challenge, password reset for a disposable password account, social recovery and inaccessible email policy. No account mutation, API key, token disclosure, CORS or provider settings change in AC2a. Do not claim full AC2 or recovery qualification from public route smoke.
