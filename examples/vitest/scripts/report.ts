import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Runs the suite, writes reports/vitest.json and checks the fixture still offers what the
// Test report feature needs: green, red and skipped steps, plain scenarios and outline rows.
// `bun run test` cannot gate this: it exits 1 because three steps are red by design.
//
// Report shape (Vitest JSON reporter, Jest-compatible):
//   testResults[]              one per spec file, i.e. per feature; `name` is the absolute spec path
//     assertionResults[]       one per Gherkin step, Background steps included
//       ancestorTitles         ["<Feature keyword>: <name>", "<Rule keyword>: <name>"?, "<block>"] where <block> is
//                             "<keyword>: <name>" of the Scenario, Scenario Outline or Background, written in the
//                             feature's dialect ("Scénario:", "Plan du scénario:", "Contexte:"); Background steps
//                             sit under their own sibling block, not under each scenario
//       title                  "<step keyword> <text>" with <placeholders> substituted; the rows of one outline
//                             share their ancestorTitles, so a row is told apart by its step titles
//       status                 "passed" | "failed" | "skipped" (excluded tags and Scenario.skip alike)
//       failureMessages[]      assertion errors of a failed step
//       duration               milliseconds
//   numPendingTests            counts the skipped steps

type Step = {
	ancestorTitles: string[];
	title: string;
	status: string;
	failureMessages?: string[];
};

type Report = {
	testResults: { name: string; assertionResults: Step[] }[];
};

const report = new URL("../reports/vitest.json", import.meta.url);

const run = spawnSync(
	"vitest",
	[
		"run",
		"--reporter=default",
		"--reporter=json",
		`--outputFile=${report.pathname}`,
	],
	{
		stdio: "inherit",
	},
);

let steps: Step[] = [];
try {
	const json = JSON.parse(readFileSync(report, "utf8")) as Report;
	steps = json.testResults.flatMap((file) => file.assertionResults);
} catch {
	console.error(
		`\nNo report written at ${report.pathname} (vitest exited with ${run.status}).`,
	);
	process.exit(1);
}

const count = (status: string) =>
	steps.filter((step) => step.status === status).length;
const SCENARIO = /^(Scenario|Scénario): /;
const OUTLINE = /^(Scenario Outline|Plan du scénario): /;

const checks: [string, boolean][] = [
	["at least one passed step", count("passed") >= 1],
	["at least one failed step", count("failed") >= 1],
	["at least one skipped step", count("skipped") >= 1],
	[
		"a plain Scenario",
		steps.some((step) =>
			step.ancestorTitles.some((title) => SCENARIO.test(title)),
		),
	],
	[
		"a Scenario Outline with rows",
		steps.some((step) =>
			step.ancestorTitles.some((title) => OUTLINE.test(title)),
		),
	],
];

console.log(
	`\n${steps.length} steps: ${count("passed")} passed, ${count("failed")} failed, ${count("skipped")} skipped`,
);
for (const step of steps.filter((step) => step.status === "failed")) {
	console.log(`  × ${step.ancestorTitles.at(-1)} › ${step.title}`);
}

for (const [label, ok] of checks) {
	console.log(`${ok ? "✓" : "✗"} ${label}`);
}
console.log(`\nReport written to ${report.pathname}`);
process.exit(checks.every(([, ok]) => ok) ? 0 : 1);
