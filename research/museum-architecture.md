# Museum rendering architecture — research report

Report path: `research/museum-architecture.md`

**Abstract.** The locked stack — React 18.3.1, Next 14.2.30, `@react-three/fiber` 8.18.0, `three` 0.180.0 — is *peer-declaration compatible* but has **never been executed** with a canvas in this repository: `three`, `@react-three/fiber`, `vanta` and `lenis` are declared dependencies with **zero live imports**, there is **no `node_modules`** in this worktree, and CI runs only `tsc --noEmit` + `next build`. Three r180 requires **WebGL2** and throws during renderer construction when it is unavailable; Fiber 8's `fallback` prop renders *inside* the `<canvas>` element, so it is not an error boundary for DOM content. Recommended (subject to user approval, not an irreversible decision): render the museum narrative, citations, chapter navigation, locale text and business CTAs as **server-rendered semantic HTML**, and treat any 3D/scroll experience as an **opt-in, route-local, dynamically imported client island** whose failure cannot remove content or a path into guest/payment/manage flows. Two further findings sharpen the seam: `vanta@0.5.24` embeds **Three r134** and reads a **global `window.THREE`**, colliding with the app's r180; and the pinned CSP would **block WebAssembly in production while allowing it in development**, so Draco/KTX2 WASM decoders are a dev-passes/prod-fails trap. All performance/traffic budgets below are **proposals — NOT measured**.

## Outcome

- Peer compatibility is verified from the lockfile and matching upstream manifests. Runtime/TypeScript/scene compatibility is **not** verified and cannot be, within this task's no-install/no-launch constraint.
- Content, citations, captions, chapter anchors, locale text and business CTAs belong in ordinary server HTML. Graphics are progressive enhancement only.
- Prefer native document scroll + one route-local canvas with `frameloop="demand"`, capped DPR and explicit `invalidate()`. `lenis` is installed but unused; it is an optional, separately measured experiment, not a prerequisite.
- Do **not** use `ClientOnly`, Suspense alone, `Canvas fallback`, or Motion's `useReducedMotion` as the mechanism for code splitting, failure recovery, or live reduced-motion updates. Each fails that job for a documented reason.
- No architecture is approved by this document. No install, upgrade, build, dev-server launch, backend change, tracker mutation, deploy or paid service was performed. No child agent was spawned.

## Scope, checklist and provenance

