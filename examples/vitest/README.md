# examples/vitest — Test report fixture

A [Vitest](https://vitest.dev) project that runs four of the repo's root `features/` through
[`@amiceli/vitest-cucumber`](https://amiceli.github.io/vitest-cucumber-docs/) and writes
`reports/vitest.json` with Vitest's JSON reporter. That file is the fixture the viewer's
**Test report** feature is built against: it carries green, red and skipped steps for plain
scenarios, scenario outlines, rules, backgrounds and a non-English dialect.

## Commands

Run from this directory with [bun](https://bun.sh).

| Command               | What it does                                                               |
| --------------------- | -------------------------------------------------------------------------- |
| `bun install`         | install dependencies                                                       |
| `bun run test:watch`  | run the specs in watch mode                                                |
| `bun run test`        | run the specs once — **exits 1 on purpose**, three steps are red by design |
| `bun run report`      | run the specs, write `reports/vitest.json`, check the fixture (see below)  |
| `bun run check:types` | `tsc --noEmit`                                                             |
| `bun run lint`        | Biome lint (`lint:fix` to fix)                                             |
| `bun run format`      | Biome format check (`format:fix` to format)                                |

`bun run report` is the gate used by CI: it ignores Vitest's exit code and fails only when the
report no longer has at least one passed, one failed and one skipped step, a plain scenario and
a scenario outline with rows.

## How it is wired

- **One spec per feature**, mirroring the feature's folder: `src/SearchByDealer/Search.spec.ts`… The
  specs load `../../../../features/<Folder>/<Feature>.feature` — the root features are referenced,
  never copied, so there is a single source of truth and `piccali-cli` run from the repo root does
  not list them twice. The path is absolute (built from `import.meta.url`): `@amiceli/vitest-cucumber`
  only resolves bare `./file.feature` paths against the spec's folder, anything else is resolved
  against the current working directory.
- **Those features are also the fixtures of the Rust snapshot tests.** Never edit them to change the
  example's outcome: red and skipped states come from the specs (the fake's "bugs" and `excludeTags`).
- **No application code.** Each spec drives a tiny in-memory fake; the dealer features share theirs
  through `src/support/dealers.ts`.
- **Skipped (2)** — the `SearchByDealer/Search` spec passes `excludeTags: ["feat:22089", "feat:21726"]`:
  the outline _When I type <search> in the search the button is <status>_ and the scenario
  _Search by dealer name with no results_ become `describe.skip`. Their steps still get definitions,
  the library requires them even for skipped scenarios.
- **Red (3)** — deliberate bugs in the fakes, each caught by one step:
  1. _Plan du scénario: Recherche avec des caractères accentués_, row `ÀÇ-ÉÎ-ÔÛ` — the plate lookup never
     normalises accents (`Localization/RechercheParImmatriculation.spec.ts`).
  2. _Scenario: Search by dealer name with error_ — the dealer search swallows API errors, so the
     "No results found" message never shows (`SearchByDealer/Search.spec.ts`).
  3. _Scenario Outline: Search with exactly one result_ — the VIN search ignores the VIN and lists the
     whole directory. That one is forced by the feature itself: its two plain scenarios expect the
     whole directory for a VIN search while this outline expects a single row, with identical inputs
     (`SearchByVin/SearchByVin.spec.ts`).
- **French dialect** — `Localization/RechercheParImmatriculation.feature` is loaded with
  `{ language: "fr" }`. In the spec, step callbacks stay `Given`/`When`/`Then`… with the French step text.
- Everything else is green: `WarrantyAlert` (plain scenarios), the remaining rules, outlines, backgrounds,
  data tables and the doc string.

## Report shape

Vitest's JSON reporter is Jest-compatible. What the Test report feature will consume:

```jsonc
{
  "numTotalTests": 135, "numPassedTests": 114, "numFailedTests": 3, "numPendingTests": 18, // pending = skipped
  "testResults": [
    {
      "name": "/abs/path/to/examples/vitest/src/SearchByDealer/Search.spec.ts", // one entry per feature
      "status": "failed",
      "assertionResults": [
        {
          "ancestorTitles": ["Feature: Search by dealer name", "Rule: The search should display results in the results table", "Background:"],
          "title": "Given the following dealer contracts:",
          "status": "passed",
          "duration": 1.2,
          "failureMessages": []
        },
        {
          "ancestorTitles": ["Feature: Search by dealer name", "Rule: When the search returns an error, the message "No results found..." tells me so", "Scenario: Search by dealer name with error"],
          "title": "Then the error message "No results found for the search performed" appears",
          "status": "failed",
          "duration": 1.1,
          "failureMessages": ["AssertionError: expected null to be 'No results found for the search performed' // Object.is equality"]
        }
      ]
    }
  ]
}
```

- **One assertion per Gherkin step; there is no per-scenario status** (`testResults[].status` is the spec
  file's). Derive a scenario's status from its steps, skipped steps only counting when nothing failed.
- **`ancestorTitles` is the path in the feature file**, `Feature > Rule > block`. A block is a Scenario,
  a Scenario Outline or the Background — keywords as written in the feature's dialect
  (`Scénario:`, `Plan du scénario:`, `Contexte:`, `Étant donné`…), without the `@` tags.
- **Background steps are under their own sibling block** (`Background:`/`Contexte:`), repeated before
  each scenario of their rule, not nested under each scenario.
- **`title` is `<step keyword> <text>`** with `<placeholders>` substituted. The rows of one outline share
  their `ancestorTitles`; a row is told apart only by its substituted step titles — and so are skipped rows.
- **`status`** is `passed`, `failed` or `skipped`; `skipped` covers both excluded tags and `Scenario.skip`.
  `tags` on an assertion is Vitest's own (empty), not the Gherkin tags.
- Joining a report back to `piccali-cli`'s output has to go through names, not positions: the feature file
  path is not in the report (only the spec path is) and there are no line numbers.

## Library quirks met along the way

- Two steps matching the same expression in one block (`And the company "A" has the following branches:`
  / `…"B"…`) cannot both be bound by inline definitions: the library always binds the first step. Such
  steps must be predefined with `defineSteps`, which binds every matching step.
- Scenario Outline callbacks receive expression parameters from the _unsubstituted_ step text; use the
  `variables` argument for the row's values. Placeholders inside data tables are never substituted, hence
  `resolveTable` in `src/support/dealers.ts`.
- The first line of a doc string is dropped by the parser.
- `BeforeEachScenario` runs inside the scenario's block, i.e. _after_ the Background steps: reset the
  session there, not the data the Background seeds.
