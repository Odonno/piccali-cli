import type { Examples } from "@/schemas/data";

/**
 * Key for a selected example row: "examplesIndex-rowIndex".
 * Used to track which row is selected within a single Scenario Outline.
 */
export type ExampleRowKey = `${number}-${number}`;

/** Whether `examples` holds the row `key` points at. */
export const hasExampleRow = (
	examples: Examples[] | undefined,
	key: ExampleRowKey | null | undefined,
): key is ExampleRowKey => {
	if (!examples || !key) return false;
	const [examplesIndex, rowIndex] = key.split("-").map(Number);
	return examples[examplesIndex]?.table.rows[rowIndex] !== undefined;
};

/**
 * Resolves the variable→value mapping from an Examples table row.
 * Returns null if exampleRowKey is null or points outside the tables.
 */
export const resolveExampleVars = (
	examples: Examples[],
	exampleRowKey: ExampleRowKey | null | undefined,
): Record<string, string> | null => {
	if (!hasExampleRow(examples, exampleRowKey)) return null;
	const [examplesIndex, rowIndex] = exampleRowKey.split("-").map(Number);
	const ex = examples[examplesIndex];
	const vars: Record<string, string> = {};
	ex.table.header.forEach((col, ci) => {
		vars[col] = ex.table.rows[rowIndex]?.[ci] ?? "";
	});
	return vars;
};

/** True when every Examples block has a single column, so a row is identified by its value. */
export const isSingleParameter = (examples: Examples[]): boolean =>
	examples.every((ex) => ex.table.header.length === 1);

export type ExampleChip = {
	key: ExampleRowKey;
	/** Cell value when every block has one column, else the sequential row number. */
	label: string;
	/** Tooltip `#n · value`, so duplicate values stay identifiable. */
	title: string;
};

/**
 * One chip per example row, in the table's sequential `#` order across blocks.
 * Empty cells read as "—".
 */
export const exampleChips = (examples: Examples[]): ExampleChip[] => {
	const byValue = isSingleParameter(examples);
	const chips: ExampleChip[] = [];
	examples.forEach((ex, examplesIndex) => {
		ex.table.rows.forEach((cells, rowIndex) => {
			const number = chips.length + 1;
			const value = cells[0] || "—";
			chips.push({
				key: `${examplesIndex}-${rowIndex}`,
				label: byValue ? value : String(number),
				title: byValue ? `#${number} · ${value}` : `#${number}`,
			});
		});
	});
	return chips;
};
