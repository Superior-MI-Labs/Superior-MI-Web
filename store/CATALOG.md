# Catalog onboarding contract

Shopify owns products, variants, retail prices, collection membership, inventory and fulfillment locations. This file documents the authoring convention; it is not a second catalog or source of live availability.

## Verified collection rules (2026-12-02)

The following native Shopify collections were created and read back with their tag conditions. All are empty at this checkpoint. They are not published yet.

| Collection | Handle | Product tag |
| --- | --- | --- |
| Apparel | apparel | smi:dept:apparel |
| Accessories | accessories | smi:dept:accessories |
| Tabletop & Gaming | tabletop-gaming | smi:dept:tabletop |
| Technology & Gear | technology-gear | smi:dept:tech |
| Heritage & Leather | heritage-leather | smi:style:heritage |
| Superior MI Originals | superior-mi-originals | smi:brand:original |

The four department tags describe broad merchandising areas. Style and original-brand tags are independent facets; a product can belong to multiple collections. Use Shopify's standard product category and applicable attributes for taxonomy, search and filters. Do not manufacture additional product records to populate multiple collections. Do not tag supplier merchandise as Superior MI Originals unless it actually qualifies. Preserve existing supplier linkage tags and SKUs.

## Product lifecycle

1. Verify supplier product/variant identity, availability and shipping destination.
2. Use supported supplier integration to import as draft with native fulfillment mapping intact; never bypass it by creating an unrelated Shopify record.
3. Verify product naming, specifications, variant images, rights, material claims and accurate dimensions; preserve original photos.
4. Set relevant department and style tags, native product category, options and searchable fields.
5. Keep supplier variant identifiers and retail product identity stable. Use distinct inventory locations for eventual local stock; verify supported fulfillment-routing behavior before mixing supplier and local inventory.
6. Calculate actual landed cost, retail price, payment fees and return reserve. Do not publish at an unverified margin.
7. Verify listing and media, availability, fulfillment mapping, delivery estimates and customer-facing disclosures.
8. Publish only after product and launch approval. Validate live collection membership and search.

## Homepage and empty states

Use native Shopify section settings to select collections and native product cards. Hide unpopulated merchandising sections in the public storefront; preserve editable placeholders in design mode. No invented prices, ratings, products or availability. New arrivals use appropriate native sorting; best sellers require actual sales evidence. Add collection navigation only as collections become ready, through native menus, not hardcoded links.

## Image standard

Retain high-resolution sources. Neutral catalog images should maintain a consistent crop and accurate colors. Secondary imagery can be atmospheric but must not alter product features or imply unverified materials, scale or included items. Use accurate variant-specific photos and accessible alt text.

## Remaining qualification

Collection records and tag conditions are verified; no merchandise has been imported or tested. Confirm supplier sync ownership, sample product availability, shipping, retail prices, publication channels, collection rendering, search and checkout before release.
