# Live staging account qualification

Use the dedicated Superior MI Hub AuthKit application only. Do not use production accounts, share cookies or tokens, revoke all sessions, or alter other applications. The deployed browser flow uses WorkOS and the server-side session boundary; the Hub is not an identity store.

## Evidence and limits
- First Google sign-in: operator confirmed successful account login; WorkOS independently confirmed a session issued for the dedicated Hub application on 2026-12-01 UTC. Earlier failed callback session revoked.
- Logout and re-login: operator reported success. Separate server-side logout/revocation evidence remains pending.
- Synthetic tests for subject and application binding and account display projection are regression gates, not real multi-account isolation.
- Access-token lifetime is five minutes. A revoked session must fail on refresh; an already-issued token can remain locally valid until expiry. Immediate device/operation revocation will require independent server-side admission and lease checks. Hub session revocation does not revoke Connect authorizations or local grants.

## Remaining tests
1. In browser A sign in with the primary staging test account. Open /account and verify the correct display name and email. Sign out; revisit /account and confirm a sign-in redirect. Do not initiate a new login before recording the result. Check the WorkOS session record for revocation.
2. In a separate browser profile or private window, sign in with a different controlled staging account. Open /account in both profiles and refresh independently; verify each sees only its own profile. Sign out from B and confirm A remains signed in. Test browser Back after sign-out and a fresh navigation; report any cached profile display. Do not share account details in issue comments.
3. With operator consent, revoke one identified disposable Hub session only, in WorkOS. Preserve the other account and plugin sessions. Revisit /account after the access-token expiry (at most five minutes after revocation); confirm authentication is required, then reauthenticate. Record only pass/fail, deployment commit, UTC time, and relevant test category.
4. Verify cross-client mapping with the plugin owner: independently validated environment and stable user subject from each authorization, with a documented trusted mapping if subjects differ. Never join by email or accept another application's access token for Hub.
5. Require actual two-account and revocation results before public onboarding or device enrollment. Record exact evidence in Web #10 and platform #2.

Reference: https://workos.com/docs/authkit/sessions and https://workos.com/docs/authkit/mcp.
