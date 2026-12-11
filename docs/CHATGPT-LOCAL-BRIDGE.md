# NAVEGADOR X — ChatGPT Local Bridge

**Status:** Implementation foundation / security contract  
**Target branch:** `feature/game-center-foundation`  
**Repository:** `jacxas/NAVEGADOR-X`  
**Scope:** Desktop-first local automation bridge for authorized browser and filesystem operations

## 1. Objective

Provide a controlled bridge between the Navegador X desktop shell, a local automation agent, and external AI clients. The bridge must expose explicit, auditable operations without granting arbitrary shell, filesystem, or browser privileges.

This is not a claim that the ChatGPT website can directly call Electron IPC. A webpage cannot invoke the private preload bridge, and the ChatGPT web client does not automatically discover a local MCP server. A real ChatGPT-to-local connection requires a supported local connector/runtime on the ChatGPT side. Until that exists and is configured, the local agent can operate independently and exchange user-approved context with ChatGPT.

## 2. Existing integration points

The current repository provides:

- Electron main process in `electron/main.ts`.
- A single typed `contextBridge` surface in `electron/preload.ts`.
- Renderer isolation: `contextIsolation`, `sandbox`, and `nodeIntegration: false`.
- A local-first desktop shell and existing IPC handlers.
- Existing navigation command events and browser session management.

**Invariant:** do not modify `BrowserKernel`, global webview permissions, or the security posture of remote pages to implement this feature.

## 3. Proposed topology

```text
ChatGPT (web / cloud)
   |  supported connector only; never assumed
   v
Local Connector Adapter (optional, separately configured)
   | authenticated, allowlisted requests
   v
Navegador X Local Agent (desktop process / loopback)
   | narrow typed operations
   +--> Browser Controller (owned tabs only)
   +--> Workspace Broker (user-selected folders only)
   +--> Command Runner (fixed command catalog only)
   +--> Audit Log (local, append-only)
   |
   v
Electron Main <--> Typed Preload <--> Navegador X Renderer
```

The local agent is the authority boundary. It must not expose Electron IPC or raw Node APIs to an external client.

## 4. Capability model

Capabilities are opt-in and independently revocable:

| Capability | Default | Allowed operations |
|---|---|---|
| `browser.tabs.read` | Off | List Navegador X-owned tabs and safe metadata |
| `browser.tabs.navigate` | Off | Navigate an owned tab to validated HTTP(S) or approved internal routes |
| `browser.tabs.capture` | Off | Capture a user-requested screenshot of an owned tab |
| `workspace.read` | Off | Read files under folders explicitly selected by the user |
| `workspace.write` | Off | Write only within selected workspaces, with per-operation confirmation |
| `workspace.list` | Off | Enumerate names and metadata under selected workspaces |
| `process.run` | Off | Execute named, predefined tasks; never arbitrary command strings |
| `system.status` | Off | Return limited app/runtime health metadata |

No capability implies another. Access to a workspace does not grant access to browser profiles, credentials, OS keychains, application data, or arbitrary paths.

## 5. Authentication and transport

For a local HTTP transport:

- Bind only to `127.0.0.1` / `::1`; never `0.0.0.0` by default.
- Generate a cryptographically random, per-installation token and keep it in the OS-protected secret store where available.
- Require authentication on every request; reject missing, invalid, expired, and replayed session credentials.
- Validate the request origin and use strict CORS; CORS is defense-in-depth, not authentication.
- Require a fresh user gesture or desktop confirmation for sensitive operations.
- Apply request size limits, timeouts, rate limits, and schema validation.
- Do not expose the local API through a public tunnel or router port-forward.
- Use a versioned API contract and explicit client pairing/revocation.

A stdio MCP adapter may be evaluated as a separate transport for compatible local AI hosts. It must reuse the same capability broker and policy checks. It is not, by itself, a connection to ChatGPT web.

## 6. Filesystem broker

- Workspaces are granted through a native folder-picker dialog.
- Canonicalize every requested path and verify it remains inside a granted root after symlink resolution.
- Reject traversal, device paths, UNC/network paths unless explicitly approved, and symbolic-link escapes.
- Use operation-specific limits: maximum file size, allowed extensions, and read/write quotas.
- Do not read browser profile folders, cookies, passwords, tokens, SSH keys, API-key files, or OS credential stores.
- Writes use temporary files plus atomic replacement where possible.
- Destructive operations require explicit confirmation and are excluded from the first release.

## 7. Browser controller

