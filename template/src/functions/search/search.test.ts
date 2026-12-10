import * as v from "valibot";
import { describe, expect, test } from "vitest";
import { buildSearchDocuments } from "@/functions/search/documents";
import { createSearchIndex } from "@/functions/search/index";
import { searchData } from "@/functions/search/search";
import { DataSchema } from "@/schemas/data";

const step = (keyword: "Given" | "When" | "Then", text: string) => ({
	keyword,
	type: keyword,
	text,
});
const scenario = (
	name: string,
	text: string,
	extra: Record<string, unknown> = {},
) => ({ keyword: "Scenario", name, steps: [step("Given", text)], ...extra });
const feature = (name: string, extra: Record<string, unknown> = {}) => ({
	keyword: "Feature",
	name,
	scenarios: [],
	...extra,
});

const { folders } = v.parse(DataSchema, {
	folders: [
		{
			name: "Admin",
			features: [
				feature("Login", {
					description: "Signing in to the admin panel",
					tags: [{ name: "smoke" }],
					scenarios: [
						scenario("Successful login", "a registered user"),
						scenario("Failed login", "an error is shown", {
							tags: [{ name: "wip" }],
						}),
					],
					rules: [
						{
							keyword: "Rule",
							name: "Password policy",
							description: "Passwords expire after 90 days",
							scenarios: [
								scenario("Login with expired password", "the user resets it"),
							],
						},
					],
				}),
			],
		},
		{
			name: "Shop",
			features: [
				feature("Cart", { scenarios: [scenario("Add item", "an empty cart")] }),
			],
		},
	],
});

const search = createSearchIndex(buildSearchDocuments(folders));
const labels = (query: string) => searchData(search, query).map((r) => r.label);

describe("searchData", () => {
	test("finds a name despite a typo", () => {
		expect(labels("succesful")).toContain("Successful login");
	});

	test("keeps in-word matches the engine cannot see", () => {
		expect(labels("gin")).toContain("Login");
	});

	test("ranks a document matching more words first", () => {
		expect(labels("login password")[0]).toBe("Login with expired password");
	});

	test("a leading @ only returns tags", () => {
		expect(
			searchData(search, "@smoke").map((r) => [
				r.kind,
				r.label,
				r.matchedTag?.name,
			]),
		).toEqual([["tag", "Login", "smoke"]]);
	});

	test("searches rule descriptions as their own kind", () => {
		expect(searchData(search, "days")[0]).toMatchObject({
			kind: "rule",
			label: "Password policy",
		});
	});

	test("caps at 50 results", () => {
		const many = v.parse(DataSchema, {
			folders: [
				{
					name: "Root",
					features: Array.from({ length: 60 }, (_, i) =>
						feature(`Feature ${i}`),
					),
				},
			],
		});
		expect(
			searchData(
				createSearchIndex(buildSearchDocuments(many.folders)),
				"feature",
			),
		).toHaveLength(50);
	});
});
