import { describe, expect, test } from "vitest";
import { CONJUNCTION_KEYWORDS } from "./conjunctionKeywords";

describe("CONJUNCTION_KEYWORDS", () => {
	test("is the trimmed And/But keywords of every Gherkin dialect", () => {
		expect([...CONJUNCTION_KEYWORDS].sort()).toMatchSnapshot();
	});
});
