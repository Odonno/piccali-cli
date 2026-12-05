import type { StepTest } from "@amiceli/vitest-cucumber";
import { fileURLToPath } from "node:url";
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";
import {
	defineDealerSteps,
	type Row,
	expectResults,
	resetSession,
	resolveTable,
	rowsFor,
	seedContracts,
	state,
} from "../support/dealers";

const feature = await loadFeature(
	fileURLToPath(
		new URL(
			"../../../../features/SearchByVin/SearchByVin.feature",
			import.meta.url,
		),
	),
);

/** VIN search of the fake back office: surfaces API errors, but… */
function searchByVin(vin: string) {
	state.session.input = vin;
	if (state.session.error) {
		state.session.errorMessage = "No results found for the search performed";
		return;
	}
	// …it ignores the VIN and lists the whole directory, which the "exactly one result" outline catches (red by design)
	state.session.results = rowsFor(state.companies);
}

const buttonStatus = () =>
	state.session.buttonEnabled ? "enabled" : "disabled";

describeFeature(feature, ({ BeforeEachScenario, Rule, defineSteps }) => {
	defineSteps(defineDealerSteps);
	BeforeEachScenario(resetSession);

	Rule(
		"The search should display results in the results table",
		({ RuleBackground, RuleScenario, RuleScenarioOutline }) => {
			RuleBackground(seedContracts);

			RuleScenario("Search by VIN", ({ Given, When, Then }) => {
				Given("I am a user on the home page", () => {});
				When("I search by VIN {string}", (_ctx, vin: string) =>
					searchByVin(vin),
				);
				Then("the following results are displayed", (_ctx, table: Row[]) =>
					expectResults(table),
				);
			});

			RuleScenario(
				"I press the enter key after typing my search and get my results",
				({ Given, When, And, Then }) => {
					Given("I am a user on the home page", () => {});
					When("I search by VIN", () => {});
					When("I type {string} in the search field", (_ctx, vin: string) => {
						state.session.input = vin;
					});
					And("I press enter in the search field", () =>
						searchByVin(state.session.input),
					);
					Then("the following results are displayed", (_ctx, table: Row[]) =>
						expectResults(table),
					);
				},
			);

			RuleScenario("Search by VIN with error", ({ Given, When, Then }) => {
				Given(
					"I am a user on the home page and the search returns an error",
					() => {
						state.session.error = true;
					},
				);
				When("I search by VIN {string}", (_ctx, vin: string) =>
					searchByVin(vin),
				);
				Then(
					'the error message "No results found for the search performed" appears',
					() => {
						expect(state.session.errorMessage).toBe(
							"No results found for the search performed",
						);
					},
				);
			});

			RuleScenarioOutline(
				"Search with exactly one result",
				({ Given, When, And, Then }: StepTest, variables: Row) => {
					Given("I am a user on the home page", () => {});
					When("I search by VIN", () => {});
					When('I type "<input>" in the search field', () =>
						searchByVin(variables.input),
					);
					And("I press enter in the search field", () =>
						searchByVin(state.session.input),
					);
					Then("the following results are displayed", (_ctx, table: Row[]) =>
						expectResults(resolveTable(table, variables)),
					);
				},
			);
		},
	);

	Rule("Search requires at least 9 characters", ({ RuleScenarioOutline }) => {
		RuleScenarioOutline(
			"When I type <search> in the VIN search the button is <status>",
			({ Given, When, Then }: StepTest, { search, status }: Row) => {
				Given("I am a user on the home page", () => {});
				When("I search by VIN", () => {});
				When('I type "<search>" in the search field', () => {
					state.session.input = search;
					state.session.buttonEnabled = search.length >= 9;
				});
				Then('the "Search" button is <status>', () =>
					expect(buttonStatus()).toBe(status),
				);
			},
		);
	});
});