- Control only tabs and windows created/owned by Navegador X.
- Never inject scripts into arbitrary third-party pages as a default capability.
- Navigation accepts validated URLs and blocks dangerous schemes such as `file:`, `javascript:`, and `data:`.
- Page text extraction must be explicit, visible to the user, and bounded by size.
- Screenshots are user-requested and remain local unless the user explicitly shares them.
- Downloads, clipboard, camera, microphone, geolocation, and USB permissions remain governed by their existing independent policies.

## 8. Command execution policy

The first release must not provide a generic shell endpoint.

Instead, define named tasks with fixed executable paths, fixed argument schemas, working-directory constraints, timeouts, output limits, and confirmation requirements. Examples for a later phase include repository status, test execution, and build verification in a user-selected project workspace.

Never accept shell fragments, PowerShell scripts, arbitrary executable paths, or command interpolation from an AI client.

## 9. Audit and user controls

Every request records:

- timestamp, client identity, capability, operation, target workspace/tab, outcome, and duration;
- a redacted summary of arguments (never secrets or full file contents);
- whether user confirmation was required and granted.

The UI must provide:

- a global enable/disable switch;
- per-client pairing and revocation;
- per-capability toggles;
- active-client/session visibility;
- a recent activity log;
- an immediate stop/revoke action.

## 9.1 Phase 1 implementation status (branch)

The first in-app broker foundation is now present on `feature/game-center-foundation`:

- `electron/local-bridge.ts` contains workspace path and filename policy helpers.
- `electron/main.ts` owns the opt-in broker, in-memory workspace grants, native folder picker, bounded directory listing, per-file native read confirmation, and a 100-entry in-memory activity ring.
- `electron/preload.ts` exposes only typed `localBridge` methods.
- `src/types/desktop.d.ts` defines the renderer contract.
- `src/components/LocalBridgePanel.tsx` adds the Settings UI; `navegador://ajustes` opens it.
- `electron/local-bridge.test.ts` covers path traversal, path containment, sensitive filename filtering, and listing bounds; Vitest includes Electron policy tests.

Current limits are deliberate:

- The broker is **not** a loopback service and is **not** reachable by remote pages.
- It is **not** yet a direct ChatGPT connector.
- Workspace grants exist only in memory and are discarded when the bridge is disabled or the app exits.
- Only directory listing and confirmed reads of selected text files are implemented. Writes, command execution, screenshots, and tab control are not implemented.
- Activity history is an in-memory ring (last 100 events), not a durable append-only audit file.
- The repository changes have not yet been built or tested on the user's Windows machine.

## 10. Delivery plan

### Phase 0 — Contract and threat model
- This document defines the security boundary and integration constraints.
- Confirm which ChatGPT-side local connector/runtime is actually supported before claiming direct integration.

### Phase 1 — In-app local capability broker
- Add typed request/response contracts.
- Add capability registry, policy checks, in-app activity events, and local permissions UI.
- Keep the broker inside the Electron main process.
- Expose only narrow methods through the existing preload bridge.
- Add unit tests for path containment, URL validation, capability denial, and confirmation flow.

### Phase 2 — Workspace access
- Native folder picker and scoped read/list operations.
- Add write support only after atomic-write tests and per-operation confirmation.
- No generic shell access.

### Phase 3 — Browser control
- Owned-tab inventory, navigation, and screenshots.
- Add page extraction only with explicit user action and size limits.
- Do not widen global session permissions.

### Phase 4 — Local agent adapter
- Implement an authenticated loopback or stdio adapter over the same broker.
- Pairing, revocation, rate limits, and audit must be complete before enabling it.
- Verify a real supported ChatGPT-side connector before advertising ChatGPT direct control.

### Phase 5 — Fixed developer tasks
- Add named tasks such as repository status, test, and build.
- Commands run only inside a granted workspace and under fixed schemas.
- No arbitrary terminal endpoint.

## 11. Acceptance criteria

- Remote web pages cannot access the local bridge or preload APIs.
- No raw filesystem or shell primitive is exposed to renderer or external clients.
- All capabilities are off by default and independently revocable.
- Every sensitive action is policy-checked and auditable.
- Filesystem paths cannot escape selected workspace roots, including through symlinks.
- The local service is loopback-only and authenticated.
- Existing browser navigation, downloads, proxy, permissions, and sessions remain unchanged.
- Tests cover allow and deny paths, malformed payloads, path traversal, origin validation, and revocation.
- Documentation clearly distinguishes the in-app local agent from direct ChatGPT connectivity.

## 12. Explicit non-goals for the first release

- Unrestricted remote desktop control.
- Arbitrary PowerShell, CMD, Bash, or Node execution.
- Global disk access.
- Reading browser passwords, cookies, or profile databases.
- Publicly exposing a local control port.
- Assuming that ChatGPT web can connect to a local MCP/HTTP endpoint without a supported connector.
