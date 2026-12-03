import type { StepType } from "@/schemas/data";

export const PRIMARY_STEP_TYPES: StepType[] = ["Given", "When", "Then"];

/** Filter keys of the steps page: the resolved types, plus `And` for steps written with `And`/`But`. */
export const STEP_FILTERS = ["Given", "When", "Then", "And"] as const;
export type StepFilter = (typeof STEP_FILTERS)[number];

/**
 * Distinctive OKLCH colors per step type — scoped to the steps page only.
 * `border` is the type color (badge text, pill border/text, section dot);
 * `dimBg` is its tint. Lightness chosen to read on light and dark cards alike.
 */
export const STEP_TYPE_COLORS: Record<
	StepFilter,
	{ border: string; dimBg: string }
> = {
	Given: {
		border: "oklch(0.68 0.12 205)",
		dimBg: "oklch(0.68 0.12 205 / 12%)",
	}, // cyan
	When: { border: "oklch(0.72 0.15 70)", dimBg: "oklch(0.72 0.15 70 / 12%)" }, // amber
	Then: { border: "oklch(0.68 0.14 160)", dimBg: "oklch(0.68 0.14 160 / 12%)" }, // green
	And: { border: "oklch(0.66 0.12 265)", dimBg: "oklch(0.66 0.12 265 / 12%)" }, // blue
};
