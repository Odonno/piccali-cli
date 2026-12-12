# AGENTS.md — piccali-cli

## Project Summary

`piccali-cli` Rust CLI parse Gherkin `.feature` files, output JSON, Markdown, or HTML.
Embed Solid/Vite viewer, serve via built-in HTTP server.

- Rust code: `src/`, `tests/`
- Frontend code: `template/` (Solid 2, Vite 8, TanStack Router, Solid UI on UI SDK)
- Gherkin samples: `features/`
- Example Vitest project: `examples/vitest/` — runs some of those features with `@amiceli/vitest-cucumber` and produces the Vitest JSON report the viewer's Test report feature is built against
- Example Playwright project: `examples/playwright/` — runs other features with `playwright-bdd` against a tiny fake app and produces the Playwright JSON report (with screenshot and video attachments) the viewer's E2E report feature is built against
- Zed editor extension: `extensions/zed/` — standalone Rust WASM (`wasm32-wasip2`) crate + Gherkin grammar queries (`extension.toml`, `languages/Gherkin/`)

## Repo Layout

```text
piccali-cli/
├── src/
│   ├── main.rs
│   ├── cli.rs
│   ├── format.rs
│   ├── parser.rs
│   ├── models.rs
│   └── server.rs
├── tests/
│   ├── json_format.rs
│   ├── markdown_format.rs
│   ├── validation.rs
│   ├── common/
│   └── snapshots/
├── features/
├── examples/
│   ├── vitest/
│   │   ├── scripts/report.ts
│   │   └── src/
│   └── playwright/
│       ├── app/
│       ├── features/
│       ├── scripts/
│       ├── src/steps/
│       └── playwright.config.ts
├── extensions/
│   └── zed/
│       ├── extension.toml
│       ├── Cargo.toml
│       ├── LICENSE
│       ├── languages/Gherkin/
│       └── src/lib.rs
└── template/
    ├── package.json
    ├── biome.json
    ├── tsconfig*.json
    └── src/
```

## Build, Lint, Test Commands

### Rust (run from repo root)

- Build debug: `cargo build`
- Build release: `cargo build --release`
- Run CLI (dry-run JSON): `cargo run -- --format json --dry-run`
- Run viewer (HTTP server; `-p` port, default 3000): `cargo run -- -p 3941` — serves the frontend embedded at build time, so run `bun run turbo build` in `template/` first when template changed
- Run viewer with the "Test report" section populated: `cargo run -- --test-report ./examples/vitest/reports/vitest.json` (see `examples/vitest` for how that report is produced)
- Run viewer with the "E2E report" section populated: `cargo run -- --e2e-report ./examples/playwright/reports/playwright.json --e2e-report-run-id '#482' --e2e-report-env 'playwright 1.65 · chromium 131'` (Playwright JSON reporter; see `examples/playwright`. Not with `--self-contained`: videos and screenshots stay files next to `e2e-report.json`)
- Run all tests: `cargo test`
- Run tests with captured output shown: `cargo test -- --nocapture`
- Lint: `cargo clippy`
- Format: `cargo fmt`
- Check format only: `cargo fmt --check`

### Rust: Running a Single Test (important)

- By test name substring: `cargo test missing_output_and_dry_run_fails`
- One integration test file: `cargo test --test json_format`
- One test in one integration file: `cargo test --test json_format json_simple_feature`
- Single test with stdout/stderr: `cargo test --test json_format json_simple_feature -- --nocapture`

### Snapshot workflow (Insta)

- Accept all snapshot changes: `INSTA_UPDATE=always cargo test`
- Accept only new snapshots: `INSTA_UPDATE=unseen cargo test`
- Review snapshots interactively: `cargo insta review`

Snapshots stored in `tests/snapshots/`. Commit updated `.snap` files when behavior change is intentional.

### Frontend (run from `template/`)

