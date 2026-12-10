// @vitest-environment jsdom
import { render } from "@solidjs/testing-library";
import { describe, expect, test } from "vitest";
import { MarkdownContent } from "./MarkdownContent";

const html = (content: string) =>
	render(() => <MarkdownContent content={content} />).container.innerHTML;

describe("MarkdownContent", () => {
	test("keeps the line after a table out of it", () => {
		const markup = html("| a | b |\n|---|---|\n| 1 | 2 |\nafter");
		expect(markup).toContain('<div class="overflow-x-auto my-2"><table>');
		expect(markup).toContain("<p>after</p>");
	});

	test("sanitises HTML and opens links in a new tab", () => {
		const markup = html(
			'<b onclick="x">b</b> <img src="x" onerror="alert(1)">\n\n[l](https://example.com)\n\n<script>alert(1)</script>',
		);
		expect(markup).not.toContain("<script");
		expect(markup).not.toContain("onclick");
		expect(markup).not.toContain("onerror");
		expect(markup).toContain("<b>b</b>");
		expect(markup).toContain('<img src="x">');
		expect(markup).toContain(
			'<a href="https://example.com" target="_blank" rel="noopener noreferrer">l</a>',
		);
	});

	test("keeps inline HTML such as line breaks", () => {
		expect(html("a<br />b")).toContain("a<br>b");
	});
});
