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

## Account Center product track (2026-12-11)

See [Hub Account Center roadmap](../../hub/docs/account-center-roadmap.md#account-center-10--release-target-and-exit-review) for the canonical product milestone, release criteria, evidence and critical path. AC3b5b merged #40 (687f81a3e746d2a0298bac8e40bab423a64b7240); one live public password read accepted on AC3b5a, distinct from complete signed-in qualification. AC3b5c consolidates this into the sign-in inventory. Name editing remains gated. Before more sensitive implementation, establish live provider contract and reauthentication evidence, then consolidate qualification diagnostics. AC4/AC5 depend on qualified owner contracts; core account and connected ecosystem milestones are distinct. No public/production or cost authorization implied.

AC3b5c #41 merged 60c36a19cb733b1be8db67bb7b2adc4efb8f085a and consolidated password read. AC3b6 candidate implements a default-off disposable enrollment flow; exact provider write compatibility, live recent-authentication, challenge replay/quota and independent same-subject alternate sign-in are still qualification gates. No production activation, user credential or provider policy change.

AC3b6 #42 is live at 026d30cf120ed57dc1c39c668b4c795e83570587; operator provisionally reports browser checklist success. Enrollment remains disabled and AC3b7 hardening remains outstanding. AC3c1 independently evolves read-only provider session visibility through the existing inventory action without new authority or requests.

AC3c1 #43 merged 2e3f603ef27fcf89c6e3b61d8bb5cf7dd83837e2 after all three workflows passed. AC6a candidate adds account privacy/data transparency and support boundaries, without new data processing or lifecycle mutations. Independent credential security and live acceptance gates remain open.

AC6a #44 merged ecf367f6b23c1e711c58bfd91a4e7bb93d345794 after three successful workflows. AC7a candidate refines existing navigation and explicit release-evidence gates. Do not expand product scope while credential security, independent account isolation/revocation and owner-specific lifecycle acceptance remain unresolved.

AC7a #45 merged 9ca26343994f5a0b73276bd08f927f2514db7edd after all three workflows passed. AC3c2 candidate adds read-only provider factor-policy information to the existing inventory, and documents maintained WorkOS widget alternatives. No credential activation, browser token delivery, provider setting or new dependency. AC4 remains blocked on the separately owned Platform enrollment contract; AC3b7 remains unresolved.

AC3c2 #46 merged b62f3be5e0a7867195115fc032d19a7b8e2571c9, confirmed live; operator policy receipt matches independent WorkOS staging settings. AC7b candidate consolidates shared hosted/build public smoke and release evidence. AC3b7 remains unresolved; do not activate the pilot. Provider-supported keyless self-service contract, actual isolated account/recovery and revocation qualification, and production lifecycle/support remain release-critical. No new infrastructure or credential-path changes.
