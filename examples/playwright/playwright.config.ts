import { defineConfig } from "@playwright/test";
import { defineBddProject } from "playwright-bdd";

const port = 4173;
const baseURL = `http://127.0.0.1:${port}`;

// Root features are referenced by absolute path, never copied: they are the Rust snapshot fixtures
// and the vitest example's inputs. playwright-bdd requires every feature to sit under its project's
// `featuresRoot`, so the repo's `features/` and the example's own one are two BDD projects.
const rootFeature = (path: string) =>
	new URL(`../../features/${path}`, import.meta.url).pathname;

export default defineConfig({
	testDir: ".",
	testMatch: "**/*.feature.spec.js",
	outputDir: "test-results",
	reporter: [["json", { outputFile: "reports/playwright.json" }], ["list"]],
	// The viewer's failure section shows Playwright's own screenshot next to the error; the video is
	// kept because one scenario is red by design.
	use: { baseURL, video: "retain-on-failure", screenshot: "only-on-failure" },
	webServer: {
		command: "bun scripts/serve.ts",
		url: baseURL,
		reuseExistingServer: !process.env.CI,
	},
	projects: [
		defineBddProject({
			name: "root",
			featuresRoot: rootFeature("."),
			features: [
				rootFeature("SearchByDealer/Paging.feature"),
				rootFeature("SearchByDealer/Reset.feature"),
				rootFeature("SearchByDealer/Other.feature"),
			],
			steps: "src/steps/*.ts",
		}),
		defineBddProject({
			name: "example",
			featuresRoot: "features",
			steps: "src/steps/*.ts",
		}),
	],
});
