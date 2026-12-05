import { createBdd, type DataTable } from "playwright-bdd";
import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

export const { Given, When, Then } = createBdd();

type Directory = {
	companies: { name: string; vin: string }[];
	branches: Record<string, { name: string; vin: string }[]>;
};

/** Per-test directory, served to the app by intercepting `GET /api/directory`. */
const testDirectories = new WeakMap<Page, Directory>();

async function openHome(page: Page, directory?: Directory) {
	// Backgrounds seed the directory and then open the home page: a later "I am a user on the home
	// page" must not wipe what the earlier steps seeded.
	const seed = directory ??
		testDirectories.get(page) ?? { companies: [], branches: {} };
	testDirectories.set(page, seed);
	await page.route("**/api/directory", (route) =>
		route.fulfill({ json: testDirectories.get(page) }),
	);
	await page.goto("/");
}

/** Fills the dealer-name field and searches, opening the home page first when none is. */
async function searchFrom(page: Page, query: string) {
	if (!testDirectories.has(page)) await openHome(page);
	await page.getByLabel("Dealer name").fill(query);
	await page.getByRole("button", { name: "Search" }).click();
}

function directoryOf(page: Page): Directory {
	const directory = testDirectories.get(page);
	if (!directory) throw new Error("Open the home page before searching.");
	return directory;
}

Given("the following dealer contracts:", async ({ page }, table: DataTable) => {
	await openHome(page, {
		companies: table.hashes().map((row) => ({
			name: row["company name"],
			vin: row.vin,
		})),
		branches: {},
	});
});

Given("I am a user on the home page", async ({ page }) => {
	await openHome(page);
});

Given(
	"the company {string} has {string} branches",
	async ({ page }, company: string, count: string) => {
		directoryOf(page).branches[company] = Array.from(
			{ length: Number(count) },
			(_, index) => ({ name: `Central Auto ${index + 1}`, vin: "" }),
		);
	},
);

Given(
	"the company {string} has the following branches:",
	async ({ page }, company: string, table: DataTable) => {
		directoryOf(page).branches[company] = table.hashes().map((row) => ({
			name: row.Branch,
			vin: "",
		}));
	},
);

Given(
	"the company {string} is in the directory",
	async ({ page }, name: string) => {
		await openHome(page, { companies: [{ name, vin: "" }], branches: {} });
	},
);

When("I search {string}", async ({ page }, query: string) => {
	await searchFrom(page, query);
});

When("I search by dealer name {string}", async ({ page }, name: string) => {
	await searchFrom(page, name);
});

When("I search by VIN {string}", async ({ page }, vin: string) => {
	await page.getByLabel("VIN").fill(vin);
	await page.getByRole("button", { name: "Search" }).click();
});

When("I reset the search", async ({ page }) => {
	await page.getByRole("button", { name: "Reset" }).click();
});

When(
	"I want to display {string} items per page",
	async ({ page }, size: string) => {
		await page.getByLabel("Items per page").selectOption(size);
	},
);

When("I display {string} items per page", async ({ page }, size: string) => {
	await page.getByLabel("Items per page").selectOption(size);
});

When("I go to the next page", async ({ page }) => {
	await page.getByRole("button", { name: "Next page" }).click();
});

When("I am on the search page", async ({ page }) => {
	await openHome(page);
});

When("I take a screenshot of the results", async ({ page, $testInfo }) => {
	await $testInfo.attach("results", {
		body: await page.locator("#results").screenshot(),
		contentType: "image/png",
	});
});

When("I click the export button", async ({ page }) => {
	await page.getByRole("button", { name: "Export" }).click();
});

Then(
	"the results are displayed with {string} items per page",
	async ({ page }, size: string) => {
		await expect(page.getByLabel("Items per page")).toHaveValue(size);
	},
);

Then(
	"I see {string} rows in the results table",
	async ({ page }, count: string) => {
		await expect(page.locator("#results tbody tr")).toHaveCount(Number(count));
	},
);

Then("the dealer name field is empty", async ({ page }) => {
	await expect(page.getByLabel("Dealer name")).toHaveValue("");
});

Then("the VIN field is empty", async ({ page }) => {
	await expect(page.getByLabel("VIN")).toHaveValue("");
});

Then("the results table is not visible", async ({ page }) => {
	await expect(page.locator("#results")).toBeHidden();
});

Then("I am redirected to {string} page", async ({ page }, path: string) => {
	await expect(page).toHaveURL(new URL(path, "http://127.0.0.1:4173").href);
});

Then("the message {string} is displayed", async ({ page }, message: string) => {
	await expect(page.locator("#message")).toHaveText(message);
});
