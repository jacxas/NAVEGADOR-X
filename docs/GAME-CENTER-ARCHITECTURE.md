# NAVEGADOR X GAME CENTER — Architecture & Technical Audit

**Status:** Foundation decision record  
**Target branch:** `feature/game-center-foundation`  
**Base:** `main`  
**Repository:** `jacxas/NAVEGADOR-X`  
**Scope:** Desktop-first, browser-integrated, portable game platform

## 1. Product decision

Game Center is a first-party gaming subsystem of Navegador X, not a third-party game directory and not a remote website embedded in a tab.

It must be independently modular so its catalog, runtime and games can evolve without coupling game code to the browser shell. The initial target is the Windows Electron build; the UI and game packages should remain portable to ordinary Chromium browsers wherever platform APIs permit.

## 2. Audit snapshot (repository main)

The inspected source currently declares:

- App version: `0.3.7-alpha`.
- Electron dependency: `^44.7.0`.
- Chromium version in the README: 152.
- Renderer: React 19 + Vite 6 + TypeScript.
- Desktop renderer: Electron `<webview>`; the browser shell uses a typed preload bridge.
- Tests: Vitest + Testing Library; `npm run verify` runs TypeScript lint and tests.
- Existing persistence: IndexedDB for browser session state; localStorage for theme preferences.
- Existing runtime: `BrowserKernel`, `CapabilityRegistry`, `PolicyEngine`, `EventBus`, scheduler and plugin registration.
- Existing internal address namespaces: `navegador://` and `runtime://`.

The source also has an existing `runtime://` route family and a `runtime:` scheme allowlist for webviews. Game Center should use the existing internal navigation model instead of introducing a new custom Electron protocol in the first iteration.

## 3. Existing security posture

The Electron main process currently:

- Enables `contextIsolation`.
- Disables `nodeIntegration`.
- Enables Chromium sandboxing.
- Removes renderer-supplied preload scripts from attached webviews.
- Validates webview source URLs.
- Uses session permission request/check handlers with an allowlist containing `fullscreen`, `clipboard-sanitized-write` and `pointerLock`; other permissions are denied.
- Creates persistent browser sessions and applies hardening to newly prepared per-tab sessions.

**Decision:** Do not widen the global browser permission allowlist for Game Center. A game does not need Node, filesystem, camera, microphone, geolocation, notifications or USB access.

## 4. Runtime isolation model

Each game is a versioned, local package served from the installed application bundle. The catalog must never execute arbitrary remote JavaScript or accept an untrusted URL as a game entry point.

Initial execution model:

1. Game Center selects a validated local game manifest.
2. The game is loaded in a dedicated sandboxed iframe.
3. The iframe receives script execution only; it does not receive the parent origin or Node privileges.
4. Pointer lock and fullscreen are exposed only to the game frame through explicit iframe capabilities and user gestures.
5. The parent validates message source, game identity and a per-launch nonce before processing messages.
6. Saves, achievements and score submissions go through a narrow host-side message broker. The game does not receive direct access to the parent IndexedDB.
7. Closing a game revokes its message channel and releases runtime resources.

The first implementation should avoid `allow-same-origin` on the game iframe. This intentionally gives the game an opaque origin. Because that can constrain origin-bound storage and workers, persistence is brokered by the parent and the first release should not require service workers inside game frames.

## 5. Game package contract (v1)

Each built-in game will have a manifest with:

- `id`: stable, namespaced identifier.
- `version`: semantic version.
- `title` and `description`.
- `entry`: relative path, constrained to the package root.
- `thumbnail`: relative asset path.
- `genre` and `tags`.
- `input`: keyboard, pointer and optional gamepad.
- `capabilities`: explicit, reviewed list; empty by default.
- `saveSchemaVersion`: versioned save-data contract.
- `offline`: true for bundled games.

Path traversal, absolute paths, external entry URLs and undeclared capabilities must be rejected.

## 6. Platform services

Game Center should own these modules:

- **Catalog:** validated metadata, categories, search and installed state.
- **Runtime Host:** iframe lifecycle, focus, fullscreen, pointer lock and crash/close handling.
- **Save Broker:** namespaced IndexedDB records keyed by game ID, version and profile.
- **Input Adapter:** keyboard, pointer and Gamepad API abstraction.
- **Asset Resolver:** package-local resources, no runtime CDN dependency.
- **Telemetry (local first):** play duration, launches and scores; no external transmission by default.
- **Developer validation:** manifest schema, path safety, package integrity and smoke tests.

Game Center UI should be lazy-loaded so its code does not inflate the browser's initial renderer bundle.

## 7. Integration strategy

Use a dedicated internal page, `navegador://games`, and a new `games` tab type in the browser's typed navigation/session model. Keep it separate from the existing Runtime Inspector; `runtime://kernel` remains the diagnostic/runtime page.

Integrate through React components and the existing navigation/session persistence services. Do not register a broad-privilege browser plugin merely to render the catalog. If kernel capabilities are needed later, expose narrow capabilities such as `games.catalog.read` and `games.save.write`, with policy checks and audit metadata.

## 8. First vertical slice

The first playable release should contain:

- Game Center landing page and catalog.
- One original 2D arcade game: **NEXUS DEFENDER**.
- Keyboard and pointer controls; gamepad support can follow after input tests.
- Score, lives, pause, restart and progressive difficulty.
- Local high-score persistence through the Save Broker.
- Offline execution from the packaged app.
- Responsive layout and accessible focus/keyboard navigation.

Do not begin with multiplayer, remote distribution, payments, accounts or user-uploaded game code. Those are separate product phases.

## 9. Acceptance criteria

- Existing browser navigation, tabs, proxy, ad blocker, downloads and authentication remain unchanged.
- Game Center opens from `navegador://games` and survives app restart as a normal browser tab.
- Built-in games run without network access.
- A game cannot access Node, preload APIs, parent DOM or arbitrary local files.
- Invalid manifest IDs, paths and message payloads are rejected.
- Fullscreen and pointer lock require explicit user action and remain scoped to the active game.
- Saves persist across app restarts and are isolated by game ID.
- `npm run lint`, `npm test` and `npm run verify` pass.
- Windows packaged build launches and runs the game.

## 10. Audit limitations and next engineering actions

This audit was performed against GitHub source on `main`; it was not a local checkout or an execution of the Windows application. No claim is made that the build or runtime tests have passed.

Before merging implementation, inspect the complete tab navigation resolver and tab persistence migration behavior, add unit tests for the game manifest and message broker, then run the repository's full verification commands in a local/CI environment.

No changes to `main`, global Electron permissions or the existing preload bridge are part of this foundation record.
