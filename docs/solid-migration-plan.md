# Plan — migrate `template/` from React to Solid

Status: **plan, not started**. Written 2026-11-27 after a grilling session; every decision below was taken explicitly. Baseline is `main` at v0.12.0 (`20f7c718`).

## 1. Goal and acceptance bar

- Move the embedded viewer (`template/`) from React 19 + Redact to **Solid 1.9.x**.
- **Bundle must beat the baseline** (sourcemapped `vite build`, 2026-11-27):

  | Metric | Baseline |
  | --- | --- |
  | JS, all chunks (minified) | 783 KB (`index` 408 KB, `features._` 387 KB) |
  | CSS | 89 KB |
  | `dist/` total | 1.9 MB (incl. ≈150 KB of woff2 fonts) |

  Report before/after numbers in the top change's description. No size tooling in CI.
- Gates that must pass at the tip of the stack: `bun run build`, `bun run check:types`, `bun run format`, `bun run lint`, `bun run test` (from `template/`) and `cargo test` (from the repo root — Rust embeds `template/dist/` at compile time, so build the template first).
- **Manual smoke** against `docs/screenshots/*.png` (viewer-overview, feature-page, scenario-outline, search): the 3 routes (`/`, `/features/$`, `/steps`), search dropdown + `Mod+K`, settings dialog (theme select, custom theme), sidebar collapse / icon mode / mobile sheet, loading state, markdown doc strings — in light **and** dark. Copied UI components are adapted **only** where this smoke run shows a visible diff.
- Only `src/components/StepList.test.tsx` may change (minimally). The other 8 test files stay byte-identical.

## 2. Decisions (already taken — do not re-ask)

| Topic | Decision | Why |
| --- | --- | --- |
| Solid version | **1.9.x** (`solid-js` 1.9.20), not 2.0 | Solid 2 (2026-11-25) still needs RC/alpha deps: `@tanstack/solid-router` 2.0.0-rc, Kobalte 2.0.0-alpha, testing-library 1.0.0-rc, vite-plugin-solid 3.0.0-next; `lucide-solid` has no Solid 2 peer range |
| Strategy | Big-bang, in place, as a **jj stack of 5 changes** | The router is the coupling point; React and Solid routers cannot share an app |
| VCS | **jj** (0.46, colocated), gitmoji messages, bookmark `solid-migration` at the tip, **the user pushes** | Repo convention |
| UI components | **solid-ui v1** (`stefan-karger/solid-ui`, tag `v1-final`, installed with `solidui-cli@0.7.2`, Kobalte-based) + hand-port `scroll-area` and `kbd` | shadcn-solid.com (`hngngn/shadcn-solid`) has a stale CLI (2025-03), Tailwind v3 setup docs, and gaps; hand-porting all 13 files is ≈2k LOC |
| Visual fidelity | Registry look accepted; fix only what the smoke run flags | — |
| State | **`@tanstack/solid-store`** (core `@tanstack/store` 0.11 atoms + `useSelector`/`useAtom`) | User choice; ports jotai atoms 1:1 |
| Markdown | **`solid-markdown`** 2.1.1 (react-markdown port: same remark-gfm / rehype-raw / rehype-sanitize + `components` map) | Parity in the migration PR; size follow-up is a separate issue |
| Hotkeys | **`@tanstack/solid-hotkeys@^0.25`** (peer `solid-js ^1.7`) | 1-line swap of `useHotkey("Mod+K", …, { preventDefault: true })` |
| Router | `@tanstack/solid-router` + `@tanstack/solid-router-devtools`, `target: "solid"` | Same API as the React adapter |
| Icons | `lucide-solid` | — |
| Hooks | Rename to Solid convention: `createDocumentTitle`, `createLoadScripts`, `createLoadStyles`, `createIsMobile` (paths stay in `src/hooks/`) | User choice |
| Docs | Update `README.md`, `AGENTS.md`, `template/README.md` in the stack | User choice |
| Follow-ups | Open **3 GitHub issues** via `gh` (authenticated as Odonno) when the stack is done | User choice |

## 3. Dependency changes (`template/package.json`)

