import type { ExampleRowKey } from "@/functions/examples";

/** 1-based scenario index from the `?scenario=` search param; undefined when absent or invalid. */
export const parseScenarioParam = (raw: unknown): number | undefined => {
	if (typeof raw !== "number" && typeof raw !== "string") return undefined;
	const index = Number(raw);
	return Number.isInteger(index) && index >= 1 ? index : undefined;
};

/** `block-row` key from the `?example=` search param; undefined when absent or malformed. */
export const parseExampleParam = (raw: unknown): ExampleRowKey | undefined =>
	typeof raw === "string" && /^\d+-\d+$/.test(raw)
		? (raw as ExampleRowKey)
		: undefined;

/** New set with `index` added, or removed when it was present. */
export const toggleIndex = (
	set: ReadonlySet<number>,
	index: number,
): Set<number> => {
	const next = new Set(set);
	if (!next.delete(index)) next.add(index);
	return next;
};

/** "Collapse all": every index collapsed, or none when they already all are. */
export const nextCollapseAll = (
	collapsed: ReadonlySet<number>,
	count: number,
): Set<number> =>
	collapsed.size >= count
		? new Set()
		: new Set(Array.from({ length: count }, (_, i) => i));
