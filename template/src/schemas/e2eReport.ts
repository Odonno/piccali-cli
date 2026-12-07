import * as v from "valibot";
import { ReportCountsSchema, ReportStatusSchema } from "@/schemas/report";

/** Mirrors `src/e2e_report.rs` (camelCase, `skip_serializing_if` → optional). */

export const E2eReportErrorSchema = v.object({
	/** Without ANSI escapes; its `Expected:` / `Received:` lines are repeated in the fields below. */
	message: v.string(),
	expected: v.optional(v.string()),
	received: v.optional(v.string()),
	/** First stack frame outside `node_modules`, relative to the working directory. */
	location: v.optional(v.string()),
});
export type E2eReportError = v.InferOutput<typeof E2eReportErrorSchema>;

export const E2eReportAttachmentSchema = v.object({
	/** Playwright's attachment name (`video`, `screenshot`, a user's `attach` name). */
	name: v.string(),
	contentType: v.string(),
	/** `/e2e-report/<file>` for a copied file-backed attachment; a `data:` URI for an in-memory one. */
	url: v.string(),
});
export type E2eReportAttachment = v.InferOutput<
	typeof E2eReportAttachmentSchema
>;

export const E2eReportStepSchema = v.object({
	/** 0-based position of the step in its block, as in `data.json`. */
	index: v.number(),
	keyword: v.string(),
	/** From the report, `<placeholders>` substituted. */
	text: v.string(),
	status: ReportStatusSchema,
	durationMs: v.optional(v.number()),
	error: v.optional(E2eReportErrorSchema),
});
export type E2eReportStep = v.InferOutput<typeof E2eReportStepSchema>;

/** One execution of a scenario: an outline row under one project. */
export const E2eReportRunSchema = v.object({
	/** The scenario title with `<placeholders>` substituted by the row. */
	title: v.string(),
	project: v.optional(v.string()),
	/** Status of the last retry. */
	status: ReportStatusSchema,
	durationMs: v.optional(v.number()),
	/** The steps that ran; those after a failure are absent. */
	steps: v.array(E2eReportStepSchema),
	attachments: v.array(E2eReportAttachmentSchema),
	/** The scenario-level error when no step failed (a Background failure). */
	error: v.optional(E2eReportErrorSchema),
});
export type E2eReportRun = v.InferOutput<typeof E2eReportRunSchema>;

export const E2eReportScenarioSchema = v.object({
	/** Name as written (an outline keeps its `<placeholders>`). */
	name: v.string(),
	keyword: v.string(),
	rule: v.optional(v.string()),
	/** Merged over `runs`. */
	status: ReportStatusSchema,
	/** One per (Examples row × project). */
	runs: v.array(E2eReportRunSchema),
});
export type E2eReportScenario = v.InferOutput<typeof E2eReportScenarioSchema>;

export const E2eReportBackgroundSchema = v.object({
	/** Failed when a scenario failed without running its own steps; passed when one ran them; skipped otherwise. */
	status: ReportStatusSchema,
	/** From piccali's own parse: Playwright never reports background steps. */
	steps: v.array(E2eReportStepSchema),
});
export type E2eReportBackground = v.InferOutput<
	typeof E2eReportBackgroundSchema
>;

export const E2eReportFeatureSchema = v.object({
	/** Join key onto `data.json` (`Feature:` name, dialect-stripped). */
	name: v.string(),
	/** Feature path derived from the generated spec; the spec basename when the layout is unrecognized. */
	file: v.string(),
	status: ReportStatusSchema,
	counts: ReportCountsSchema,
	/** Only when the feature is in `data.json`. */
	background: v.optional(E2eReportBackgroundSchema),
	scenarios: v.array(E2eReportScenarioSchema),
});
export type E2eReportFeature = v.InferOutput<typeof E2eReportFeatureSchema>;

export const E2eReportSchema = v.object({
	startedAt: v.pipe(v.string(), v.isoTimestamp()),
	/** CLI labels re-emitted from `--e2e-report-run-id` / `--e2e-report-env`; optional. */
	runId: v.optional(v.string()),
	env: v.optional(v.string()),
	totals: ReportCountsSchema,
	features: v.array(E2eReportFeatureSchema),
});
export type E2eReport = v.InferOutput<typeof E2eReportSchema>;
