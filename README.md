# Superior MI Web

The public website, interactive ecosystem explorer and separately hosted staging account Hub for Superior MI.

- [Public interactive showcase](https://superior-mi-labs.github.io/Superior-MI-Web/)
- [Current development checkpoint](docs/development/CURRENT.md)
- [Staging Hub runtime and qualification](hub/README.md)
- [Cross-project coordination](https://github.com/Superior-MI-Labs/.github/issues/2)

## Architecture

The SiteRegistry is the single source of public structure: routes, navigation, breadcrumbs, search, graph projection and page resolution. ELK supplies deterministic graph layout; React Flow renders it. The browser URL owns active page identity. Shared page composition uses registry-derived content, not a parallel navigation or renderer authority.

The separately hosted Hub uses WorkOS for authenticated sessions. The Hub is not an application data store, a gateway or a device-permission authority. The public static website remains anonymous; broader account onboarding and device permissions are not released.

## Local quick start

Use Node.js 24 (the CI version), npm and Git.

~~~bash
git clone https://github.com/Superior-MI-Labs/Superior-MI-Web.git
cd Superior-MI-Web
npm ci
npm run dev
~~~

Open http://localhost:3000. The showcase supports direct routes, normal browser history, registry-derived breadcrumbs, graph pan/zoom, keyboard-accessible nodes, route-driven graph focus and public-node search (Ctrl/Cmd+K). Status labels distinguish planned areas from implemented features.

To qualify the public showcase locally:

~~~bash
npm audit --omit=dev --audit-level=high
npm run verify
GITHUB_PAGES=true npm run build
~~~

The Pages build applies the repository base path and exports public routes into `out/`. The existing Web CI and Pages workflow checks pull requests and publishes successful main builds. Do not deploy the Hub to GitHub Pages. For its separate locked runtime, hosting and session requirements, follow [hub/README.md](hub/README.md).

## Development

Read AGENTS.md, ARCHITECTURE.md, INVARIANTS.md, docs/development/CURRENT.md, docs/development/WAVES.md, docs/architecture/SITE-MAP.md, docs/architecture/NODE-CONTRACT.md and docs/decisions/. Current live and release status belongs in the current checkpoint and qualification evidence, not inferred from the graph's planned nodes.

## Design goal

Superior MI should feel like a public discovery environment rather than a brochure site. See [R1 experience direction](docs/architecture/WEB-EXPERIENCE-R1.md). Keep the existing graph as an exploration capability, real routes, derived projections, accessible navigation, purposeful shared presentation and explicit boundaries with the owning applications. Do not interpret future services as available before their owners establish that state.
