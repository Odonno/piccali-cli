import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import type { ParentProps } from "solid-js";
import { SolidMarkdown } from "solid-markdown";

/**
 * The Gherkin parser strips blank lines from description blocks, which causes
 * remark-gfm to misparse markdown tables: a non-table line immediately after a
 * table row (with no intervening blank line) is absorbed as a table cell.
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

/**
 * Renders a markdown string using solid-markdown with GFM support.
 * Applies prose-like styling consistent with the app design system.
 */
export const MarkdownContent = (props: { content: string }) => (
	<SolidMarkdown
		remarkPlugins={[remarkGfm]}
		rehypePlugins={[rehypeRaw, rehypeSanitize]}
		components={{
			h1: (p: ParentProps) => (
				<h1 class="text-base font-bold mt-3 mb-1 first:mt-0">{p.children}</h1>
			),
			h2: (p: ParentProps) => (
				<h2 class="text-sm font-bold mt-3 mb-1 first:mt-0">{p.children}</h2>
			),
			h3: (p: ParentProps) => (
				<h3 class="text-sm font-semibold mt-2 mb-1 first:mt-0">{p.children}</h3>
			),
			p: (p: ParentProps) => (
				<p class="text-sm leading-relaxed mb-2 last:mb-0">{p.children}</p>
			),
			ul: (p: ParentProps) => (
				<ul class="list-disc list-inside text-sm mb-2 last:mb-0 space-y-0.5">
					{p.children}
				</ul>
			),
			ol: (p: ParentProps) => (
				<ol class="list-decimal list-inside text-sm mb-2 last:mb-0 space-y-0.5">
					{p.children}
				</ol>
			),
			li: (p: ParentProps) => <li class="text-sm">{p.children}</li>,
			blockquote: (p: ParentProps) => (
				<blockquote class="border-l-2 border-muted-foreground/40 pl-3 text-muted-foreground italic text-sm my-2">
					{p.children}
				</blockquote>
			),
			code: (p: ParentProps<{ class?: string }>) => {
				const isBlock = p.class?.startsWith("language-");
				if (isBlock) {
					return (
						<code class="block bg-muted rounded-md px-3 py-2 font-mono text-xs whitespace-pre overflow-x-auto">
							{p.children}
						</code>
					);
				}
				return (
					<code class="bg-muted rounded px-1 py-0.5 font-mono text-xs">
						{p.children}
					</code>
				);
			},
			pre: (p: ParentProps) => <pre class="my-2 last:mb-0">{p.children}</pre>,
			a: (p: ParentProps<{ href?: string }>) => (
				<a
					href={p.href}
					target="_blank"
					rel="noopener noreferrer"
					class="text-primary underline underline-offset-2 hover:opacity-80"
				>
					{p.children}
				</a>
			),
			strong: (p: ParentProps) => (
				<strong class="font-semibold">{p.children}</strong>
			),
			em: (p: ParentProps) => <em class="italic">{p.children}</em>,
			hr: () => <hr class="border-border my-3" />,
			table: (p: ParentProps) => (
				<div class="overflow-x-auto my-2">
					<table class="text-xs border-collapse w-full">{p.children}</table>
				</div>
			),
			thead: (p: ParentProps) => (
				<thead class="bg-muted font-semibold">{p.children}</thead>
			),
			tbody: (p: ParentProps) => <tbody>{p.children}</tbody>,
			tr: (p: ParentProps) => (
				<tr class="border-b border-border">{p.children}</tr>
			),
			th: (p: ParentProps) => (
				<th class="px-3 py-1.5 text-left font-mono font-semibold text-[11px]">
					{p.children}
				</th>
			),
			td: (p: ParentProps) => (
				<td class="px-3 py-1.5 font-mono text-[11px]">{p.children}</td>
			),
		}}
	>
		{normalizeGfmTableBoundaries(props.content)}
	</SolidMarkdown>
);
