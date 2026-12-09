# examples/playwright — E2E report fixture

A [Playwright](https://playwright.dev) project that runs three of the repo's root `features/` plus one
feature of its own through [playwright-bdd](https://vitalets.github.io/playwright-bdd/), against a tiny
fake dealer directory, and writes `reports/playwright.json` with Playwright's JSON reporter. That file
is the fixture the viewer's **E2E report** feature is built against: it carries a green, a red and a
skipped scenario, a plain scenario, a scenario outline with rows, a video and screenshots (one on a passed
scenario, Playwright's own on the failed one).

## Commands

Run from this directory with [bun](https://bun.sh). The first run downloads Chromium
(`bunx playwright install chromium`).

| Command               | What it does                                                                       |
| --------------------- | ---------------------------------------------------------------------------------- |
| `bun install`         | install dependencies                                                               |
| `bun run test`        | generate the specs and run them once — **exits 1 on purpose**, one scenario is red |
| `bun run test:watch`  | regenerate the specs whenever a `.feature` changes                                 |
| `bun run test:ui`     | Playwright UI mode                                                                 |
| `bun run report`      | run the suite, write `reports/playwright.json`, check the fixture (see below)      |
| `bun run check:types` | `tsc --noEmit`                                                                     |
| `bun run lint`        | Biome lint (`lint:fix` to fix)                                                     |
| `bun run format`      | Biome format check (`format:fix` to format)                                        |

`bun run report` is the gate used by CI: it ignores the test exit code and fails only when the report
no longer has a passed, a failed and a skipped scenario, a plain scenario, an outline with rows, a
video, a screenshot on a passed scenario, Playwright's own screenshot on the failed one, or when an
attachment file is missing.

## How it is wired

- **Two BDD projects**, because playwright-bdd requires every feature to sit under its project's
  `featuresRoot`. `root` has `featuresRoot` at the repo's `features/` and lists three files by
  absolute path — `SearchByDealer/Paging`, `Reset` and `Other` are referenced, never copied, exactly
  like in the vitest example. `example` owns `features/DealerSearch.feature`.
- **Those root features are also the fixtures of the Rust snapshot tests.** Never edit them to change
  the example's outcome.
- **Generated specs** live in `.features-gen/<project>/` (git-ignored), produced by `bddgen test`
  before every `playwright test`. A spec starts with `// Generated from: <feature path>`.
- **The app** (`app/`) is two static pages, `/` and `/other`, served by `scripts/serve.ts`, which
  Playwright starts through `webServer`. There is no build step and no backend: the page loads its
  dealer directory from `GET /api/directory`, and the step definitions answer that request with
  `page.route`, so every scenario starts from the directory its Background seeded.
- **No real waits**: assertions are Playwright auto-retrying expectations.

### Red, skipped, attachments

- **Red (1)** — _Search results pagination › Go to the next page_: in the app, clicking "Next page"
  empties the results table on purpose (`app/app.js`), so `I see "5" rows in the results table` fails.
  The video is kept because of it (`video: 'retain-on-failure'`) and Playwright attaches its own
  failure screenshot (`screenshot: 'only-on-failure'`, the `screenshot` attachment): the viewer shows
  both next to the error.
- **Skipped (1)** — _Dealer search attachments › I export the results_ carries `@skip`. Only the
  example's own feature can carry it: a skip tag on a root feature would change the Rust snapshots.
- **Screenshot on a passed scenario (1)** — _Dealer search attachments › I take a picture of the results_ attaches
  `page.locator("#results").screenshot()` through `$testInfo.attach()` in a step. Playwright's JSON
  reporter has **no step-level attachments**, so it is reported on the scenario.

## Report shape

Playwright's JSON reporter. What the E2E report feature will consume:

```jsonc
{
	"suites": [
		{
			"title": ".features-gen/root/SearchByDealer/Paging.feature.spec.js", // one per feature file: title repeats file
			"file": ".features-gen/root/SearchByDealer/Paging.feature.spec.js", // the GENERATED spec, not the feature
			"suites": [
				{
					"title": "Search results pagination", // the Feature; deeper levels: Rule, Scenario Outline
					"specs": [
						{
							"title": "Go to the next page", // the scenario, or the outline scenario name with <placeholders> filled
							"ok": false, // green == true; skipped and failed are both false
							"tags": ["fix:33070"], // Gherkin tags WITHOUT the leading "@"
							"tests": [
								{
									"projectName": "root", // "root" | "example"
									"status": "unexpected", // "expected" (green) | "unexpected" (red) | "skipped" | "flaky"
									"expectedStatus": "passed",
									"results": [
										{
											"status": "failed", // "passed" | "failed" | "timedOut" | "skipped" | "interrupted"
											"duration": 176.5,
											"steps": [
												// the scenario's own steps, in order
												{
													"title": "And I see \"5\" rows in the results table",
													"duration": 1200,
													"error": {
														"message": "…expect(locator).toHaveCount(expected)…"
													}
												} // with ANSI escapes
											],
											"attachments": [
												{
													"name": "video",
													"contentType": "video/webm",
													"path": "attachments/<test-results-folder>/video.webm"
												},
												{
													"name": "screenshot", // Playwright's own (screenshot: 'only-on-failure')
													"contentType": "image/png",
													"path": "attachments/<test-results-folder>/test-failed-1.png"
												},
												{
													"name": "results",
													"contentType": "image/png",
													"body": "iVBORw0KGgo…"
												} // base64, no file: attached with a buffer
											]
										}
									]
								}
							]
						}
					],
					"suites": [
						{
							"title": "I change the number of results to see <itemsPerPage> items per page", // Scenario Outline
							"specs": [
								{
									"title": "I change the number of results to see 5 items per page"
								}, // one spec per row
								{
									"title": "I change the number of results to see 25 items per page"
								}
							]
						}
					]
				}
			]
		}
	],
	"stats": { "expected": 9, "unexpected": 1, "skipped": 1, "flaky": 0 }
}
```

- **Nesting**: file suite → Feature → (Rule →) Scenario Outline → specs. A plain scenario is a spec
  directly under the Feature; an outline is a child suite holding one spec per `Examples` row.
- **Joining a report back to `piccali-cli`'s output has to go through names, not positions.** `file`
  and `line` point into the generated spec in `.features-gen/`, and `line` counts from that generated
  file. The feature's path is only in the spec's first line (`// Generated from:`). Match on
  Feature > Rule > Scenario titles; an outline row matches its scenario by title prefix.
- **Background steps are not in the report.** playwright-bdd runs them in a `beforeEach` hook, which
  the JSON reporter omits: `results[].steps` holds the scenario's steps only. Unlike the vitest report,
  backgrounds have to be read from `piccali-cli`'s own parse of the feature.
- **Tags**: `spec.tags`, without `@`. `@skip` arrives as `"skip"`; `spec.ok` is false for both red and
  skipped, so tell them apart with `tests[].status`.
- **Attachments** are at scenario level only. A file-backed one (video, Playwright's own screenshots,
  `error-context`) has a `path` into `test-results/`, which Playwright **wipes on every run**. `bun run
  report` rewrites passed reports' paths relative to the JSON and copies the files into
  `reports/attachments/`, so the committed pair stays valid on any machine. An in-memory one
  (`attach({ body })`) is self-contained in the JSON as base64.
- **Errors**: `results[].errors[]` for the scenario, `steps[].error` for the failing step. Messages
  contain ANSI color escapes.
- **Skipped** scenarios still have one entry in `results[]` (`status: "skipped"`), with no steps.
