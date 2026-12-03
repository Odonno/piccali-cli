import type { Examples, Scenario } from "@/schemas/data";

/**
 * A scenario is an outline if it has example tables.
 * Language-agnostic: keyword text ("Scenario Outline", "Plan du scénario", …)
 * varies per Gherkin dialect, but examples only exist on outlines.
 */
/** An outline always carries its examples, so the predicate narrows to a scenario with `examples` set. */
export const isScenarioOutline = (
	scenario: Scenario,
): scenario is Scenario & { examples: Examples[] } =>
	(scenario.examples?.length ?? 0) > 0;
