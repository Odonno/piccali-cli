import * as v from "valibot";

/** Mirrors `src/report.rs` (camelCase, `skip_serializing_if` → optional). */
export const ReportStatusSchema = v.picklist(["passed", "failed", "skipped"]);
export type ReportStatus = v.InferOutput<typeof ReportStatusSchema>;

export const ReportCountsSchema = v.object({
	passed: v.number(),
	failed: v.number(),
	skipped: v.number(),
});
export type ReportCounts = v.InferOutput<typeof ReportCountsSchema>;

export const ReportErrorSchema = v.object({
	message: v.string(),
	location: v.optional(v.string()),
});
export type ReportError = v.InferOutput<typeof ReportErrorSchema>;

export const ReportStepSchema = v.object({
	index: v.number(),
	keyword: v.string(),
	text: v.string(),
	status: ReportStatusSchema,
	durationMs: v.optional(v.number()),
	error: v.optional(ReportErrorSchema),
});
export type ReportStep = v.InferOutput<typeof ReportStepSchema>;

export const ReportRowSchema = v.object({
	status: ReportStatusSchema,
	durationMs: v.optional(v.number()),
	/** Indexes into the parent's `steps`, in order; shorter than the outline's step list when the row aborted. */
	steps: v.array(v.number()),
});
export type ReportRow = v.InferOutput<typeof ReportRowSchema>;

export const ReportScenarioSchema = v.object({
	/** Empty for a Background. */
	name: v.string(),
	/** Keyword in the feature's dialect (`Scénario`, `Plan du scénario`, `Contexte`…). */
	keyword: v.string(),
	rule: v.optional(v.string()),
	status: ReportStatusSchema,
	durationMs: v.optional(v.number()),
	steps: v.array(ReportStepSchema),
	/** One entry per Examples row of an outline; absent for scenarios and backgrounds. */
	rows: v.optional(v.array(ReportRowSchema)),
});
export type ReportScenario = v.InferOutput<typeof ReportScenarioSchema>;

export const ReportFeatureSchema = v.object({
	/** Join key onto `data.json` (`Feature:` name, dialect-stripped). */
	name: v.string(),
	/** Spec basename; the report has no feature file path. */
	file: v.string(),
	status: ReportStatusSchema,
	counts: ReportCountsSchema,
	scenarios: v.array(ReportScenarioSchema),
});
export type ReportFeature = v.InferOutput<typeof ReportFeatureSchema>;

export const ReportSchema = v.object({
	startedAt: v.pipe(v.string(), v.isoTimestamp()),
	/** CLI labels re-emitted from `--test-report-run-id` / `--test-report-env`; optional. */
	runId: v.optional(v.string()),
	env: v.optional(v.string()),
	totals: ReportCountsSchema,
	features: v.array(ReportFeatureSchema),
});
export type Report = v.InferOutput<typeof ReportSchema>;
