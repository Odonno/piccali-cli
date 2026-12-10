import type { JSX } from "@solidjs/web";
// @vitest-environment jsdom
import { render } from "@solidjs/testing-library";

import { v4 as uuidv4 } from "uuid";
import { describe, expect, test } from "vitest";
import type { Step, StepType } from "@/schemas/data";
import { StepList, type StepStatus } from "./StepList";

const makeStep = (
	keyword: string,
	type: StepType,
	text: string,
	table?: { header: string[]; rows: string[][] },
): Step => ({
	id: uuidv4(),
	keyword,
	type,
	text,
	...(table ? { table } : {}),
});

const renderToStaticMarkup = (ui: () => JSX.Element) =>
	render(ui).container.innerHTML;

// jsdom serializes style as `style="color: var(--primary); background-color: color-mix(...);"`
const PRIMARY = "color: var(--primary)";
const WHEN = "color: var(--type-date)";
const THEN = "color: var(--type-number)";
const CONJUNCTION = "color: var(--type-boolean)";

const count = (markup: string, snippet: string) =>
	markup.split(snippet).length - 1;

describe("StepList keyword coloring", () => {
	test("English primary keywords are highlighted", () => {
		const markup = renderToStaticMarkup(() => (
			<StepList
				steps={[
					makeStep("Given ", "Given", "a contract"),
					makeStep("When ", "When", "I search"),
					makeStep("Then ", "Then", "results show"),
				]}
			/>
		));
		expect(count(markup, PRIMARY)).toBe(1);
		expect(count(markup, WHEN)).toBe(1);
		expect(count(markup, THEN)).toBe(1);
		expect(markup).not.toContain(CONJUNCTION);
	});

	test("French primary keywords are highlighted via step type", () => {
		const markup = renderToStaticMarkup(() => (
			<StepList
				steps={[
					makeStep("Étant donné ", "Given", "un contrat"),
					makeStep("Quand ", "When", "je recherche"),
					makeStep("Alors ", "Then", "les résultats s'affichent"),
				]}
			/>
		));
		expect(count(markup, PRIMARY)).toBe(1);
		expect(count(markup, WHEN)).toBe(1);
		expect(count(markup, THEN)).toBe(1);
		expect(markup).not.toContain(CONJUNCTION);
	});

	test("French conjunction keywords (Et, Mais) take the conjunction colour", () => {
		const markup = renderToStaticMarkup(() => (
			<StepList
				steps={[
					makeStep("Étant donné ", "Given", "un contrat"),
					makeStep("Et ", "Given", "un véhicule"),
					makeStep("Quand ", "When", "je recherche"),
					makeStep("Mais ", "Then", "aucun résultat"),
				]}
			/>
		));
		expect(count(markup, PRIMARY)).toBe(1);
		expect(count(markup, WHEN)).toBe(1);
		expect(count(markup, CONJUNCTION)).toBe(2);
	});

	test("keywords are displayed trimmed", () => {
		const markup = renderToStaticMarkup(() => (
			<StepList steps={[makeStep("Étant donné ", "Given", "un contrat")]} />
		));
		expect(markup).toContain(">Étant donné</span>");
	});
});

describe("StepList report overlay", () => {
	const steps = [
		makeStep("Given ", "Given", "a contract"),
		makeStep("When ", "When", "I search"),
		makeStep("Then ", "Then", "it fails"),
	];

	test("without statuses the markup is identical to before (two grid columns, no icons)", () => {
		const markup = renderToStaticMarkup(() => <StepList steps={steps} />);
		expect(markup).toContain("grid-cols-[max-content_1fr]");
		expect(markup).not.toContain("grid-cols-[max-content_max-content_1fr]");
		expect(markup).not.toContain("<svg");
	});

	test("with statuses, one icon per reported step and the error panel under the failed one", () => {
		const statuses = new Map<number, StepStatus>([
			[0, { status: "passed" }],
			[1, { status: "passed" }],
			[2, { status: "failed", error: { message: "AssertionError: nope" } }],
		]);
		const { container } = render(() => (
			<StepList steps={steps} statuses={statuses} />
		));
		expect(container.querySelectorAll("svg").length).toBe(3);
		// One error panel: type chip + message, right under the failed step row.
		const message = container.querySelector("p.whitespace-pre-wrap");
		expect(message?.textContent).toContain("AssertionError: nope");
		const panel = message?.parentElement;
		expect(panel?.textContent).toContain("ASSERTION ERROR");
		expect(panel?.previousElementSibling?.textContent).toContain("it fails");
	});

	test("not-run steps get the dashed icon and dimmed text", () => {
		const { container } = render(() => (
			<StepList
				steps={steps}
				statuses={new Map([[0, { status: "failed" }]])}
				notRun={new Set([1, 2])}
			/>
		));
		expect(container.querySelectorAll("svg.lucide-circle-dashed").length).toBe(
			2,
		);
		expect(
			container.querySelectorAll("[class~='text-muted-foreground/60']").length,
		).toBe(2);
	});

	test("texts override the data.json text for a step", () => {
		const { container } = render(() => (
			<StepList steps={steps} texts={new Map([[1, 'I search "vin"']])} />
		));
		expect(container.textContent).toContain('I search "vin"');
	});
});

describe("StepList example variable substitution", () => {
	const outlinedStep = makeStep(
		"Then ",
		"Then",
		"the following results are displayed",
		{ header: ["VIN"], rows: [["<input>"]] },
	);

	test("vars substitute placeholders in table cells", () => {
		const markup = renderToStaticMarkup(() => (
			<StepList steps={[outlinedStep]} vars={{ input: "1HGCM82633A004352" }} />
		));
		expect(markup).toContain("1HGCM82633A004352");
		expect(markup).not.toContain("&lt;input&gt;");
	});

	test("without vars, raw placeholders remain in cells", () => {
		const markup = renderToStaticMarkup(() => (
			<StepList steps={[outlinedStep]} vars={null} />
		));
		expect(markup).toContain("&lt;input&gt;");
	});
});
