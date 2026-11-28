import { describe, expect, test } from "vitest";
import {
	resizeSidebarWidth,
	SIDEBAR_MAX_WIDTH,
	SIDEBAR_MIN_WIDTH,
} from "./sidebar";

describe("resizeSidebarWidth", () => {
	test("applies the delta", () => {
		expect(resizeSidebarWidth(256, 44)).toBe(300);
		expect(resizeSidebarWidth(256, -40)).toBe(216);
	});

	test("clamps to the min and max width", () => {
		expect(resizeSidebarWidth(SIDEBAR_MIN_WIDTH, -100)).toBe(SIDEBAR_MIN_WIDTH);
		expect(resizeSidebarWidth(SIDEBAR_MAX_WIDTH, 100)).toBe(SIDEBAR_MAX_WIDTH);
	});
});
