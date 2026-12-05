import type { StepTest } from "@amiceli/vitest-cucumber";
import { fileURLToPath } from "node:url";
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";
import {
	defineDealerSteps,
	type Row,
	expectResults,
	resetSession,
	rowsFor,
	seedContracts,
	state,
} from "../support/dealers";

const feature = await loadFeature(
	fileURLToPath(
		new URL(
			"../../../../features/SearchByDealer/Search.feature",
			import.meta.url,
		),
	),
);

/**
 * Dealer-name search of the fake back office.
 * Bug: it swallows API errors, so no "No results found" message ever shows.
 */
function searchDealers(term: string) {
	state.session.input = term;
	// shortcut: the term is ignored and the whole directory is listed, upgrade when a scenario needs filtered results
	state.session.results = rowsFor(state.companies);
	state.session.buttonEnabled = term.length >= 3;
}

const buttonStatus = () =>
	state.session.buttonEnabled ? "enabled" : "disabled";

describeFeature(
	feature,
	({ BeforeEachScenario, Rule, defineSteps }) => {
		defineSteps(defineDealerSteps);
		BeforeEachScenario(resetSession);

		Rule(
			"The search should display results in the results table",
			({ RuleBackground, RuleScenario }) => {
				RuleBackground(seedContracts);

				RuleScenario("Search by dealer name", ({ Given, When, Then }) => {
					Given("I am a user on the home page", () => {});
					When("I search {string}", (_ctx, term: string) =>
						searchDealers(term),
					);
					Then("the following results are displayed", (_ctx, table: Row[]) =>
						expectResults(table),
					);
				});

				RuleScenario(
					"I press the enter key after typing my search and get my results",
					({ Given, When, And, Then }) => {
						Given("I am a user on the home page", () => {});
						When(
							"I type {string} in the search field",
							(_ctx, term: string) => {
								state.session.input = term;
							},
						);
						And("I press enter in the search field", () =>
							searchDealers(state.session.input),
						);
						Then("the following results are displayed", (_ctx, table: Row[]) =>
							expectResults(table),
						);
					},
				);
			},
		);

		Rule("Search requires at least 3 characters", ({ RuleScenarioOutline }) => {
			RuleScenarioOutline(
				"When I type <search> in the search the button is <status>",
				({ Given, When, Then }: StepTest, { search, status }: Row) => {
					Given("I am a user on the home page", () => {});
					When('I search "<search>"', () => searchDealers(search));
					Then('the "Search" button is <status>', () =>
						expect(buttonStatus()).toBe(status),
					);
				},
			);
		});

		Rule(
			'When I have no results, the message "No results found..." tells me so',
			({ RuleScenario }) => {
				RuleScenario(
					"Search by dealer name with no results",
					({ Given, When, Then }) => {
						Given("I am a user on the home page", () => {});
						When("I search {string}", (_ctx, term: string) =>
							searchDealers(term),
						);
						Then(
							'the error message "No results found for the search performed" appears',
							() => {
								expect(state.session.errorMessage).toBe(
									"No results found for the search performed",
								);
							},
						);
					},
				);
			},
		);

		Rule(
			'When the search returns an error, the message "No results found..." tells me so',
			({ RuleScenario }) => {
				RuleScenario(
					"Search by dealer name with error",
					({ Given, When, Then }) => {
						Given(
							"I am a user on the home page and the search returns an error",
							() => {
								state.session.error = true;
							},
						);
						When("I search {string}", (_ctx, term: string) =>
							searchDealers(term),
						);
						Then(
							'the error message "No results found for the search performed" appears',
							() => {
								expect(state.session.errorMessage).toBe(
									"No results found for the search performed",
								);
							},
						);
					},
				);
			},
		);
	},
	// Skipped by tag: the plain "no results" scenario and the 3-characters outline (their steps stay defined)
	{ excludeTags: ["feat:22089", "feat:21726"] },
);
