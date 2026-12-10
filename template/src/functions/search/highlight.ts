const normStr = (s: string): string => s.toLowerCase();

/**
 * Splits `text` into parts: non-matching and matching segments.
 * Returns array of { text, highlight } objects for rendering.
 */
export const highlightMatches = (
	text: string,
	query: string,
): Array<{ text: string; highlight: boolean }> => {
	// Normalise tag queries for highlight matching too
	const normQuery = normStr(
		query.startsWith("@") ? query.slice(1) : query,
	).trim();
	if (!normQuery) return [{ text, highlight: false }];
	const lower = normStr(text);
	const parts: Array<{ text: string; highlight: boolean }> = [];
	let cursor = 0;

	while (cursor < text.length) {
		const idx = lower.indexOf(normQuery, cursor);
		if (idx === -1) {
			parts.push({ text: text.slice(cursor), highlight: false });
			break;
		}
		if (idx > cursor) {
			parts.push({ text: text.slice(cursor, idx), highlight: false });
		}
		parts.push({
			text: text.slice(idx, idx + normQuery.length),
			highlight: true,
		});
		cursor = idx + normQuery.length;
	}

	return parts;
};
