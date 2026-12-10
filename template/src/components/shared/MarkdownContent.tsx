import DOMPurify from "dompurify";
import { marked } from "marked";
import { createMemo } from "solid-js";
import { MARKDOWN_SCHEMA } from "@/constants/markdownSchema";

/**
 * The Gherkin parser strips blank lines from description blocks, which causes
 * the GFM table parser to misparse markdown tables: a non-table line immediately
 * after a table row (with no intervening blank line) is absorbed as a table cell.
 *
 * This function restores blank line boundaries around GFM tables by inserting
 * an empty line whenever a table row (`|…|`) is immediately followed by a
 * non-table line, or a non-table line is immediately followed by a table row.
 */
function normalizeGfmTableBoundaries(text: string): string {
	const lines = text.split("\n");
	const result: string[] = [];

	for (let i = 0; i < lines.length; i++) {
		result.push(lines[i]);

		const current = lines[i].trim();
		const next = i + 1 < lines.length ? lines[i + 1].trim() : null;

		if (next === null || next === "") continue;

		const currentIsTableRow = current.startsWith("|");
		const nextIsTableRow = next.startsWith("|");

		// Insert blank line when transitioning out of or into a table row.
		if (currentIsTableRow !== nextIsTableRow) {
			result.push("");
		}
	}

	return result.join("\n");
}

DOMPurify.addHook("afterSanitizeAttributes", (node) => {
	if (node.tagName === "A") {
		node.setAttribute("target", "_blank");
		node.setAttribute("rel", "noopener noreferrer");
	} else if (node.tagName === "INPUT") {
		// The schema only admits task-list checkboxes: a disabled checkbox.
		node.setAttribute("type", "checkbox");
		node.setAttribute("disabled", "");
	}
});

/**
 * Renders a markdown string (GFM) as sanitised HTML. Styling lives in the
 * `.markdown-content` scope of index.css.
 */
export const MarkdownContent = (props: { content: string }) => {
	const html = createMemo(() =>
		// Tables get their own horizontal scroll container. Added after sanitising
		// so the wrapper keeps its class (the schema strips `class`).
		DOMPurify.sanitize(
			marked.parse(normalizeGfmTableBoundaries(props.content), {
				async: false,
			}),
			MARKDOWN_SCHEMA,
		)
			.replaceAll("<table>", '<div class="overflow-x-auto my-2"><table>')
			.replaceAll("</table>", "</table></div>"),
	);

	return <div class="markdown-content" innerHTML={html()} />;
};
