import * as v from "valibot";

const scenarioOutlineImprovements = false;

/** The §testReport§ and §e2eReport§ markers share this shape: CLI labels only, both optional. */
const ReportMetaSchema = v.object({
	runId: v.optional(v.string()),
	env: v.optional(v.string()),
});

const MetadataFeaturesSchema = v.object({
	scenarioOutlineImprovements: v.exactOptional(
		v.boolean(),
		scenarioOutlineImprovements,
	),
});

export type PiccaliMetadataFeatures = v.InferOutput<
	typeof MetadataFeaturesSchema
>;

const defaultFeatures: PiccaliMetadataFeatures = {
	scenarioOutlineImprovements,
};

export const MetadataSchema = v.object({
	title: v.exactOptional(v.string(), "Cucumber docs"),
	version: v.exactOptional(v.string()),
	createdAt: v.pipe(v.string(), v.toDate()),
	styles: v.exactOptional(v.array(v.string()), []),
	scripts: v.exactOptional(v.array(v.string()), []),
	features: v.exactOptional(MetadataFeaturesSchema, defaultFeatures),
	// Present iff `--test-report` was given: the only signal that shows the Test report section.
	// No default, so `metadata.testReport === undefined` is the check.
	testReport: v.exactOptional(ReportMetaSchema),
	// Same for `--e2e-report` and the E2E report section.
	e2eReport: v.exactOptional(ReportMetaSchema),
});

export type PiccaliMetadata = v.InferOutput<typeof MetadataSchema>;