**Remove**: `react`, `react-dom`, `@types/react`, `@types/react-dom`, `@vitejs/plugin-react`, `@tanstack/redact`, `@tanstack/react-router`, `@tanstack/react-router-devtools`, `@tanstack/react-hotkeys`, `radix-ui`, `lucide-react`, `react-markdown`, `jotai`, `shadcn`, `babel-plugin-react-compiler`, `@babel/core`, `@rolldown/plugin-babel`, `@types/babel__core`. Also `js-cookie` **if** the solid-ui sidebar does not use it (today it is imported only by `src/components/ui/sidebar.tsx`; verify after the CLI add).

**Add**: `solid-js`, `vite-plugin-solid` (2.11.x), `@tanstack/solid-router`, `@tanstack/solid-router-devtools`, `@tanstack/solid-hotkeys` (0.25.x — **not** 0.26, which is Solid 2 only), `@tanstack/solid-store`, `@kobalte/core` (0.13.x, pulled by solid-ui), `lucide-solid`, `solid-markdown`, `@solidjs/testing-library` (+ `@testing-library/jest-dom`, a peer of `vite-plugin-solid`).

**Keep**: `@cucumber/gherkin`, `valibot`, `uuid`, `slugify`, `cn`, `class-variance-authority`, `tw-animate-css`, `@tailwindcss/vite`, `tailwindcss`, `vitest`, `jsdom`, `@biomejs/biome`, `turbo`, `@tanstack/router-plugin`, `@tanstack/router-cli`, fonts.

Regenerate `bun.lock`; CI uses `bun install --frozen-lockfile`.

## 4. Config changes

