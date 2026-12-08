import { describe, expect, test } from "vitest";
import { formatRelative } from "./date";

describe("formatRelative", () => {
	const now = new Date("2026-12-05T21:16:03Z");
	const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000);

	test.each([
		[30, "just now"],
		[12 * 60, "12m ago"],
		[3 * 3600, "3h ago"],
		[2 * 86400, "2d ago"],
	])("%ss before now → %s", (seconds, label) => {
		expect(formatRelative(ago(seconds), now)).toBe(label);
	});

	test("older than a week falls back to the date", () => {
		expect(formatRelative(ago(8 * 86400), now)).not.toContain("ago");
	});
});
