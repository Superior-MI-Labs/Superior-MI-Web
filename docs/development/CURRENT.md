# Superior MI Web — current development checkpoint

Updated: 2026-11-30 (operator local date).

## Current authorities

Public showcase: static Next.js export on GitHub Pages, SiteRegistry owns public routes/content/graph relationships, URL owns active page identity. React Flow does not own navigation. The independent server-hosted Hub uses WorkOS for identity and is not part of the public static export.

## Wave 4 and 5

Wave 4 route activation merged previously; public Pages hosting established. Wave 5 merged in PR #18 and consolidates the existing PR #8 page-shell work onto current main. The shared shell owns registry-derived breadcrumbs, hero, related links and status. StandardPageContent owns child cards. There is no separate renderer registry or identical page-type wrapper until an actual specialized renderer requires one. No new sitemap, routes or page authority.

PR #18 also updates the root Next.js pin to the version already qualified in the Hub and adds production dependency audit to Web CI. Qualification and actual Pages publication must be independently verified.

## Public application directory (merged #22)

Seven existing public projects are represented as normal child nodes of Applications. Project repository visibility and owner-documented Pages links were checked before authoring. The existing route, graph, search, breadcrumb and shared page shell derive from SiteRegistry. No duplicate app catalog, live availability claim, account grant or staging Hub link. PR #22 passed build qualification and merged at 2af7834. Actual Pages publication remains unverified. The existing Web CI and Pages workflow now records its exact artifact revision in release-commit.txt and checks the published revision and all seven project routes after deployment. This provides release evidence, not a second deployment system; a failed public check does not roll back Pages. The marker identifies the served artifact, not a user, session or account.

## Qualified application relationships

The public graph describes development-time resource dependencies: Worlds uses Atlas; the hosted Plugin reads public Atlas and Nexus data. These are reviewed resource paths, not a live device connection or grant. The Plugin's hosted public catalog milestone is verified; secure installation pairing is not. Hub is marked building because staging identity works but public account onboarding and connection management are not released. The canonical SiteRegistry remains the only public relationship authority.

## Account Hub

Hosted Hub staging at https://superior-mi-hub.onrender.com/ has verified Google authentication, independent account display and targeted session revocation/re-login. See Web #10, hub/README.md and hub/docs/live-account-qualification.md. Cross-client identity mapping and installation possession remain independent security gates; do not expose public onboarding or remote permissions yet. The Hub owns account presentation, not app data or local grants.

## Next gate

Finish public showcase release qualification, then prepare useful account/connection visibility from the existing verified provider and gateway authorities once their read contracts exist. Keep public content registry-derived. Coordinate with the OpenAI Plugin and Browser Extension agents through https://github.com/Superior-MI-Labs/.github/issues/2. No speculative storage, universal renderer registry or central application state.

## Account Center product track (2026-12-12 UTC)

Historical #47 staging checkpoint: 2510eb5edee5c2e9d722a089f288daca63b4e387. Superseded by the restored #52 release described below. The [canonical Account Center roadmap](../../hub/docs/account-center-roadmap.md) contains the staging milestone review and historical evidence. The [live runbook](../../hub/docs/live-account-qualification.md) contains acceptance procedures. Current foundation includes provider-managed sign-in, verified profile and read-only sign-in/session/policy inventory, public recovery help, privacy transparency and unified public qualification. Earlier two-account isolation and targeted revocation passed; current revision repetition remains open. AC3b7 credential safety restriction remains unresolved; pilot disabled. Keyless provider self-service clarification, alternate login/recovery, scoped session operations and owner lifecycle/release gates are critical. Do not expand scope or declare Core 1.0 complete. AC4/5 remain separate, dependent on Platform and app owners. No production activation, new costs, provider or credential changes authorized.

AC7c #49 merged cfdaca3bd0e573474270579686d3dbc2a1e22ab4; both workflows including public Chromium passed, no runtime redeploy. Current runtime #47 operator signed-in acceptance six of six passed. WorkOS Assistant AI replied with preliminary maintained-widget recommendation; targeted clarification only where documented contract and approved validation cannot establish required guarantees. AC6b owner lifecycle and functional acceptance matrix updates canonical roadmap; all original goals retained, no new scope or authority, no credential activation. See Web #10 and organization #2 for evidence. Current targeted revocation, exact-subject alternate login/recovery, supported profile/email/factor/session management, lifecycle/operational approval remain open.

AC6b #50 merged caef0922a6f7aa6bda590f6549f6a43ff73ccaca after both workflows passed. Ops #51 merged 483b9218c1db5356966d4f5e5b3149b7fae76463 after all three checks passed; scheduled execution still requires observation, no runtime changes. AC7d candidate extends existing public recovery presentation qualification and reconciles provider support requirement: use official documentation and approved validation first; human escalation targeted, not blanket. AC3b7 independent safety restriction remains unresolved, pilot disabled; original release gates unchanged.