- `template/vite.config.ts` and `template/vitest.config.ts`: replace `react()`, `redact()` and the babel/React-Compiler plugin with `solid()` from `vite-plugin-solid`. Keep `tailwindcss()` and the two `closeBundle` plugins (`exclude-data-json`, `exclude-metadata-json`). Vite only: `TanStackRouterVite({ autoCodeSplitting: true, target: "solid" })`.
- `template/vitest.config.ts`: delete `test.server.deps.inline: [/.*/]` (it existed only for Redact's React aliasing) and its comment.
- `template/tsconfig.app.json`: `"jsx": "preserve"`, `"jsxImportSource": "solid-js"`.
- `template/tsr.config.json` (new): `target: "solid"` so `bun run router:generate` (`tsr generate`, used by `turbo` for `check:types`) emits `@tanstack/solid-router` imports. Verify the exact key against `@tanstack/router-generator`'s `configSchema` (`target` is in the schema; `autoCodeSplitting` is a plugin option).
- `template/components.json`: replaced by `bunx solidui-cli@0.7.2 init` (answers: TailwindCSS, base color zinc, CSS file `src/index.css`, CSS variables yes, aliases `@/components`, `@/lib/utils`). If `init` rewrites `src/lib/utils.ts` or installs `clsx` + `tailwind-merge`, restore the file (it must keep `export { cn } from "cn"` and `slugify`) and drop the two packages.
- `template/biome.json`, `template/turbo.json`, `template/index.html` (`<div id="root">`, `/src/main.tsx`): unchanged.
- Rust side (`src/assets.rs`, `src/format.rs`, tests): unchanged. `tests/html_format.rs` only asserts on `<base href>` and `lang` in `index.html`.

## 5. The jj stack

Work in the working copy; `jj commit -m "…"` between layers. Changes 1–3 need not build on their own; 4 and 5 must pass every gate.

### 1. `♻️ scaffold template on Solid 1.9`
- Dependency and config changes from sections 3–4.
- `src/main.tsx`: `import { createRouter, RouterProvider } from "@tanstack/solid-router"`, `import { render } from "solid-js/web"`; `render(() => <ThemeProvider><RouterProvider router={router} /></ThemeProvider>, root)`. No `StrictMode`. `declare module "@tanstack/solid-router" { interface Register { router: typeof router } }`.

### 2. `♻️ swap shadcn React components for solid-ui v1`
- `bunx solidui-cli@0.7.2 add badge button collapsible dialog select separator sheet sidebar skeleton switch table tooltip` → `src/components/ui/*`.
- Registry **lacks** `scroll-area` and `kbd` in `v1-final`: hand-port `scroll-area.tsx` onto `@kobalte/core/scroll-area` (`ScrollArea`, `ScrollAreaViewport`, `ScrollAreaScrollbar`, `ScrollAreaThumb`, `data-orientation`), and `kbd.tsx` (26 lines of plain JSX with `data-slot="kbd"`/`"kbd-group"` — `SearchBar.tsx` and the sidebar's shortcut hint rely on it).
- `input.tsx`: keep, change `React.ComponentProps<"input">` to `ComponentProps<"input">` from `solid-js`. (solid-ui v1 calls it `text-field`; keep the app's own `Input`.)
- Kobalte exposes `data-expanded` / `data-closed` instead of Radix `data-state="open"`; `tw-animate-css` classes in the copied files already use Kobalte's attributes.
- `src/components/ui/sidebar.tsx` (813 lines React) is replaced wholesale by the registry version. Its `useIsMobile` ships as `src/hooks/use-is-mobile.ts` using `createMediaQuery` from `@solid-primitives/media` (3.x for Solid 1) — keep registry code as shipped.

### 3. `♻️ port state, hooks and ThemeProvider to Solid`
- `src/atoms/state.ts`, `search.ts`, `sidebar.ts`, `scenarioImprovements.ts` — keep file names and export names (`…Atom`):

  | jotai | `@tanstack/store` + `@tanstack/solid-store` |
  | --- | --- |
  | `atom(async () => …)` + `unwrap(a, () => null)` | `createAsyncAtom(async () => …)` then `createAtom(() => { const s = a.get(); if (s.status === "done") return s.data; if (s.status === "error") throw s.error; return null; })` — loading screen while pending, router `errorComponent` on failure, like today |
  | `atom((get) => …)` | `createAtom(() => …)` reading `other.get()` |
  | `atom(init)` | `createAtom(init)` |
  | `useAtomValue(a)` | `useSelector(a)` → accessor, call it `a()` |
  | `useAtom(a)` | `useAtom(a)` → `[a, set]` |

- Derived atoms keep their pure helpers (`collectFeatures`, `collectUniqueSteps`, `analyzeScenarioOutlineImprovements`, `scenarioOutlineImprovementsEnabled` — the last one is covered by `atoms/scenarioImprovements.test.ts`, which must stay untouched).
- `src/hooks/*`: `useDocumentTitle.ts` → `createDocumentTitle.ts`, `useLoadScripts.ts` → `createLoadScripts.ts`, `useLoadStyles.ts` → `createLoadStyles.ts`, `useIsMobile.ts` → `createIsMobile.ts` (or delete it in favour of the sidebar's registry hook if nothing else uses it). Bodies: `createEffect` (+ `onCleanup` for the removed `<script>`/`<link>` nodes), `createMediaQuery` for the breakpoint.
- `src/context/ThemeProvider.tsx`: `createContext<ThemeProviderState>(initialState)`, `createSignal` for `theme` / `customTheme` (lazy init from `localStorage`), `createEffect` for applying classes + `applyColors`, `createEffect(onCleanup)` for the `matchMedia` listener, `useContext`. Exports unchanged (`ThemeProvider`, `useTheme`, `THEME_COLORS_MAP`, `THEME_LABELS`, `COLOR_KEY_LABELS`, `COLOR_KEYS_ORDER`).

### 4. `♻️ port components and routes to Solid`
- Mapping to apply in the 22 React-specific files under `src/components/` (all except `ui/`), `src/routes/`, `src/main.tsx`:

  | React | Solid |
  | --- | --- |
  | `useState` | `createSignal` (`const [x, setX] = createSignal(init)`, read `x()`) |
  | `useMemo`, `useCallback` | `createMemo`, plain functions |
  | `useRef` | a plain `let` in the component body |
  | `useEffect` (± cleanup) | `createEffect` / `onMount` + `onCleanup` |
  | destructured `({ a, b })` props | `props.a` (keep reactivity; never destructure) |
  | early `return null` / conditional returns | `<Show when={…}>` / `<Switch><Match when={…}>` — a Solid component body runs once (`routes/features.$.tsx`, `__root.tsx`, `steps.tsx`, `index.tsx`) |
  | `list.map(item => <li key=…>)`, `<Fragment key>` | `<For each={list}>{(item) => …}</For>` (no keys; drop the `biome-ignore lint/suspicious/noArrayIndexKey` comments) |
  | index-keyed lists | `<Index each={…}>` |
  | `{cond && <X/>}` | `<Show when={cond}><X /></Show>` |
  | `React.ComponentProps`, `React.ReactNode`, `React.CSSProperties` | `ComponentProps`, `JSX.Element`, `JSX.CSSProperties` from `solid-js` |
  | `onChange` on `<input>` | `onInput` (Solid binds the native event; `value` stays controlled through the signal) |
  | `children` prop | `props.children` (or `ParentProps`) |
  | `<>…</>` fragments | supported |

- `MarkdownContent.tsx`: `import Markdown from "solid-markdown"` with the same `remarkPlugins={[remarkGfm]}`, `rehypePlugins={[rehypeRaw, rehypeSanitize]}` and the same `components` map (keep `normalizeGfmTableBoundaries`). Render with `<Markdown …>{normalizeGfmTableBoundaries(content)}</Markdown>`.
- `SearchBar.tsx`: `useHotkey` from `@tanstack/solid-hotkeys`; `inputRef` becomes a `let`.
- `Icons.tsx`, `StepTextWithVars.tsx`, `HighlightedText.tsx`, `TableCellValue.tsx`, etc.: mechanical JSX port; `lucide-react` → `lucide-solid` (same icon names; `^1.68` → `^1.82` may differ on an icon — fix what `check:types` reports).
- Routes: `createFileRoute`, `createRootRoute`, `Outlet`, `Link`, `useNavigate`, `ErrorComponent`, `Route.useParams()` from `@tanstack/solid-router`; `TanStackRouterDevtools` from `@tanstack/solid-router-devtools` behind `import.meta.env.DEV`.
- `src/components/StepList.test.tsx`: add `// @vitest-environment jsdom` as the first line, replace `renderToStaticMarkup` with `render(() => <StepList … />)` from `@solidjs/testing-library` and read `container.innerHTML`. Solid/jsdom serializes styles as `style="color: var(--primary);"` — relax the `PRIMARY` / `MUTED` constants accordingly (verify the exact serialization when doing it). Keep every case and assertion.
- `src/routeTree.gen.ts` is regenerated — never hand-edit.

### 5. `📝 document the Solid stack`
- `README.md`: React badge → Solid, “React SPA” ×2 → “Solid SPA”.
- `AGENTS.md`: summary line (“Embed React/Vite viewer”, “React 19 …”) and the “TypeScript/React Style” section → Solid rules: `jsxImportSource: "solid-js"`, never destructure props, `<For>`/`<Show>` instead of `.map`/`&&`, `create*` naming, `@solidjs/testing-library`, `@tanstack/solid-store` for state.
- `template/README.md`: drop the React + Vite boilerplate and React Compiler notes; describe the Solid 1.9 + Vite + TanStack Router + solid-ui v1 setup.

## 6. Wrap-up (after change 5 is green)

1. From the repo root: `bun run build:template` then `cargo fmt --check && cargo clippy && cargo test` (Rust tests embed `template/dist/`).
2. Measure: `cd template && bunx vite build --outDir /tmp/piccali-solid --sourcemap` and compare `assets/*.js` + `assets/*.css` totals with the table in section 1; write the numbers into change 4's or 5's description (`jj describe`).
3. Manual smoke (section 1) in light + dark; apply fixes to copied components only where a diff is seen, then `bun run format:fix` + `bun run lint:fix`.
4. `jj bookmark set solid-migration -r @` (tip). Do **not** push.
5. Open three issues with `gh issue create`:
   - *Shrink the markdown pipeline (≈300 KB of 783 KB JS)* — `parse5` is 121 KB, pulled by `rehype-raw`; option: micromark + GFM → HTML string + DOMPurify + scoped CSS (≈ −200 KB); re-validate the GFM table-boundary workaround and the sanitize schema.
   - *`@cucumber/messages` costs 31 KB for one helper* (`src/functions/examples.ts`) — inline what is needed.
   - *Upgrade to Solid 2* — blockers: Kobalte 2 stable, `@tanstack/solid-router` 2 stable, `lucide-solid` Solid 2 peer, `vite-plugin-solid` 3 stable; then `solidui-cli@1` (UI SDK) replaces solid-ui v1.

## 7. Rollback / risks

- Rollback is `jj abandon` on the stack (or just `jj new main`); `main` is untouched until the user pushes.
- Risks: visual drift in Kobalte-based dialog/select/sheet/tooltip/sidebar (caught by the smoke run); `lucide-solid` icon coverage; `solid-markdown` last shipped 2025-11 (thin wrapper over the same unified deps already in use); `tsr.config.json` key names; `@tanstack/store` 0.11 is a recent atom API — `createAsyncAtom` starts fetching on first read.
- Not in scope: changing markdown behavior, dropping `rehype-raw`, any refactor of the framework-agnostic code (`functions/`, `schemas/`, `types/`, `constants/`), Solid 2.
