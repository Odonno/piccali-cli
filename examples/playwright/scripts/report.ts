import { spawnSync } from "node:child_process";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readFileSync,
	writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Runs the suite, writes reports/playwright.json and checks the fixture still offers what the
// viewer's E2E report needs: green, red and skipped scenarios, a plain scenario and outline rows,
// screenshots on a passed and on the failed scenario, and a video. `bun run test` cannot gate this: it exits 1 because one scenario is
// red by design.
//
// Report shape (Playwright JSON reporter):
//   suites[]                   one per feature file: `file` is the generated spec, `title` repeats that path
//     suites[]                 the Feature (its `title`); nested deeper: Rule > Scenario Outline
//       specs[]                one per scenario or outline row (a row's `title` is the scenario name with
//                             the <placeholders> substituted)
//         tests[].results[]    `status`: "passed" | "failed" | "timedOut" | "skipped" | "interrupted"
//           steps[]            one per Gherkin step, Background steps included in a `BeforeScenario` hook step
//           attachments[]      `{ name, contentType, path }` for file-backed attachments (video, auto screenshots),
//                             `{ name, contentType, body }` (base64) for in-memory attachments
//   stats                      { expected, unexpected, skipped, flaky }
//
// `path` is absolute and points into test-results/, which Playwright wipes on every run. When the
// fixture checks pass, the report is made committable: paths are rewritten relative to the report
// and the files are copied into reports/attachments/ (test-results layout kept for uniqueness),
// so the committed pair travels together and stays valid on any machine.

type Attachment = {
	name: string;
	contentType: string;
	path?: string;
	body?: string;
};

type Spec = {
	title: string;
	ok: boolean;
	tests: { results: { status: string; attachments?: Attachment[] }[] }[];
};

type Report = {
	suites: {
		title: string;
		file: string;
		specs?: Spec[];
		suites?: Report["suites"];
	}[];
};

const report = new URL("../reports/playwright.json", import.meta.url);

const run = spawnSync("bun", ["run", "test"], { stdio: "inherit" });
if (!existsSync(report.pathname)) {
	console.error(
		`\nNo report written at ${report.pathname} (tests exited with ${run.status}).`,
	);
	process.exit(1);
}

const json = JSON.parse(readFileSync(report, "utf8")) as Report;

// Every scenario with its ancestors, outermost first: [file, Feature, Rule?, Scenario Outline?].
function scenarios(
	suites: Report["suites"],
	ancestors: string[] = [],
): [string[], Spec][] {
	return suites.flatMap((suite) => [
		...(suite.specs ?? []).map(
			(spec) => [[...ancestors, suite.title], spec] as [string[], Spec],
		),
		...scenarios(suite.suites ?? [], [...ancestors, suite.title]),
	]);
}

const all = scenarios(json.suites);
const results = all.flatMap(([, spec]) => spec.tests[0].results);
const attachments = results.flatMap((result) => result.attachments ?? []);
const status = (value: string) =>
	results.filter((result) => result.status === value).length;
const has = (test: (attachment: Attachment) => boolean) =>
	attachments.some(test);

const checks: [string, boolean][] = [
	["at least one passed scenario", status("passed") >= 1],
	["at least one failed scenario", status("failed") >= 1],
	["at least one skipped scenario", status("skipped") >= 1],
	["a plain Scenario", all.some(([ancestors]) => ancestors.length === 2)],
	[
		"a Scenario Outline with rows",
		new Set(
			all
				.filter(([ancestors]) => ancestors.length === 3)
				.map(([ancestors]) => ancestors[2]),
		).size >= 1 &&
			all.filter(([ancestors]) => ancestors.length === 3).length >= 2,
	],
	["a video", has((a) => a.contentType === "video/webm")],
	[
		"a screenshot on a passed scenario",
		all.some(([, spec]) =>
			spec.ok
				? spec.tests[0].results.some((r) =>
						r.attachments?.some((a) => a.contentType === "image/png"),
					)
				: false,
		),
	],
	[
		"a screenshot on the failed scenario (Playwright's own, `screenshot: 'only-on-failure'`)",
		all.some(([, spec]) =>
			spec.ok
				? false
				: spec.tests[0].results.some(
						(r) =>
							r.status === "failed" &&
							r.attachments?.some((a) => a.contentType === "image/png"),
					),
		),
	],
	[
		"every attachment file exists",
		attachments.filter((a) => a.path).every((a) => existsSync(a.path ?? "")),
	],
];

console.log(
	`\n${all.length} scenarios: ${status("passed")} passed, ${status("failed")} failed, ${status("skipped")} skipped; ${attachments.length} attachments`,
);
for (const [ancestors, spec] of all) {
	if (spec.ok) continue;
	console.log(`  × ${[...ancestors.slice(1), spec.title].join(" › ")}`);
}

for (const [label, ok] of checks) {
	console.log(`${ok ? "✓" : "✗"} ${label}`);
}
const allChecksPass = checks.every(([, ok]) => ok);
if (allChecksPass) {
	const testResults = fileURLToPath(
		new URL("../test-results", import.meta.url),
	);
	const attachmentsDir = fileURLToPath(
		new URL("../reports/attachments", import.meta.url),
	);
	for (const attachment of attachments) {
		if (!attachment.path) continue;
		const rel = relative(testResults, resolve(attachment.path));
		if (rel.startsWith("..")) {
			console.warn(
				`Attachment outside test-results/ left absolute: ${attachment.path}`,
			);
			continue;
		}
		const dest = join(attachmentsDir, rel);
		mkdirSync(dirname(dest), { recursive: true });
		copyFileSync(resolve(attachment.path), dest);
		attachment.path = `attachments/${rel}`;
	}
	writeFileSync(report, JSON.stringify(json));
}

console.log(`\nReport written to ${report.pathname}`);
process.exit(allChecksPass ? 0 : 1);
