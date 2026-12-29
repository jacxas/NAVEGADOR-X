# Navegador X — Recovery audit: 12 editions

**Date:** 2026-12-29  
**Status:** Evidence inventory completed; code migration not yet performed.  
**Canonical repository:** `jacxas/NAVEGADOR-X`  
**Base commit:** `908f594463d0217c23649bb199cf476927202020`  
**Dropbox sources:** `/NAVEGADORESX2/1`, `/NAVEGADORESX2/2`, plus the earlier `/navegadoresx` delivery.

## Executive finding

The two newly uploaded projects preserve a substantially richer 12-edition family than the earlier five-item portable manifest. In particular, `NAVEGADORESX2/1/src/App.tsx` contains explicit per-edition interaction guides for all twelve IDs, while its `FamilyGrid` renders edition-specific mechanics, native modules, engine, RAM, installer and release phase. `NAVEGADORESX2/2` independently presents a 12-edition master catalog, an edition explorer, a master table and a single-core configuration view.

These are meaningful product definitions and working web-hub source code. They are **not proof of twelve completed native browser binaries**.

## Source inventory

### Dropbox `NAVEGADORESX2/1` — X Hub / portable kit builder

Inspected source files include:
- `src/App.tsx`: 12 explicit IDs and individual interaction instructions.
- `src/components/FamilyGrid.tsx`: edition cards, mechanics, native modules, engine, RAM, installer, roadmap verdict and ZIP download action.
- `src/components/HubLauncher.tsx`, `BrowserDemo.tsx`, `Ecosystem.tsx`, `ArchLab.tsx`, `CodeLab.tsx`, `Audit.tsx`, `FinishRoadmap.tsx`: hub, demo, ecosystem, architecture, code lab, audit and roadmap areas.
- `src/data/editions.ts`, `src/data/engine.ts`, `src/utils/packager.ts`: key data and packaging modules identified in the tree. Dropbox text extraction did not return their contents in this audit, so their complete field values and implementation details remain to be inspected through a raw-file transfer.
- `AUDIT.md`: reports 16 findings (13 corrected, 1 mitigated, 2 pending); claims TypeScript/build/PNG/manifest and generated-edition JavaScript checks. It explicitly states that native compilation remains pending and that the web container cannot embed sites blocked by X-Frame-Options/CSP.

The per-edition interaction map present in `App.tsx` is:

| ID | Preserved product behavior described in source |
|---|---|
| base | Offline new-tab game, omnibox search and shield toggle |
| red | Forum/code/wiki filters, bang command (example `!gh`) and commercial-result filtering |
| violet | Natural-language search assistance, streamed answer with citations, no result tab required |
| green | Script/image blocking, tracker savings counter and text-reading mode |
| black | Live tracker panel, ephemeral session behavior and SearXNG search |
| blue | Adjustable split view and two-engine comparison |
| gold | Engine selector, switching between Red/Violet modes and combined modules |
| gamer | X Dodge game, guides/mods discovery and performance mode |
| stream | “Where to watch” search, cinema mode and direct trailers |
| tube | Video search, playback queue, PiP and background audio |
| social | Isolated sessions, trends across five networks and profile/thread search |
| play | Search-engine prefixes, arcade/cinema/social modules and module selection |

These descriptions are source-defined interactions, not independent verification that each external service or native capability is fully operational.

### Dropbox `NAVEGADORESX2/2` — 12-edition family dashboard

Inspected files include:
- `src/App.tsx`: composes the hero, engine strip, edition explorer, master table, architecture view and single-core view.
- `src/components/Hero.tsx`: states 12 editions, 7 color editions, 5 thematic editions and one core; describes distinct search behavior.
- `src/components/EditionExplorer.tsx`: selects an edition and displays purpose, modules, phase, recommended architecture, search mechanics, steps and differentiator.
- `src/components/MasterTable.tsx`: filters all 12, the seven base/color line and five entertainment editions.
- `src/components/SingleCore.tsx`: renders an edition-specific JSON configuration (identity, palette, search engines, modules, new-tab mode and build name).
- `src/components/Architectures.tsx`: documents five proposed implementation architectures and per-edition recommendations.