Goal: answer map [#66][I66] through research ticket [#69][I69] against the **actual** locked versions, then hand the parent one artifact to publish.

Both tracker reads returned HTTP 200. #69 is titled “Kiến trúc 3D, scroll và fallback phù hợp stack hiện tại”, is labelled `wayfinder:research`, and its body declares `Part of: #66` plus `**Blocked by:** #71`. #66 restores an eight-chapter storyboard direction (**Origin, Founding, Dynasties, Regions, Streets, Taste Evolution, Present, Table**) and explicitly says the storyboard still needs human confirmation — so chapter count is *not* an acceptance invariant. #66 also states the human authorised execution on 2026-12-06 while forbidding self-approved cost or irreversible decisions, and requires that historical claims keep legend/reconstruction/sourced-fact distinct.

Checklist completed: read `package.json` and `package-lock.json` directly; read the public landing, root layout, public shell, guest/manage layouts, locale setup and `next.config.mjs`; retrieved pinned primary sources; compared seam alternatives; specified failure/recovery and the semantic 2D path; assessed accessibility, scroll, VI/EN and budgets; wrote only this file.

Snapshot: worktree `D:/res-mana-system/restaurant-management-system-FE/.pi/worktrees/museum-architecture`, HEAD `f8b4136f5ac8485c154629f5ff176de17e93d571`, retrieval date **2026-12-06 UTC**. Local citations use the worktree prefix **W**, e.g. `W/src/app/layout.tsx:46`.

Constraints honoured: preserve API/backend contracts, auth, socket lifecycle, i18n infrastructure, guest ordering/cart/payment and manage screens; no production deploy or approved costs. Every recommendation and budget requires user approval.

**Handoff note.** No proposed implementation changes were supplied with this task, so this is research against current code, not an audit of a proposed diff.

## Local evidence — and the finding that reframes this task

| Evidence | Finding and implication |
|---|---|
| `W/package-lock.json:2639,3526,7339,7665,8344,8382,9659,10012` | Lockfile v3 resolves `@react-three/fiber` **8.18.0**, `@types/three` **0.180.0**, `lenis` **1.3.11**, `next` **14.2.30**, `react`/`react-dom` **18.3.1**, `three` **0.180.0**, `vanta` **0.5.24**. Manifest ranges in `W/package.json` are not versions; the lock is truth. |
| `W/package.json` vs repository-wide import scan | **`three`, `@react-three/fiber`, `vanta` and `lenis` have zero live imports.** The only textual hit is a fully commented-out file: `W/src/components/LoadingScreen.tsx:23` (`// const THREE = await import('three');`), and that file is itself never imported. `@react-three/drei`, `gsap` and `draco3d` are **absent** from the lock, so upstream examples using them cannot be copied as if available. |
| No `node_modules` in this worktree | Nothing can be type-checked, built or rendered here without an install, which this task forbids. Lock metadata describes *what would be installed*, not observed behaviour. Any "works" claim must come from a later approved probe. |
| `W/src/app/(public)/page.tsx:3,53–62` | Home is `'use client'` and wraps three later sections in `<ClientOnly>`. No museum canvas exists yet. These are the sections a museum would replace or extend. |
| `W/src/components/ClientOnly.tsx:10–24` | Returns `fallback` until an effect flips `hasMounted`; it **does not** dynamically import. Statically imported children land in the client bundle anyway, and the sections are absent from initial server HTML. It is neither a lazy-loading nor a failure strategy. |
| `W/src/app/layout.tsx:31–64` | Root layout reads the locale cookie, sets `<html lang={locale}>`, and nests `ThemeProvider → LocaleProvider → AppProvider → <main>`. The museum must sit **inside** these providers and never own auth or socket lifecycle. |
| `W/src/app/(public)/layout.tsx:16`; `W/src/app/layout.tsx:46`; `W/src/app/guest/layout.tsx:1–9` | Root **and** public shell both emit `<main>` — a nested-landmark defect today. `guest` reuses the public `Layout`. Therefore (a) do not add a third `main`, and (b) a canvas/scroll controller added to this shared shell would also affect guest ordering screens. **Scope enhancement to home, not the shared shell.** The landmark fix is a separate parent-approved task. |
| `W/src/components/PublicHeader.tsx:20–36` | Fixed `h-16` header drives state from `window.scrollY > 80` with a passive listener. Keep document scroll authoritative; account for 64 px header in anchor/`scroll-margin` and focus visibility. |
| `W/src/app/(public)/nav-items.tsx:29–57,108–131` | Guest menu/orders, login, and manage links are role-gated and SSR-aware. Museum CTAs must **link into** these destinations; they must not bypass guest/table auth or role guards. |
| `W/src/components/app-provider.tsx:27–33` | Socket handlers are already `dynamic(..., { ssr: false })` splits. This is the existing in-repo precedent for the client-only seam and shows the pattern the museum should follow — not `ClientOnly`. |
| `W/src/components/login/ecosystem/use-parallax.ts:22–33` | The repo already contains a **correct** live reduced-motion subscription: two `matchMedia` queries, `update()`, `addEventListener('change')`, full cleanup — plus coalescing RAF writes into a CSS variable instead of React state per frame. Copy this pattern rather than adopting Motion's hook (see matrix). |
| `W/src/i18n/locale.ts:8–28`; `W/src/i18n/server.ts:5–13`; `W/src/i18n/locale-provider.tsx:31–48`; `W/src/i18n/messages.ts:11–25` | VI/EN is a cookie + server dictionary + client state + `router.refresh()` design. Dictionary keys **are** the Vietnamese sentences; `translate()` returns `undefined` for empty/whitespace values (silent VI fallback). Do not add a URL-locale router. |
| `W/messages/vi.json`, `W/messages/en.json` (measured this session) | **1570 VI keys, 1529 EN keys → 41 VI keys have no non-empty EN translation** (e.g. `Bánh Xèo`, `Bánh bao`, `Bánh quê`). Because missing EN falls back silently, an EN museum could ship partly Vietnamese with no error. This is a *measured* existing coverage gap, and a museum translation gate must assert non-empty EN rather than "no missing-key error". |
| `W/.github/workflows/ci.yml:3,27,38` | CI has **no test runner**: only `npx tsc --noEmit` and `npm run build`. Any gate relying on Vitest/Jest/Playwright-in-CI does not exist today. `W/tests/*.browser.cjs` use `node:test` + an **external** Playwright module path and are not wired into CI. |
| `W/next.config.mjs:25,37,49–65` | CSP is set in `headers()`, not middleware. Prod `script-src 'self' 'unsafe-inline'`; dev adds `'unsafe-eval'`. `worker-src 'self' blob:`, `object-src 'none'`, `output: 'standalone'`, `images.formats` webp-only. **Consequence for WASM: see below.** |

### CSP and WebAssembly — a dev/prod divergence, not a policy opinion

`W/next.config.mjs:25` emits `script-src 'self' 'unsafe-inline' 'unsafe-eval'` in development and `script-src 'self' 'unsafe-inline'` in production: there is **no `'wasm-unsafe-eval'`** in either. Per MDN's `script-src` reference (fetched, HTTP 200): *"If a page has a CSP header and `'wasm-unsafe-eval'` isn't specified in the `script-src` directive, WebAssembly is blocked from loading and executing"* — and *"If the `'unsafe-eval'` source keyword is used, then this overrides any occurrence of `'wasm-unsafe-eval'`"* (so `'unsafe-eval'` permits WebAssembly too).

Net effect: **WASM decoders would work in `next dev` and be blocked in production.** This matters concretely because Three's `DRACOLoader` loads `draco_decoder.wasm` (`three` r180 `examples/jsm/loaders/DRACOLoader.js:347,356–368`, fetched) and its JS fallback is chosen only when `WebAssembly` is unavailable, not when CSP blocks compilation. KTX2/Basis transcoders share the shape. Two honest options, both requiring approval: avoid WASM codecs, or add a narrowly scoped `'wasm-unsafe-eval'` to `script-src` and verify it in a production-mode build. This must **not** be "solved" by loosening `script-src` blindly — the config comments at `W/next.config.mjs:15–20` explain why `'unsafe-inline'` is already reluctantly present for Next 14 hydration.

### `vanta` is a version-collision trap

`vanta@0.5.24` declares **no** `dependencies` and **no** `peerDependencies` (registry metadata, fetched). Inspecting the published tarball: it vendor-ships `package/vendor/three.r134.min.js`, and its dist bundles read a **global**: `package/dist/vanta.birds.min.js` contains `window.THREE` and destructures `window.THREE` into `{Camera, DataTexture, …}`. So vanta does not import the app's `three@0.180.0`; it expects a global Three of its own vintage (**r134**, ~46 releases behind r180). Running it beside r180 risks two Three copies and r134-era API assumptions. Recommendation: **do not propose vanta** for the museum. It is unused today and should be treated as a candidate for removal in a separate dependency-hygiene task, not as a build input.

## Compatibility / uncertainty matrix

Lockfile parsed directly; upstream manifests fetched from pinned tags. None of this is a runtime observation.

| Layer | Locked truth + version-matched evidence | Conclusion / uncertainty |
|---|---|---|
| Next | **14.2.30** (`W/package-lock.json:7665`); [manifest][NPKG] peer `react ^18.2.0`, `react-dom ^18.2.0`, engines `node >=18.17.0` | Satisfied by React 18.3.1. CI builds on Node 20 (`W/.github/workflows/ci.yml`); Docker uses `node:20-bookworm-slim`. Local shell is Node 22.23.3 — **not** a tested target. Do not import Next 15+ docs as behaviour. |
| React / DOM | **18.3.1 / 18.3.1** (`W/package-lock.json:8344,8382`) | Aligned. `React.lazy` caches a **rejected** payload and re-`throw`s it on later reads ([ReactLazy.js][RLAZY] lines 70–74, 117): a failed dynamic import does not silently retry, so "try again" must create a new lazy/nullable state, not re-render the same lazy. |
| Fiber | **8.18.0** (`W/package-lock.json:2639`); [manifest][FPKG] peers `react >=18 <19`, `react-dom >=18 <19`, `three >=0.133` | Peers satisfied. Current [introduction][FCURRENT] states verbatim: *"`@react-three/fiber@8` pairs with `react@18`, `@react-three/fiber@9` pairs with `react@19`."* That is **current docs describing our exact major pair** — safe to use for orientation, but still not a substitute for executing our 8.18.0 build. No upgrade proposed. |
| Three / types | **0.180.0 / 0.180.0** (`W/package-lock.json:9659,3526`); [WebGLRenderer][TGL] lines 336–340, 359–378; [package.json][TPKG] | r180 exports only `WebGLRenderer` (no `WebGL1Renderer`, [Three.js][TJS] line 3) and constructs with `getContext('webgl2')`, **throwing** `Error creating WebGL context.` when absent. Peer-admissible ≠ proven. Validate real scene, colors and pinned `tsc`. The experimental WebGPU path (`./webgpu`) is out of scope. |
| Color handling | Fiber [utils][FUTIL] lines 317–330 alias `(output)encoding` → `(output)colorSpace` since r152 | The apparent old/new color-API mismatch is handled in Fiber source, not proof of breakage. Still verify reference colours/textures under r180. |
| Fiber `Canvas` fallback | [Canvas][FCANVAS] lines 139–154 render `{fallback}` **inside** the `<canvas>` element; lines 70–75, 120–124 re-throw scene errors outward | **`<Canvas fallback>` is inside a `<canvas>`, i.e. invisible to a browser that cannot create a GPU context, and it does not catch renderer construction failure.** It is not the 2D fallback and not an error boundary for page content. |
| Fiber cleanup | [core/index.tsx][FCORE] lines 434–458 set `internal.active = false`, then after a **500 ms `setTimeout`** disconnect events, dispose render lists, call `forceContextLoss()`, and `dispose(state)` | Teardown is asynchronous. A leak/cleanup gate must wait past ~500 ms, and must classify that forced context loss as intentional teardown, not as a runtime fault. |
| `frameloop` / DPR defaults | [core/index.tsx][FCORE] lines 190–196: `frameloop = 'always'`, `dpr = [1, 2]` | Perpetual rendering and up-to-2× DPR are the **defaults**; both must be overridden explicitly. `demand` requires `invalidate()` after imperative camera mutation ([performance docs][FPERF] lines 11–51). |
| Motion reduced-motion | [state.ts][MRSTATE], [index.ts][MRLIST] lines 8–16, [use-reduced-motion.ts][MRHOOK] lines 38–54 | **Source contradicts its own doc comment.** The comment promises the hook *"will actively respond to changes and re-render"*; the implementation is `const [shouldReduceMotion] = useState(prefersReducedMotion.current)` with **no setter and no subscription**, followed by `// TODO See if people miss automatically updating shouldReduceMotion setting`. The listener updates a mutable global that the hook never re-reads. Do not rely on it for live changes. Use the repo's own `use-parallax.ts:22–33` pattern. |
| Lenis | **1.3.11** (`W/package-lock.json:7339`); [tagged README][LENIS] lines 173, 183–185, 240, 295–323 | `autoRaf` and `anchors` default **false**; `syncTouch` *"may behave unexpectedly … on iOS<16"*; capped 60 fps on Safari, 30 fps in Low Power Mode; `destroy()` removes events. Maintainer caveats, **not** local measurements. Installed ≠ wired. |
| Vanta | **0.5.24** (`W/package-lock.json:10012`); published tarball inspection | No deps/peers declared; bundles `three.r134.min.js`; reads global `window.THREE`. **Recommend excluding it.** |
| Test/verification capacity | `W/.github/workflows/ci.yml:27,38` | Only typecheck + build exist. `W/tests/*.browser.cjs` need an external Playwright path (`process.env.PLAYWRIGHT_MODULE || 'D:/res-mana-system/.ux-probe/node_modules/playwright-core'` — a machine-local absolute path) and are not run by CI. Any gate below is a **proposal to create**, not an existing safeguard. |

Legend for this report: **verified** = fetched/read this session; **inferred** = follows from verified source but not executed; **unverified** = needs the approval-gated probe.

## Rendering seam alternatives (all subject to approval)

| Candidate | Benefits | Costs / rejection criteria |
|---|---|---|
| **A — server semantic chapters + small client enhancement island (recommended)** | Initial HTML carries the full narrative, citations and CTAs. Scene import waits for explicit opt-in. Canvas failure cannot remove content. Server locale comes from the existing cookie helper. | Needs a content↔scene contract that passes only serializable chapter IDs/labels across the server boundary — never Three objects. Client locale change plus `router.refresh()` must keep text and scene captions consistent. |
| **B — keep the client home, SSR its semantic DOM, dynamically load only the scene** | Smallest migration from `W/src/app/(public)/page.tsx`; reuses `useI18n`. Client Components still receive server-rendered HTML on full page load ([client-components docs][NCLIENT] lines 26–34, 75–94 — fetched, confirming the initial static preview). | More narrative code and dictionaries stay client-side; must first remove content-wide `ClientOnly` gating; higher risk of a stray static `three` import. Acceptable **only if** measured bundle budgets hold. |
| **C — canvas-first whole-page `ssr:false`, or a scroll engine in the shared public shell** | Fastest immersive prototype. | Rejected for acceptance: loses initial narrative/links, maximises failure blast radius, and (via `W/src/app/(public)/layout.tsx:16`) would also affect **guest ordering** routes. A separately maintained "fallback site" invites content drift. |
| **D — semantic 2D only, defer graphics** | Lowest cost and risk; already a complete, usable outcome. | Does not establish optional-3D readiness. A valid staging step — as long as it is not described as "3D shipped". |

### The seam, concretely, in Next 14.2.30

`'use client'` is a module boundary, **not** "no SSR": on a full page load Next renders a static HTML preview for Client Components too ([NCLIENT][NCLIENT] lines 26–34, 75–94). To keep the module off the server, use `next/dynamic` with `{ ssr: false }`. Verified in pinned source:

- [loadable.tsx][NLOADABLE] lines 45–65 wraps a `React.lazy` component in `Suspense` and, when `opts.ssr` is false, wraps it in [`BailoutToCSR`][NBAILOUT], which **throws `BailoutToCSRError` on the server** so Next bails that subtree to client rendering.
- [dynamic.tsx][NDYNAMIC] lines 145–152 route `ssr: false` to `noSSR`.
- `{ suspense: true }` **combined with** `{ ssr: false }` is invalid and `ssr:false` is silently ignored ([invalid-dynamic-suspense.mdx][NINVALIDSUSPENSE], fetched): *"React 18 or newer will always try to resolve the Suspense boundary on the server. This behavior can not be disabled, thus the `ssr: false` is ignored with `suspense: true`."* Do not combine them.
- Next 15 changes this default wrapping (a [v15 `loadable.tsx`][NLOADABLE15] diff shows `const hasSuspenseBoundary = !opts.ssr || !!opts.loading` and `PreloadChunks` instead of `PreloadCss`). This is exactly why the report pins Next 14 docs and warns against adopting Next 15 behaviour as if it were ours.

Proposed shape (A): the **server** home renders `<section id="chapter-…">` blocks with headings, body, figure/caption, source links and CTAs; a tiny **client** controller owns a nullable dynamic scene (`dynamic(() => import('./MuseumScene'), { ssr: false, loading: … })`), mounts it only after opt-in, and wraps it in its own client error boundary. The loading state lives in the visual panel only. **Verify** the chunk is genuinely absent from the initial network waterfall — `dynamic()` splits a chunk, but a mounted/preloaded component can still be fetched early. `W/src/components/app-provider.tsx:31–33` is the in-repo precedent for this pattern.

## Semantic 2D path — the fallback is the product

The document is the primary interface in **every** mode. One chapter content model drives both DOM and any scene: stable non-translated `id`, localized heading/body/caption, source references, certainty label (sourced fact / legend / reconstruction — required by #66), licensed image + alt, optional scene asset key, and an existing business CTA destination. Keep historical claims distinct from live restaurant catalog data; `W/src/components/animatedImagesWithBg.tsx` and `bananaTreeSection.tsx` currently mix in public product data, which must not be replaced by museum fixtures.

Rules that make the fallback real rather than nominal:

- Every fact, caption, source and CTA exists as selectable, linkable **DOM text** — never only as a texture, hotspot or hover label.
- Keep the DOM mounted in both modes; don't swap whole trees (that would destroy reading position and focus).
- A "Use 2D / Disable 3D" control unmounts graphics **without navigating or discarding scroll position**.
- The `<canvas>` may be `aria-hidden`/non-focusable **only** when it duplicates semantic content. Any object inspection must expose an equivalent labelled DOM control; never hide unique functionality under `aria-hidden`.
- Scene pointer handlers never replace real links; no wheel/tab capture, no mandatory drag, no timing-based keyboard input.

Accessibility anchors (fetched): [WCAG 2.2 Keyboard][AKEY] (all functionality operable via keyboard), [Pause, Stop, Hide][APAUSE] (auto-moving content >5 s alongside other content needs pause/stop/hide unless essential), [Reflow][AREFLOW] (320 CSS px / 400 % zoom). [Animation from Interactions][AMOTION] is **Level AAA** — adopt it as a design target but do **not** claim AA conformance from it.

## Graphics lifecycle and failure handling

Proposed state machine: `2d-default → opt-in → checking → loading → enhanced`, with any failure → `2d-unavailable` and **explicit user retry only**. Reduced motion or "Disable 3D" returns to 2D without reload. Announce state changes with a concise localized `aria-live="polite"` — never per-frame or per-progress updates.

1. **Before opt-in** — no scene chunk, model or texture request. Complete HTML plus a poster. Server render and first hydration produce the same safe default; do not touch `window` during render.
2. **Capability probe** — after opt-in, test WebGL2 via Three's [WebGL.js][TCAP] lines 14–27 (`window.WebGL2RenderingContext && canvas.getContext('webgl2')`, try/catch). A successful probe is **advisory**: it does not guarantee the real renderer's attributes, context quota, or shader compilation succeed. Release the probe context; avoid repeated allocations.
3. **Construct the renderer defensively** — r180's constructor **throws** (not returns null) on failure ([TGL][TGL] lines 365–378). That throw happens inside `useIsomorphicLayoutEffect`, i.e. outside React's render phase, so a normal error boundary will **not** catch it. Wrap renderer/canvas creation in `try/catch` and drive your own failure state — the one thing a boundary will not do for you.
4. **Loading & decode failures** — keep the DOM, reserve panel geometry, local Suspense/loading UI. Handle import rejection (remember React 18 caches the rejection — [RLAZY][RLAZY] lines 70–74, 117 — so retry must reset to a fresh lazy), texture 404, decode failure and scene render exceptions through scene-local state. React boundaries do not catch event-handler, RAF or promise failures; route those into the same controlled state. Guard cancelled/unmounted work.
5. **`Canvas fallback` is not the fallback** — see the matrix. `fallback` lives inside `<canvas>`, and scene errors are re-thrown outward, so the **outer DOM 2D content and an external boundary** are the actual safety net.
6. **Context loss** — attach `webglcontextlost`/`webglcontextrestored` to the real canvas. Three registers both before context creation ([TGL][TGL] lines 359–361); `onContextLost` calls `event.preventDefault()` and sets an internal flag (lines 1012–1020), `render()` returns early while lost (line 1532), and `onContextRestore` re-initialises (lines 1022–1046). **None of this updates the museum UI or guarantees a visually correct recovery.** Proposed product behaviour: immediately surface localized 2D status and stop/ unmount the enhancement; no automatic retry loop; offer retry on request; leave DOM and focus untouched. Distinguish this from Fiber's own teardown-time `forceContextLoss()` ([FCORE][FCORE] lines 447–452).
7. **Cleanup & ownership** — Fiber deactivates the root then, after 500 ms, disconnects events, disposes render lists, forces context loss and disposes state ([FCORE][FCORE] lines 434–458). But [renderer.ts][FRENDER] lines 208–219 exempts primitives and `dispose={null}` from automatic disposal, and never disposes a `Scene`. Inventory ownership of every loaded model, texture, material and render target; dispose what the museum owns, never indiscriminately dispose shared cache assets. Verify teardown **after** the 500 ms window.
8. **Reduced motion** — default to still 2D when requested; subscribe with `matchMedia` + `change` listener + cleanup (copy `W/src/components/login/ecosystem/use-parallax.ts:22–33`); disable parallax/smooth-scroll/autoplay; expose a persistent in-page motion/3D toggle; also disable non-essential CSS transforms/transitions.

## Scroll integration and locale

**Recommended baseline: browser document scroll, semantic anchors, one canvas.** Use `IntersectionObserver` for coarse active-chapter tracking and a passive, RAF-coalesced sampler **only while enhancement is visible**. State changes should represent *chapter/mode* changes, never pixel deltas. Native scroll keeps `W/src/components/PublicHeader.tsx:20–36`'s `window.scrollY` logic working, requires no transformed scroll container, and cannot swallow clicks meant for links or dialogs. Add `scroll-margin-top` for the 64 px fixed header.

Use **one** canvas for all chapters (not eight contexts). Override the defaults: `frameloop="demand"`, DPR capped at 1 initially (1.5 max), no postprocessing/dynamic shadows in the first prototype. Imperative camera moves must call `invalidate()`; note `invalidate()` schedules a frame rather than rendering immediately, and repeated calls do not stack ([FPERF][FPERF] lines 33–51). Demand mode is not free while scrolling — continuous motion still needs frames.

**Lenis** (optional, second-stage): instantiate only on home and only if it earns its cost. Use exactly **one** RAF owner (`autoRaf: true` **or** one custom loop), pass time in **milliseconds**, enable `anchors` explicitly (default false) while verifying hashes and browser scroll restoration, and `destroy()` on exit or when reduced motion turns on. Do not add `gsap`/`drei` merely because its README samples do.

**VI/EN**: keep the existing cookie → server dictionary → provider → `router.refresh()` design. Server-render translated text; pass stable IDs to the scene controller; translate mode labels, loading/unavailable messages, controls, alt text, captions, source-context labels and CTA text. Never bake labels into textures; never change hashes between locales. On locale refresh, retain mode and chapter where feasible and **re-measure section bounds** after reflow/font swap. `<html lang>` must match content after switching (`W/src/app/layout.tsx:35`). Initial narrative must not depend on reading `localStorage` or browser locale. Because `translate()` silently falls back to Vietnamese on empty strings (`W/src/i18n/messages.ts:22–25`) and **41 VI keys already lack EN** (measured above), the gate must assert non-empty EN for every museum key.

## Costs and proposed budgets — NOT measured

No scene assets, device matrix or performance baseline exist. These are **candidate starting limits for approval**, not observed capacity, approved costs or results.

| Resource | Proposed starting budget (NOT measured) | How it would be measured |
|---|---|---|
| Before opt-in | **0** museum-specific 3D JS/model/texture requests; museum incremental compressed JS ≤ 30 KiB; poster ≤ 150 KiB | Cold-cache HAR + chunk-ownership audit on direct home load and on non-home routes. Existing root-provider JS is baseline, not museum cost. |
| Optional transfer | First enhanced chapter ≤ 1.5 MiB compressed (JS + assets); each next chapter ≤ 1 MiB; load current/adjacent only | HAR split by chunk/model/texture/decoder. If the real Three+Fiber bundle exceeds this, **revise the budget with approval** — never claim compliance from a package tarball size. |
| GPU fill | One canvas; DPR 1 initially, max 1.5; no postprocessing or dynamic shadows in prototype 1 | Actual drawing-buffer dimensions + GPU trace. At equal CSS size, DPR 2 = 4× pixels before multisampling/extra passes. |
| Scene complexity | ≤ 100 draw calls and ≤ 100 k visible triangles per chapter as initial guardrails | `renderer.info.render` + real device traces. Counts do not prove speed. |
| Texture memory | ≤ 64 MiB estimated resident; ≤ 2048 px unless justified | Asset dimension/format inventory. Three's manual gives the uncompressed mipmapped estimate `width*height*4*1.33` ([textures][TTEX] lines 270–272, and lines 286–289 for the worked 60 MB example); 2048² ≈ 21.3 MiB — a small JPEG transfer says nothing about GPU residency. |
| Frame pacing | On an agreed low-tier device: visible-scene p95 frame interval ≤ 33.3 ms over a scripted 20 s scroll; record p50/p95/max + refresh/power mode | Browser trace, not a JS FPS counter. Record Safari Low Power Mode. Missing the gate → lower DPR/complexity or offer 2D; never assume "desktop = safe". |
| Idle CPU | After a settled demand render, no museum-driven recurring renders for 5 s; nothing museum-driven while hidden/offscreen | Render-call instrumentation + CPU profile, with other app tasks excluded explicitly. |
| Page experience | Candidate LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms at p75 **once field data exists**; lab prototype uses repeatable traces vs baseline | These are proposed product gates. With no field traffic, report lab interaction latency and state the limitation — do not fabricate p75/INP. |

Decode, parse, upload and shader compilation cost CPU and can stall frames even after a small transfer; transparency/overdraw, shadows and full-screen passes raise GPU cost. Compression trades transfer for decoder bytes, worker/CSP integration and decode time — pick codecs only after an asset-driven experiment (and see the WASM/CSP constraint). No reliable cross-browser GPU-memory measurement is promised: combine estimates, renderer counts and device stress tests, each labelled accurately.

## Falsifiable validation gates for a later approved implementation

Every gate is **pending**, not passed. Run against the exact lockfile, an approved browser/device list, and both locales, with no production deploy.

| Gate | Required observable result |
|---|---|
| **G1 Pinned-stack probe** | With approved tooling (an install is an approval decision), `npx tsc --noEmit` and `npm run build` pass **without** adding/upgrading packages; then render one real mesh + textured material under Fiber 8.18.0 / Three r180 asserting nonzero draw calls, a reference colour, resize, suspend/load, unmount and remount. Fail on any TS error, hydration warning or uncaught exception. Peer metadata alone cannot pass this gate. |
| **G2 No-JS / initial HTML** | Fetch home with `locale=vi` and `locale=en` cookies; disable JS. Every approved chapter heading, body, source link, caption and CTA destination is present, readable and not `hidden`/opacity-0-by-animation. Do not promise JS-dependent auth/payment works with JS off. |
| **G3 Semantic parity across modes** | Compare DOM chapter IDs, source links and CTAs in enabled / disabled / loading / failed modes: identical approved inventory. No fact or CTA exists only as a hotspot. |
| **G4 Capability & construction failure** | Stub `getContext('webgl2')` → `null`; separately force a real constructor throw *after* a successful probe. Full DOM and business navigation remain usable; localized status appears; no retry storm; no app-wide error page. This specifically exercises the `useIsomorphicLayoutEffect` + throw path that boundaries miss. |
| **G5 Import / asset / scene failure** | Block the scene chunk; 404 a model/texture; force a decode rejection and a deliberate scene render exception. Failures stay inside the graphics panel; no infinite spinner; no unhandled rejection; no auth/provider remount. Retry after a failed import actually re-attempts (React 18 caches rejections). |
| **G6 Real context loss** | Use `WEBGL_lose_context` on a supporting device during scroll and during load (not only a synthetic event). Within a proposed ≤ 1 s show 2D status; content/focus/CTAs usable; restoration does not auto-loop. If the extension is unavailable, record the gap explicitly. |
| **G7 Keyboard / assistive tech** | Tab/Shift-Tab through nav, mode control, sources and CTAs; standard activation keys; no trap, no scroll-jacking, visible focus clear of the 64 px header; every scene action has a DOM equivalent. At least one desktop screen reader and one mobile AT path. |
| **G8 Reflow / touch** | At 320 CSS px and 400 % zoom: no information loss, no two-axis scrolling for narrative/controls/CTAs ([AREFLOW][AREFLOW]); portrait + landscape touch scrolling; no sticky/header overlap; text expansion survives. |
| **G9 Motion** | Reduced motion enabled before load → no scene request, no non-essential animation. Change the OS preference **while open** → effects stop and 2D holds (this is the gate Motion's hook would fail). Manual "Disable 3D" does the same. No hydration mismatch. |
| **G10 Locale** | VI→EN→VI before and after enabling; refresh and deep-link each chapter hash. Correct `html.lang`, all translated/alt/control/caption text, **non-empty EN for all museum keys** (guards the 41-key gap), stable IDs, re-measured bounds, retained cart/auth, no duplicated listener or canvas. |
| **G11 Isolation of existing flows** | Cold-load guest/auth/payment/manage: **no** museum chunk, asset or controller. In every mode and after failure, exercise `/tables/[number]` guest login, guest menu/cart/orders, payment success/failure/error navigation, login/logout, and role-gated manage access. API contracts, token/socket behaviour and destinations unchanged. `W/tests/guest-menu.browser.cjs`, `login-*.browser.cjs`, `orders-kitchen-sync.browser.cjs` are **leads**, not tests run here, and not CI-wired. |
| **G12 Cleanup / leaks** | Home→guest→home ×10; wait **> 500 ms** past Fiber's delayed cleanup. Count contexts, listeners, owned RAFs and renderer resources: no monotonic growth after warm-up, no hidden render loop, no stale async update. Classify teardown-forced context loss separately from runtime failure. |
| **G13 CSP parity** | Run G1–G6 in a **production-mode** build, not dev. Any WASM decoder must fail loudly if `'wasm-unsafe-eval'` is absent rather than appearing to work only because dev's `'unsafe-eval'` masks it. Record the final `script-src`/`worker-src`/`connect-src` actually emitted. |
| **G14 Budgets** | Capture cold-cache transfer and reproducible traces on an agreed low-tier Android, an iPhone/Safari and an integrated-GPU desktop, recording hardware/OS/browser/viewport/DPR/power/network/cache. Publish raw results and baseline deltas. Exceeding an approved budget blocks 3D-by-default — never access to 2D or business flows. |

## Evidence retrieval, limitations and unknowns

**Retrieval.** All primary sources below were fetched this session over HTTPS with `curl`, read-only, per-request 20–30 s timeouts. Every URL in the index returned **HTTP 200**; two 404s were resolved by listing the pinned tag trees for the correct paths (`react-three-fiber` `core/utils.ts`, not `utils.tsx`; Next 15's lazy-loading doc moved). The tracker reads (#66, #69) returned 200. `vanta`'s published tarball was downloaded and inspected byte-wise for dependency bundling. **GitHub code search (`api.github.com/search/code`) returned 401** — unauthenticated search is unavailable, so no claim rests on it.

**Constraint compliance.** No package install or upgrade, no `node_modules` creation, no build, no dev-server launch, no commit/push, no tracker mutation, no deploy, no paid service, no child agent. The single write is this file.

**Verified vs inferred.** *Verified:* lockfile versions and line numbers; the absence of live `three`/`fiber`/`vanta`/`lenis` imports; the missing `node_modules`; CI's typecheck+build-only scope; the 41-key EN gap; the nested `<main>`; the `matchMedia` precedent; and all upstream source/doc claims cited with file+line. *Inferred from verified source:* that vanta would collide with r180 via `window.THREE`; that WASM would work in dev and fail in prod under the pinned CSP; that a renderer-construction throw escapes React error boundaries. *Unverified:* anything requiring execution — actual TS compatibility, real scene rendering, real context-loss recovery, measured bytes/FPS/memory, real browser support, production CSP execution, and the security-advisory status of the pinned Next 14.2.30 (the config comments at `W/next.config.mjs:70–77` assert advisory constraints; those were **not** independently audited here).

**Unknowns requiring human input.** Storyboard and chapter count; which artifacts/models are actually licensed (technical compatibility says nothing about asset rights); target device list; opt-in policy (default 2D vs default 3D); whether WASM codecs are needed (which decides the CSP question); and whether `vanta`/`lenis`/`three` should be removed as dead dependencies in a separate task.

**Next steps for the parent.** (1) Publish/link this artifact to #69 and record the #71 blocker as resolved in the map. (2) Ask the user to approve seam **A vs B**, native scroll vs a separately measured Lenis experiment, the opt-in policy, the target device list, and the budgets as *proposals*. (3) Commission the bounded pinned-stack/failure prototype (G1–G6, G13) and the approved content inventory. Keep production deploy, dependency upgrades/removals, and paid services outside that approval. A 2D-first increment is a legitimate deliverable while optional graphics remain unproven.

## Retrieved primary-source index (all HTTP 200 this session)

Pinned tag links are version-specific evidence; current web pages are orientation only and are labelled as such above.

[I66]: https://api.github.com/repos/BinhNguyen1912/restaurant-management-system-FE/issues/66
[I69]: https://api.github.com/repos/BinhNguyen1912/restaurant-management-system-FE/issues/69
[NPKG]: https://raw.githubusercontent.com/vercel/next.js/v14.2.30/packages/next/package.json
[NLOADABLE]: https://raw.githubusercontent.com/vercel/next.js/v14.2.30/packages/next/src/shared/lib/lazy-dynamic/loadable.tsx
[NLOADABLE15]: https://raw.githubusercontent.com/vercel/next.js/v15.0.0/packages/next/src/shared/lib/lazy-dynamic/loadable.tsx
[NBAILOUT]: https://raw.githubusercontent.com/vercel/next.js/v14.2.30/packages/next/src/shared/lib/lazy-dynamic/dynamic-bailout-to-csr.tsx
[NDYNAMIC]: https://raw.githubusercontent.com/vercel/next.js/v14.2.30/packages/next/src/shared/lib/dynamic.tsx
[NINVALIDSUSPENSE]: https://raw.githubusercontent.com/vercel/next.js/v14.2.30/errors/invalid-dynamic-suspense.mdx
[NLAZY]: https://raw.githubusercontent.com/vercel/next.js/v14.2.30/docs/02-app/01-building-your-application/06-optimizing/07-lazy-loading.mdx
[NCLIENT]: https://raw.githubusercontent.com/vercel/next.js/v14.2.30/docs/02-app/01-building-your-application/03-rendering/02-client-components.mdx
[RLAZY]: https://raw.githubusercontent.com/facebook/react/v18.3.1/packages/react/src/ReactLazy.js
[FPKG]: https://raw.githubusercontent.com/pmndrs/react-three-fiber/v8.18.0/packages/fiber/package.json
[FCANVAS]: https://raw.githubusercontent.com/pmndrs/react-three-fiber/v8.18.0/packages/fiber/src/web/Canvas.tsx
[FCORE]: https://raw.githubusercontent.com/pmndrs/react-three-fiber/v8.18.0/packages/fiber/src/core/index.tsx
[FUTIL]: https://raw.githubusercontent.com/pmndrs/react-three-fiber/v8.18.0/packages/fiber/src/core/utils.ts
[FRENDER]: https://raw.githubusercontent.com/pmndrs/react-three-fiber/v8.18.0/packages/fiber/src/core/renderer.ts
[FPERF]: https://raw.githubusercontent.com/pmndrs/react-three-fiber/v8.18.0/docs/advanced/scaling-performance.mdx
[FCURRENT]: https://r3f.docs.pmnd.rs/getting-started/introduction
[TGL]: https://raw.githubusercontent.com/mrdoob/three.js/r180/src/renderers/WebGLRenderer.js
[TJS]: https://raw.githubusercontent.com/mrdoob/three.js/r180/src/Three.js
[TPKG]: https://raw.githubusercontent.com/mrdoob/three.js/r180/package.json
[TCAP]: https://raw.githubusercontent.com/mrdoob/three.js/r180/examples/jsm/capabilities/WebGL.js
[TDRACO]: https://raw.githubusercontent.com/mrdoob/three.js/r180/examples/jsm/loaders/DRACOLoader.js
[TTEX]: https://raw.githubusercontent.com/mrdoob/three.js/r180/manual/en/textures.html
[LENIS]: https://raw.githubusercontent.com/darkroomengineering/lenis/v1.3.11/README.md
[MRSTATE]: https://raw.githubusercontent.com/motiondivision/motion/v12.23.16/packages/framer-motion/src/utils/reduced-motion/state.ts
[MRLIST]: https://raw.githubusercontent.com/motiondivision/motion/v12.23.16/packages/framer-motion/src/utils/reduced-motion/index.ts
[MRHOOK]: https://raw.githubusercontent.com/motiondivision/motion/v12.23.16/packages/framer-motion/src/utils/reduced-motion/use-reduced-motion.ts
[VANTA]: https://registry.npmjs.org/vanta/-/vanta-0.5.24.tgz
[MDNWASM]: https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/script-src
[AKEY]: https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html
[AMOTION]: https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html
[APAUSE]: https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html
[AREFLOW]: https://www.w3.org/WAI/WCAG22/Understanding/reflow.html
