import type { StepTest } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";

/** A Gherkin data-table row, keyed by its header cells. */
export type Row = Record<string, string>;

/** In-memory stand-in for the dealer directory and the current search session. */
export const state = {
	companies: [] as Row[],
	branches: new Map<string, Row[]>(),
	session: {
		input: "",
		results: [] as Row[],
		buttonEnabled: false,
		error: false,
		errorMessage: null as string | null,
	},
};

/** Clears the search session; the directory seeded by the Background stays. */
export function resetSession() {
	Object.assign(state.session, {
		input: "",
		results: [],
		buttonEnabled: false,
		error: false,
		errorMessage: null,
	});
}

/**
 * `defineSteps` callback shared by `SearchByDealer/Search` and `SearchByVin`; call it before the Rules.
 * It has to be a predefined step: an inline definition only binds the first of the two company steps.
 */
export function defineDealerSteps({ And }: Pick<StepTest, "And">) {
	And(
		"the company {string} has the following branches:",
		(_ctx, company: string, table: Row[]) => {
			state.branches.set(company, table);
		},
	);
}

/** Background of the first Rule of `SearchByDealer/Search` and `SearchByVin`. */
export function seedContracts({ Given }: Pick<StepTest, "Given">) {
	Given("the following dealer contracts:", (_ctx, table: Row[]) => {
		state.companies = table;
	});
}

/** Result rows as the UI lists them: companies sorted by name, each parent row followed by its branches. */
export function rowsFor(companies: Row[]): Row[] {
	return [...companies]
		.sort((a, b) =>
			(a["company name"] ?? "").localeCompare(b["company name"] ?? ""),
		)
		.flatMap((company) => {
			const name = company["company name"] ?? "";
			return [
				{
					"Company Name": name,
					VIN: company.vin ?? "",
					Scope: "Parent",
					Address: "",
					"Zip Code": "",
					City: "",
				},
				...(state.branches.get(name) ?? []).map((branch) => ({
					"Company Name": branch.Branch ?? "",
					VIN: "",
					Scope: "Branch",
					Address: [
						branch.address1,
						branch.address2,
						branch.address3,
						branch.address4,
					]
						.filter(Boolean)
						.join(" "),
					"Zip Code": branch["zip code"] ?? "",
					City: branch.city ?? "",
				})),
			];
		});
}

/** `Then the following results are displayed` */
export function expectResults(table: Row[]) {
	expect(state.session.results).toEqual(table);
}

/** Resolves `<placeholder>` cells of a Scenario Outline data table: amiceli only substitutes step text and doc strings. */
export function resolveTable(table: Row[], variables: Row): Row[] {
	return table.map((row) =>
		Object.fromEntries(
			Object.entries(row).map(([key, value]) => [
				key,
				value.replace(
					/<([^>]+)>/g,
					(placeholder, name: string) => variables[name] ?? placeholder,
				),
			]),
		),
	);
}
