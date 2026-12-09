import type { JSX } from "@solidjs/web";

import {
	CircleCheck,
	CircleX,
	CircleMinus,
	Clapperboard,
	FlaskConical,
} from "@lucide/solid";
import dialects from "@cucumber/gherkin/dist/gherkin-languages.json";
import { CONJUNCTION_KEYWORDS } from "@/constants/conjunctionKeywords";
import type { ReportStatus } from "@/schemas/report";

/**
 * Status colors through theme tokens so every theme stays legible. The mockup's
 * #7EE0A8 / #F87171 / #F0B454 map onto the tokens the app already uses for step types
 * (see `StepList`'s KEYWORD_COLOR): emerald-ish for passed, rose for failed, amber for skipped.
 * There are NO `--color-green/red/amber` tokens in this project, so do not use them.
 */
export const STATUS_COLOR: Record<
	ReportStatus,
	{ text: string; dimBg: string; border: string }
> = {
	passed: {
		text: "var(--type-number)",
		dimBg: "color-mix(in srgb, var(--type-number) 10%, transparent)",
		border: "color-mix(in srgb, var(--type-number) 24%, transparent)",
	},
	failed: {
		text: "var(--type-string)",
		dimBg: "color-mix(in srgb, var(--type-string) 9%, transparent)",
		border: "color-mix(in srgb, var(--type-string) 24%, transparent)",
	},
	skipped: {
		text: "var(--type-date)",
		dimBg: "color-mix(in srgb, var(--type-date) 12%, transparent)",
		border: "color-mix(in srgb, var(--type-date) 24%, transparent)",
	},
};

/** What tells the Test report and the E2E report apart in the shared overview: sidebar/badge icon, badge label, title. */
export const REPORT_KIND = {
	test: {
		icon: FlaskConical,
		label: "TEST REPORT",
		title: "Test Run Overview",
	},
	e2e: {
		icon: Clapperboard,
		label: "PLAYWRIGHT REPORT",
		title: "E2E Run Overview",
	},
} as const;
export type ReportKind = keyof typeof REPORT_KIND;

/** Per-step / per-scenario status icons. */
export const STATUS_ICON = {
	passed: CircleCheck,
	failed: CircleX,
	skipped: CircleMinus,
} as const;

/**
 * Dialect keyword → step-type color; unknown → muted. Built from the SAME source as
 * `CONJUNCTION_KEYWORDS` (the bundled `gherkin-languages.json`): `Alors`, `Quand`,
 * `Étant donné` all come out right for free, no hand-written table.
 */
export const keywordColor = (keyword: string): string => {
	const k = keyword.trim();
	if (CONJUNCTION_KEYWORDS.has(k)) return "var(--type-boolean)";
	for (const d of Object.values(dialects)) {
		if (d.given.includes(k)) return "var(--primary)";
		if (d.when.includes(k)) return "var(--type-date)";
		if (d.then.includes(k)) return "var(--type-number)";
	}
	return "var(--muted-foreground)";
};

/**
 * Card border per scenario status (the mockup's red-tinted failed cards). Dynamic colors
 * are written inline (see `FilterPill` and `StepDefinitionCard`): there is no
 * `border-(--token)` utility in `src/`.
 */
export const STATUS_CARD_STYLE: Record<
	ReportStatus,
	JSX.CSSProperties | undefined
> = {
	passed: undefined,
	skipped: undefined,
	failed: { "border-color": STATUS_COLOR.failed.border },
};
