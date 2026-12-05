import { fileURLToPath } from "node:url";
import { describeFeature, loadFeature } from "@amiceli/vitest-cucumber";
import { expect } from "vitest";

const feature = await loadFeature(
	fileURLToPath(
		new URL(
			"../../../../features/WarrantyAlert/WarrantyAlert.feature",
			import.meta.url,
		),
	),
);

/** In-memory stand-in for the warranty page. */
const page = {
	unconfiguredWarranties: false,
	fileAvailable: false,
	fileError: null as string | null,
	alert: null as string | null,
	downloadLink: false,
	downloaded: false,
	errorMessage: null as string | null,
};

const resetPage = () => {
	Object.assign(page, {
		unconfiguredWarranties: false,
		fileAvailable: false,
		fileError: null,
		alert: null,
		downloadLink: false,
		downloaded: false,
		errorMessage: null,
	});
};

const openMainPage = () => {
	if (page.unconfiguredWarranties) {
		page.alert = "Warning: You have new warranties to configure";
		page.downloadLink = true;
	}
};

const clickDownloadLink = () => {
	if (page.fileError) {
		page.errorMessage = page.fileError;
		return;
	}
	page.downloaded = page.fileAvailable;
};

describeFeature(feature, ({ BeforeEachScenario, Scenario }) => {
	BeforeEachScenario(resetPage);

	Scenario(
		"Display alert when some warranties are not configured",
		({ Given, When, Then, And }) => {
			Given("unconfigured warranties exist", () => {
				page.unconfiguredWarranties = true;
			});
			When("I am on the main page", openMainPage);
			Then(
				"an alert is displayed with the message {string}",
				(_ctx, message: string) => {
					expect(page.alert).toBe(message);
				},
			);
			And("a download link is visible", () => {
				expect(page.downloadLink).toBe(true);
			});
		},
	);

	Scenario(
		"No alert when all warranties are configured",
		({ Given, When, Then }) => {
			Given("no unconfigured warranties exist", () => {});
			When("I am on the main page", openMainPage);
			Then("no alert is displayed", () => {
				expect(page.alert).toBeNull();
			});
		},
	);

	Scenario("Download the warranty alert file", ({ Given, And, When, Then }) => {
		Given("unconfigured warranties exist", () => {
			page.unconfiguredWarranties = true;
		});
		And("a warranty alert file is available", () => {
			page.fileAvailable = true;
		});
		When("I am on the main page", openMainPage);
		And("I click the download link", clickDownloadLink);
		Then("the file is downloaded successfully", () => {
			expect(page.downloaded).toBe(true);
		});
	});

	Scenario(
		"Warranty alert file unavailable",
		({ Given, And, When, Then, But }) => {
			Given("unconfigured warranties exist", () => {
				page.unconfiguredWarranties = true;
			});
			And(
				"retrieving the warranty alert file produces the error {string}",
				(_ctx, message: string) => {
					page.fileError = message;
				},
			);
			When("I am on the main page", openMainPage);
			And("I click the download link", clickDownloadLink);
			Then(
				"an error message is displayed with the text {string}",
				(_ctx, text: string) => {
					expect(page.errorMessage).toBe(text);
				},
			);
			But("the file is not downloaded", () => {
				expect(page.downloaded).toBe(false);
			});
		},
	);
});
