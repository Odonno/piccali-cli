import { createAsyncAtom, createAtom } from "@tanstack/store";
import * as v from "valibot";
import { isScenarioOutline } from "@/functions/scenario";
import { collectFeatures, collectScenarios } from "@/functions/state";
import { collectUniqueSteps } from "@/functions/steps";
import { loadJson } from "@/functions/loadJson";
import { toReportFeature } from "@/functions/e2e";
import { joinReportFeatures } from "@/functions/report";
import { DataSchema, type PiccaliData } from "@/schemas/data";
import { MetadataSchema, type PiccaliMetadata } from "@/schemas/metadata";
import { E2eReportSchema, type E2eReport } from "@/schemas/e2eReport";
import { ReportSchema, type Report } from "@/schemas/report";

const dataAsyncAtom = createAsyncAtom(async () => {
	const data = await loadJson("piccali-data", "./data.json");

	return v.parse(DataSchema, data) as PiccaliData;
});

const metadataAsyncAtom = createAsyncAtom(async () => {
	const data = await loadJson("piccali-metadata", "./metadata.json");

	return v.parse(MetadataSchema, data) as PiccaliMetadata;
});

// Always fetched: a loader cannot wait on `metadataAsyncAtom`, so `metadata.testReport`
// alone decides whether the UI shows anything. A 404 (no report) is `null`, not an error.
const reportAsyncAtom = createAsyncAtom(async () => {
	const data = await loadJson("piccali-report", "./report.json", {
		optional: true,
	});

	return data === null ? null : (v.parse(ReportSchema, data) as Report);
});

// Same for the E2E report (§--e2e-report§): always fetched, a 404 is §null§.
const e2eReportAsyncAtom = createAsyncAtom(async () => {
	const data = await loadJson("piccali-e2e-report", "./e2e-report.json", {
		optional: true,
	});

	return data === null ? null : (v.parse(E2eReportSchema, data) as E2eReport);
});

/** Error of a failed data/metadata/report fetch, or null while loading / once loaded. */
export const loadErrorAtom = createAtom<Error | null>(() => {
	for (const asyncAtom of [
		dataAsyncAtom,
		metadataAsyncAtom,
		reportAsyncAtom,
		e2eReportAsyncAtom,
	]) {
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

/** The imported test report, or null while loading / when the project has none. */
export const reportAtom = createAtom<Report | null>(() => {
	const snapshot = reportAsyncAtom.get();
	return snapshot.status === "done" ? snapshot.data : null;
});

export const reportFeaturesAtom = createAtom(
	() => reportAtom.get()?.features ?? [],
);

/** The imported E2E report, or null while loading / when the project has none. */
export const e2eReportAtom = createAtom<E2eReport | null>(() => {
	const snapshot = e2eReportAsyncAtom.get();
	return snapshot.status === "done" ? snapshot.data : null;
});

/** Report features joined onto the folder tree; `path` is undefined when no data.json feature has that name. */
export const reportJoinAtom = createAtom(() =>
	joinReportFeatures(foldersAtom.get(), reportFeaturesAtom.get()),
);

/** E2E report features, each run flattened like a Vitest row, joined onto the folder tree; feeds the shared overview and the sidebar's counts. */
export const e2eReportJoinAtom = createAtom(() =>
	joinReportFeatures(
		foldersAtom.get(),
		(e2eReportAtom.get()?.features ?? []).map(toReportFeature),
	),
);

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
