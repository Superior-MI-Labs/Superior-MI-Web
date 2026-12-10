# Live staging account qualification

Use the dedicated Superior MI Hub AuthKit application only. Do not use production accounts, share cookies or tokens, revoke all sessions, or alter other applications. The deployed browser flow uses WorkOS and the server-side session boundary; the Hub is not an identity store.

## Evidence and limits
- First Google sign-in: operator confirmed successful account login; WorkOS independently confirmed a session issued for the dedicated Hub application on 2026-12-01 UTC. Earlier failed callback session revoked.
- Logout and re-login: operator reported success. The separate controlled revocation test independently proved server-side session invalidation.
- Two-account profile isolation: operator confirmed two independent browser sessions display their own account information.
- Controlled revocation: WorkOS confirmed the selected staging Hub session revoked at 2026-12-01 02:01:32 UTC. Operator observed access denial, second account remained signed in, and WorkOS confirmed a newly issued GoogleOAuth Hub session at 02:02:33 UTC. See [Web #10](https://github.com/Superior-MI-Labs/Superior-MI-Web/issues/10). No session IDs or account details retained here.
- Synthetic tests for subject and application binding and account display projection are regression gates, not real multi-account isolation.
- Access-token lifetime is five minutes. A revoked session must fail on refresh; an already-issued token can remain locally valid until expiry. Immediate device/operation revocation will require independent server-side admission and lease checks. Hub session revocation does not revoke Connect authorizations or local grants.

## Repeatable test procedure
1. In browser A sign in with the primary staging test account. Open /account and verify the correct display name and email. Sign out; revisit /account and confirm a sign-in redirect. Do not initiate a new login before recording the result. Check the WorkOS session record for revocation.
2. In a separate browser profile or private window, sign in with a different controlled staging account. Open /account in both profiles and refresh independently; verify each sees only its own profile. Sign out from B and confirm A remains signed in. Test browser Back after sign-out and a fresh navigation; report any cached profile display. Do not share account details in issue comments.
3. With operator consent, revoke one identified disposable Hub session only, in WorkOS. Preserve the other account and plugin sessions. Revisit /account after the access-token expiry (at most five minutes after revocation); confirm authentication is required, then reauthenticate. Record only pass/fail, deployment commit, UTC time, and relevant test category.
4. Verify cross-client mapping with the plugin owner: independently validated environment and stable user subject from each authorization, with a documented trusted mapping if subjects differ. Never join by email or accept another application's access token for Hub.
5. Initial staging profile isolation and controlled revocation gates are complete. Browser Back cache behavior, broader security review, cross-client identity, installation proof and local authorization still require qualification before public onboarding or device enrollment. Record exact evidence in Web #10 and platform #2.

Reference: https://workos.com/docs/authkit/sessions and https://workos.com/docs/authkit/mcp.

## Callback recovery and logging

A failed AuthKit callback uses a fixed same-origin recovery location, never a caller-supplied redirect or reflected provider error. The built runtime tests this with invalid callback fixtures; the recovery deployment is live at e446566 and the hosted smoke now requires the exact recovery redirect and recovery page, as well as non-reflection and existing auth boundary checks. The pinned SDK logs raw callback errors before its custom onError hook (upstream [issue #497](https://github.com/workos/authkit-nextjs/issues/497)); the recovery UI does not fix that server-side limitation. Restrict access to deployment logs, do not forward raw SDK exceptions into shared telemetry, and review an upstream fix before public onboarding. Do not monkey-patch global console functions or replace the SDK authentication pipeline.

## Cross-client evidence window (P3a)

Use the [Platform qualification runbook](https://github.com/Superior-MI-Labs/Superior-MI-Platform/blob/main/docs/P3A-QUALIFICATION.md). Hub uses the pinned shared observer after the existing SDK session verification and subject/client binding on /account. On the exact staging origin only, server-side variables SMI_IDENTITY_QUALIFICATION_RUN, SMI_IDENTITY_QUALIFICATION_EXPIRES_AT and SMI_IDENTITY_QUALIFICATION_SUBJECT select a bounded match-only test window. Never expose these to public client code or logs. Account UI, profile and authorization remain unchanged; no route or grant introduced. Remove all three settings after the test. No user identifiers in issue records. Do not activate outside a coordinated staging test.

### Secondary account qualification
For a separately coordinated B run, keep the original `SMI_IDENTITY_QUALIFICATION_SUBJECT` unchanged and privately configure `SMI_IDENTITY_QUALIFICATION_B_SUBJECT` for the second controlled staging account. The exact B run label selects the alternate observer expectation; missing/identical B configuration is inert. A run labels continue to select A. This changes only finite diagnostic receipts, never Hub authorization or account display. Coordinate with the gateway's bounded diagnostic-only B window and restore primary MCP/companion operation after expiry. Remove temporary variables after qualification.