Current verified runtime: #52 2a29dd5893d3354cc07e1b9101537ea0ac923a69, Render dep-dcech659el5s73a93lrg live; no hosted runtime differences from #47. AC7d exact candidate all three checks passed; operator signed-in keyboard PASS; approved rollback and restore passed at deployment level, restored live boundary 48929253705 and operator account/inventory PASS. Historical rollback functional smoke not captured. See canonical roadmap AC6c/AC7 for precise evidence, remaining scope and proposed owner support/privacy/lifecycle decisions. No credentials or production settings changed. No more routine peripheral batches; AC3b7 restriction, functional qualification and owner decisions remain. Core 1.0 NO-GO.

Approved trust-first product direction: see canonical roadmap's Approved trust-first product horizons and organization architecture alignment PR #10. Original Core 1.0 and connected release gates retained; AC3b7 independently restricted. AC6c #53 merged eee6a50ff48c51bdb80df221e781f76a9d714639, owner approved staging procedure direction, fictional routing/containment reviewed; no actual fulfillment or retention approval. Future personalization, collaboration, billing, creator services and Trust Center are dependency-driven, not immediate implementation. No new runtime, cost, credential operations or production activation.


Flagship scope decision (2026-12-12 UTC): main website/Hub, Extension and ChatGPT Plugin are the immediate products; other repositories are R&D/training prototypes. Shared Platform remains supporting infrastructure. See [organization PR #12](https://github.com/Superior-MI-Labs/.github/pull/12) and the canonical Account Center roadmap's scope decision. Explicitly defer separate prototype-backed AC5 and Worlds-specific P4, retain independent flagship use, meaningful scoped connected workflow and all applicable security/lifecycle/release gates. No public content removal, new runtime, credentials, billing, or production changes. AC3b7 restriction remains. No new feature batches merely to maintain activity.

Public catalog alignment #56 merged c3d70364c220368a3484ce0a309de74c1b64280e after both candidate workflows passed. Follow-up groups the existing public Hub directory by registry maturity, with development products first and research prototypes separately labeled; verifies actual Chromium grouping and retained links at all three existing widths. No new catalog, access model or private account change. Root public introduction identifies three flagship priorities. Hosted staging release remains separately verified; no automatic production approval.

Public Web keyboard/accessibility candidate: skip link targets the actual main landmark on ordinary and not-found routes; mobile header no longer obscures content; native search result buttons and live result count replace incomplete listbox semantics without changing route activation. Reuse existing Playwright pin to qualify actual Pages export at its deployed base path, 320/390/1280 CSS pixels, keyboard skip, search and Back. No new runtime dependency, route, auth or provider change. This is scoped WCAG progress, not accessibility conformance or current hosted Hub post-deploy verification.

Release evidence: #58 merged cf22bc17204ca745040afbd835af8fe4a8440e8b; Web 48936752480 and published main 48936878603 passed. Operator main/enabled live boundary 48937538044 passed against #57 deployment dep-dcedmnt9fdbs73eou580 (live c29f694e9c2bfc62952d22c13c33fcb388f088e1). No Hub runtime changes in #58. CI log warned about legacy Node20 checkout/setup-node runtime. Maintenance candidate pins official v6 checkout/setup-node/setup-python commits, independently verified action.yml node24 runtime, disables unnecessary persisted checkout credentials and automatic Node package caching, aligns Python 3.13 CI browser tooling. Existing artifact/deploy steps, permissions, triggers, test contracts and runtime lockfiles remain unchanged. Qualify exact head, including existing live boundary, before merging. Root Web npm install remains unlocked; do not claim reproducible dependency resolution or fabricate a lockfile. No provider or credential operations, production readiness or WCAG conformance claim.

Root Web dependency-lock candidate: generated by npm in successful candidate CI 48938317274 (job 150516922984), verified complete ordered output, root manifest and public registry/integrity metadata, compact JSON SHA-256 840970ee0ec821acf685a587c82cd5ef9eed44d71c2c835dcfce6993ce67fb1b, 159 dependency entries. Committed genuine lockfile; temporary extraction step removed, root CI uses npm ci. Final exact-head audit, tests, typecheck, export and browser acceptance required. Lockfile pins resolved dependencies, not all external build inputs or every CI action. No Hub runtime lockfile or authentication change.


## R1 unified web experience (operator-approved, 2026-12-12 UTC)

See [R1 experience direction](../architecture/WEB-EXPERIENCE-R1.md). Initial public workspace candidate uses current SiteRegistry and routes; the landing graph is no longer mandatory and Ecosystem opens existing graph/search. Keep other routes and Hub runtime unchanged. Product/research maturity stays registry-owned. No public sign-in, real staff/organization interfaces, invented telemetry, new runtime dependencies or credential changes. Scope review and exact candidate CI required; current Hub Core blockers remain. #60 final Pages publication 48938757321 passed.
