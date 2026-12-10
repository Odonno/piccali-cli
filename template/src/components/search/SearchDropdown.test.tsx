// @vitest-environment jsdom
import { render } from "@solidjs/testing-library";

import { createSignal, flush } from "solid-js";
import { describe, expect, test, vi } from "vitest";
import type { SearchResult } from "@/types/search";
import { SearchDropdown } from "./SearchDropdown";

const result = (label: string): SearchResult => ({
	kind: "feature",
	label,
	breadcrumb: "docs",
	selection: { type: "feature", path: { folderPath: [], featureIndex: 0 } },
	matchText: label,
});

// jsdom has no layout: stub the call and judge it by its target.
const scrollIntoView = vi.fn();
HTMLElement.prototype.scrollIntoView = scrollIntoView;

describe("SearchDropdown", () => {
	test("scrolls the row that became active into view, not the first row", () => {
		const [activeIndex, setActiveIndex] = createSignal(0);
		const { container } = render(() => (
			<SearchDropdown
				query="log"
				results={[result("Login"), result("Logout"), result("Reset password")]}
				activeIndex={activeIndex()}
				onActivate={setActiveIndex}
				onSelect={() => {}}
			/>
		));
		flush();
		scrollIntoView.mockClear();

		setActiveIndex(2);
		flush();

		const rows = [...container.querySelectorAll('[role="option"]')];
		expect(rows[2]?.getAttribute("aria-selected")).toBe("true");
		expect(scrollIntoView).toHaveBeenCalledTimes(1);
		expect(scrollIntoView.mock.contexts[0]).toBe(rows[2]);
	});
});
