import { createAsyncAtom, createAtom } from "@tanstack/store";
import * as v from "valibot";
import { isScenarioOutline } from "@/functions/scenario";
import { loadJson } from "@/functions/loadJson";
import { collectFeatures, collectScenarios } from "@/functions/state";
import { collectUniqueSteps } from "@/functions/steps";
import { DataSchema, type PiccaliData } from "@/schemas/data";
import { MetadataSchema, type PiccaliMetadata } from "@/schemas/metadata";

const dataAsyncAtom = createAsyncAtom(async () => {
	const data = await loadJson("piccali-data", "./data.json");

	return v.parse(DataSchema, data) as PiccaliData;
});

const metadataAsyncAtom = createAsyncAtom(async () => {
	const data = await loadJson("piccali-metadata", "./metadata.json");

	return v.parse(MetadataSchema, data) as PiccaliMetadata;
});

/** Error of a failed data/metadata fetch, or null while loading / once loaded. */
export const loadErrorAtom = createAtom<Error | null>(() => {
	for (const asyncAtom of [dataAsyncAtom, metadataAsyncAtom]) {
		const snapshot = asyncAtom.get();
		if (snapshot.status === "error") {
			return snapshot.error as Error;
		}
	}
	return null;
});

export const dataAtom = createAtom<PiccaliData | null>(() => {
	const snapshot = dataAsyncAtom.get();
	return snapshot.status === "done" ? snapshot.data : null;
});

export const metadataAtom = createAtom<PiccaliMetadata | null>(() => {
	const snapshot = metadataAsyncAtom.get();
	return snapshot.status === "done" ? snapshot.data : null;
});

export const isLoadingAtom = createAtom(() => {
	return dataAtom.get() === null || metadataAtom.get() === null;
});

export const foldersAtom = createAtom(() => {
	return dataAtom.get()?.folders ?? [];
});

export const uniqueStepsAtom = createAtom(() => {
	return collectUniqueSteps(foldersAtom.get());
});

export const featuresAtom = createAtom(() => {
	return collectFeatures(foldersAtom.get());
});

export const scenariosAtom = createAtom(() => {
	return collectScenarios(featuresAtom.get());
});

export const scenarioOutlinesAtom = createAtom(() => {
	return scenariosAtom.get().filter(isScenarioOutline);
});