- Install deps: `bun install`
- Dev server: `bun run start`
- Build: `bun run turbo build`
- Build (SPA only): `bun run build:spa`
- Build (single-file only): `bun run build:inlined`
- Type-check: `bun run check:types`
- Check (format + lint + import order in one pass): `bun run check`
- Check fix: `bun run check:fix`
- Lint: `bun run lint`
- Lint fix: `bun run lint:fix`
- Format check: `bun run format`
- Format fix: `bun run format:fix`
- Test once: `bun run test`
- Test watch: `bun run test:watch`

### UI check loop (browser verification)

- Frontend-only: from root `bun scripts/generate-data.ts` (writes `template/public/data.json` + `metadata.json`), then from `template/`: `bun run build:spa && bun x vite preview --port 3942 --strictPort`. For the full app use the viewer command under Rust instead.
- Browser automation: Playwright is installed via mise (`mise prefix playwright`); drive it with a small `.cjs` script: `NODE_PATH=$(mise prefix playwright)/node_modules node script.cjs`.

### Example: Vitest test report (run from `examples/vitest`)

- Install deps: `bun install`
- Run the specs once: `bun run test` — exits 1 on purpose, three steps are red by design
- Run the specs, write `reports/vitest.json` and check the fixture: `bun run report`
- Type-check: `bun run check:types`
- Lint: `bun run lint`
- Format check: `bun run format`
- The specs reference the root `features/` by absolute path: never edit those features for the example's sake (they are the Rust snapshot fixtures) — red and skipped states come from the specs' fakes and `excludeTags`. Report shape and library quirks: `examples/vitest/README.md`

### Example: Playwright E2E report (run from `examples/playwright`)

- Install deps: `bun install`, then once: `bunx playwright install chromium`
- Run the specs once: `bun run test` — exits 1 on purpose, one scenario is red by design
- Run the specs, write `reports/playwright.json` and check the fixture: `bun run report`
- Regenerate the specs on `.feature` changes: `bun run test:watch`; Playwright UI mode: `bun run test:ui`
- Type-check: `bun run check:types`
- Lint: `bun run lint`
- Format check: `bun run format`
- Same rule for the root `features/`: referenced by absolute path, never edited. The red comes from a deliberate bug in `app/`, the skip from `@skip` on the example's own `features/DealerSearch.feature`. Report shape and library quirks: `examples/playwright/README.md`

### Zed extension (run from `extensions/zed/`)

Standalone Rust crate (not part of a root Cargo workspace), targeting `wasm32-wasip2`.

- Build: `cargo build --target wasm32-wasip2`
- Lint: `cargo clippy --target wasm32-wasip2 -- -D warnings`
- Format check: `cargo fmt --check`
- Dev install in Zed: command palette → `zed: install dev extension` → select `extensions/zed` (requires rustup).
- Keep `extensions/zed/LICENSE` present — Zed's registry CI checks for a license inside the `path` directory, not the repo root.

## Code Style Guidelines

### General

- Keep changes minimal + targeted; preserve structure and naming.
- Do not edit generated files unless required.
- Follow existing patterns before new abstractions.

### Rust Style

#### Imports

- Group imports.
- Prefer explicit imports; avoid wildcard imports (`*`) outside test conveniences.

#### Error handling

- Project uses `color_eyre::eyre::Result` broadly in runtime code.
- Use `?` for propagation.
- Add context with `eyre!(...)` or `bail!(...)` and clear messages.
- In libraries/helpers, return rich errors, not panics.
- Avoid `.unwrap()` in non-test code; use safe fallbacks or propagated errors.

#### Types and serialization

- Models use `serde` derives (`Serialize`, `Deserialize`).
- JSON field shape often uses camelCase (`#[serde(rename_all = "camelCase")]`).
- Use `Option<T>` for optional data and `Vec<T>` for repeated fields.
- Prefer owned data (`String`, `Vec<T>`) in persisted structs.

#### Formatting/linting

- Pass `cargo fmt --check` and `cargo clippy` before finalizing.
- Do not suppress Clippy warnings without strong documented reason.

