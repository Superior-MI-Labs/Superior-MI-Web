# Superior MI Hub staging runtime

Server-hosted account surface in Superior-MI-Web, not a second public website, site registry or identity store. Public Next.js export remains unchanged. AuthKit is used in keyless PKCE mode; no management API key. See https://workos.com/docs/sdks/authkit-nextjs and the organization platform ADR 001.

## Hosting

Use Node 24 and the locked dependency graph. Render free staging service, auto-deploy off during qualification, repository root build command `cd hub && npm ci --no-audit --no-fund && npm audit --omit=dev --audit-level=high && npm test && npm run build:hosted`; start `cd hub && npm start`.

1. Set `SMI_HUB_AUTH=bootstrap` for initial deployment. Only GET /healthz responds successfully; all other requests return 503. No AuthKit configuration or cookies are loaded in this mode.
2. Verify the actual Render HTTPS origin. In the dedicated staging AuthKit application register its exact /callback URL, /sign-in initiation URL, and / logout URI. Verify the session issuer (not the Connect issuer). AuthKit applications in one environment share the default application's issuer; the Hub application is identified separately by the verified token's client_id. Configure the exact environment issuer from trusted WorkOS configuration; never infer it from an unverified JWT. See https://workos.com/docs/authkit/applications and https://workos.com/docs/authkit/sessions. The SDK validates signatures, issuer and expiry; the Hub also checks client_id and subject binding at callback and account access. Do not alter the default application or production.
3. Set the variables in .env.example for that origin and application. Generate a fresh cryptographically random cookie encryption secret directly in Render's environment settings. Set a maximum cookie age of 28800 seconds and configure the WorkOS application's server-side session limits separately. Do not commit or paste secrets into chat or CI.
4. Set `SMI_HUB_AUTH=enabled` and redeploy only when all settings are present. The build and startup both refuse incomplete configuration; a mismatch never silently downgrades to bootstrap.
5. Verify live anonymous account denial and unbound callback rejection, then qualify real signup, login, logout, session expiry, account isolation, revocation and verified subject mapping across clients. No public site link or device enrollment until these gates pass.

CI runs `npm ci`, dependency audit, config/bootstrap tests, production build, and a runtime smoke test with dummy identity configuration. The enabled-mode smoke verifies exact provider/callback parameters, S256, fresh sealed state, host-only secure verifier cookies, internal-header rejection, account denial and missing/mismatched callback state. The same checks run against the HTTPS deployment when enabled; no credentials or real authorization codes are required. The smoke does not prove valid WorkOS login. The Web CI/Pages workflow independently checks the static showcase.

No device or MCP permissions, cloud uploads, or account data persistence are introduced. Coordinate Web #10, OpenAI-Plugin #2 and Browser Extension according to ADR 001.

See [live account qualification](docs/live-account-qualification.md) for the actual browser isolation, logout and revocation acceptance gates. Account display is a narrow projection of the verified current session; no separate profile storage or connection grants.

## Public application library

The Hub exposes one public `/applications` route linked from the landing page and verified account dashboard. The server-rendered library is projected directly from the repository's canonical SiteRegistry. Navigation does not initiate authentication automatically; `/account` remains protected. Built-runtime and hosted smoke require the current dedicated library and public account-help contract; legacy home acceptance has been removed. The project destinations are public links, not authenticated app launches, account-linked state, or evidence of connectivity. The Hub build requires the repository checkout (including `src/registry`); changes to that shared source trigger Hub qualification. No copied registry or persistence is introduced.

## Account Center
See [account center roadmap](docs/account-center-roadmap.md). The Hub stays keyless. Public account access help directs visitors to the existing hosted sign-in; it does not collect credentials, establish account ownership, reset passwords itself or expose account data. The profile reports the bound session's email verification flag when present; absent or malformed status is unknown. Provider-backed editing and recovery qualification remain separate.

In AC2b1, the staging-only Profile service test is an explicit read-only account compatibility experiment. A matched receipt does not enable editing, prove revocation behavior, or authorize a device. No user ID, provider payload or credential is exposed; see the roadmap for the actual A/B test gates.


The [Account Center 1.0 exit review](docs/account-center-roadmap.md#account-center-10--release-target-and-exit-review) is the current release target, not a production readiness claim. The original standalone public password API compatibility probe passed once and is consolidated into the existing sign-in inventory in AC3b5c; it is not a password management control. Use the existing [live runbook](docs/live-account-qualification.md) to record finite real-account outcomes; do not introduce permanent duplicate reads or broaden privileges when a provider probe fails.

The AC3b6 disposable password enrollment candidate is disabled by default. Optional example variables select only an exact staging subject and short qualification window. Do not activate until the provider contract, abuse controls, A/B/recent-authentication and disposable test gates in the roadmap/runbook are satisfied. It does not enable email changes or broader credential administration.

AC6a adds staging account data and lifecycle transparency through the existing account/help surfaces. It does not constitute a production privacy policy, support system or data export/deletion implementation. See the roadmap for owner-specific lifecycle gates.

AC7a records the remaining release gates in the canonical roadmap and refines the existing account/help navigation. The staging release is not a production readiness or accessibility certification. Credential pilot activation remains blocked.

AC7b reconciles the live policy-read result and shared public-route qualification. The existing runbook includes release and rollback evidence requirements; actual incident recovery and rollback exercises remain separate acceptance gates.

AC7c adds a separate CI-only Python/Playwright browser test to the existing Hub staging qualification. It runs against the already-built loopback runtime and does not change production dependencies, authentication, hosting or provider configuration. See the live runbook for manual invocation and evidence limits.

AC6b records owner-specific lifecycle responsibilities and remaining functional acceptance in the existing roadmap. The provider AI response is preliminary, and no credential-path integration or activation is authorized. Current public and operator signed-in acceptance passed for the documented checks only; production privacy/support, retention, incident/rollback and remaining sensitive operations are release gates.
