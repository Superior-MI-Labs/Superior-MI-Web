# Superior MI Store

Independent Shopify retail surface for Superior MI. Target domain: superior.mi.store (domain connection and launch are separate qualification gates).

## Boundary

Shopify is the runtime and commerce authority; the existing Horizon theme owns storefront presentation. This directory is reserved for storefront design documentation and versioned custom theme source when it has been validated against Shopify. It is not a Next.js route, Hub feature, second catalog, checkout service or deployment target. The existing public SiteRegistry, graph, Hub, CI and Pages build are unchanged. No new dependencies or shared runtime are required. Future integration should use the existing SiteRegistry and verified destination links rather than duplicate navigation or identity.

## Selected design

Superior North: Lake Superior-inspired dark header and atmospheric hero; light, product-forward catalog; native shopping controls. Approved copy:

- Ordinary is overrated.
- Old-world style. Legendary gear. Unordinary finds.
- Want to look cooler than everyone else? We can help with that.

Palette: Superior Midnight #101820, Lake Superior #23465C, Iron Ore #343B40, Northern Fog #D6DFE2, Shoreline #F2F1ED, Copper Country #B47B48 (decorative). Retain modern sans typography and generous spacing. Preserve accurate product photography and native responsive layouts. Superior Current is a decorative, pointer-responsive Canvas flow field with pause, reduced-motion, offscreen/hidden-tab suspension, bounded resource usage and static fallback. Do not obstruct navigation, scrolling or checkout.

## Roadmap

1. Visual foundation: editable hero, palette, native header/footer, preview on desktop/mobile.
2. Catalog foundation: native taxonomy, variants, dynamic collections and media standards.
3. Retail experience: product gallery, filters, search, cart and empty/sold-out states.
4. Product onboarding: verified supplier mapping, rights, availability, costs, shipping and margins.
5. Operations: payments, return policies, shipping profiles, synchronization and checkout tests.
6. Launch: owner-approved publication after actual readiness checks.
7. Future: local POS and original goods, then optional services and ecosystem integration.

Do not represent proposed merchandise or features as available. No inventory purchases or extra hosting are required for theme development. Keep supplier costs, credentials and customer data out of this public repository.

## Development

Inspect actual Horizon source before edits. Prefer theme settings and native components. Keep custom theme source isolated here only after checking the actual Shopify version; do not treat a repository copy as the deployed theme. Validate editable schema, responsive rendering, accessibility and animation lifecycle before saving. Publication is a separate owner-authorized step.