### TypeScript/Solid Style (`template/`)

#### Compiler constraints

- `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`.
- `verbatimModuleSyntax: true`: use type-only imports where appropriate.
- `erasableSyntaxOnly: true`: avoid `enum`/`namespace`; use unions/const objects.
- `jsx: "preserve"` + `jsxImportSource: "@solidjs/web"`; JSX is compiled by `@solidjs/vite-plugin`.

#### Naming

- Components: `PascalCase.tsx`.
- Non-component modules: `camelCase.ts`.
- Variables/functions and `create*` primitives: `camelCase`.

#### Reactivity

- Never destructure `props`; read `props.x` where the value is used so it stays reactive.
- A component body runs once: use `createMemo`, `<Show>`, `<Switch>`/`<Match>`, and `<For>` instead of early returns, `&&` and `.map`. Use `<For keyed={false}>` for index-keyed lists. Solid 2 batches writes and splits `createEffect` into compute/apply phases.
- `createEffect` takes compute/apply functions and cleanup is returned from the apply function (or registered with `onCleanup` in an owned scope); `onInput` replaces `onChange` on inputs, `value` stays controlled by a signal.
- State lives in `@tanstack/store` atoms under `src/atoms/`, read through `@tanstack/solid-store` (`useSelector`/`useAtom` return accessors).
- UI SDK parts compose through `render={(partProps) => <Component {...partProps} />}`; TanStack `Link` composes with `createLink(Component)`.

#### UI components

- `src/components/ui/` comes from Solid UI (`stefan-karger/solid-ui`, UI SDK based) via `bunx solidui-cli@1.0.1 add <name>` configured by `template/components.json`. `src/solid-ui.css` is generated; project overrides live in `src/index.css`. Preserve local tooltip/dialog/sidebar adaptations and the `slugify` helper when updating registry files.
- Keep registry files as shipped; adapt them only where a before/after smoke run shows a visible diff. `kbd.tsx`, `badge.tsx` and `table.tsx` are the app's own.

#### Imports and paths

- Use named imports.
- Use inline `type` modifiers for type-only imports.
- Prefer `@/` alias for cross-folder imports in `template/src/`.

#### Formatting/linting

- Biome is the source of truth (`template/biome.json`).
- Use tabs for indentation and double quotes.
- Respect Biome excludes (`dist`, `src/index.css`, `src/routeTree.gen.ts`).

#### Routing

- TanStack Router file-based routes live in `template/src/routes/`; `template/tsr.config.json` sets `target: "solid"` for both `tsr generate` and the Vite plugin.
- `template/src/routeTree.gen.ts` is generated; do not hand-edit.

## Testing Guidelines

- Integration tests are in `tests/*.rs` and use `assert_cmd`.
- `examples/vitest` is not a Rust test: it produces the test report the viewer's Test report feature consumes (`bun run report`).
- `examples/playwright` is not a Rust test either: it produces the report the E2E report feature consumes (`bun run report`).
- Use `predicates` for stderr/stdout checks.
- Snapshot-heavy tests use `insta`.
- Test names should describe behavior, not implementation detail.

## Verification gates

- the Rust project verification gates should succeed
  - `cargo fmt` & `cargo clippy` should output no error/warning
  - `cargo test` should succeed
- the `template` verification gates should succeed
  - `bun run turbo build`
  - `bun run check:types`
  - `bun run check`
  - `bun run format`
  - `bun run lint`
  - `bun run test`
- the `examples/vitest` verification gates should succeed
  - `bun run check:types`
  - `bun run lint`
  - `bun run format`
  - `bun run report`
- the `examples/playwright` verification gates should succeed
  - `bun run check:types`
  - `bun run lint`
  - `bun run format`
  - `bun run report`
- the `extensions/zed` verification gates should succeed (when `extensions/zed/` changes)
  - `cargo fmt --check`
  - `cargo clippy --target wasm32-wasip2 -- -D warnings`
  - `cargo build --target wasm32-wasip2`