The underlying `src/data/family.ts` is present (20,466 bytes), but Dropbox's text extraction rejected this TypeScript file. Therefore, exact data values from that file are not asserted here.

## Canonical 12-edition inventory

The two dashboards and prior project decision record align on these IDs:

1. Base (`base`)
2. Red (`red`)
3. Violet (`violet`)
4. Green (`green`)
5. Black (`black`)
6. Blue (`blue`)
7. Gold (`gold`)
8. Gamer (`gamer`)
9. Stream (`stream`)
10. Tube (`tube`)
11. Social (`social`)
12. Play (`play`)

The earlier `/navegadoresx` portable manifest lists only five artifacts (X, Green, Black, Gamer and Play). That manifest is a partial distribution set, not the complete family definition.

## GitHub comparison

Inspected repository trees:
- Canonical `jacxas/NAVEGADOR-X` main at `908f594463d0217c23649bb199cf476927202020`: 218 paths.
- Secondary `cryptojacxas-ship-it/NAVEGADOR-X` main at `82be1a5367614df35dfaecc3c613f46a14f3ad3c`: 219 paths.
- Also inspected 15 known branch snapshots across both repositories (17 refs total including the two main branches).

No dedicated edition catalog, profile directory, variant system or build-factory implementation surfaced in those inspected Git trees. The canonical repository contains ADR-0002, which accepts the monorepo/multi-edition design but explicitly leaves implementation pending review by PR. The secondary repository remains a migration source and must not be discarded.

This is a tree/path audit, not proof that no relevant logic exists in every historical commit or uninspected branch.

## Capability and delivery boundaries

- The dashboards contain substantial product logic and differentiated simulations.
- `NAVEGADORESX2/1` contains a ZIP/portable-kit path and an audit claiming generated JavaScript syntax checks for twelve editions.
- The audit says the ZIP includes a Tauri v2 project skeleton and release workflow, but native compilation was not completed in that environment.
- No verified set of twelve signed/compiled native installers was found in the inspected Dropbox inventory.
- Do not describe the web demo, portable ZIP, configuration preview or Tauri scaffold as twelve finished native browsers.

## Recovery decision

1. Preserve both Dropbox projects as immutable recovery sources.
2. Use `NAVEGADORESX2/2` as the clearest family/catalog reference.
3. Use `NAVEGADORESX2/1` as the richer hub, per-edition behavior and packaging reference.
4. Keep `jacxas/NAVEGADOR-X` canonical and `cryptojacxas-ship-it/NAVEGADOR-X` as a secondary migration source, per ADR-0002 and the repository-consolidation document.
5. Do not replace the current five-artifact manifest or collapse the family to five editions.
6. Before code migration, obtain the exact contents of `editions.ts`, `family.ts`, `engine.ts` and `packager.ts`; then map each field/module to the frozen kernel contracts and add schema validation plus tests.
7. Implement the declarative edition profiles and build factory on a feature branch, with CI evidence and a PR. Do not push directly to `main`.

## Remaining evidence required before implementation can be called complete

- Raw contents and dependency provenance for the four TypeScript data/packaging files above.
- Exact per-edition configuration values and module lists.
- Verification of the claimed ZIP contents and hashes.
- Reproducible build and test run under the project's Node 24 toolchain.
- A build matrix proving all twelve edition artifacts are generated from the shared core.
- Separate verification of native packaging, signing, updates and rollback.

**Conclusion:** The 12-edition family is recoverable at the product-definition and web-hub source level. The current GitHub implementation does not yet contain the corresponding multi-edition build factory. Migration is feasible, but it must be evidence-led and must not overstate native-browser completion.
