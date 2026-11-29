# piccali viewer template

The static viewer that `piccali-cli --format html` embeds: a single-page app that
loads `data.json` and `metadata.json` next to it and renders features, scenarios,
steps and step definitions.

## Stack

- [Solid 1.9](https://solidjs.com/) with `vite-plugin-solid` (`jsxImportSource: "solid-js"`)
- [Vite 8](https://vite.dev/) and [Tailwind CSS 4](https://tailwindcss.com/) (CSS-first config in `src/index.css`)
- [TanStack Router](https://tanstack.com/router) for Solid: file-based routes in `src/routes/`,
  generated tree in `src/routeTree.gen.ts` (`target: "solid"` in `tsr.config.json`)
- [solid-ui v1](https://www.solid-ui.com/) components on [Kobalte](https://kobalte.dev/) in `src/components/ui/`
- [`@tanstack/store`](https://tanstack.com/store) atoms (`src/atoms/`) read through `@tanstack/solid-store`
- [`solid-markdown`](https://github.com/andi23rosca/solid-markdown) for Gherkin descriptions and doc strings
- Biome for formatting and linting, Vitest + `@solidjs/testing-library` for tests

## Commands

```bash
bun install
bun run start        # dev server
bun run turbo build  # production build in dist/ + dist-single/ (turbo runs build:spa + build:inlined)
bun run check:types  # tsc -b (CI runs it through turbo, which regenerates the route tree first)
bun run lint         # biome lint .
bun run format       # biome format .
bun run test         # vitest run
```

`data.json` and `metadata.json` are not committed. Generate them in `public/` with
`bun run generate:data` from the repository root, or use the CLI's built-in server.

## Conventions

- Props are never destructured (`props.title` keeps reactivity); a component body
  runs once, so use `createMemo`, `<Show>`, `<Switch>`, `<For>` and `<Index>`
  instead of early returns, `&&` and `.map`.
- Kobalte components are polymorphic through `as={Component}` rather than `asChild`.

## Adding UI components

Components in `src/components/ui/` come from the solid-ui registry. Add one with:

```bash
bunx solidui-cli@0.7.2 add <component> --overwrite
```

`ui.config.json` holds the aliases (`@/components/ui`, `@/lib/utils`). Do not run
`solidui-cli init`: at 0.7.2 it overwrites `src/index.css`, writes a Tailwind v3
`tailwind.config.cjs` and replaces `src/lib/utils.ts`. The CLI also calls
`bun add '' …` for non-deno package managers, which bun rejects; run
`bun add @kobalte/core` yourself if a new component needs it.
