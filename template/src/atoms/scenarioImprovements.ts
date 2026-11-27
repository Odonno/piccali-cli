import { createAtom } from "@tanstack/store";
import { metadataAtom, scenariosAtom } from "@/atoms/state";
import { analyzeScenarioOutlineImprovements } from "@/functions/scenarioImprovements";
import type { PiccaliMetadata } from "@/schemas/metadata";

/**
 * Scenario outline improvements are opt-in:
 * they only run when `features.scenarioOutlineImprovements` is explicitly true in metadata.json.
 */
export const scenarioOutlineImprovementsEnabled = (
	metadata: PiccaliMetadata | null,
): boolean => metadata?.features.scenarioOutlineImprovements === true;

export const scenarioImprovementsAtom = createAtom(() => {
	if (!scenarioOutlineImprovementsEnabled(metadataAtom.get())) {
		return [];
	}
	const scenarios = scenariosAtom.get();
	return analyzeScenarioOutlineImprovements(scenarios);
});

export const warningScenariosAtom = createAtom(() => {
	const improvements = scenarioImprovementsAtom.get();
	return new Set(improvements.map((i) => i.scenarioId));
});
